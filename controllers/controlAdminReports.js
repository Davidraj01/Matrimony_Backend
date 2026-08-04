// controllers/controlAdminReports.js
import Report from "../models/Report.js";

// LIST REPORTS
export const fetchReports = async (req, res) => {
  try {
    const { status = "", page = 1, limit = 20 } = req.query;

    const query = {};
    if (status) query.status = status;

    const pageNum = Math.max(1, Number(page));
    const limitNum = Math.max(1, Number(limit));

    const [reports, total] = await Promise.all([
      Report.find(query)
        .populate("reporter", "name email")
        .populate("reportedUser", "name email")
        .sort({ createdAt: -1 })
        .skip((pageNum - 1) * limitNum)
        .limit(limitNum),
      Report.countDocuments(query),
    ]);

    res.json({
      reports,
      total,
      page: pageNum,
      pages: Math.max(1, Math.ceil(total / limitNum)),
    });
  } catch (err) {
    console.error("FETCH REPORTS ERROR:", err);
    res.status(500).json({ message: "Failed to load reports" });
  }
};

// RESOLVE / DISMISS
export const updateReportStatus = async (req, res) => {
  try {
    const { status, adminNote = "" } = req.body;

    if (!["resolved", "dismissed"].includes(status)) {
      return res.status(400).json({ message: "Invalid status" });
    }

    const report = await Report.findByIdAndUpdate(
      req.params.id,
      { status, adminNote },
      { new: true },
    );
    if (!report) return res.status(404).json({ message: "Report not found" });

    res.json(report);
  } catch (err) {
    console.error("UPDATE REPORT ERROR:", err);
    res.status(500).json({ message: "Failed to update report" });
  }
};
