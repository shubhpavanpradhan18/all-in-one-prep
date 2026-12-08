const User = require('../models/User');
const { chat } = require('../utils/llm');
const { getProgress, getWeakTopics } = require('../utils/progress');
const { buildPrepSystemPrompt, sanitizeHistory } = require('../utils/prepPrompt');

// POST /api/prep/chat
// Body: { messages: [{ role: 'user'|'assistant', content }], context: { page, inTimedTest } }
// Chats are not stored on the server. The frontend keeps the conversation
// in memory and sends the recent messages with each request.
async function prepChat(req, res) {
  try {
    const history = sanitizeHistory(req.body.messages);
    if (history.length === 0 || history[history.length - 1].role !== 'user') {
      return res.status(400).json({ message: 'Send at least one user message, ending with the user' });
    }

    const context = req.body.context || {};

    // No help during a timed test. Right now the frontend sets this flag.
    // When mock tests are built, check for an active test attempt on the
    // server instead, so the flag can't be faked.
    if (context.inTimedTest) {
      return res.json({
        reply: "I can't help during a timed test. That keeps it a fair practice run. Good luck, and I'll be here when you finish!",
      });
    }

    const [user, progress, weakTopics] = await Promise.all([
      User.findById(req.user.id).select('name'),
      getProgress(req.user.id),
      getWeakTopics(req.user.id),
    ]);

    const systemPrompt = buildPrepSystemPrompt({
      userName: user?.name,
      progress,
      weakTopics,
      currentPage: context.page,
    });

    const reply = await chat([{ role: 'system', content: systemPrompt }, ...history]);
    res.json({ reply });
  } catch (err) {
    res.status(err.status || 500).json({ message: 'Prep could not reply right now', error: err.message });
  }
}

module.exports = { prepChat };
