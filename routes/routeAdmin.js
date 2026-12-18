// routes/routeAdmin.js
import express from "express";
import {
  fetchAllUsers,
  disableUser,
  enableUser,
  forceLogoutUser,
  removeUser,
  fetchUserFull,
  fetchDashboard,
} from "../controllers/controlAdmin.js";
import {
  fetchBilling,
  refundBilling,
  approveBilling,
  rejectBilling,
} from "../controllers/controlAdminBilling.js";
import {
  fetchAllProfiles,
  fetchOneProfile,
  updateProfile,
  removeProfile,
  toggleFeatured,
} from "../controllers/controlAdminProfiles.js";
import {
  fetchPlans,
  updatePlan,
  setUserSubscription,
} from "../controllers/controlAdminPlans.js";
import {
  fetchReports,
  updateReportStatus,
} from "../controllers/controlAdminReports.js";
import {
  fetchStories,
  createStory,
  updateStory,
  removeStory,
} from "../controllers/controlAdminStories.js";
import {
  fetchBlogs,
  createBlog,
  updateBlog,
  removeBlog,
} from "../controllers/controlAdminBlogs.js";
import {
  fetchNotifications,
  sendNotification,
  sendExpiryReminders,
} from "../controllers/controlAdminNotifications.js";
import {
  fetchSettings,
  updateSettings,
  updateMyAccount,
} from "../controllers/controlAdminSettings.js";

import { protect } from "../middleware/authMiddleware.js";
import { checkAdmin } from "../middleware/checkAdmin.js";
import upload from "../middleware/uploadMiddleware.js";

const router = express.Router();

router.get("/users", protect, checkAdmin, fetchAllUsers);
router.put("/block/:id", protect, checkAdmin, disableUser);
router.put("/unblock/:id", protect, checkAdmin, enableUser);
router.put("/user/:id/force-logout", protect, checkAdmin, forceLogoutUser);
router.delete("/user/:id", protect, checkAdmin, removeUser);
router.get("/user/:id", protect, checkAdmin, fetchUserFull);

router.get("/billing", protect, checkAdmin, fetchBilling);
router.post("/billing/:id/refund", protect, checkAdmin, refundBilling);
router.post("/billing/:id/approve", protect, checkAdmin, approveBilling);
router.post("/billing/:id/reject", protect, checkAdmin, rejectBilling);
router.get("/dashboard", protect, checkAdmin, fetchDashboard);

router.get("/profiles", protect, checkAdmin, fetchAllProfiles);
router.get("/profile/:id", protect, checkAdmin, fetchOneProfile);
router.put("/profile/:id", protect, checkAdmin, updateProfile);
router.delete("/profile/:id", protect, checkAdmin, removeProfile);
router.put("/profile/:id/feature", protect, checkAdmin, toggleFeatured);

router.get("/plans", protect, checkAdmin, fetchPlans);
router.put("/plans/:id", protect, checkAdmin, updatePlan);
router.put("/user/:id/subscription", protect, checkAdmin, setUserSubscription);

router.get("/reports", protect, checkAdmin, fetchReports);
router.put("/reports/:id", protect, checkAdmin, updateReportStatus);

router.get("/stories", protect, checkAdmin, fetchStories);
router.post("/stories", protect, checkAdmin, upload.single("photo"), createStory);
router.put("/stories/:id", protect, checkAdmin, upload.single("photo"), updateStory);
router.delete("/stories/:id", protect, checkAdmin, removeStory);

router.get("/blogs", protect, checkAdmin, fetchBlogs);
router.post("/blogs", protect, checkAdmin, upload.single("coverImage"), createBlog);
router.put("/blogs/:id", protect, checkAdmin, upload.single("coverImage"), updateBlog);
router.delete("/blogs/:id", protect, checkAdmin, removeBlog);

router.get("/notifications", protect, checkAdmin, fetchNotifications);
router.post("/notifications", protect, checkAdmin, sendNotification);
router.post(
  "/notifications/expiry-reminder",
  protect,
  checkAdmin,
  sendExpiryReminders,
);

router.get("/settings", protect, checkAdmin, fetchSettings);
router.put(
  "/settings",
  protect,
  checkAdmin,
  upload.fields([
    { name: "logo", maxCount: 1 },
    { name: "qrImage", maxCount: 1 },
    { name: "ogImage", maxCount: 1 },
  ]),
  updateSettings,
);
router.put("/me", protect, checkAdmin, updateMyAccount);

export default router;
