// Checks settings at start-up, so a missing secret fails loudly at deploy
// time instead of as a confusing error on the first login.

const MIN_SECRET = 32;

function checkEnv(env = process.env) {
  const problems = [];
  const warnings = [];
  const prod = env.NODE_ENV === 'production';
  if (!env.MONGO_URI) problems.push('MONGO_URI is not set (your MongoDB Atlas connection string).');
  if (!env.JWT_SECRET) problems.push('JWT_SECRET is not set.');
  else if (prod && env.JWT_SECRET.length < MIN_SECRET) problems.push(`JWT_SECRET must be at least ${MIN_SECRET} characters in production.`);
  if (prod && !env.CLIENT_ORIGIN) problems.push('CLIENT_ORIGIN is not set (your Vercel site address, e.g. https://all-in-one-prep.vercel.app).');
  if (!(env.LLM_BASE_URL && env.LLM_API_KEY && env.LLM_MODEL)) warnings.push('AI is off: Prep, resume feedback, mock interviews and communication practice need LLM_BASE_URL, LLM_API_KEY and LLM_MODEL.');
  if (!env.JUDGE0_URL) warnings.push('The code runner is off: set JUDGE0_URL (and JUDGE0_KEY) to run and submit code.');
  return { problems, warnings };
}

// Allowed browser origins for CORS. Unset means "allow any" (development only).
function allowedOrigins(env = process.env) {
  return String(env.CLIENT_ORIGIN || '').split(',').map((s) => s.trim().replace(/\/$/, '')).filter(Boolean);
}

module.exports = { checkEnv, allowedOrigins, MIN_SECRET };
