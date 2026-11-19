import express from "express";
import { fetchPublicBranding } from "../controllers/controlAdminSettings.js";

const router = express.Router();

// Public, no auth — every visitor's browser calls this once on load to
// pick up this deployment's current branding (see BrandContext.jsx).
router.get("/", fetchPublicBranding);

export default router;
