import PDFDocument from "pdfkit";
import path from "path";
import fs from "fs";
import Billing from "../models/Billing.js";
import Setting from "../models/Setting.js";

// A user's own paid bills, so Plans.jsx can list "Download invoice" links
// without needing the full admin billing view.
export const fetchMyBillings = async (req, res) => {
  try {
    const bills = await Billing.find({ account: req.user._id }).sort({ createdAt: -1 });
    res.json(bills);
  } catch (err) {
    console.error("FETCH MY BILLING ERROR:", err);
    res.status(500).json({ message: "Failed to load billing history" });
  }
};

// Streams a PDF invoice — only ever for a bill that's actually been paid
// (status "success"), whether that happened via the automatic Razorpay
// path or an admin approving a manual QR/bank submission. Never generated
// for created/pending_review/failed/rejected — there's nothing to bill yet.
export const downloadInvoice = async (req, res) => {
  try {
    const bill = await Billing.findById(req.params.id).populate("account", "name email");
    if (!bill) return res.status(404).json({ message: "Invoice not found" });

    const isOwner = bill.account?._id?.toString() === req.user._id.toString();
    if (!isOwner && req.user.role !== "admin") {
      return res.status(403).json({ message: "Not authorized" });
    }
    if (bill.status !== "success") {
      return res.status(400).json({ message: "This payment hasn't been confirmed yet" });
    }

    const settings = (await Setting.findOne()) || {};
    const brand = settings.branding || {};

    res.setHeader("Content-Type", "application/pdf");
    res.setHeader(
      "Content-Disposition",
      `attachment; filename="invoice-${bill.invoiceNumber || bill._id}.pdf"`,
    );

    const doc = new PDFDocument({ size: "A4", margin: 50 });
    doc.pipe(res);

    const accent = brand.primaryColor || "#9b1c2c";

    const logoPath = brand.logo ? path.join(process.cwd(), brand.logo.replace(/^\//, "")) : null;
    if (logoPath && fs.existsSync(logoPath)) {
      try {
        doc.image(logoPath, 50, 45, { height: 40 });
      } catch {
        // Corrupt/unsupported image — fall through to text-only header.
      }
    }

    doc
      .fillColor(accent)
      .fontSize(20)
      .text(brand.name || "Invoice", logoPath ? 200 : 50, 50, { align: "right" })
      .fontSize(10)
      .fillColor("#444")
      .text(brand.address || "", 50, 95, { align: "right" })
      .text(brand.supportEmail || "", { align: "right" });

    doc.moveDown(3);
    doc.strokeColor(accent).lineWidth(1).moveTo(50, 140).lineTo(545, 140).stroke();

    doc
      .fillColor("#000")
      .fontSize(16)
      .text("INVOICE", 50, 160)
      .fontSize(10)
      .fillColor("#444")
      .text(`Invoice #: ${bill.invoiceNumber || bill._id}`, 50, 185)
      .text(`Date: ${bill.updatedAt.toLocaleDateString("en-IN")}`, 50, 200)
      .text(`Payment method: ${bill.method.toUpperCase()}`, 50, 215);

    doc
      .fontSize(10)
      .fillColor("#444")
      .text("Billed to", 350, 185, { continued: false })
      .fillColor("#000")
      .text(bill.account?.name || "Customer", 350, 200)
      .fillColor("#444")
      .text(bill.account?.email || "", 350, 215);

    const tableTop = 260;
    doc
      .fillColor("#fff")
      .rect(50, tableTop, 495, 24)
      .fill(accent)
      .fillColor("#fff")
      .fontSize(10)
      .text("Description", 60, tableTop + 7)
      .text("Amount", 480, tableTop + 7, { width: 60, align: "right" });

    doc
      .fillColor("#000")
      .fontSize(10)
      .text(`${bill.planType} membership — 30 days`, 60, tableTop + 34)
      .text(`Rs. ${bill.amount}`, 480, tableTop + 34, { width: 60, align: "right" });

    doc
      .strokeColor("#ddd")
      .moveTo(50, tableTop + 60)
      .lineTo(545, tableTop + 60)
      .stroke();

    doc
      .fontSize(12)
      .fillColor("#000")
      .text("Total", 350, tableTop + 75)
      .fillColor(accent)
      .fontSize(14)
      .text(`Rs. ${bill.amount}`, 480, tableTop + 72, { width: 60, align: "right" });

    doc
      .fontSize(9)
      .fillColor("#888")
      .text("This is a system-generated invoice and does not require a signature.", 50, 750, {
        width: 495,
        align: "center",
      });

    doc.end();
  } catch (err) {
    console.error("INVOICE ERROR:", err);
    if (!res.headersSent) res.status(500).json({ message: "Failed to generate invoice" });
  }
};
