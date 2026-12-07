const path = require("path");
require("dotenv").config({ path: path.join(__dirname, "..", ".env") });

const mongoose = require("mongoose");
const connectDB = require("../config/db");
const { User } = require("../models/User");

/**
 * CLI utility to securely provision an initial admin account without exposing
 * a public admin registration endpoint or hardcoding credentials.
 *
 * Usage:
 *   node backend/scripts/provisionAdmin.js --name "Name" --id "ADM001" --email "admin@campus.edu" --password "StrongPassword"
 */
const getArg = (flag) => {
  const index = process.argv.indexOf(flag);
  return index !== -1 && process.argv[index + 1] ? process.argv[index + 1].trim() : "";
};

const run = async () => {
  const fullName = getArg("--name");
  const institutionalId = getArg("--id");
  const email = getArg("--email");
  const password = getArg("--password");
  const department = getArg("--department") || "Administration";

  if (!fullName || !institutionalId || !email || !password) {
    console.error(
      "Usage: node backend/scripts/provisionAdmin.js --name \"...\" --id \"...\" --email \"...\" --password \"...\""
    );
    process.exit(1);
  }

  await connectDB();

  try {
    const existing = await User.findOne({
      $or: [
        { institutionalId: institutionalId.toUpperCase() },
        { email: email.toLowerCase() },
      ],
    });

    if (existing) {
      console.error("An account with that institutional ID or email already exists.");
      process.exitCode = 1;
      return;
    }

    const admin = await User.create({
      fullName,
      institutionalId: institutionalId.toUpperCase(),
      email: email.toLowerCase(),
      password,
      role: "admin",
      department,
    });

    console.log(`Admin provisioned successfully: ${admin.institutionalId} (${admin.role})`);
  } finally {
    await mongoose.disconnect();
  }
};

run().catch((err) => {
  console.error("Failed to provision admin:", err.message);
  process.exit(1);
});
