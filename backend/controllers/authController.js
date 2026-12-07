const { User } = require("../models/User");
const generateToken = require("../utils/generateToken");

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

const formatUserResponse = (user) => ({
  id: user._id.toString(),
  name: user.fullName,
  fullName: user.fullName,
  institutionalId: user.institutionalId,
  email: user.email,
  role: user.role,
  department: user.department,
  accountStatus: user.accountStatus,
  createdAt: user.createdAt,
});

const handleDuplicateOrValidationError = (error, res) => {
  if (error?.code === 11000) {
    const duplicateField = Object.keys(error.keyPattern || {})[0];
    const message =
      duplicateField === "email"
        ? "Email address is already registered."
        : "Institutional ID is already registered.";
    return res.status(409).json({ success: false, message });
  }

  if (error?.name === "ValidationError") {
    const firstError = Object.values(error.errors)[0]?.message;
    return res.status(400).json({
      success: false,
      message: firstError || "Validation failed.",
    });
  }

  return null;
};

/**
 * POST /api/auth/register
 * Public registration for student and faculty accounts only.
 * Admin accounts are blocked from public registration.
 */
const register = async (req, res) => {
  try {
    const rawName = (req.body.fullName || req.body.name || "").trim();
    const rawId = (req.body.institutionalId || "").trim();
    const rawEmail = (req.body.email || "").trim().toLowerCase();
    const password = typeof req.body.password === "string" ? req.body.password : "";
    const rawRole = (req.body.role || "student").toString().trim().toLowerCase();
    const department = (req.body.department || "").trim();

    if (!rawName || !rawId || !rawEmail || !password) {
      return res.status(400).json({
        success: false,
        message: "Full name, institutional ID, email, and password are required.",
      });
    }

    if (!EMAIL_REGEX.test(rawEmail)) {
      return res.status(400).json({
        success: false,
        message: "Please provide a valid institutional email address.",
      });
    }

    if (password.length < 6) {
      return res.status(400).json({
        success: false,
        message: "Password must be at least 6 characters.",
      });
    }

    if (rawRole === "admin") {
      return res.status(403).json({
        success: false,
        message: "Admin accounts cannot be created through public registration.",
      });
    }

    if (!["student", "faculty"].includes(rawRole)) {
      return res.status(400).json({
        success: false,
        message: "Invalid role. Allowed public registration roles are student and faculty.",
      });
    }

    const normalizedId = rawId.toUpperCase();
    const existingById = await User.findOne({ institutionalId: normalizedId });
    if (existingById) {
      return res.status(409).json({
        success: false,
        message: "Institutional ID is already registered.",
      });
    }

    const existingByEmail = await User.findOne({ email: rawEmail });
    if (existingByEmail) {
      return res.status(409).json({
        success: false,
        message: "Email address is already registered.",
      });
    }

    const user = await User.create({
      fullName: rawName,
      institutionalId: normalizedId,
      email: rawEmail,
      password,
      role: rawRole,
      department,
    });

    const token = generateToken(user);

    return res.status(201).json({
      success: true,
      message: "Account registered successfully.",
      token,
      user: formatUserResponse(user),
    });
  } catch (error) {
    const handled = handleDuplicateOrValidationError(error, res);
    if (handled) return handled;

    return res.status(500).json({
      success: false,
      message: "Registration failed. Please try again.",
    });
  }
};

/**
 * POST /api/auth/provision-admin
 * Protected endpoint allowing an existing admin to provision another admin account.
 */
const provisionAdmin = async (req, res) => {
  try {
    const rawName = (req.body.fullName || req.body.name || "").trim();
    const rawId = (req.body.institutionalId || "").trim();
    const rawEmail = (req.body.email || "").trim().toLowerCase();
    const password = typeof req.body.password === "string" ? req.body.password : "";
    const department = (req.body.department || "Administration").trim();

    if (!rawName || !rawId || !rawEmail || !password) {
      return res.status(400).json({
        success: false,
        message: "Full name, institutional ID, email, and password are required.",
      });
    }

    if (!EMAIL_REGEX.test(rawEmail)) {
      return res.status(400).json({
        success: false,
        message: "Please provide a valid institutional email address.",
      });
    }

    if (password.length < 6) {
      return res.status(400).json({
        success: false,
        message: "Password must be at least 6 characters.",
      });
    }

    const normalizedId = rawId.toUpperCase();
    if (await User.findOne({ institutionalId: normalizedId })) {
      return res.status(409).json({
        success: false,
        message: "Institutional ID is already registered.",
      });
    }

    if (await User.findOne({ email: rawEmail })) {
      return res.status(409).json({
        success: false,
        message: "Email address is already registered.",
      });
    }

    const adminUser = await User.create({
      fullName: rawName,
      institutionalId: normalizedId,
      email: rawEmail,
      password,
      role: "admin",
      department,
    });

    return res.status(201).json({
      success: true,
      message: "Admin account provisioned successfully.",
      user: formatUserResponse(adminUser),
    });
  } catch (error) {
    const handled = handleDuplicateOrValidationError(error, res);
    if (handled) return handled;

    return res.status(500).json({
      success: false,
      message: "Admin provisioning failed.",
    });
  }
};

/**
 * POST /api/auth/login
 * Authenticates student, faculty, or admin using institutional ID or email.
 * The assigned role is always loaded from MongoDB, never from request body.
 */
const login = async (req, res) => {
  try {
    const rawIdentifier = (
      req.body.identifier ||
      req.body.email ||
      req.body.institutionalId ||
      ""
    )
      .toString()
      .trim();
    const password = typeof req.body.password === "string" ? req.body.password : "";

    if (!rawIdentifier || !password) {
      return res.status(400).json({
        success: false,
        message: "Institutional ID/email and password are required.",
      });
    }

    const user = await User.findOne({
      $or: [
        { email: rawIdentifier.toLowerCase() },
        { institutionalId: rawIdentifier.toUpperCase() },
      ],
    }).select("+password");

    if (!user) {
      return res.status(401).json({
        success: false,
        message: "Invalid institutional ID/email or password.",
      });
    }

    if (user.accountStatus !== "active") {
      return res.status(403).json({
        success: false,
        message: "Account is inactive. Please contact the campus administrator.",
      });
    }

    const isPasswordValid = await user.comparePassword(password);
    if (!isPasswordValid) {
      return res.status(401).json({
        success: false,
        message: "Invalid institutional ID/email or password.",
      });
    }

    const token = generateToken(user);

    return res.status(200).json({
      success: true,
      message: "Login successful.",
      token,
      user: formatUserResponse(user),
    });
  } catch (error) {
    return res.status(500).json({
      success: false,
      message: "Login failed. Please try again.",
    });
  }
};

/**
 * GET /api/auth/me
 * Returns the authenticated user's profile based on verified JWT.
 */
const getMe = async (req, res) => {
  return res.status(200).json({
    success: true,
    user: formatUserResponse(req.user),
  });
};

module.exports = {
  register,
  provisionAdmin,
  login,
  getMe,
};
