import express from "express";
import { getPlans, getMyPlan } from "../controllers/planController.js";
import { protect } from "../middleware/authMiddleware.js";

const router = express.Router();

// Premium is only ever granted after a verified Razorpay payment
// (see paymentController.verifyPayment) — there is deliberately no
// "upgrade for free" endpoint here anymore.
router.get("/", getPlans);
router.get("/me", protect, getMyPlan);

export default router;
