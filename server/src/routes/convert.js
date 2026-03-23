import { Router } from 'express';
import { getPlaylistTracks, getPlaylist, extractPlaylistId } from '../services/spotifyService.js';
import { resolveTrack } from '../services/appleMusicService.js';

const router = Router();

// POST /api/convert
// Body: { spotifyUrl: string, storefront?: string }
router.post('/', async (req, res, next) => {
  try {
    const { spotifyUrl, storefront = 'us' } = req.body;

    if (!spotifyUrl) {
      return res.status(400).json({ error: 'spotifyUrl is required' });
    }

    const playlistId = extractPlaylistId(spotifyUrl);
    if (!playlistId) {
      return res.status(400).json({ error: 'Invalid Spotify playlist URL' });
    }

    const [playlist, tracks] = await Promise.all([
      getPlaylist(playlistId),
      getPlaylistTracks(playlistId),
    ]);

    // Resolve all tracks concurrently (batched to avoid rate limits)
    const BATCH_SIZE = 10;
    const results = [];

    for (let i = 0; i < tracks.length; i += BATCH_SIZE) {
      const batch = tracks.slice(i, i + BATCH_SIZE);
      const resolved = await Promise.all(
        batch.map((track) => resolveTrack(track, storefront))
      );
      results.push(...resolved);
    }

    const matched = results.filter((r) => r.matched);
    const unmatched = results.filter((r) => !r.matched);

    res.json({
      playlist: {
        id: playlist.id,
        name: playlist.name,
        description: playlist.description,
        imageUrl: playlist.images?.[0]?.url,
        owner: playlist.owner?.display_name,
      },
      stats: {
        total: results.length,
        matched: matched.length,
        unmatched: unmatched.length,
        matchRate: results.length > 0
          ? Math.round((matched.length / results.length) * 100)
          : 0,
      },
      tracks: results,
    });
  } catch (err) {
    next(err);
  }
});

export default router;
