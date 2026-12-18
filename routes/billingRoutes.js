import express from "express";
import { fetchMyBillings, downloadInvoice } from "../controllers/billingController.js";
import { protect } from "../middleware/authMiddleware.js";

const router = express.Router();

router.get("/mine", protect, fetchMyBillings);
router.get("/:id/invoice", protect, downloadInvoice);

export default router;
