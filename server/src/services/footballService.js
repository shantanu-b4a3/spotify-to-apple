import axios from 'axios';
import { TtlCache } from '../utils/cache.js';

const BASE_URL = 'https://api.football-data.org/v4';

function requireApiKey() {
  const key = process.env.FOOTBALL_DATA_API_KEY;
  if (!key) {
    const err = new Error('Missing FOOTBALL_DATA_API_KEY in server environment');
    err.status = 500;
    throw err;
  }
  return key;
}

function toAxiosErrorMessage(err) {
  const status = err?.response?.status;
  const message =
    err?.response?.data?.message ||
    err?.response?.data?.error ||
    err?.message ||
    'Football-Data request failed';
  return status ? `${message} (HTTP ${status})` : message;
}

export class FootballService {
  constructor() {
    this.http = axios.create({
      baseURL: BASE_URL,
      timeout: 10_000,
    });

    // Cache responses to reduce rate-limit pressure.
    const defaultTtlMs = Number(process.env.FOOTBALL_CACHE_TTL_MS || 60_000);
    this.cache = new TtlCache({
      defaultTtlMs: Number.isFinite(defaultTtlMs) ? defaultTtlMs : 60_000,
      maxEntries: 1000,
    });
  }

  authHeaders() {
    return { 'X-Auth-Token': requireApiKey() };
  }

  /**
   * @param {{ status?: string | string[], competitionId?: number|string, dateFrom?: string, dateTo?: string }} opts
   */
  async getMatches(opts = {}) {
    const statusInput = opts.status || 'SCHEDULED';
    const status = Array.isArray(statusInput) ? statusInput.join(',') : statusInput;
    const competitionId = opts.competitionId ? String(opts.competitionId) : '';
    const dateFrom = opts.dateFrom || '';
    const dateTo = opts.dateTo || '';
    const cacheKey = `matches:${status}:${competitionId}:${dateFrom}:${dateTo}`;
    const cached = this.cache.get(cacheKey);
    if (cached) return cached;

    try {
      const params = { status };
      if (dateFrom) params.dateFrom = dateFrom;
      if (dateTo) params.dateTo = dateTo;

      // Using the competition-specific endpoint tends to be more reliable for
      // getting upcoming fixtures for a single league (and avoids default windows).
      const url = competitionId ? `/competitions/${competitionId}/matches` : '/matches';

      const { data } = await this.http.get(url, { params, headers: this.authHeaders() });
      this.cache.set(cacheKey, data, 30_000);
      return data;
    } catch (err) {
      const e = new Error(toAxiosErrorMessage(err));
      e.status = err?.response?.status || 502;
      throw e;
    }
  }

  /**
   * @param {number|string} matchId
   */
  async getMatch(matchId) {
    const id = String(matchId);
    const cacheKey = `match:${id}`;
    const cached = this.cache.get(cacheKey);
    if (cached) return cached;

    try {
      const { data } = await this.http.get(`/matches/${id}`, { headers: this.authHeaders() });
      this.cache.set(cacheKey, data, 60_000);
      return data;
    } catch (err) {
      const e = new Error(toAxiosErrorMessage(err));
      e.status = err?.response?.status || 502;
      throw e;
    }
  }

  /**
   * @param {number|string} teamId
   * @param {{ limit?: number, status?: string }} [opts]
   */
  async getTeamMatches(teamId, opts = {}) {
    const id = String(teamId);
    const limit = Number.isFinite(opts.limit) ? opts.limit : 5;
    const status = opts.status || 'FINISHED';
    const cacheKey = `teamMatches:${id}:${status}:${limit}`;
    const cached = this.cache.get(cacheKey);
    if (cached) return cached;

    try {
      const { data } = await this.http.get(`/teams/${id}/matches`, {
        params: { limit, status },
        headers: this.authHeaders(),
      });
      this.cache.set(cacheKey, data, 5 * 60_000);
      return data;
    } catch (err) {
      const e = new Error(toAxiosErrorMessage(err));
      e.status = err?.response?.status || 502;
      throw e;
    }
  }

  /**
   * @param {number|string} competitionId
   */
  async getStandings(competitionId) {
    const id = String(competitionId);
    const cacheKey = `standings:${id}`;
    const cached = this.cache.get(cacheKey);
    if (cached) return cached;

    try {
      const { data } = await this.http.get(`/competitions/${id}/standings`, { headers: this.authHeaders() });
      this.cache.set(cacheKey, data, 10 * 60_000);
      return data;
    } catch (err) {
      const e = new Error(toAxiosErrorMessage(err));
      e.status = err?.response?.status || 502;
      throw e;
    }
  }

  /**
   * @param {number|string} competitionId
   */
  async getCompetition(competitionId) {
    const id = String(competitionId);
    const cacheKey = `competition:${id}`;
    const cached = this.cache.get(cacheKey);
    if (cached) return cached;

    try {
      const { data } = await this.http.get(`/competitions/${id}`, { headers: this.authHeaders() });
      // Emblems/metadata change rarely.
      this.cache.set(cacheKey, data, 24 * 60 * 60_000);
      return data;
    } catch (err) {
      const e = new Error(toAxiosErrorMessage(err));
      e.status = err?.response?.status || 502;
      throw e;
    }
  }
}
