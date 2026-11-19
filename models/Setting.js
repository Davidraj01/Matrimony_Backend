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
    },
  },
  { timestamps: true },
);

export default mongoose.model("Setting", settingSchema);
