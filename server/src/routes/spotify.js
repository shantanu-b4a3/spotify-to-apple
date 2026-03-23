import { Router } from 'express';
import { getPlaylist, getPlaylistTracks, extractPlaylistId } from '../services/spotifyService.js';

const router = Router();

// GET /api/spotify/playlist?url=<spotify_playlist_url>
router.get('/playlist', async (req, res, next) => {
  try {
    const { url } = req.query;
    if (!url) return res.status(400).json({ error: 'url query param is required' });

    const playlistId = extractPlaylistId(url);
    if (!playlistId) return res.status(400).json({ error: 'Invalid Spotify playlist URL' });

    const playlist = await getPlaylist(playlistId);
    const tracks = await getPlaylistTracks(playlistId);

    res.json({
      id: playlist.id,
      name: playlist.name,
      description: playlist.description,
      imageUrl: playlist.images?.[0]?.url,
      owner: playlist.owner?.display_name,
      trackCount: tracks.length,
      tracks,
    });
  } catch (err) {
    next(err);
  }
});

export default router;
