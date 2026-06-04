/**
 * Auth Controller
 * Handles admin login and JWT issuance
 */

const jwt  = require('jsonwebtoken');
const User = require('../models/User');

// ─── Helper: sign JWT ─────────────────────────────────────────────────────────
const signToken = (id) =>
  jwt.sign({ id }, process.env.JWT_SECRET, {
    expiresIn: process.env.JWT_EXPIRE || '7d',
  });

/**
 * POST /api/auth/login
 * Authenticates admin and returns JWT
 */
const login = async (req, res) => {
  try {
    const { email, password } = req.body;

    // Validate input presence
    if (!email || !password) {
      return res.status(400).json({
        success: false,
        message: 'Please provide email and password',
      });
    }

    // Find user and include password field (select: false by default)
    const user = await User.findOne({ email }).select('+password');
    if (!user) {
      return res.status(401).json({
        success: false,
        message: 'Invalid email or password',
      });
    }

    // Verify password
    const isMatch = await user.comparePassword(password);
    if (!isMatch) {
      return res.status(401).json({
        success: false,
        message: 'Invalid email or password',
      });
    }

    const token = signToken(user._id);

    res.status(200).json({
      success: true,
      token,
      user: {
        id:    user._id,
        name:  user.name,
        email: user.email,
        role:  user.role,
      },
    });
  } catch (err) {
    console.error('Login error:', err);
    res.status(500).json({ success: false, message: 'Server error during login' });
  }
};

/**
 * POST /api/auth/seed
 * Creates the default admin account (run once during setup)
 */
const seedAdmin = async (req, res) => {
  try {
    const exists = await User.findOne({ email: 'admin@example.com' });
    if (exists) {
      return res.status(200).json({ success: true, message: 'Admin already exists' });
    }

    await User.create({
      name:     'Super Admin',
      email:    'admin@example.com',
      password: 'admin123',
      role:     'admin',
    });

    res.status(201).json({
      success: true,
      message: 'Admin created: admin@example.com / admin123',
    });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};

/**
 * GET /api/auth/me
 * Returns the currently authenticated user
 */
const getMe = async (req, res) => {
  res.status(200).json({ success: true, user: req.user });
};

module.exports = { login, seedAdmin, getMe };
