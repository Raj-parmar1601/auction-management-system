const jwt = require('jsonwebtoken');

/**
 * Generate a signed JWT token for authenticated users
 * @param {string} userId - The MongoDB User Object ID
 * @param {string} role - The user's role (ADMIN, SELLER, BUYER)
 * @returns {string} - Signed JWT
 */
const generateToken = (userId, role) => {
  const secret = process.env.JWT_SECRET || 'auction_trust_super_secret_jwt_key_2026_phase2';
  return jwt.sign(
    { userId, role },
    secret,
    {
      expiresIn: '7d',
    }
  );
};

module.exports = generateToken;
