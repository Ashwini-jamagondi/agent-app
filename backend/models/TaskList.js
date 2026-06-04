/**
 * TaskList Model
 * Stores CSV upload metadata and the items distributed to each agent
 */

const mongoose = require('mongoose');

// Sub-schema for individual task items parsed from CSV
const taskItemSchema = new mongoose.Schema(
  {
    firstName: { type: String, required: true, trim: true },
    phone:     { type: String, required: true, trim: true },
    notes:     { type: String, default: '', trim: true },
  },
  { _id: false }
);

// Sub-schema for per-agent distribution
const agentDistributionSchema = new mongoose.Schema(
  {
    agent: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Agent',
      required: true,
    },
    items: [taskItemSchema],
  },
  { _id: false }
);

const taskListSchema = new mongoose.Schema(
  {
    fileName:      { type: String, required: true },
    totalItems:    { type: Number, required: true },
    uploadedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    distribution: [agentDistributionSchema],
  },
  { timestamps: true }
);

module.exports = mongoose.model('TaskList', taskListSchema);
