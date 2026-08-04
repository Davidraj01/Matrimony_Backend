import mongoose from "mongoose";

const userSchema = new mongoose.Schema(
  {
    userUniqueId: {
      type: String,
      unique: true,
    },
    name: {
      type: String,
      required: true,
    },
    email: {
      type: String,
      required: true,
      unique: true,
    },
    password: {
      type: String,
      required: true,
    },

    role: {
      type: String,
      enum: ["user", "admin"],
      default: "user",
    },

    // ✅ PLAN TYPE
    subscription: {
      type: String,
      enum: ["free", "premium"],
      default: "free",
    },

    // ✅ PAYMENT STATUS
    isPremium: {
      type: Boolean,
      default: false,
    },

    // ✅ EXPIRY DATE
    premiumExpires: {
      type: Date,
      default: null,
    },

    // ✅ OPTIONAL (for analytics)
    viewsCount: {
      type: Number,
      default: 0,
    },
    phone: {
      type: String,
      required: true,
      unique: true,
    },
    otp: String,
    otpExpires: Date,
    lastOtpSent: Date,
    // Failed /otp/verify attempts against the current OTP — resets on a
    // new OTP send or a successful verify. Blocks brute-forcing the
    // 6-digit code within its 5-minute expiry window.
    otpAttempts: {
      type: Number,
      default: 0,
    },
    isPhoneVerified: {
      type: Boolean,
      default: false,
    },
    isBlocked: {
      type: Boolean,
      default: false,
    },
    blockReason: {
      type: String,
      default: "",
    },
    // Bumped by admin "force logout" — tokens signed with an older
    // value are rejected even though the JWT signature is still valid.
    tokenVersion: {
      type: Number,
      default: 0,
    },
    shortlistedProfiles: [
      {
        type: mongoose.Schema.Types.ObjectId,
        ref: "User",
      },
    ],
    // Tracks which profiles have already used up a view credit, so the
    // same profile isn't deducted twice.
    viewedProfiles: [
      {
        type: mongoose.Schema.Types.ObjectId,
        ref: "User",
      },
    ],
    // Short-lived, single-use token proving OTP verification for a
    // password reset — see verifyOTP / resetPassword.
    resetToken: {
      type: String,
      default: null,
    },
    resetTokenExpires: {
      type: Date,
      default: null,
    },
  },
  { timestamps: true },
);

export default mongoose.model("User", userSchema);
