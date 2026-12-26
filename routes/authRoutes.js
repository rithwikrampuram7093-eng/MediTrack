const express = require('express');
const router = express.Router();
const {
  registerUser,
  loginUser,
  getCurrentUser,
  updateCurrentUser,
  changePassword,
} = require('../controllers/authController');
const { authenticateUser } = require('../middleware/authMiddleware');
const { authRateLimiter } = require('../middleware/rateLimitMiddleware');

// POST /api/auth/register - Register a new patient
router.post('/register', authRateLimiter, registerUser);

// POST /api/auth/login - Login an existing user
router.post('/login', authRateLimiter, loginUser);

router.get('/me', authenticateUser, getCurrentUser);
router.patch('/me', authenticateUser, updateCurrentUser);
router.patch('/password', authenticateUser, changePassword);

module.exports = router;
