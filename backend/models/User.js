const mongoose = require("mongoose");
const bcrypt = require("bcryptjs");

const ALLOWED_ROLES = ["student", "faculty", "admin"];
const ACCOUNT_STATUSES = ["active", "inactive"];

const userSchema = new mongoose.Schema(
  {
    fullName: {
      type: String,
      required: [true, "Full name is required."],
      trim: true,
      minlength: [2, "Full name must be at least 2 characters."],
      maxlength: [100, "Full name cannot exceed 100 characters."],
    },
    institutionalId: {
      type: String,
      required: [true, "Institutional ID is required."],
      unique: true,
      trim: true,
      uppercase: true,
      minlength: [2, "Institutional ID must be at least 2 characters."],
      maxlength: [40, "Institutional ID cannot exceed 40 characters."],
    },
    email: {
      type: String,
      required: [true, "Institutional email is required."],
      unique: true,
      trim: true,
      lowercase: true,
      match: [
        /^[^\s@]+@[^\s@]+\.[^\s@]+$/,
        "Please provide a valid institutional email address.",
      ],
    },
    password: {
      type: String,
      required: [true, "Password is required."],
      minlength: [6, "Password must be at least 6 characters."],
      select: false,
    },
    role: {
      type: String,
      required: true,
      enum: {
        values: ALLOWED_ROLES,
        message: "Role must be student, faculty, or admin.",
      },
      default: "student",
    },
    department: {
      type: String,
      trim: true,
      maxlength: [100, "Department cannot exceed 100 characters."],
      default: "",
    },
    accountStatus: {
      type: String,
      enum: {
        values: ACCOUNT_STATUSES,
        message: "Account status must be active or inactive.",
      },
      default: "active",
    },
  },
  {
    timestamps: true,
    toJSON: {
      transform(_doc, ret) {
        delete ret.password;
        delete ret.__v;
        return ret;
      },
    },
  }
);

userSchema.pre("save", async function () {
  if (!this.isModified("password")) {
    return;
  }

  const salt = await bcrypt.genSalt(12);
  this.password = await bcrypt.hash(this.password, salt);
});

userSchema.methods.comparePassword = async function (candidatePassword) {
  return bcrypt.compare(candidatePassword, this.password);
};

const User = mongoose.model("User", userSchema);

module.exports = {
  User,
  ALLOWED_ROLES,
  ACCOUNT_STATUSES,
};
