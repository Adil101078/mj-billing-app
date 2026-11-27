import { Request, Response } from "express";
import { getShopRateDailyRanges, getShopRates } from "../services/shopRateService";
import { getMcxSnapshot } from "../services/mcxFeedService";

// Get the shop's current gold rates with today's changes
export const getMarketRates = async (req: Request, res: Response) => {
  try {
    const result = await getShopRates();
    res.json({ rates: result.data, fetchedAt: result.fetchedAt, stale: result.stale });
  } catch (error: any) {
    console.error("Error fetching market rates:", error?.message || error);
    res.status(502).json({ message: "Could not load gold rates right now" });
  }
};

// Get the daily high/low for each rate over the last 30 days
export const getMarketRateDailyRanges = async (req: Request, res: Response) => {
  try {
    const result = await getShopRateDailyRanges();
    res.json({ items: result.data, fetchedAt: result.fetchedAt, stale: result.stale });
  } catch (error: any) {
    console.error("Error fetching rate history:", error?.message || error);
    res.status(502).json({ message: "Could not load rate history right now" });
  }
};

// Get live GOLD MCX and SILVER MCX prices
export const getMcxRates = async (req: Request, res: Response) => {
  try {
    res.json(await getMcxSnapshot());
  } catch (error: any) {
    console.error("Error fetching MCX rates:", error?.message || error);
    res.status(502).json({ message: "Could not load MCX prices right now" });
  }
};
