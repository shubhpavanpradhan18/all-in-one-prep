// Runs student code with Judge0 (https://judge0.com), the open-source code
// execution engine. The same API is served by the hosted plan (RapidAPI) and
// by a self-hosted Judge0 server, so switching is only an env change:
//
//   JUDGE0_URL   e.g. https://judge0-ce.p.rapidapi.com  or  http://your-server:2358
//   JUDGE0_KEY   the RapidAPI key, or the AUTHN_TOKEN of a self-hosted server
//
// Expected outputs are never sent to Judge0: we compare outputs here, so the
// hidden tests stay on our server.

const LANGUAGES = {
  // Judge0 CE language ids.
  c: { id: 50, name: 'C (GCC)', timeLimit: 2 },
  cpp: { id: 54, name: 'C++ (GCC)', timeLimit: 2 },
  java: { id: 62, name: 'Java', timeLimit: 4 },
  python: { id: 71, name: 'Python 3', timeLimit: 4 },
  javascript: { id: 63, name: 'JavaScript (Node.js)', timeLimit: 3 },
};

// True only for the keys above, never for inherited names like "constructor".
const isLanguage = (key) => typeof key === 'string' && Object.prototype.hasOwnProperty.call(LANGUAGES, key);

const MEMORY_LIMIT_KB = 256000;
const BATCH_SIZE = 20; // Judge0's default limit for one batch request
const MAX_SHOWN = 2000; // characters of output or errors sent back to the student

function judgeConfig(env = process.env) {
  const url = (env.JUDGE0_URL || '').replace(/\/+$/, '');
  if (!url) return null;
  const key = env.JUDGE0_KEY || '';
  const headers = { 'Content-Type': 'application/json' };
  if (key && /rapidapi\.com/.test(url)) {
    headers['X-RapidAPI-Key'] = key;
    headers['X-RapidAPI-Host'] = new URL(url).host;
  } else if (key) {
    headers['X-Auth-Token'] = key;
  }
  return { url, headers };
}

const b64 = (s) => Buffer.from(s ?? '', 'utf8').toString('base64');
const unb64 = (s) => (s ? Buffer.from(s, 'base64').toString('utf8') : '');

// Outputs match if they are equal after ignoring trailing spaces on each line
// and blank lines at the end, the same rule the seed checker uses.
function normalise(out) {
  return String(out ?? '').replace(/\r\n/g, '\n').split('\n').map((l) => l.replace(/\s+$/, '')).join('\n').replace(/\n+$/, '');
}
const outputsMatch = (got, expected) => normalise(got) === normalise(expected);

const clip = (s) => (s.length > MAX_SHOWN ? `${s.slice(0, MAX_SHOWN)}\n… (cut off)` : s);
const sleep = (ms) => new Promise((r) => { setTimeout(r, ms); });

// Runs `code` once per stdin in `inputs`. Returns one raw result per input:
// { statusId, status, stdout, stderr, compileOutput, time, memory }.
async function execute({ code, language, inputs, config, fetchFn = fetch, pollMs = 800, maxPolls = 40 }) {
  const lang = LANGUAGES[language];
  const results = [];
  for (let start = 0; start < inputs.length; start += BATCH_SIZE) {
    const chunk = inputs.slice(start, start + BATCH_SIZE);
    const res = await fetchFn(`${config.url}/submissions/batch?base64_encoded=true`, {
      method: 'POST',
      headers: config.headers,
      body: JSON.stringify({
        submissions: chunk.map((stdin) => ({
          language_id: lang.id,
          source_code: b64(code),
          stdin: b64(stdin),
          cpu_time_limit: lang.timeLimit,
          wall_time_limit: lang.timeLimit * 3,
          memory_limit: MEMORY_LIMIT_KB,
        })),
      }),
    });
    if (!res.ok) throw new Error(`Judge0 refused the batch (HTTP ${res.status})`);
    const tokens = (await res.json()).map((t) => t.token);
    if (tokens.some((t) => !t)) throw new Error('Judge0 did not accept every submission');

    let done = null;
    for (let poll = 0; poll < maxPolls && !done; poll++) {
      await sleep(pollMs);
      const r = await fetchFn(`${config.url}/submissions/batch?tokens=${tokens.join(',')}&base64_encoded=true&fields=status,stdout,stderr,compile_output,message,time,memory`, { headers: config.headers });
      if (!r.ok) throw new Error(`Judge0 status check failed (HTTP ${r.status})`);
      const subs = (await r.json()).submissions;
      // Status 1 is "In Queue" and 2 is "Processing".
      if (subs.every((s) => s && s.status && s.status.id > 2)) done = subs;
    }
    if (!done) throw new Error('Judge0 took too long to finish');
    for (const s of done) {
      results.push({
        statusId: s.status.id,
        status: s.status.description,
        stdout: unb64(s.stdout),
        stderr: unb64(s.stderr) || unb64(s.message),
        compileOutput: unb64(s.compile_output),
        time: s.time ? Number(s.time) : null,
        memory: s.memory || null,
      });
    }
  }
  return results;
}

// Turns one raw result plus the expected output into a verdict.
function judgeOne(raw, expected) {
  if (raw.statusId === 6) return { verdict: 'Compilation error', detail: clip(raw.compileOutput) };
  if (raw.statusId === 5) return { verdict: 'Time limit exceeded', detail: '' };
  if (raw.statusId >= 7 && raw.statusId <= 12) return { verdict: 'Runtime error', detail: clip(raw.stderr || raw.status) };
  if (raw.statusId !== 3) return { verdict: 'Could not run', detail: clip(raw.stderr || raw.status) };
  if (expected === undefined) return { verdict: 'Ran', detail: '' };
  return outputsMatch(raw.stdout, expected) ? { verdict: 'Passed', detail: '' } : { verdict: 'Wrong answer', detail: '' };
}

// Summary for a full submission. Only sample tests (the examples in the
// problem text) may show their input and expected output.
function summarise(raws, tests, sampleCount) {
  const verdicts = raws.map((r, i) => judgeOne(r, tests[i].expectedOutput));
  const passed = verdicts.filter((v) => v.verdict === 'Passed').length;
  const firstFail = verdicts.findIndex((v) => v.verdict !== 'Passed');
  const times = raws.map((r) => r.time).filter((t) => t != null);
  const summary = {
    verdict: firstFail === -1 ? 'Accepted' : verdicts[firstFail].verdict,
    passed,
    total: tests.length,
    // Pass/fail per test, in order. Says nothing about a hidden test's contents.
    marks: verdicts.map((v) => v.verdict === 'Passed'),
    maxTimeSec: times.length ? Math.max(...times) : null,
  };
  if (firstFail !== -1) {
    const isSample = firstFail < sampleCount;
    summary.failedTest = {
      number: firstFail + 1,
      isSample,
      detail: verdicts[firstFail].detail,
      ...(isSample ? { input: tests[firstFail].input, expected: tests[firstFail].expectedOutput, got: clip(raws[firstFail].stdout) } : {}),
    };
  }
  return summary;
}

module.exports = { LANGUAGES, isLanguage, judgeConfig, execute, judgeOne, summarise, outputsMatch, normalise, clip };
