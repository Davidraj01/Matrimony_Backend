import Report from "../models/Report.js";

// USER REPORTS A PROFILE
export const createReport = async (req, res) => {
  try {
    const { userId, reason } = req.body;

    if (!userId || !reason) {
      return res.status(400).json({ message: "userId and reason are required" });
    }
    if (String(userId) === String(req.user._id)) {
      return res.status(400).json({ message: "You can't report yourself" });
    }

    const report = await Report.create({
      reporter: req.user._id,
      reportedUser: userId,
      reason,
    });

    res.json({ message: "Report submitted", report });
  } catch (err) {
    console.error("CREATE REPORT ERROR:", err);
    res.status(500).json({ message: "Failed to submit report" });
  }
};
