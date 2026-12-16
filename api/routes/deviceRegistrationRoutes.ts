import express from "express";
import {
  checkDeviceRegistration,
  registerDevice,
} from "../controllers/deviceRegistrationController";
import { authMiddleware } from "../middleware/auth";

const router = express.Router();

// Public: devices call this before they have any login
router.get("/", checkDeviceRegistration);

// Protected: only a logged-in admin can register a device
router.post("/", authMiddleware, registerDevice);

export default router;
