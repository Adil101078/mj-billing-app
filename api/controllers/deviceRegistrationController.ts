import { Request, Response } from "express";
import SmartConnectDevice from "../models/SmartConnectDevice";

// Tell whether a device is registered: GET /api/v1/device-registration?deviceId=...
export const checkDeviceRegistration = async (req: Request, res: Response) => {
  const { deviceId } = req.query;

  // Only accept a single plain string, so query tricks can't reach the database
  if (typeof deviceId !== "string" || !deviceId.trim()) {
    return res.status(400).json({ message: "deviceId is required" });
  }

  try {
    const device = await SmartConnectDevice.exists({ deviceId: deviceId.trim() });
    res.json({ exists: device !== null });
  } catch (error: any) {
    console.error("Error checking device registration:", error?.message || error);
    res.status(500).json({ message: "Could not check device registration right now" });
  }
};

// Register a device (admin only): POST /api/v1/device-registration { "deviceId": "..." }
// Safe to repeat: an already registered device returns 200 instead of an error.
export const registerDevice = async (req: Request, res: Response) => {
  const deviceId = req.body?.deviceId;

  if (typeof deviceId !== "string" || !deviceId.trim()) {
    return res.status(400).json({ message: "deviceId is required" });
  }

  try {
    const existing = await SmartConnectDevice.findOne({ deviceId: deviceId.trim() });
    if (existing) {
      return res.status(200).json({ created: false, device: existing });
    }

    const device = await SmartConnectDevice.create({ deviceId: deviceId.trim() });
    res.status(201).json({ created: true, device });
  } catch (error: any) {
    // Two requests for the same new device at once: the unique index stops the second
    if (error?.code === 11000) {
      const device = await SmartConnectDevice.findOne({ deviceId: deviceId.trim() });
      return res.status(200).json({ created: false, device });
    }
    console.error("Error registering device:", error?.message || error);
    res.status(500).json({ message: "Could not register the device right now" });
  }
};
