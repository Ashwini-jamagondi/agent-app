/**
 * List Controller
 * Handles CSV/Excel upload, parsing, validation, and equal distribution among agents
 */

const xlsx     = require('xlsx');
const fs       = require('fs');
const path     = require('path');
const Agent    = require('../models/Agent');
const TaskList = require('../models/TaskList');

/**
 * Parses uploaded file (CSV / XLS / XLSX) into an array of row objects.
 * Returns { items, error }
 */
const parseFile = (filePath) => {
  try {
    const workbook  = xlsx.readFile(filePath);
    const sheetName = workbook.SheetNames[0];
    const sheet     = workbook.Sheets[sheetName];
    const rows      = xlsx.utils.sheet_to_json(sheet, { defval: '' });
    return { items: rows, error: null };
  } catch (err) {
    return { items: [], error: `File parse error: ${err.message}` };
  }
};

/**
 * Normalises a raw row to { firstName, phone, notes }.
 * Case-insensitive key matching for flexibility.
 */
const normaliseRow = (row) => {
  const lower = {};
  Object.keys(row).forEach((k) => (lower[k.toLowerCase().trim()] = row[k]));

  return {
    firstName: String(lower['firstname'] || lower['first_name'] || lower['name'] || '').trim(),
    phone:     String(lower['phone'] || lower['phonenumber'] || lower['mobile'] || '').trim(),
    notes:     String(lower['notes']  || lower['note']  || lower['comment'] || '').trim(),
  };
};

/**
 * Distributes an array of items equally among agents.
 * Remaining items (total % agentCount) are given one each to the first N agents.
 *
 * @param {Array}  items  - All task items
 * @param {Array}  agents - Agent documents
 * @returns {Array} [{ agent, items }]
 */
const distributeItems = (items, agents) => {
  const n      = agents.length;
  const base   = Math.floor(items.length / n);  // Items guaranteed per agent
  const extra  = items.length % n;              // Remaining items

  return agents.map((agent, idx) => {
    const start = idx * base + Math.min(idx, extra);
    const end   = start + base + (idx < extra ? 1 : 0);
    return { agent: agent._id, items: items.slice(start, end) };
  });
};

/**
 * POST /api/lists/upload
 * Uploads and processes a CSV/Excel file, distributes tasks among all active agents
 */
const uploadList = async (req, res) => {
  // Ensure a file was attached
  if (!req.file) {
    return res.status(400).json({ success: false, message: 'Please upload a CSV or Excel file' });
  }

  try {
    // ── 1. Parse the uploaded file ────────────────────────────────────────────
    const { items: rawRows, error: parseError } = parseFile(req.file.path);

    if (parseError) {
      fs.unlinkSync(req.file.path); // Clean up
      return res.status(422).json({ success: false, message: parseError });
    }

    if (rawRows.length === 0) {
      fs.unlinkSync(req.file.path);
      return res.status(422).json({ success: false, message: 'The file is empty' });
    }

    // ── 2. Normalise and validate rows ────────────────────────────────────────
    const items = rawRows.map(normaliseRow);

    // Check that required columns exist (at least in the first row)
    const sample = items[0];
    if (!sample.firstName && !sample.phone) {
      fs.unlinkSync(req.file.path);
      return res.status(422).json({
        success: false,
        message: 'CSV must contain "FirstName" and "Phone" columns',
      });
    }

    // Filter out completely empty rows
    const validItems = items.filter((r) => r.firstName || r.phone);
    if (validItems.length === 0) {
      fs.unlinkSync(req.file.path);
      return res.status(422).json({ success: false, message: 'No valid data rows found' });
    }

    // ── 3. Fetch active agents ────────────────────────────────────────────────
    const agents = await Agent.find({ isActive: true });
    if (agents.length === 0) {
      fs.unlinkSync(req.file.path);
      return res.status(400).json({
        success: false,
        message: 'No active agents found. Please add agents before uploading.',
      });
    }

    // ── 4. Distribute items ───────────────────────────────────────────────────
    const distribution = distributeItems(validItems, agents);

    // ── 5. Save to database ───────────────────────────────────────────────────
    const taskList = await TaskList.create({
      fileName:   req.file.originalname,
      totalItems: validItems.length,
      uploadedBy: req.user._id,
      distribution,
    });

    // ── 6. Populate agent info for response ───────────────────────────────────
    const populated = await TaskList.findById(taskList._id)
      .populate('distribution.agent', 'name email')
      .populate('uploadedBy', 'name email');

    // Clean up uploaded file after processing
    fs.unlinkSync(req.file.path);

    res.status(201).json({
      success: true,
      message: `${validItems.length} items distributed among ${agents.length} agents`,
      taskList: populated,
    });
  } catch (err) {
    // Clean up on unexpected error
    if (req.file?.path && fs.existsSync(req.file.path)) {
      fs.unlinkSync(req.file.path);
    }
    console.error('Upload error:', err);
    res.status(500).json({ success: false, message: err.message });
  }
};

/**
 * GET /api/lists
 * Returns all task lists with distribution info
 */
const getLists = async (req, res) => {
  try {
    const lists = await TaskList.find()
      .populate('distribution.agent', 'name email mobile')
      .populate('uploadedBy', 'name email')
      .sort({ createdAt: -1 });

    res.status(200).json({ success: true, count: lists.length, lists });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};

/**
 * GET /api/lists/:id
 * Returns a single task list
 */
const getList = async (req, res) => {
  try {
    const list = await TaskList.findById(req.params.id)
      .populate('distribution.agent', 'name email mobile')
      .populate('uploadedBy', 'name email');

    if (!list) {
      return res.status(404).json({ success: false, message: 'List not found' });
    }

    res.status(200).json({ success: true, list });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};

/**
 * DELETE /api/lists/:id
 * Deletes a task list
 */
const deleteList = async (req, res) => {
  try {
    const list = await TaskList.findByIdAndDelete(req.params.id);
    if (!list) {
      return res.status(404).json({ success: false, message: 'List not found' });
    }
    res.status(200).json({ success: true, message: 'List deleted successfully' });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};

module.exports = { uploadList, getLists, getList, deleteList };
