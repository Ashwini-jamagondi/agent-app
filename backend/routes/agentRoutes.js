const express = require('express');
const router  = express.Router();
const { protect } = require('../middleware/authMiddleware');
const {
  getAgents, createAgent, getAgent, updateAgent, deleteAgent,
} = require('../controllers/agentController');

// All agent routes require authentication
router.use(protect);

router.route('/').get(getAgents).post(createAgent);
router.route('/:id').get(getAgent).put(updateAgent).delete(deleteAgent);

module.exports = router;
