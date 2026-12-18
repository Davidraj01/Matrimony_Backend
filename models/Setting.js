import mongoose from "mongoose";

// Singleton document — always queried/updated without a filter. `branding`
// is what makes this app resellable without a code change: an admin edits
// it from Settings in the admin panel, and the storefront picks it up live
// (see GET /api/settings, consumed by src/context/BrandContext.jsx on the
// client) — no redeploy needed to rebrand for a new matrimony business.
const settingSchema = new mongoose.Schema(
  {
    maintenanceMode: {
      type: Boolean,
      default: false,
    },
    branding: {
      name: { type: String, default: "Royal Matrimony" },
      tagline: {
        type: String,
        default: "Find Verified Brides & Grooms | Trusted Matchmaking Site",
      },
      icon: { type: String, default: "👑" },
      primaryColor: { type: String, default: "#9b1c2c" },
      goldColor: { type: String, default: "#c9a227" },
      logo: { type: String, default: "" },
      supportEmail: { type: String, default: "info@skiezdigital.com" },
      contactEmail: { type: String, default: "royalmatrimonychennai@gmail.com" },
      supportPhone: { type: String, default: "+91 9994401291" },
      address: {
        type: String,
        default:
          "No: 81/5, 6th Street, Shanthi Nagar, Chengalpattu District, Tamil Nadu - 603003",
      },
      workingHours: { type: String, default: "9 AM - 6 PM" },
    },
    seo: {
      metaTitle: {
        type: String,
        default: "Royal Matrimony — Find Verified Brides & Grooms | Trusted Matchmaking Site",
      },
      metaDescription: {
        type: String,
        default:
          "Royal Matrimony helps you find your perfect life partner with verified profiles, secure matchmaking, and a trusted, privacy-first experience. Start your journey to a happy married life today.",
      },
      metaKeywords: {
        type: String,
        default:
          "matrimony, matrimonial site, matrimony site, shaadi, marriage bureau, find bride, find groom, wedding matchmaking, Indian matrimony, verified profiles, life partner, online matrimony, marriage matching, free matrimony site",
      },
      // Google Analytics measurement id (e.g. G-XXXXXXXXXX). Loaded
      // dynamically on the client (see src/context/BrandContext.jsx) rather
      // than hardcoded in index.html, so an admin can change or remove it
      // without a redeploy. Defaults to Royal Matrimony's real current id
      // so existing tracking keeps working unchanged.
      gaId: { type: String, default: "G-STQXS698N0" },
      // Additional analytics/tracking pixels, all optional. Each is loaded
      // dynamically on the client only if set — see BrandContext.jsx.
      gtmId: { type: String, default: "" },
      fbPixelId: { type: String, default: "" },
      clarityId: { type: String, default: "" },

      // Open Graph / social share preview — separate from branding.logo
      // since a marketing team often wants a wider, text-free image for
      // link previews rather than the square nav logo.
      ogImage: { type: String, default: "" },
      twitterHandle: { type: String, default: "" },

      // Search-engine / platform site-verification meta tag content —
      // each renders as <meta name="X-site-verification" content="..."/>.
      // Defaults to Royal Matrimony's real, already-verified Google code so
      // that verification doesn't silently break by introducing this field.
      googleSiteVerification: {
        type: String,
        default: "WRxNQpcFRHDgbFu6bg3VvZXlci5jZ5Qcehb7UrM9NAk",
      },
      bingSiteVerification: { type: String, default: "" },
      facebookDomainVerification: { type: String, default: "" },
      pinterestVerification: { type: String, default: "" },

      // Full robots.txt content, served by GET /api/robots.txt — replaces
      // the old static public/robots.txt file so a marketing team can
      // change crawl rules without a code change. Default mirrors what
      // that static file used to contain.
      robotsTxt: {
        type: String,
        default: `User-agent: *
Allow: /
Allow: /blog
Allow: /blog/
Allow: /success-stories
Disallow: /admin
Disallow: /dashboard
Disallow: /matches
Disallow: /profile
Disallow: /user/
Disallow: /received
Disallow: /sent
Disallow: /shortlist
Disallow: /chat/
Disallow: /views
Disallow: /reset-password
Disallow: /mobileverify`,
      },
    },
    // "" on either field means "use the site's built-in default stack" —
    // nothing loads or changes until an admin actually picks a font. See
    // src/utils/fonts.js (client) for the curated list these values must
    // come from, and BrandContext.jsx for how the Google Font + CSS
    // variable get applied.
    theme: {
      headingFont: { type: String, default: "" },
      bodyFont: { type: String, default: "" },
    },
    // Same idea as payment, for OTP SMS: a buyer of this app might already
    // have a Twilio or MSG91 account instead of Fast2SMS, so the provider
    // itself is a choice, not just its credentials. See utils/sendSms.js.
    sms: {
      provider: { type: String, enum: ["fast2sms", "twilio", "msg91"], default: "fast2sms" },
      fast2sms: {
        apiKey: { type: String, default: "" },
      },
      twilio: {
        accountSid: { type: String, default: "" },
        authToken: { type: String, default: "" },
        fromNumber: { type: String, default: "" },
      },
      msg91: {
        authKey: { type: String, default: "" },
        senderId: { type: String, default: "" },
        templateId: { type: String, default: "" },
      },
    },
    // Lets an admin run this business's payments without anyone ever
    // touching code: Razorpay keys live here (not just .env) so a new owner
    // can plug in their own Razorpay account from Settings, and QR/bank
    // transfer are manual-proof methods for anyone who doesn't want a
    // payment gateway at all. See controllers/paymentController.js and
    // controllers/controlAdminBilling.js for how each is used.
    payment: {
      razorpay: {
        enabled: { type: Boolean, default: true },
        keyId: { type: String, default: "" },
        keySecret: { type: String, default: "" },
      },
      qr: {
        enabled: { type: Boolean, default: false },
        image: { type: String, default: "" },
        instructions: {
          type: String,
          default: "Scan the QR code to pay, then enter the UTR/reference number below.",
        },
      },
      bank: {
        enabled: { type: Boolean, default: false },
        accountName: { type: String, default: "" },
        accountNumber: { type: String, default: "" },
        ifsc: { type: String, default: "" },
        bankName: { type: String, default: "" },
        instructions: {
          type: String,
          default: "Transfer to the account above, then enter the transaction reference below.",
        },
      },
    },
  },
  { timestamps: true },
);

export default mongoose.model("Setting", settingSchema);
