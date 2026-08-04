// controllers/controlAdminBilling.js
import Razorpay from "razorpay";
import Billing from "../models/Billing.js";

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
        status: b.status,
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

// REFUND A SUCCESSFUL PAYMENT
export const refundBilling = async (req, res) => {
  try {
    const bill = await Billing.findById(req.params.id);
    if (!bill) return res.status(404).json({ message: "Transaction not found" });

    if (bill.status !== "success") {
      return res.status(400).json({ message: "Only successful payments can be refunded" });
    }
    if (!bill.paymentRef) {
      return res.status(400).json({ message: "No payment reference on this transaction" });
    }

    const razorpay = new Razorpay({
      key_id: process.env.RAZORPAY_KEY,
      key_secret: process.env.RAZORPAY_SECRET,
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
