import express from "express";
import {
    register,
    login,
    profile,
    editProfile,
    changePassword,
    changeAvatar,
    renewMyPlan,
    getSubscriptionStatus,
    upgradeMyPlan,
    googleAuthenticate,
    googleAuthenticateCallback,
} from "../controllers/auth.controller.js";
import { authMiddleware, logout } from "../middleware/authMiddleware.js";
import { uploadMedia } from "../middleware/uploadMedia.js";

const router = express.Router();

router.post("/register", register);
router.post("/login", login);
router.post("/logout", authMiddleware, logout);
router.get("/profile", authMiddleware, profile);
router.put("/profile", authMiddleware, editProfile);
router.post("/change-password", authMiddleware, changePassword);
router.post("/change-avatar", [authMiddleware, uploadMedia], changeAvatar);
router.post("/renew-plan", authMiddleware, renewMyPlan);
router.get("/subscription/status", authMiddleware, getSubscriptionStatus);
router.post("/upgrade-plan", authMiddleware, upgradeMyPlan);

router.get("/google", authMiddleware, googleAuthenticate);
router.get("/google/callback", googleAuthenticateCallback);

export default router;
