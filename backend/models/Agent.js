/**
 * Agent Model
 * Represents agents who receive distributed task lists
 */

const mongoose = require('mongoose');
const bcrypt   = require('bcryptjs');

const agentSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: [true, 'Agent name is required'],
      trim: true,
    },
    email: {
      type: String,
      required: [true, 'Email is required'],
      unique: true,
      lowercase: true,
      trim: true,
      match: [/^\S+@\S+\.\S+$/, 'Please enter a valid email'],
    },
    mobile: {
      countryCode: {
        type: String,
        required: [true, 'Country code is required'],
        trim: true,
      },
      number: {
        type: String,
        required: [true, 'Mobile number is required'],
        trim: true,
        match: [/^\d{7,15}$/, 'Please enter a valid mobile number'],
      },
    },
    password: {
      type: String,
      required: [true, 'Password is required'],
      minlength: [6, 'Password must be at least 6 characters'],
      select: false,
    },
    isActive: {
      type: Boolean,
      default: true,
    },
  },
  { timestamps: true }
);

// ─── Hash password before saving ─────────────────────────────────────────────
agentSchema.pre('save', async function (next) {
  if (!this.isModified('password')) return next();
  this.password = await bcrypt.hash(this.password, 12);
  next();
});

module.exports = mongoose.model('Agent', agentSchema);
