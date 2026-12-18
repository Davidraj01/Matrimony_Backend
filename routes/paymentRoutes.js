import express from "express";
import {
  createOrder,
  verifyPayment,
  getPaymentMethods,
  submitManualPayment,
} from "../controllers/paymentController.js";
import { protect } from "../middleware/authMiddleware.js";
import upload from "../middleware/uploadMiddleware.js";

const router = express.Router();

router.get("/methods", protect, getPaymentMethods);
router.post("/create-order", protect, createOrder);
router.post("/verify", protect, verifyPayment);
router.post("/manual", protect, upload.single("proofImage"), submitManualPayment);

export default router;
