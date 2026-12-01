const jwt = require('jsonwebtoken');
const User = require('../models/User');

const getJwtSecret = () => process.env.JWT_SECRET || 'auction_trust_super_secret_jwt_key_2026_phase2';

/**
 * Protect routes by verifying JWT and user account status
 */
const protect = async (req, res, next) => {
  let token;

  if (
    req.headers.authorization &&
    req.headers.authorization.startsWith('Bearer')
  ) {
    try {
      token = req.headers.authorization.split(' ')[1];

      if (!token) {
        return res.status(401).json({
          success: false,
          message: 'Authentication required',
        });
      }

      // Verify JWT token
      const decoded = jwt.verify(
        token,
        getJwtSecret()
      );

      // Find user and exclude password
      const user = await User.findById(decoded.userId).select('-password');

      if (!user) {
        return res.status(401).json({
          success: false,
          message: 'User no longer exists',
        });
      }

      // Check blocked account
      if (user.isBlocked) {
        return res.status(403).json({
          success: false,
          message: 'Your account has been blocked',
        });
      }

      // Attach user to request
      req.user = user;

      next();
    } catch (error) {
      console.error('Auth middleware error:', error.message);

      return res.status(401).json({
        success: false,
        message: 'Invalid or expired token',
      });
    }
  } else {
    return res.status(401).json({
      success: false,
      message: 'Authentication required',
    });
  }
};

/**
 * Optional authentication
 *
 * If a valid token is available:
 *   req.user = user
 *
 * If no token or invalid token:
 *   Continue as guest
 */
const optionalAuth = async (req, res, next) => {
  let token;

  if (
    req.headers.authorization &&
    req.headers.authorization.startsWith('Bearer')
  ) {
    try {
      token = req.headers.authorization.split(' ')[1];

      if (token) {
        const decoded = jwt.verify(
          token,
          getJwtSecret()
        );

        const user = await User.findById(
          decoded.userId
        ).select('-password');

        if (user && !user.isBlocked) {
          req.user = user;
        }
      }
    } catch (error) {
      // Invalid token is ignored for optional authentication
      req.user = null;
    }
  }

  next();
};

module.exports = {
  protect,
  optionalAuth,
};