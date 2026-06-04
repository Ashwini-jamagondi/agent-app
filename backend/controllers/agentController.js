/**
 * Agent Controller
 * CRUD operations for managing agents
 */

const Agent = require('../models/Agent');

/**
 * GET /api/agents
 * Returns all agents (without passwords)
 */
const getAgents = async (req, res) => {
  try {
    const agents = await Agent.find().sort({ createdAt: -1 });
    res.status(200).json({ success: true, count: agents.length, agents });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};

/**
 * POST /api/agents
 * Creates a new agent
 */
const createAgent = async (req, res) => {
  try {
    const { name, email, mobile, password } = req.body;

    // Validate required fields
    if (!name || !email || !mobile?.countryCode || !mobile?.number || !password) {
      return res.status(400).json({
        success: false,
        message: 'All fields are required: name, email, mobile (countryCode + number), password',
      });
    }

    // Check for duplicate email
    const existing = await Agent.findOne({ email });
    if (existing) {
      return res.status(409).json({
        success: false,
        message: 'An agent with this email already exists',
      });
    }

    const agent = await Agent.create({ name, email, mobile, password });

    // Remove password from response
    const agentObj = agent.toObject();
    delete agentObj.password;

    res.status(201).json({ success: true, agent: agentObj });
  } catch (err) {
    if (err.name === 'ValidationError') {
      const messages = Object.values(err.errors).map((e) => e.message);
      return res.status(400).json({ success: false, message: messages.join(', ') });
    }
    res.status(500).json({ success: false, message: err.message });
  }
};

/**
 * GET /api/agents/:id
 * Returns a single agent by ID
 */
const getAgent = async (req, res) => {
  try {
    const agent = await Agent.findById(req.params.id);
    if (!agent) {
      return res.status(404).json({ success: false, message: 'Agent not found' });
    }
    res.status(200).json({ success: true, agent });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};

/**
 * PUT /api/agents/:id
 * Updates an agent's details (not password)
 */
const updateAgent = async (req, res) => {
  try {
    const { name, email, mobile, isActive } = req.body;

    // Check duplicate email if being changed
    if (email) {
      const duplicate = await Agent.findOne({ email, _id: { $ne: req.params.id } });
      if (duplicate) {
        return res.status(409).json({ success: false, message: 'Email already in use' });
      }
    }

    const agent = await Agent.findByIdAndUpdate(
      req.params.id,
      { name, email, mobile, isActive },
      { new: true, runValidators: true }
    );

    if (!agent) {
      return res.status(404).json({ success: false, message: 'Agent not found' });
    }

    res.status(200).json({ success: true, agent });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};

/**
 * DELETE /api/agents/:id
 * Deletes an agent
 */
const deleteAgent = async (req, res) => {
  try {
    const agent = await Agent.findByIdAndDelete(req.params.id);
    if (!agent) {
      return res.status(404).json({ success: false, message: 'Agent not found' });
    }
    res.status(200).json({ success: true, message: 'Agent deleted successfully' });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};

module.exports = { getAgents, createAgent, getAgent, updateAgent, deleteAgent };
