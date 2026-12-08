// One small wrapper for every AI call in the app (Prep bot + resume checker).
//
// It speaks the "OpenAI-compatible chat completions" format, which most
// providers support (Groq, Google Gemini's OpenAI endpoint, OpenRouter,
// OpenAI itself, and others). Switching provider = changing three values
// in .env, no code changes:
//   LLM_BASE_URL  e.g. https://api.groq.com/openai/v1
//   LLM_API_KEY   your key for that provider
//   LLM_MODEL     a model name that provider offers
//
// The API key only ever lives on the server. The browser never sees it.

async function chat(messages, { json = false, maxTokens = 800 } = {}) {
  const baseUrl = process.env.LLM_BASE_URL;
  const apiKey = process.env.LLM_API_KEY;
  const model = process.env.LLM_MODEL;

  if (!baseUrl || !apiKey || !model) {
    const err = new Error('AI is not configured on the server (set LLM_BASE_URL, LLM_API_KEY, LLM_MODEL)');
    err.status = 503;
    throw err;
  }

  const body = { model, messages, max_tokens: maxTokens, temperature: 0.4 };
  if (json) body.response_format = { type: 'json_object' };

  const res = await fetch(`${baseUrl.replace(/\/$/, '')}/chat/completions`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${apiKey}`,
    },
    body: JSON.stringify(body),
  });

  if (!res.ok) {
    const text = await res.text();
    const err = new Error(`AI provider error (${res.status}): ${text.slice(0, 200)}`);
    err.status = 502;
    throw err;
  }

  const data = await res.json();
  const content = data.choices?.[0]?.message?.content;
  if (!content) {
    const err = new Error('AI provider returned an empty reply');
    err.status = 502;
    throw err;
  }
  return content;
}

// Models sometimes wrap JSON in ```json fences even when asked not to.
// Strip those and parse; throw a clear error if it still isn't JSON.
function parseJsonReply(text) {
  const cleaned = text.trim().replace(/^```(?:json)?\s*/i, '').replace(/```$/, '').trim();
  try {
    return JSON.parse(cleaned);
  } catch {
    const err = new Error('AI reply was not valid JSON');
    err.status = 502;
    throw err;
  }
}

module.exports = { chat, parseJsonReply };
