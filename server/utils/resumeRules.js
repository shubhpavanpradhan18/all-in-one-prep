// Rule-based resume checks. No AI involved, so they're free, instant,
// always available (even if the AI provider is down or not configured),
// and easy to test. The AI feedback layers on top of these.

const SECTION_PATTERNS = {
  education: /\b(education|academic|qualification)/i,
  skills: /\b(skills|technical skills|technologies|tech stack)/i,
  projects: /\bprojects?\b/i,
  experience: /\b(experience|internship|work history|employment)/i,
};

function checkResumeText(text) {
  const words = text.split(/\s+/).filter(Boolean);
  const wordCount = words.length;

  const checks = [
    {
      id: 'email',
      label: 'Email address',
      passed: /[\w.+-]+@[\w-]+\.[\w.]+/.test(text),
      tip: 'Add a professional email address at the top.',
    },
    {
      id: 'phone',
      label: 'Phone number',
      // Indian mobile (optional +91 / 0 prefix) or a generic 10+ digit number
      passed: /(\+91[\s-]?)?[6-9]\d{4}[\s-]?\d{5}\b/.test(text) || /\+?\d[\d\s-]{9,}\d/.test(text),
      tip: 'Add a phone number recruiters can reach you on.',
    },
    {
      id: 'linkedin',
      label: 'LinkedIn profile',
      passed: /linkedin\.com\/in\//i.test(text),
      tip: 'Add your LinkedIn URL. Most recruiters check it.',
    },
    {
      id: 'github',
      label: 'GitHub or portfolio link',
      passed: /github\.com\/|gitlab\.com\/|portfolio|\.dev\b|\.me\b/i.test(text),
      tip: 'For technical roles, link your GitHub or portfolio so they can see real code.',
    },
    ...Object.entries(SECTION_PATTERNS).map(([section, pattern]) => ({
      id: `section_${section}`,
      label: `${section[0].toUpperCase()}${section.slice(1)} section`,
      passed: pattern.test(text),
      tip: `Add a clearly titled "${section[0].toUpperCase()}${section.slice(1)}" section.`,
    })),
    {
      id: 'metrics',
      label: 'Quantified results (numbers, %)',
      // At least 3 numbers that look like results: percentages, "x users", "3x", etc.
      passed: (text.match(/\d+(\.\d+)?\s*(%|x\b|\+|users|students|records|ms|seconds|accuracy)/gi) || []).length >= 3,
      tip: 'Use numbers to show impact, e.g. "improved accuracy to 92%" or "used by 200+ students".',
    },
    {
      id: 'length',
      label: 'Length suits a fresher (about 1 page)',
      passed: wordCount >= 250 && wordCount <= 800,
      tip: wordCount < 250
        ? 'This looks thin. Add project details, skills and achievements.'
        : 'This is long for a fresher. Aim for one page and cut older or weaker items.',
    },
  ];

  const passedCount = checks.filter((c) => c.passed).length;
  return {
    wordCount,
    checks,
    ruleScore: Math.round((passedCount / checks.length) * 100),
  };
}

module.exports = { checkResumeText };
