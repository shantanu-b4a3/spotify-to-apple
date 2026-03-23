import axios from 'axios';

const api = axios.create({
  baseURL: '/api',
  headers: { 'Content-Type': 'application/json' },
});

/**
 * Convert a Spotify playlist URL to Apple Music equivalents.
 * @param {string} spotifyUrl
 * @param {string} storefront - e.g. 'us', 'gb'
 */
export async function convertPlaylist(spotifyUrl, storefront = 'us') {
  const { data } = await api.post('/convert', { spotifyUrl, storefront });
  return data;
}

/**
 * Fetch Spotify playlist metadata and tracks without converting.
 * @param {string} url
 */
export async function fetchSpotifyPlaylist(url) {
  const { data } = await api.get('/spotify/playlist', { params: { url } });
  return data;
}

// ─────────────────────────────────────────────────────────────────────────────
// MatchIQ (Football match analyzer)
// ─────────────────────────────────────────────────────────────────────────────

export async function fetchCompetitions() {
  const { data } = await api.get('/football/competitions');
  return data.competitions || [];
}

export async function fetchUpcomingMatches(competitionId) {
  const { data } = await api.get('/football/matches', { params: { competitionId } });
  return data.matches || [];
}

export async function analyzeMatch(matchId) {
  const { data } = await api.post('/football/analyze', { matchId });
  return data;
}
