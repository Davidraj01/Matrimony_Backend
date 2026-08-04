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

export const updateSettings = async (req, res) => {
  try {
    const settings = await getOrCreateSettings();
    if ("maintenanceMode" in req.body) {
      settings.maintenanceMode = !!req.body.maintenanceMode;
    }
    await settings.save();
    res.json(settings);
  } catch (err) {
    console.error("UPDATE SETTINGS ERROR:", err);
    res.status(500).json({ message: "Failed to update settings" });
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
