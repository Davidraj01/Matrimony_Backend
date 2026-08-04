// controllers/controlAdminPlans.js
import Plan from "../models/Plan.js";
import User from "../models/User.js";

const DEFAULT_PLANS = [
  {
    name: "free",
    price: 0,
    features: ["View profiles", "Send interests", "Limited access"],
  },
  {
    name: "premium",
    price: 2000,
    features: ["Unlimited interests", "Chat unlocked", "View contact details"],
  },
];

// LIST PLANS
export const fetchPlans = async (req, res) => {
  try {
    let plans = await Plan.find().sort({ price: 1 });
    if (plans.length === 0) {
      plans = await Plan.insertMany(DEFAULT_PLANS);
    }
    res.json(plans);
  } catch (err) {
    console.error("FETCH PLANS ERROR:", err);
    res.status(500).json({ message: "Failed to load plans" });
  }
};

// EDIT PLAN PRICING / FEATURES
export const updatePlan = async (req, res) => {
  try {
    const { price, features } = req.body;
    const updates = {};
    if (price !== undefined) updates.price = price;
    if (features !== undefined) updates.features = features;

    const plan = await Plan.findByIdAndUpdate(req.params.id, updates, {
      new: true,
    });
    if (!plan) return res.status(404).json({ message: "Plan not found" });

    res.json(plan);
  } catch (err) {
    console.error("UPDATE PLAN ERROR:", err);
    res.status(500).json({ message: "Failed to update plan" });
  }
};

// MANUALLY UPGRADE / DOWNGRADE A USER'S SUBSCRIPTION
export const setUserSubscription = async (req, res) => {
  try {
    const { subscription, days } = req.body;

    if (!["free", "premium"].includes(subscription)) {
      return res.status(400).json({ message: "Invalid subscription value" });
    }

    const updates = { subscription };

    if (subscription === "premium") {
      const expiry = new Date();
      expiry.setDate(expiry.getDate() + (Number(days) || 30));
      updates.isPremium = true;
      updates.premiumExpires = expiry;
    } else {
      updates.isPremium = false;
      updates.premiumExpires = null;
    }

    const user = await User.findByIdAndUpdate(req.params.id, updates, {
      new: true,
    }).select("-password");
    if (!user) return res.status(404).json({ message: "User not found" });

    res.json(user);
  } catch (err) {
    console.error("SET SUBSCRIPTION ERROR:", err);
    res.status(500).json({ message: "Failed to update subscription" });
  }
};
