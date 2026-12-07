const express = require("express");
const {
  register,
  provisionAdmin,
  login,
  getMe,
} = require("../controllers/authController");
const { protect, authorizeRoles } = require("../middleware/authMiddleware");

const router = express.Router();

// Public authentication endpoints
router.post("/register", register);
router.post("/login", login);

// Authenticated user profile
router.get("/me", protect, getMe);

// Protected admin provisioning endpoint (requires existing admin JWT)
router.post("/provision-admin", protect, authorizeRoles("admin"), provisionAdmin);

module.exports = router;
