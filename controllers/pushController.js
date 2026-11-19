import PushSubscription from "../models/PushSubscription.js";

export const getVapidPublicKey = (req, res) => {
  res.json({ key: process.env.VAPID_PUBLIC_KEY || "" });
};

export const subscribe = async (req, res) => {
  try {
    const { endpoint, keys } = req.body;
    if (!endpoint || !keys?.p256dh || !keys?.auth) {
      return res.status(400).json({ message: "Invalid subscription" });
    }
    await PushSubscription.findOneAndUpdate(
      { endpoint },
      { endpoint, keys, user: req.user._id },
      { upsert: true, new: true, setDefaultsOnInsert: true },
    );
    res.json({ message: "Subscribed" });
  } catch (err) {
    console.error("PUSH SUBSCRIBE ERROR:", err);
    res.status(500).json({ message: "Failed to subscribe" });
  }
};

export const unsubscribe = async (req, res) => {
  try {
    const { endpoint } = req.body;
    if (endpoint) await PushSubscription.deleteOne({ endpoint, user: req.user._id });
    res.json({ message: "Unsubscribed" });
  } catch (err) {
    console.error("PUSH UNSUBSCRIBE ERROR:", err);
    res.status(500).json({ message: "Failed to unsubscribe" });
  }
};
