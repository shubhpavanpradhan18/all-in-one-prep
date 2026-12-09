// Code runner tests. A small fake Judge0 server runs real JavaScript and
// Python with the given stdin (enough of the Judge0 batch API for our use),
// so the whole path is exercised: batching, polling, base64, comparing
// outputs, hiding hidden tests and recording the attempt.
// No database is needed: the two model calls are replaced with stubs.

process.env.JWT_SECRET = process.env.JWT_SECRET || 'test-secret';

const test = require('node:test');
const assert = require('node:assert/strict');
const http = require('node:http');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { spawnSync } = require('node:child_process');
const jwt = require('jsonwebtoken');
const request = require('supertest');

const { judgeConfig, outputsMatch, summarise } = require('../utils/judge');
const Question = require('../models/Question');
const Attempt = require('../models/Attempt');
const MockAttempt = require('../models/MockAttempt');
const app = require('../app');
const seed = require('../seed/index');

// ---------------------------------------------------------------- fake Judge0
const jobs = new Map();
let lastHeaders = {};
let batchesReceived = 0;
const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'judge-'));

function runJob({ language_id: lang, source_code: src, stdin }) {
  const code = Buffer.from(src, 'base64').toString();
  const input = Buffer.from(stdin || '', 'base64').toString();
  if (lang === 50) return { status: { id: 6, description: 'Compilation Error' }, compile_output: Buffer.from("main.c:1: error: expected ';'").toString('base64') };
  const file = path.join(dir, `${Math.random().toString(36).slice(2)}.${lang === 71 ? 'py' : 'js'}`);
  fs.writeFileSync(file, code);
  const r = spawnSync(lang === 71 ? 'python3' : 'node', [file], { input, timeout: 1500, encoding: 'utf8' });
  const enc = (s) => Buffer.from(s || '').toString('base64');
  if (r.error && r.error.code === 'ETIMEDOUT') return { status: { id: 5, description: 'Time Limit Exceeded' }, stdout: enc(r.stdout), time: '1.5' };
  if (r.status !== 0) return { status: { id: 11, description: 'Runtime Error (NZEC)' }, stdout: enc(r.stdout), stderr: enc(r.stderr), time: '0.02' };
  return { status: { id: 3, description: 'Accepted' }, stdout: enc(r.stdout), time: '0.01', memory: 9000 };
}

const fake = http.createServer((req, res) => {
  lastHeaders = req.headers;
  const url = new URL(req.url, 'http://x');
  if (req.method === 'POST' && url.pathname === '/submissions/batch') {
    let body = '';
    req.on('data', (c) => { body += c; });
    req.on('end', () => {
      batchesReceived++;
      const tokens = JSON.parse(body).submissions.map((s) => {
        const token = Math.random().toString(36).slice(2);
        jobs.set(token, { sub: s, polls: 0 });
        return { token };
      });
      res.setHeader('Content-Type', 'application/json'); res.end(JSON.stringify(tokens));
    });
    return;
  }
  if (req.method === 'GET' && url.pathname === '/submissions/batch') {
    const subs = url.searchParams.get('tokens').split(',').map((t) => {
      const job = jobs.get(t);
      job.polls++;
      // The first check always says "Processing", like a busy real server.
      if (job.polls === 1) return { status: { id: 2, description: 'Processing' } };
      job.result = job.result || runJob(job.sub);
      return job.result;
    });
    res.setHeader('Content-Type', 'application/json'); res.end(JSON.stringify({ submissions: subs }));
    return;
  }
  res.statusCode = 404; res.end();
});

// ---------------------------------------------------------------- fixtures
const kLargest = seed.find((q) => q.questionText.startsWith('K largest elements'));
const problemDoc = { ...kLargest, _id: '64b000000000000000000001', status: 'approved' };
const token = jwt.sign({ id: '64b000000000000000000099', role: 'student' }, process.env.JWT_SECRET);
const auth = { Authorization: `Bearer ${token}` };
const recorded = [];

const JS_OK = "const [a, b] = require('fs').readFileSync(0, 'utf8').trim().split('\\n');\nconst k = +a.split(' ')[1];\nconsole.log(b.trim().split(/\\s+/).map(Number).sort((x, y) => y - x).slice(0, k).join(' '));";
const PY_OK = 'import sys\nd = sys.stdin.read().split()\nn, k = int(d[0]), int(d[1])\nprint(*sorted(map(int, d[2:2 + n]), reverse=True)[:k])';
// Removes duplicates, so it passes the example but fails the hidden "5 5 1" test.
const JS_DEDUPES = "const [a, b] = require('fs').readFileSync(0, 'utf8').trim().split('\\n');\nconst k = +a.split(' ')[1];\nconsole.log([...new Set(b.trim().split(/\\s+/).map(Number))].sort((x, y) => y - x).slice(0, k).join(' '));";
const JS_ASCENDING = "const [a, b] = require('fs').readFileSync(0, 'utf8').trim().split('\\n');\nconst k = +a.split(' ')[1];\nconsole.log(b.trim().split(/\\s+/).map(Number).sort((x, y) => x - y).slice(0, k).join(' '));";

test.before(async () => {
  await new Promise((r) => { fake.listen(0, r); });
  process.env.JUDGE0_URL = `http://127.0.0.1:${fake.address().port}`;
  process.env.JUDGE0_KEY = 'secret-token';
  Question.findOne = async (filter) => (String(filter._id) === String(problemDoc._id) && (!filter.type || filter.type === 'coding') && (!filter.status || filter.status === 'approved') ? problemDoc : null);
  Question.findById = async (id) => (id === problemDoc._id ? problemDoc : null);
  Attempt.create = async (doc) => { recorded.push(doc); return doc; };
  // No mock test running for this student.
  MockAttempt.findOne = () => ({ select: async () => null });
});
test.after(() => { fake.close(); fs.rmSync(dir, { recursive: true, force: true }); });

// ---------------------------------------------------------------- pure helpers
test('judgeConfig: off without a URL, RapidAPI headers, self-hosted token', () => {
  assert.equal(judgeConfig({}), null);
  const rapid = judgeConfig({ JUDGE0_URL: 'https://judge0-ce.p.rapidapi.com/', JUDGE0_KEY: 'k' });
  assert.equal(rapid.url, 'https://judge0-ce.p.rapidapi.com');
  assert.equal(rapid.headers['X-RapidAPI-Key'], 'k');
  assert.equal(rapid.headers['X-RapidAPI-Host'], 'judge0-ce.p.rapidapi.com');
  assert.equal(judgeConfig({ JUDGE0_URL: 'http://lab:2358', JUDGE0_KEY: 't' }).headers['X-Auth-Token'], 't');
});

test('outputsMatch: ignores trailing spaces and final newlines, nothing else', () => {
  assert.ok(outputsMatch('1 2 3 \n4\n\n', '1 2 3\n4'));
  assert.ok(outputsMatch('a\r\nb\r\n', 'a\nb'));
  assert.ok(!outputsMatch('1  2', '1 2'));
  assert.ok(!outputsMatch('12', '1 2'));
});

test('summarise: a failing hidden test never reveals its input or expected output', () => {
  const tests = [{ input: 'a', expectedOutput: '1' }, { input: 'secret', expectedOutput: '2' }];
  const ok = { statusId: 3, stdout: '1\n', time: 0.1 };
  const s = summarise([ok, { statusId: 3, stdout: '9', time: 0.2 }], tests, 1);
  assert.equal(s.verdict, 'Wrong answer');
  assert.equal(s.passed, 1);
  assert.deepEqual(Object.keys(s.failedTest).sort(), ['detail', 'isSample', 'number']);
  assert.deepEqual(s.marks, [true, false]);
  assert.equal(JSON.stringify(s).includes('secret'), false);
});

// ---------------------------------------------------------------- through the API
test('run: JavaScript passes the examples, shown in full', async () => {
  const r = await request(app).post(`/api/questions/${problemDoc._id}/run`).set(auth).send({ language: 'javascript', code: JS_OK });
  assert.equal(r.status, 200, JSON.stringify(r.body));
  assert.equal(r.body.mode, 'examples');
  assert.equal(r.body.results.length, kLargest.sampleCount);
  assert.equal(r.body.results[0].verdict, 'Passed');
  assert.equal(r.body.results[0].expected, '50 30 23');
  assert.equal(lastHeaders['x-auth-token'], 'secret-token');
});

test('run: custom input just shows the output', async () => {
  const r = await request(app).post(`/api/questions/${problemDoc._id}/run`).set(auth).send({ language: 'python', code: PY_OK, customInput: '3 2\n7 1 9' });
  assert.equal(r.status, 200, JSON.stringify(r.body));
  assert.equal(r.body.mode, 'custom');
  assert.equal(r.body.results[0].got.trim(), '9 7');
  assert.equal(r.body.results[0].verdict, 'Ran');
});

test('submit: a correct Python solution is accepted on every test and recorded', async () => {
  const before = recorded.length;
  const r = await request(app).post(`/api/questions/${problemDoc._id}/submit`).set(auth).send({ language: 'python', code: PY_OK, timeTakenSec: 90 });
  assert.equal(r.status, 200, JSON.stringify(r.body));
  assert.equal(r.body.verdict, 'Accepted');
  assert.equal(r.body.passed, kLargest.testCases.length);
  assert.ok(r.body.explanation.length > 20);
  assert.equal(recorded.length, before + 1);
  assert.equal(recorded.at(-1).isCorrect, true);
  assert.equal(recorded.at(-1).topic, 'Heap');
});

test('submit: failing a hidden test says which number, but not its contents', async () => {
  const r = await request(app).post(`/api/questions/${problemDoc._id}/submit`).set(auth).send({ language: 'javascript', code: JS_DEDUPES });
  assert.equal(r.body.verdict, 'Wrong answer');
  assert.equal(r.body.failedTest.isSample, false);
  assert.equal(r.body.failedTest.number, 3);
  assert.equal(r.body.failedTest.input, undefined);
  assert.equal(recorded.at(-1).isCorrect, false);
});

test('submit: failing an example shows input, expected and actual output', async () => {
  const r = await request(app).post(`/api/questions/${problemDoc._id}/submit`).set(auth).send({ language: 'javascript', code: JS_ASCENDING });
  assert.equal(r.body.failedTest.number, 1);
  assert.equal(r.body.failedTest.isSample, true);
  assert.equal(r.body.failedTest.expected, '50 30 23');
  assert.equal(r.body.failedTest.got.trim(), '1 2 9');
});

test('submit: infinite loop, crash and compile error get the right verdicts', async () => {
  const tle = await request(app).post(`/api/questions/${problemDoc._id}/submit`).set(auth).send({ language: 'javascript', code: 'while (true) {}' });
  assert.equal(tle.body.verdict, 'Time limit exceeded');
  const crash = await request(app).post(`/api/questions/${problemDoc._id}/submit`).set(auth).send({ language: 'python', code: 'raise ValueError("boom")' });
  assert.equal(crash.body.verdict, 'Runtime error');
  assert.match(crash.body.failedTest.detail, /boom/);
  const ce = await request(app).post(`/api/questions/${problemDoc._id}/submit`).set(auth).send({ language: 'c', code: 'int main() { return 0 }' });
  assert.equal(ce.body.verdict, 'Compilation error');
  assert.match(ce.body.failedTest.detail, /expected ';'/);
});

test('code routes: login required, bad input rejected, off when not configured', async () => {
  assert.equal((await request(app).post(`/api/questions/${problemDoc._id}/run`).send({ language: 'python', code: 'x' })).status, 401);
  assert.equal((await request(app).post(`/api/questions/${problemDoc._id}/run`).set(auth).send({ language: 'cobol', code: 'x' })).status, 400);
  assert.equal((await request(app).post(`/api/questions/${problemDoc._id}/run`).set(auth).send({ language: 'python', code: '  ' })).status, 400);
  assert.equal((await request(app).post('/api/questions/64b000000000000000000002/run').set(auth).send({ language: 'python', code: 'print(1)' })).status, 404);
  const langs = await request(app).get('/api/questions/languages').set(auth);
  assert.equal(langs.body.enabled, true);
  assert.equal(langs.body.languages.length, 5);
  const saved = process.env.JUDGE0_URL; delete process.env.JUDGE0_URL;
  const off = await request(app).post(`/api/questions/${problemDoc._id}/run`).set(auth).send({ language: 'python', code: 'print(1)' });
  process.env.JUDGE0_URL = saved;
  assert.equal(off.status, 503);
});

test('attempts: coding answers can no longer be posted without running them', async () => {
  const r = await request(app).post('/api/attempts').set(auth).send({ questionId: problemDoc._id, answerGiven: 'print(1)' });
  assert.equal(r.status, 400);
});

test('many tests are sent in batches of at most 20', async () => {
  const { execute } = require('../utils/judge');
  const before = batchesReceived;
  const out = await execute({ code: "process.stdout.write(require('fs').readFileSync(0, 'utf8'))", language: 'javascript', inputs: Array.from({ length: 23 }, (_, i) => String(i)), config: judgeConfig(), pollMs: 5 });
  assert.equal(batchesReceived - before, 2);
  assert.deepEqual(out.map((o) => o.stdout), Array.from({ length: 23 }, (_, i) => String(i)));
});
