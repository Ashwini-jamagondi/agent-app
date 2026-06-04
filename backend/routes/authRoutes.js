const express = require('express');
const router  = express.Router();
const { login, seedAdmin, getMe } = require('../controllers/authController');
const { protect } = require('../middleware/authMiddleware');

router.post('/login',  login);
router.post('/seed',   seedAdmin);   // One-time admin seed endpoint
router.get('/me',      protect, getMe);

module.exports = router;
