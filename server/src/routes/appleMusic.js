import { Router } from 'express';
import { generateAppleToken, searchByNameAndArtist } from '../services/appleMusicService.js';

const router = Router();

// GET /api/apple/token — returns a developer token for MusicKit JS on the client
router.get('/token', (_req, res, next) => {
  try {
    const token = generateAppleToken();
    res.json({ token });
  } catch (err) {
    next(err);
  }
});

// GET /api/apple/search?name=<name>&artist=<artist>&storefront=<storefront>
router.get('/search', async (req, res, next) => {
  try {
    const { name, artist, storefront = 'us' } = req.query;
    if (!name) return res.status(400).json({ error: 'name query param is required' });

    const result = await searchByNameAndArtist(name, artist || '', storefront);
    if (!result) return res.status(404).json({ error: 'Track not found on Apple Music' });

    res.json(result);
  } catch (err) {
    next(err);
  }
});

export default router;
