import axios from 'axios';

const SPOTIFY_API_BASE = 'https://api.spotify.com/v1';
const SPOTIFY_AUTH_URL = 'https://accounts.spotify.com/api/token';

/**
 * Get a Spotify access token using client credentials flow.
 */
export async function getSpotifyToken() {
  const credentials = Buffer.from(
    `${process.env.SPOTIFY_CLIENT_ID}:${process.env.SPOTIFY_CLIENT_SECRET}`
  ).toString('base64');

  const response = await axios.post(
    SPOTIFY_AUTH_URL,
    'grant_type=client_credentials',
    {
      headers: {
        Authorization: `Basic ${credentials}`,
        'Content-Type': 'application/x-www-form-urlencoded',
      },
    }
  );

  return response.data.access_token;
}

/**
 * Fetch a Spotify playlist by ID.
 */
export async function getPlaylist(playlistId) {
  const token = await getSpotifyToken();

  const response = await axios.get(`${SPOTIFY_API_BASE}/playlists/${playlistId}`, {
    headers: { Authorization: `Bearer ${token}` },
  });

  return response.data;
}

/**
 * Fetch all tracks from a Spotify playlist (handles pagination).
 */
export async function getPlaylistTracks(playlistId) {
  const token = await getSpotifyToken();
  const tracks = [];
  let url = `${SPOTIFY_API_BASE}/playlists/${playlistId}/tracks?limit=100`;

  while (url) {
    const response = await axios.get(url, {
      headers: { Authorization: `Bearer ${token}` },
    });

    const items = response.data.items || [];
    tracks.push(...items.map(({ track }) => ({
      id: track?.id,
      name: track?.name,
      artists: track?.artists?.map((a) => a.name) || [],
      album: track?.album?.name,
      isrc: track?.external_ids?.isrc,
    })));

    url = response.data.next;
  }

  return tracks;
}

/**
 * Extract playlist ID from a Spotify URL.
 */
export function extractPlaylistId(url) {
  const match = url.match(/playlist\/([a-zA-Z0-9]+)/);
  return match ? match[1] : null;
}
