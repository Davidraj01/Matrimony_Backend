import Setting from "../models/Setting.js";

// Blocks regular traffic while maintenanceMode is on. Admin routes and the
// login route stay open so an admin can always get in to turn it back off.
export const maintenanceMode = async (req, res, next) => {
  try {
    const settings = await Setting.findOne();
    if (!settings?.maintenanceMode) return next();

    if (req.path.startsWith("/api/admin") || req.path === "/api/auth/login") {
      return next();
    }

    return res.status(503).json({
      message: "The site is temporarily down for maintenance. Please check back soon.",
    });
  } catch (err) {
    // Never let a settings-lookup failure take the whole site down.
    next();
  }
};
