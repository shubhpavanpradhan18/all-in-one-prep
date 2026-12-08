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

async function submitResource(req, res) {
  try {
    const resource = await Resource.create({
      ...req.body,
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
    const pending = await Resource.find({ status: 'pending' }).sort({ createdAt: 1 });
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

module.exports = { listResources, submitResource, listPending, reviewResource };
