/**
 * Reusable role-based authorization middleware
 * @param  {...string} roles - Permitted roles (e.g., 'ADMIN', 'SELLER', 'BUYER')
 */
const authorizeRoles = (...roles) => {
  return (req, res, next) => {
    if (!req.user) {
      return res.status(401).json({
        success: false,
        message: 'Authentication required',
      });
    }

    if (!roles.includes(req.user.role)) {
      return res.status(403).json({
        success: false,
        message: 'Access denied',
      });
    }

    next();
  };
};

module.exports = { authorizeRoles };
