const jwt = require('jsonwebtoken');
const User = require('../models/User');

// Verify JWT from the Authorization header and attach the logged-in user to req.user
const authenticateUser = async (req, res, next) => {
  try {
    const authHeader = req.headers.authorization;

    // 1. Check that the Authorization header exists and uses "Bearer <token>" format
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      return res.status(401).json({
        message: 'Authentication required. Please provide a valid token.',
      });
    }

    const token = authHeader.split(' ')[1];

    if (!token) {
      return res.status(401).json({
        message: 'Authentication required. Token is missing.',
      });
    }

    // 2. Ensure the JWT secret is configured on the server
    if (!process.env.JWT_SECRET) {
      console.error('Auth middleware error: JWT_SECRET is not configured.');
      return res.status(500).json({
        message: 'Server authentication configuration error.',
      });
    }

    // 3. Verify the token signature and expiration
    const decoded = jwt.verify(token, process.env.JWT_SECRET);

    if (!decoded || !decoded.id) {
      return res.status(401).json({
        message: 'Invalid token.',
      });
    }

    // 4. Find the user in MongoDB and explicitly exclude the password field
    const user = await User.findById(decoded.id).select('-password');

    if (!user) {
      return res.status(401).json({
        message: 'User no longer exists.',
      });
    }

    // 5. Attach the safe user document to the request for later middleware/controllers
    req.user = user;
    next();
  } catch (error) {
    if (error.name === 'TokenExpiredError') {
      return res.status(401).json({
        message: 'Token has expired. Please log in again.',
      });
    }

    if (
      error.name === 'JsonWebTokenError' ||
      error.name === 'NotBeforeError' ||
      error.name === 'CastError'
    ) {
      return res.status(401).json({
        message: 'Invalid token.',
      });
    }

    console.error('Auth middleware error:', error.message);
    return res.status(500).json({
      message: 'Authentication check failed.',
    });
  }
};

// Restrict a route to specific roles (e.g., authorizeRoles('doctor', 'admin'))
const authorizeRoles = (...roles) => {
  return (req, res, next) => {
    if (!req.user) {
      return res.status(401).json({
        message: 'Authentication required.',
      });
    }

    if (!roles.includes(req.user.role)) {
      return res.status(403).json({
        message: 'Access denied. You do not have permission for this action.',
      });
    }

    next();
  };
};

module.exports = { authenticateUser, authorizeRoles };
