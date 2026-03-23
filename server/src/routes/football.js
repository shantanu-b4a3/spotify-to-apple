import { Router } from 'express';
import { rateLimit } from '../middleware/rateLimit.js';
import { analyzeMatch, listCompetitions, listUpcomingMatches } from '../controllers/matchController.js';

const router = Router();

// Keep these low by default to avoid blowing through Football-Data's quota.
const windowMs = Number(process.env.RATE_LIMIT_WINDOW_MS || 60_000);
const max = Number(process.env.RATE_LIMIT_MAX || 60);

router.use(rateLimit({ windowMs, max }));

router.get('/competitions', listCompetitions);
router.get('/matches', listUpcomingMatches);
router.post('/analyze', analyzeMatch);

export default router;

