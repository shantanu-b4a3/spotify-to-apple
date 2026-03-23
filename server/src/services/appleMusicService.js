import axios from 'axios';
import jwt from 'jsonwebtoken';

const APPLE_MUSIC_API_BASE = 'https://api.music.apple.com/v1';

/**
 * Generate an Apple Music developer token (JWT).
 * Requires APPLE_TEAM_ID, APPLE_KEY_ID, and APPLE_PRIVATE_KEY env vars.
 */
export function generateAppleToken() {
  const privateKey = process.env.APPLE_PRIVATE_KEY?.replace(/\\n/g, '\n');

  const token = jwt.sign({}, privateKey, {
    algorithm: 'ES256',
    expiresIn: '1h',
    issuer: process.env.APPLE_TEAM_ID,
    header: {
      alg: 'ES256',
      kid: process.env.APPLE_KEY_ID,
    },
  });

  return token;
}

/**
 * Search Apple Music catalog for a track by ISRC (most accurate).
 */
export async function searchByIsrc(isrc, storefront = 'us') {
  const token = generateAppleToken();

  try {
    const response = await axios.get(
      `${APPLE_MUSIC_API_BASE}/catalog/${storefront}/songs`,
      {
        headers: { Authorization: `Bearer ${token}` },
        params: { 'filter[isrc]': isrc },
      }
    );

    const songs = response.data?.data;
    return songs?.length > 0 ? songs[0] : null;
  } catch {
    return null;
  }
}

/**
 * Search Apple Music catalog for a track by name and artist.
 */
export async function searchByNameAndArtist(name, artist, storefront = 'us') {
  const token = generateAppleToken();

  const query = `${name} ${artist}`.trim();

  const response = await axios.get(
    `${APPLE_MUSIC_API_BASE}/catalog/${storefront}/search`,
    {
      headers: { Authorization: `Bearer ${token}` },
      params: {
        term: query,
        types: 'songs',
        limit: 5,
      },
    }
  );

  const songs = response.data?.results?.songs?.data;
  return songs?.length > 0 ? songs[0] : null;
}

/**
 * Resolve a Spotify track to an Apple Music track.
 * Tries ISRC first, falls back to name/artist search.
 */
export async function resolveTrack(track, storefront = 'us') {
  let appleTrack = null;

  if (track.isrc) {
    appleTrack = await searchByIsrc(track.isrc, storefront);
  }

  if (!appleTrack && track.name && track.artists?.length > 0) {
    appleTrack = await searchByNameAndArtist(track.name, track.artists[0], storefront);
  }

  if (!appleTrack) {
    return { matched: false, spotifyTrack: track, appleTrack: null };
  }

  return {
    matched: true,
    spotifyTrack: track,
    appleTrack: {
      id: appleTrack.id,
      name: appleTrack.attributes?.name,
      artist: appleTrack.attributes?.artistName,
      album: appleTrack.attributes?.albumName,
      url: appleTrack.attributes?.url,
    },
  };
}
