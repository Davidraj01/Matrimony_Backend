// controllers/controlAdminNotifications.js
// Notifications are stored as in-app announcement records targeted at a
// user segment. There's no email/SMS gateway wired up in this codebase yet,
// so "sending" means persisting the announcement + the segment size at the
// time it was sent — delivery integration is a later addition.
import Notification from "../models/Notification.js";
import User from "../models/User.js";

const audienceQuery = (audience) => {
  if (audience === "premium") return { isPremium: true };
  if (audience === "free") return { subscription: "free" };
  return {};
};

export const fetchNotifications = async (req, res) => {
  try {
    const notifications = await Notification.find()
      .sort({ createdAt: -1 })
      .limit(100);
    res.json(notifications);
  } catch (err) {
    console.error("FETCH NOTIFICATIONS ERROR:", err);
    res.status(500).json({ message: "Failed to load notifications" });
  }
};

export const sendNotification = async (req, res) => {
  try {
    const { title, message, audience } = req.body;
    if (!title || !message || !audience) {
      return res.status(400).json({ message: "title, message and audience are required" });
    }
    if (!["all", "premium", "free"].includes(audience)) {
      return res.status(400).json({ message: "Invalid audience" });
    }

    const recipientCount = await User.countDocuments(audienceQuery(audience));

    const notification = await Notification.create({
      title,
      message,
      audience,
      recipientCount,
      createdBy: req.user._id,
    });

    res.json(notification);
  } catch (err) {
    console.error("SEND NOTIFICATION ERROR:", err);
    res.status(500).json({ message: "Failed to send notification" });
  }
};

// One-click reminder to everyone whose premium expires in the next 7 days.
export const sendExpiryReminders = async (req, res) => {
  try {
    const in7Days = new Date();
    in7Days.setDate(in7Days.getDate() + 7);

    const query = {
      isPremium: true,
      premiumExpires: { $gte: new Date(), $lte: in7Days },
    };

    const recipientCount = await User.countDocuments(query);

    const notification = await Notification.create({
      title: "Premium expiring soon",
      message: "Your premium membership expires within 7 days — renew to keep your benefits.",
      audience: "expiring",
      recipientCount,
      createdBy: req.user._id,
    });

    res.json(notification);
  } catch (err) {
    console.error("EXPIRY REMINDER ERROR:", err);
    res.status(500).json({ message: "Failed to send expiry reminders" });
  }
};
