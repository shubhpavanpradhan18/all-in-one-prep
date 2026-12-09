const mongoose = require('mongoose');
const Resource = require('../models/Resource');

async function listResources(req, res) {
  try {
    const { module, companyTier, topic } = req.query;
    const filter = { status: 'approved' };
    if (module) filter.module = module;
    if (companyTier) filter.companyTier = companyTier;
    if (topic) filter.topic = topic;

    const resources = await Resource.find(filter).sort({ createdAt: -1 });
    res.json(resources);
  } catch (err) {
    res.status(500).json({ message: 'Failed to fetch resources', error: err.message });
  }
}

const SUBMITTABLE_FIELDS = ['type', 'module', 'topic', 'companyTier', 'title', 'url', 'source'];

// Only real web links. Blocks "javascript:..." URLs, which would run code
// in a student's browser when they click the link.
function isSafeUrl(url) {
  try {
    const parsed = new URL(url);
    return parsed.protocol === 'https:' || parsed.protocol === 'http:';
  } catch {
    return false;
  }
}

async function submitResource(req, res) {
  try {
    const data = {};
    for (const k of SUBMITTABLE_FIELDS) if (req.body[k] !== undefined) data[k] = req.body[k];
    if (!isSafeUrl(data.url)) {
      return res.status(400).json({ message: 'Link must be a full web address starting with https://' });
    }
    const resource = await Resource.create({
      ...data,
      status: 'pending',
      createdBy: req.user.id,
    });
    res.status(201).json(resource);
  } catch (err) {
    res.status(400).json({ message: 'Failed to submit resource', error: err.message });
  }
}

async function listPending(req, res) {
  try {
    const pending = await Resource.find({ status: 'pending' })
      .populate('createdBy', 'name email')
      .sort({ createdAt: 1 });
    res.json(pending);
  } catch (err) {
    res.status(500).json({ message: 'Failed to fetch pending resources', error: err.message });
  }
}

async function reviewResource(req, res) {
  try {
    const { decision } = req.body;
    if (!['approved', 'rejected'].includes(decision)) {
      return res.status(400).json({ message: "decision must be 'approved' or 'rejected'" });
    }
    if (!mongoose.isValidObjectId(req.params.id)) return res.status(404).json({ message: 'Resource not found' });
    const resource = await Resource.findByIdAndUpdate(
      req.params.id,
      { status: decision },
      { new: true }
    );
    if (!resource) {
      return res.status(404).json({ message: 'Resource not found' });
    }
    res.json(resource);
  } catch (err) {
    res.status(500).json({ message: 'Failed to review resource', error: err.message });
  }
}

module.exports = { listResources, submitResource, listPending, reviewResource, isSafeUrl };
