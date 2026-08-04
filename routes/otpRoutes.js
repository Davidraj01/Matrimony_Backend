import express from "express";
import { sendOTP, verifyOTP } from "../controllers/otpController.js";

const router = express.Router();

// Intentionally unauthenticated: these run during registration
// verification and forgot-password, before the user has a session token.
// Protected by phone-scoped rate limiting + attempt limiting instead (see
// otpController) and reset-password requires the resetToken these issue.
router.post("/send", sendOTP);
router.post("/verify", verifyOTP);

export default router;
