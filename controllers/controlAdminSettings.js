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

const SEO_TEXT_FIELDS = [
  "metaTitle",
  "metaDescription",
  "metaKeywords",
  "gaId",
  "gtmId",
  "fbPixelId",
  "clarityId",
  "twitterHandle",
  "googleSiteVerification",
  "bingSiteVerification",
  "facebookDomainVerification",
  "pinterestVerification",
  "robotsTxt",
];

const THEME_TEXT_FIELDS = ["headingFont", "bodyFont"];

// Flat form-field name -> nested Settings path, since multipart/form-data
// can't carry a nested object the way a JSON body could.
const PAYMENT_FIELD_MAP = {
  razorpayEnabled: ["razorpay", "enabled", "bool"],
  razorpayKeyId: ["razorpay", "keyId", "string"],
  razorpayKeySecret: ["razorpay", "keySecret", "string"],
  qrEnabled: ["qr", "enabled", "bool"],
  qrInstructions: ["qr", "instructions", "string"],
  bankEnabled: ["bank", "enabled", "bool"],
  bankAccountName: ["bank", "accountName", "string"],
  bankAccountNumber: ["bank", "accountNumber", "string"],
  bankIfsc: ["bank", "ifsc", "string"],
  bankName: ["bank", "bankName", "string"],
  bankInstructions: ["bank", "instructions", "string"],
};

const SMS_FIELD_MAP = {
  fast2smsApiKey: ["fast2sms", "apiKey"],
  twilioAccountSid: ["twilio", "accountSid"],
  twilioAuthToken: ["twilio", "authToken"],
  twilioFromNumber: ["twilio", "fromNumber"],
  msg91AuthKey: ["msg91", "authKey"],
  msg91SenderId: ["msg91", "senderId"],
  msg91TemplateId: ["msg91", "templateId"],
};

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
    for (const field of THEME_TEXT_FIELDS) {
      if (req.body[field] !== undefined) settings.theme[field] = req.body[field];
    }
    for (const [field, [group, key, type]] of Object.entries(PAYMENT_FIELD_MAP)) {
      if (req.body[field] === undefined) continue;
      settings.payment[group][key] =
        type === "bool" ? req.body[field] === "true" || req.body[field] === true : req.body[field];
    }

    if (req.body.smsProvider !== undefined) {
      settings.sms.provider = req.body.smsProvider;
    }
    for (const [field, [group, key]] of Object.entries(SMS_FIELD_MAP)) {
      if (req.body[field] !== undefined) settings.sms[group][key] = req.body[field];
    }

    const logoFile = req.files?.logo?.[0];
    if (logoFile) {
      settings.branding.logo = `/${logoFile.path.replace(/\\/g, "/")}`;
    }
    const qrFile = req.files?.qrImage?.[0];
    if (qrFile) {
      settings.payment.qr.image = `/${qrFile.path.replace(/\\/g, "/")}`;
    }
    const ogImageFile = req.files?.ogImage?.[0];
    if (ogImageFile) {
      settings.seo.ogImage = `/${ogImageFile.path.replace(/\\/g, "/")}`;
    }

    settings.markModified("branding");
    settings.markModified("seo");
    settings.markModified("theme");
    settings.markModified("payment");
    settings.markModified("sms");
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
    res.json({ branding: settings.branding, seo: settings.seo, theme: settings.theme });
  } catch (err) {
    console.error("FETCH PUBLIC BRANDING ERROR:", err);
    res.status(500).json({ message: "Failed to load branding" });
  }
};

// Public, no auth — serves the admin's edited robots.txt (Settings > SEO)
// instead of a static file, same reasoning as the dynamic sitemap: a
// marketing team can change crawl rules without a code change or redeploy.
export const getRobotsTxt = async (req, res) => {
  try {
    const settings = await getOrCreateSettings();
    const siteUrl = (process.env.SITE_URL || "https://www.royalmatrimony.org").replace(/\/+$/, "");
    const body = `${settings.seo.robotsTxt}\n\nSitemap: ${siteUrl}/sitemap.xml\n`;
    res.set("Content-Type", "text/plain; charset=utf-8");
    res.set("Cache-Control", "public, max-age=300, s-maxage=300");
    res.send(body);
  } catch (err) {
    console.error("ROBOTS TXT ERROR:", err);
    res.status(500).send("User-agent: *\nDisallow:");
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
