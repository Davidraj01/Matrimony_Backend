// controllers/controlAdminProfiles.js
import Profile from "../models/Profile.js";

// Fields an admin is allowed to edit directly on a profile.
const EDITABLE_FIELDS = [
  "name",
  "age",
  "gender",
  "height",
  "religion",
  "caste",
  "location",
  "education",
  "job",
  "income",
  "bio",
  "diet",
  "smoke",
  "drink",
  "father",
  "mother",
  "siblings",
  "familyType",
  "familyStatus",
  "motherTongue",
  "maritalStatus",
];

// LIST PROFILES (search + pagination)
export const fetchAllProfiles = async (req, res) => {
  try {
    const { search = "", page = 1, limit = 20 } = req.query;

    const query = {};
    if (search) {
      query.$or = [
        { name: { $regex: search, $options: "i" } },
        { location: { $regex: search, $options: "i" } },
        { religion: { $regex: search, $options: "i" } },
      ];
    }

    const pageNum = Math.max(1, Number(page));
    const limitNum = Math.max(1, Number(limit));

    const [profiles, total] = await Promise.all([
      Profile.find(query)
        .populate("userId", "email phone isBlocked")
        .sort({ createdAt: -1 })
        .skip((pageNum - 1) * limitNum)
        .limit(limitNum),
      Profile.countDocuments(query),
    ]);

    res.json({
      profiles,
      total,
      page: pageNum,
      pages: Math.max(1, Math.ceil(total / limitNum)),
    });
  } catch (err) {
    console.error("FETCH PROFILES ERROR:", err);
    res.status(500).json({ message: "Failed to load profiles" });
  }
};

// GET ONE PROFILE
export const fetchOneProfile = async (req, res) => {
  try {
    const profile = await Profile.findById(req.params.id).populate(
      "userId",
      "email phone isBlocked userUniqueId",
    );
    if (!profile) return res.status(404).json({ message: "Profile not found" });
    res.json(profile);
  } catch (err) {
    console.error("FETCH PROFILE ERROR:", err);
    res.status(500).json({ message: "Failed to load profile" });
  }
};

// EDIT PROFILE
export const updateProfile = async (req, res) => {
  try {
    const updates = {};
    for (const key of EDITABLE_FIELDS) {
      if (key in req.body) updates[key] = req.body[key];
    }

    const profile = await Profile.findByIdAndUpdate(req.params.id, updates, {
      new: true,
    });
    if (!profile) return res.status(404).json({ message: "Profile not found" });

    res.json(profile);
  } catch (err) {
    console.error("UPDATE PROFILE ERROR:", err);
    res.status(500).json({ message: "Failed to update profile" });
  }
};

// DELETE PROFILE
export const removeProfile = async (req, res) => {
  try {
    const profile = await Profile.findByIdAndDelete(req.params.id);
    if (!profile) return res.status(404).json({ message: "Profile not found" });
    res.json({ message: "Profile deleted" });
  } catch (err) {
    console.error("DELETE PROFILE ERROR:", err);
    res.status(500).json({ message: "Failed to delete profile" });
  }
};

// TOGGLE FEATURED
export const toggleFeatured = async (req, res) => {
  try {
    const profile = await Profile.findById(req.params.id);
    if (!profile) return res.status(404).json({ message: "Profile not found" });

    profile.isFeatured = !profile.isFeatured;
    await profile.save();

    res.json({ isFeatured: profile.isFeatured });
  } catch (err) {
    console.error("FEATURE PROFILE ERROR:", err);
    res.status(500).json({ message: "Failed to update profile" });
  }
};
