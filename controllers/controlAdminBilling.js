// controllers/controlAdminBilling.js
import Razorpay from "razorpay";
import Billing from "../models/Billing.js";
import Setting from "../models/Setting.js";
import { grantPremium, invoiceNumberFor } from "./paymentController.js";
import { sendPushToUsers } from "../utils/webPush.js";

// BILLING LIST (filters + pagination + revenue total for the filtered set)
export const fetchBilling = async (req, res) => {
  try {
    const {
      status = "",
      plan = "",
      from = "",
      to = "",
      page = 1,
      limit = 20,
    } = req.query;

    const query = {};
    if (status) query.status = status;
    if (plan) query.planType = plan;
    if (from || to) {
      query.createdAt = {};
      if (from) query.createdAt.$gte = new Date(from);
      if (to) query.createdAt.$lte = new Date(to);
    }

    const pageNum = Math.max(1, Number(page));
    const limitNum = Math.max(1, Number(limit));

    const [list, total, revenueAgg] = await Promise.all([
      Billing.find(query)
        .populate("account", "name email")
        .sort({ createdAt: -1 })
        .skip((pageNum - 1) * limitNum)
        .limit(limitNum),
      Billing.countDocuments(query),
      Billing.aggregate([
        { $match: { ...query, status: "success" } },
        { $group: { _id: null, total: { $sum: "$amount" } } },
      ]),
    ]);

    res.json({
      transactions: list.map((b) => ({
        _id: b._id,
        userName: b.account?.name,
        userEmail: b.account?.email,
        paymentId: b.paymentRef,
        orderId: b.orderRef,
        amount: b.amount,
        plan: b.planType,
        method: b.method,
        status: b.status,
        proofReference: b.proofReference,
        proofImage: b.proofImage,
        createdAt: b.createdAt,
      })),
      total,
      page: pageNum,
      pages: Math.max(1, Math.ceil(total / limitNum)),
      revenue: revenueAgg[0]?.total || 0,
    });
  } catch (err) {
    console.error("FETCH BILLING ERROR:", err);
    res.status(500).json({ message: "Failed to load billing" });
  }
};

// APPROVE A MANUAL (QR/BANK) PAYMENT — activates premium, same as a
// verified Razorpay payment would, and notifies the user.
export const approveBilling = async (req, res) => {
  try {
    const bill = await Billing.findById(req.params.id);
    if (!bill) return res.status(404).json({ message: "Transaction not found" });
    if (bill.status !== "pending_review") {
      return res.status(400).json({ message: "Only pending payments can be approved" });
    }

    await grantPremium(bill.account);

    bill.status = "success";
    bill.invoiceNumber = invoiceNumberFor(bill);
    bill.reviewedBy = req.user._id;
    bill.reviewedAt = new Date();
    await bill.save();

    await sendPushToUsers([bill.account], {
      title: "Payment approved",
      body: "Your payment was approved — premium is now active on your account.",
      url: "/plans",
    });

    res.json({ message: "Payment approved", status: bill.status });
  } catch (err) {
    console.error("APPROVE BILLING ERROR:", err);
    res.status(500).json({ message: "Failed to approve payment" });
  }
};

// REJECT A MANUAL (QR/BANK) PAYMENT — no account changes, just notifies
// the user with the reason so they can resubmit or get in touch.
export const rejectBilling = async (req, res) => {
  try {
    const bill = await Billing.findById(req.params.id);
    if (!bill) return res.status(404).json({ message: "Transaction not found" });
    if (bill.status !== "pending_review") {
      return res.status(400).json({ message: "Only pending payments can be rejected" });
    }

    bill.status = "rejected";
    bill.rejectionReason = req.body.reason || "";
    bill.reviewedBy = req.user._id;
    bill.reviewedAt = new Date();
    await bill.save();

    await sendPushToUsers([bill.account], {
      title: "Payment couldn't be verified",
      body: bill.rejectionReason || "We couldn't verify your payment — please try again or contact support.",
      url: "/plans",
    });

    res.json({ message: "Payment rejected", status: bill.status });
  } catch (err) {
    console.error("REJECT BILLING ERROR:", err);
    res.status(500).json({ message: "Failed to reject payment" });
  }
};

// REFUND A SUCCESSFUL RAZORPAY PAYMENT
export const refundBilling = async (req, res) => {
  try {
    const bill = await Billing.findById(req.params.id);
    if (!bill) return res.status(404).json({ message: "Transaction not found" });

    if (bill.status !== "success") {
      return res.status(400).json({ message: "Only successful payments can be refunded" });
    }
    if (bill.method !== "razorpay" || !bill.paymentRef) {
      return res.status(400).json({ message: "Only Razorpay payments can be refunded here" });
    }

    const settings = (await Setting.findOne()) || {};
    const razorpay = new Razorpay({
      key_id: settings.payment?.razorpay?.keyId || process.env.RAZORPAY_KEY,
      key_secret: settings.payment?.razorpay?.keySecret || process.env.RAZORPAY_SECRET,
    });

    await razorpay.payments.refund(bill.paymentRef, {
      amount: bill.amount * 100,
    });

    bill.status = "refunded";
    await bill.save();

    res.json({ message: "Refund issued", status: bill.status });
  } catch (err) {
    console.error("REFUND ERROR:", err);
    res.status(500).json({ message: err.error?.description || "Refund failed" });
  }
};
