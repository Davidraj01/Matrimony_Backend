import Razorpay from "razorpay";
import crypto from "crypto";
import User from "../models/User.js";
import Billing from "../models/Billing.js";
import Plan from "../models/Plan.js";
import Setting from "../models/Setting.js";
import { sendPushToUsers } from "../utils/webPush.js";

const getSettings = async () => (await Setting.findOne()) || (await Setting.create({}));

const invoiceNumberFor = (billing) => `INV-${billing._id.toString().slice(-8).toUpperCase()}`;

// Applies what a confirmed premium payment actually does to the account,
// shared by the automatic (Razorpay) and manual (admin-approved) paths so
// they can never drift out of sync with each other.
async function grantPremium(userId) {
  const expiry = new Date();
  expiry.setDate(expiry.getDate() + 30);
  return User.findByIdAndUpdate(
    userId,
    { subscription: "premium", isPremium: true, premiumExpires: expiry, viewsCount: 30 },
    { new: true },
  );
}

// ==============================
// PAYMENT METHODS (what the client shows at checkout)
// ==============================
export const getPaymentMethods = async (req, res) => {
  try {
    const settings = await getSettings();
    const p = settings.payment;
    res.json({
      razorpay: {
        enabled: p.razorpay.enabled,
        // The key *id* is meant to be public (Razorpay's checkout.js needs
        // it client-side) — only keySecret ever stays server-only.
        keyId: p.razorpay.keyId || process.env.RAZORPAY_KEY || "",
      },
      qr: { enabled: p.qr.enabled, image: p.qr.image, instructions: p.qr.instructions },
      bank: {
        enabled: p.bank.enabled,
        accountName: p.bank.accountName,
        accountNumber: p.bank.accountNumber,
        ifsc: p.bank.ifsc,
        bankName: p.bank.bankName,
        instructions: p.bank.instructions,
      },
    });
  } catch (err) {
    console.error("FETCH PAYMENT METHODS ERROR:", err);
    res.status(500).json({ message: "Failed to load payment methods" });
  }
};

// ==============================
// CREATE ORDER (Razorpay)
// ==============================
export const createOrder = async (req, res) => {
  try {
    if (!req.user) {
      return res.status(401).json({ message: "Unauthorized" });
    }

    const settings = await getSettings();
    const keyId = settings.payment.razorpay.keyId || process.env.RAZORPAY_KEY;
    const keySecret = settings.payment.razorpay.keySecret || process.env.RAZORPAY_SECRET;
    const razorpay = new Razorpay({ key_id: keyId, key_secret: keySecret });

    // Charge whatever the premium plan is actually priced at — this used
    // to be a hardcoded ₹20,000 while the UI advertised ₹100.
    const plan = await Plan.findOne({ name: "premium" });
    const amount = plan?.price || 2000;

    const options = {
      amount: amount * 100,
      currency: "INR",
      receipt: "receipt_" + Date.now(),
    };

    const order = await razorpay.orders.create(options);

    //  SAVE BILLING ENTRY (IMPORTANT)
    await Billing.create({
      account: req.user._id,
      orderRef: order.id,
      amount: amount,
      planType: "premium",
      method: "razorpay",
      status: "created",
    });

    res.json(order);
  } catch (err) {
    console.log("ORDER ERROR:", err);
    res.status(500).json({ message: "Order creation failed" });
  }
};

// ==============================
// VERIFY PAYMENT (Razorpay)
// ==============================
export const verifyPayment = async (req, res) => {
  try {
    if (!req.user) {
      return res.status(401).json({ message: "Unauthorized" });
    }

    const { razorpay_order_id, razorpay_payment_id, razorpay_signature } =
      req.body;

    if (!razorpay_order_id || !razorpay_payment_id || !razorpay_signature) {
      return res.status(400).json({ message: "Missing payment data" });
    }

    const settings = await getSettings();
    const keySecret = settings.payment.razorpay.keySecret || process.env.RAZORPAY_SECRET;

    const sign = razorpay_order_id + "|" + razorpay_payment_id;
    const expected = crypto.createHmac("sha256", keySecret).update(sign).digest("hex");

    //  INVALID PAYMENT
    if (expected !== razorpay_signature) {
      await Billing.findOneAndUpdate(
        { orderRef: razorpay_order_id },
        { status: "failed" },
      );

      return res.status(400).json({ message: "Invalid payment" });
    }

    const updatedUser = await grantPremium(req.user._id);

    // ==========================
    //  UPDATE BILLING
    // ==========================
    const bill = await Billing.findOne({ orderRef: razorpay_order_id });

    if (!bill) {
      console.log("❌ Billing not found for:", razorpay_order_id);
    } else {
      bill.paymentRef = razorpay_payment_id;
      bill.status = "success";
      bill.invoiceNumber = invoiceNumberFor(bill);
      await bill.save();
    }

    res.json({
      success: true,
      subscription: updatedUser.subscription,
      expires: updatedUser.premiumExpires,
    });
  } catch (err) {
    console.log("VERIFY ERROR:", err);

    if (req.body?.razorpay_order_id) {
      await Billing.findOneAndUpdate(
        { orderRef: req.body.razorpay_order_id },
        { status: "failed" },
      );
    }

    res.status(500).json({ message: "Verification failed" });
  }
};

// ==============================
// MANUAL PAYMENT (QR / bank transfer) — goes to pending_review, an admin
// has to approve it from Admin Panel > Billing before premium activates.
// ==============================
export const submitManualPayment = async (req, res) => {
  try {
    const { method, reference } = req.body;
    if (!["qr", "bank"].includes(method)) {
      return res.status(400).json({ message: "Invalid payment method" });
    }
    if (!reference?.trim()) {
      return res.status(400).json({ message: "Enter the transaction reference" });
    }

    const settings = await getSettings();
    if (!settings.payment[method].enabled) {
      return res.status(400).json({ message: "This payment method isn't available" });
    }

    const plan = await Plan.findOne({ name: "premium" });
    const amount = plan?.price || 2000;

    const billing = await Billing.create({
      account: req.user._id,
      amount,
      planType: "premium",
      method,
      status: "pending_review",
      proofReference: reference.trim(),
      proofImage: req.file ? `/${req.file.path.replace(/\\/g, "/")}` : undefined,
    });

    const admins = await User.find({ role: "admin" }).distinct("_id");
    await sendPushToUsers(admins, {
      title: "New payment to review",
      body: `${req.user.name || "A user"} submitted a ${method === "qr" ? "QR" : "bank transfer"} payment of ₹${amount} for review.`,
      url: "/admin/billing",
    });

    res.json(billing);
  } catch (err) {
    console.error("MANUAL PAYMENT SUBMIT ERROR:", err);
    res.status(500).json({ message: "Failed to submit payment" });
  }
};

export { invoiceNumberFor, grantPremium };
