// models/Billing.js
import mongoose from "mongoose";

const billingSchema = new mongoose.Schema(
  {
    account: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
    },

    orderRef: String,
    paymentRef: String,

    amount: Number,
    planType: String,

    // How this payment was made. Razorpay is verified automatically
    // (see verifyPayment); qr/bank are manual-proof methods an admin has
    // to review (see controlAdminBilling.js's approveBilling/rejectBilling).
    method: {
      type: String,
      enum: ["razorpay", "qr", "bank"],
      default: "razorpay",
    },

    status: {
      type: String,
      enum: ["created", "pending_review", "success", "failed", "rejected", "refunded"],
      default: "created",
    },

    // Only set for qr/bank submissions awaiting manual review.
    proofReference: String,
    proofImage: String,
    reviewedBy: { type: mongoose.Schema.Types.ObjectId, ref: "User" },
    reviewedAt: Date,
    rejectionReason: String,

    // Assigned once status becomes "success", whichever way that happened —
    // what the downloadable invoice is numbered with.
    invoiceNumber: String,
  },
  { timestamps: true },
);

export default mongoose.model("Billing", billingSchema);
