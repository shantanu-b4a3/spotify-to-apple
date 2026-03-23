import { FootballService } from '../services/footballService.js';
import { AnalysisService } from '../services/analysisService.js';

const football = new FootballService();
const analysis = new AnalysisService({ football });

export const competitions = [
  { id: 2021, name: 'Premier League', code: 'PL' },
  { id: 2014, name: 'La Liga', code: 'PD' },
  { id: 2002, name: 'Bundesliga', code: 'BL1' },
  { id: 2019, name: 'Serie A', code: 'SA' },
  { id: 2015, name: 'Ligue 1', code: 'FL1' },
  { id: 2001, name: 'UEFA Champions League', code: 'CL' },
];

export async function listCompetitions(_req, res, next) {
  try {
    const enriched = await Promise.all(
      competitions.map(async (c) => {
        try {
          const data = await football.getCompetition(c.id);
          const comp = data?.competition || data;
          return {
            ...c,
            emblem: comp?.emblem || null,
            area: comp?.area ? { id: comp.area.id, name: comp.area.name, code: comp.area.code } : null,
          };
        } catch {
          return { ...c, emblem: null, area: null };
        }
      }),
    );

    res.json({ competitions: enriched });
  } catch (err) {
    next(err);
  }
}

export async function listUpcomingMatches(req, res, next) {
  try {
    const competitionId = req.query.competitionId ? Number(req.query.competitionId) : undefined;
    const dateFrom = typeof req.query.dateFrom === 'string' ? req.query.dateFrom : '';
    const dateTo = typeof req.query.dateTo === 'string' ? req.query.dateTo : '';

    const todayUtc = new Date();
    const yyyyMmDd = (d) => d.toISOString().slice(0, 10);
    const defaultFrom = yyyyMmDd(todayUtc);
    const plusDays = new Date(todayUtc.getTime() + 30 * 24 * 60 * 60 * 1000);
    const defaultTo = yyyyMmDd(plusDays);

    // Football-Data commonly marks upcoming fixtures as TIMED (not only SCHEDULED).
    const data = await football.getMatches({
      status: ['SCHEDULED', 'TIMED'],
      competitionId,
      dateFrom: dateFrom || defaultFrom,
      dateTo: dateTo || defaultTo,
    });
    const matches = (data?.matches || []).map((m) => ({
      id: m.id,
      utcDate: m.utcDate,
      status: m.status,
      matchday: m.matchday ?? null,
      stage: m.stage ?? null,
      group: m.group ?? null,
      venue: m.venue || null,
      competition: m.competition
        ? {
            id: m.competition.id,
            name: m.competition.name,
            code: m.competition.code,
            emblem: m.competition.emblem || null,
          }
        : null,
      homeTeam: m.homeTeam
        ? { id: m.homeTeam.id, name: m.homeTeam.name, shortName: m.homeTeam.shortName || null, crest: m.homeTeam.crest || null }
        : null,
      awayTeam: m.awayTeam
        ? { id: m.awayTeam.id, name: m.awayTeam.name, shortName: m.awayTeam.shortName || null, crest: m.awayTeam.crest || null }
        : null,
    }));

    res.json({ matches });
  } catch (err) {
    next(err);
  }
}

export async function analyzeMatch(req, res, next) {
  try {
    const matchId = req.body?.matchId;
    if (!matchId) return res.status(400).json({ error: 'matchId is required' });

    const result = await analysis.analyzeMatch(matchId);
    res.json(result);
  } catch (err) {
    next(err);
  }
}
