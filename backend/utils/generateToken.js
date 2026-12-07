const jwt = require("jsonwebtoken");

/**
 * Generates a signed JWT for an authenticated user.
 * @param {object} user - Mongoose user document
 * @returns {string} Signed JWT token
 */
const generateToken = (user) => {
  const jwtSecret = process.env.JWT_SECRET?.trim();
  if (!jwtSecret) {
    throw new Error("JWT_SECRET is not configured in backend/.env");
  }

  return jwt.sign(
    {
      id: user._id.toString(),
      role: user.role,
    },
    jwtSecret,
    {
      expiresIn: process.env.JWT_EXPIRES_IN || "7d",
    }
  );
};

module.exports = generateToken;
