import express from 'express';
import {
  getMarketRates,
  getMarketRateDailyRanges,
  getMcxRates,
} from '../controllers/marketRateController';

const router = express.Router();

router.get('/', getMarketRates);
router.get('/daily-range', getMarketRateDailyRanges);
router.get('/mcx', getMcxRates);

export default router;
