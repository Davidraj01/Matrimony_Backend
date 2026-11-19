// controllers/controlAdminSettings.js
import bcrypt from "bcryptjs";
import User from "../models/User.js";
import Setting from "../models/Setting.js";

const getOrCreateSettings = async () => {
  let settings = await Setting.findOne();
  if (!settings) settings = await Setting.create({});
  return settings;
};

// SITE SETTINGS
export const fetchSettings = async (req, res) => {
  try {
    res.json(await getOrCreateSettings());
  } catch (err) {
    console.error("FETCH SETTINGS ERROR:", err);
    res.status(500).json({ message: "Failed to load settings" });
  }
};

const BRANDING_TEXT_FIELDS = [
  "name",
  "tagline",
  "icon",
  "primaryColor",
  "goldColor",
  "supportEmail",
  "contactEmail",
  "supportPhone",
  "address",
  "workingHours",
];

const SEO_TEXT_FIELDS = ["metaTitle", "metaDescription", "metaKeywords", "gaId"];

export const updateSettings = async (req, res) => {
  try {
    const settings = await getOrCreateSettings();
    if ("maintenanceMode" in req.body) {
      settings.maintenanceMode = req.body.maintenanceMode === "true" || req.body.maintenanceMode === true;
    }
    for (const field of BRANDING_TEXT_FIELDS) {
      if (req.body[field] !== undefined) settings.branding[field] = req.body[field];
    }
    for (const field of SEO_TEXT_FIELDS) {
      if (req.body[field] !== undefined) settings.seo[field] = req.body[field];
    }
    if (req.file) {
      settings.branding.logo = `/${req.file.path.replace(/\\/g, "/")}`;
    }
    settings.markModified("branding");
    settings.markModified("seo");
    await settings.save();
    res.json(settings);
  } catch (err) {
    console.error("UPDATE SETTINGS ERROR:", err);
    res.status(500).json({ message: "Failed to update settings" });
  }
};

// Public — no auth. Only branding + SEO, never maintenanceMode or anything
// account-related, since every visitor's browser calls this on load.
export const fetchPublicBranding = async (req, res) => {
  try {
    const settings = await getOrCreateSettings();
    res.set("Cache-Control", "public, max-age=300, s-maxage=300");
    res.json({ branding: settings.branding, seo: settings.seo });
  } catch (err) {
    console.error("FETCH PUBLIC BRANDING ERROR:", err);
    res.status(500).json({ message: "Failed to load branding" });
  }
};

// ADMIN'S OWN ACCOUNT
export const updateMyAccount = async (req, res) => {
  try {
    const { name, currentPassword, newPassword } = req.body;
    const admin = await User.findById(req.user._id);

    if (name) admin.name = name;

    if (newPassword) {
      if (!currentPassword) {
        return res.status(400).json({ message: "Current password is required" });
      }
      const match = await bcrypt.compare(currentPassword, admin.password);
      if (!match) {
        return res.status(400).json({ message: "Current password is incorrect" });
      }
      admin.password = await bcrypt.hash(newPassword, 10);
    }

    await admin.save();
    res.json({ message: "Account updated", name: admin.name });
  } catch (err) {
    console.error("UPDATE ACCOUNT ERROR:", err);
    res.status(500).json({ message: "Failed to update account" });
  }
};
