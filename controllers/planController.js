import User from "../models/User.js";
import Plan from "../models/Plan.js";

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

//  GET ALL PLANS
export const getPlans = async (req, res) => {
  try {
    let plans = await Plan.find().sort({ price: 1 });

    if (plans.length === 0) {
      plans = await Plan.insertMany(DEFAULT_PLANS);
    }

    res.json(plans);
  } catch (err) {
    res.status(500).json({ message: "Failed to fetch plans" });
  }
};

//  GET CURRENT USER PLAN
export const getMyPlan = async (req, res) => {
  try {
    const user = await User.findById(req.user._id);

    //  auto-expiry check
    if (
      user.isPremium &&
      user.premiumExpires &&
      new Date() > user.premiumExpires
    ) {
      user.isPremium = false;
      user.subscription = "free";
      user.premiumExpires = null;
      await user.save();
    }

    res.json({
      subscription: user.subscription,
      isPremium: user.isPremium,
      premiumExpires: user.premiumExpires,
    });
  } catch (err) {
    res.status(500).json({ message: "Failed to fetch plan" });
  }
};
