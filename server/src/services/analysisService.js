import {
  computeForm,
  computeFormBySide,
  computeGoalAverages,
  computeGoalAveragesBySide,
  computeStandingsMetrics,
  expectedGoals,
  pct,
  roundToInt,
  toProbabilities,
  clamp,
} from '../utils/scoring.js';

function toReferees(match) {
  const refs = match?.referees || [];
  return refs
    .map((r) => ({
      id: r?.id ?? null,
      name: r?.name || null,
      nationality: r?.nationality || null,
      type: r?.type || null,
    }))
    .filter((r) => r.name);
}

function compactMatchForClient(match) {
  return {
    id: match?.id,
    utcDate: match?.utcDate,
    status: match?.status,
    matchday: match?.matchday ?? null,
    stage: match?.stage ?? null,
    group: match?.group ?? null,
    area: match?.area ? { id: match.area.id, name: match.area.name, code: match.area.code } : null,
    competition: match?.competition
      ? {
          id: match.competition.id,
          name: match.competition.name,
          code: match.competition.code,
          emblem: match.competition.emblem || null,
        }
      : null,
    homeTeam: match?.homeTeam
      ? {
          id: match.homeTeam.id,
          name: match.homeTeam.name,
          shortName: match.homeTeam.shortName || null,
          crest: match.homeTeam.crest || null,
        }
      : null,
    awayTeam: match?.awayTeam
      ? {
          id: match.awayTeam.id,
          name: match.awayTeam.name,
          shortName: match.awayTeam.shortName || null,
          crest: match.awayTeam.crest || null,
        }
      : null,
    venue: match?.venue || null,
    referees: toReferees(match),
  };
}

function compactRecentMatchForTeam(match, teamId) {
  const isHome = match?.homeTeam?.id === teamId;
  const opponent = isHome ? match?.awayTeam : match?.homeTeam;
  const ftHome = match?.score?.fullTime?.home;
  const ftAway = match?.score?.fullTime?.away;
  const teamGoals = isHome ? ftHome : ftAway;
  const oppGoals = isHome ? ftAway : ftHome;

  let outcome = null;
  if (Number.isFinite(teamGoals) && Number.isFinite(oppGoals)) {
    if (teamGoals > oppGoals) outcome = 'W';
    else if (teamGoals === oppGoals) outcome = 'D';
    else outcome = 'L';
  }

  return {
    id: match?.id,
    utcDate: match?.utcDate,
    side: isHome ? 'HOME' : 'AWAY',
    opponent: opponent ? { id: opponent.id, name: opponent.name, crest: opponent.crest || null } : null,
    score: { for: Number.isFinite(teamGoals) ? teamGoals : null, against: Number.isFinite(oppGoals) ? oppGoals : null },
    outcome,
  };
}

function computeInsightStrings({ home, away, h2h }) {
  const insights = [];

  const add = (s) => {
    if (s && !insights.includes(s)) insights.push(s);
  };

  if (home?.form?.formScore > 0.8) add(`${home.name} are in excellent form (last 5).`);
  else if (home?.form?.formScore < 0.3) add(`${home.name} are struggling for results (last 5).`);

  if (away?.form?.formScore > 0.8) add(`${away.name} are in excellent form (last 5).`);
  else if (away?.form?.formScore < 0.3) add(`${away.name} are struggling for results (last 5).`);

  if (home?.goals?.avgConceded > 1.5) add(`${home.name} show defensive weakness (concede frequently).`);
  if (away?.goals?.avgConceded > 1.5) add(`${away.name} show defensive weakness (concede frequently).`);

  if (Number.isFinite(home?.table?.position) && Number.isFinite(away?.table?.position)) {
    if (home.table.position <= 3 && away.table.position >= 10) add(`Top side vs lower-table clash.`);
    if (away.table.position <= 3 && home.table.position >= 10) add(`Top side vs lower-table clash.`);
  }

  if (h2h?.recent?.length) {
    const { homeWins, awayWins, draws } = h2h.summary;
    if (homeWins >= 4) add(`${home.name} have dominated recent head-to-head meetings.`);
    if (awayWins >= 4) add(`${away.name} have dominated recent head-to-head meetings.`);
    if (draws >= 3) add(`Recent head-to-head meetings trend toward draws.`);
  }

  return insights.slice(0, 6);
}

function summarizeHeadToHead(matches, homeTeamId, awayTeamId) {
  const recent = (matches || []).slice(0, 5);
  let homeWins = 0;
  let awayWins = 0;
  let draws = 0;

  for (const m of recent) {
    if (m?.status !== 'FINISHED') continue;
    const homeGoals = m?.score?.fullTime?.home;
    const awayGoals = m?.score?.fullTime?.away;
    if (!Number.isFinite(homeGoals) || !Number.isFinite(awayGoals)) continue;

    const isHomeHome = m?.homeTeam?.id === homeTeamId;
    if (homeGoals === awayGoals) {
      draws += 1;
    } else if (homeGoals > awayGoals) {
      if (isHomeHome) homeWins += 1;
      else awayWins += 1;
    } else {
      if (isHomeHome) awayWins += 1;
      else homeWins += 1;
    }
  }

  return {
    recent: recent.map((m) => ({
      id: m.id,
      utcDate: m.utcDate,
      homeTeam: { id: m.homeTeam?.id, name: m.homeTeam?.name, crest: m.homeTeam?.crest || null },
      awayTeam: { id: m.awayTeam?.id, name: m.awayTeam?.name, crest: m.awayTeam?.crest || null },
      score: {
        home: m?.score?.fullTime?.home ?? null,
        away: m?.score?.fullTime?.away ?? null,
      },
    })),
    summary: { homeWins, awayWins, draws },
  };
}

function buildTableContext(homeTable, awayTable) {
  const notes = [];
  const add = (s) => {
    if (s && !notes.includes(s)) notes.push(s);
  };

  if (homeTable?.position && awayTable?.position) {
    const gap = Math.abs(homeTable.position - awayTable.position);
    if (gap >= 10) add('Big gap in league positions.');
    if (homeTable.position <= 4 || awayTable.position <= 4) add('Top-four race impact.');
    if (homeTable.position >= 18 || awayTable.position >= 18) add('Relegation zone pressure.');
  }

  return { notes };
}

function buildDataQuality({ homeForm, awayForm, homeTable, awayTable, h2h }) {
  const notes = [];
  let score = 100;

  const add = (s, penalty) => {
    if (s && !notes.includes(s)) notes.push(s);
    score -= penalty;
  };

  if ((homeForm?.played || 0) < 5) add('Limited recent home team match sample.', 15);
  if ((awayForm?.played || 0) < 5) add('Limited recent away team match sample.', 15);
  if (!homeTable || !awayTable) add('Standings not available for this competition.', 20);
  if (!(h2h?.recent?.length || 0)) add('No recent head-to-head data found.', 10);

  score = clamp(score, 0, 100);
  return { score, notes };
}

/**
 * @param {{ football: import('./footballService.js').FootballService }} deps
 */
export class AnalysisService {
  constructor(deps) {
    this.football = deps.football;
  }

  /**
   * @param {number|string} matchId
   */
  async analyzeMatch(matchId) {
    const matchResp = await this.football.getMatch(matchId);
    // Football-Data's /matches/{id} returns the match object at the top level.
    // Some SDKs/docs show a { match } wrapper, so handle both shapes.
    const match = matchResp?.match || matchResp;
    if (!match) {
      const err = new Error('Match not found');
      err.status = 404;
      throw err;
    }

    const homeTeamId = match?.homeTeam?.id;
    const awayTeamId = match?.awayTeam?.id;
    const competitionId = match?.competition?.id;
    if (!homeTeamId || !awayTeamId) {
      const err = new Error('Match is missing team information');
      err.status = 422;
      throw err;
    }

    const [homeMatchesResp, awayMatchesResp, standingsResp] = await Promise.all([
      this.football.getTeamMatches(homeTeamId, { limit: 5, status: 'FINISHED' }),
      this.football.getTeamMatches(awayTeamId, { limit: 5, status: 'FINISHED' }),
      competitionId ? this.football.getStandings(competitionId) : Promise.resolve(null),
    ]);

    // Head-to-head derived from a larger recent set.
    const h2hSourceResp = await this.football.getTeamMatches(homeTeamId, { limit: 50, status: 'FINISHED' });
    const h2hMatches = (h2hSourceResp?.matches || []).filter((m) => {
      const h = m?.homeTeam?.id;
      const a = m?.awayTeam?.id;
      return (h === homeTeamId && a === awayTeamId) || (h === awayTeamId && a === homeTeamId);
    });

    const homeMatches = homeMatchesResp?.matches || [];
    const awayMatches = awayMatchesResp?.matches || [];

    const homeForm = computeForm(homeMatches, homeTeamId);
    const awayForm = computeForm(awayMatches, awayTeamId);

    const homeGoals = computeGoalAverages(homeMatches, homeTeamId);
    const awayGoals = computeGoalAverages(awayMatches, awayTeamId);

    const homeFormHome = computeFormBySide(homeMatches, homeTeamId, 'HOME');
    const awayFormAway = computeFormBySide(awayMatches, awayTeamId, 'AWAY');
    const homeGoalsHome = computeGoalAveragesBySide(homeMatches, homeTeamId, 'HOME');
    const awayGoalsAway = computeGoalAveragesBySide(awayMatches, awayTeamId, 'AWAY');

    const homeTable = standingsResp ? computeStandingsMetrics(standingsResp, homeTeamId) : null;
    const awayTable = standingsResp ? computeStandingsMetrics(standingsResp, awayTeamId) : null;

    const homeFactor = {
      formScore: homeForm.formScore,
      goalDiffScore: homeTable?.goalDiffScore ?? 0.5,
      tablePositionScore: homeTable?.positionScore ?? 0.5,
      homeAdvantage: 1,
    };
    const awayFactor = {
      formScore: awayForm.formScore,
      goalDiffScore: awayTable?.goalDiffScore ?? 0.5,
      tablePositionScore: awayTable?.positionScore ?? 0.5,
      homeAdvantage: 0,
    };

    const score = (f) =>
      clamp(
        f.formScore * 0.4 +
          f.goalDiffScore * 0.2 +
          f.tablePositionScore * 0.2 +
          f.homeAdvantage * 0.2,
        0,
        1,
      );

    const probs = toProbabilities({
      home: { score: score(homeFactor) },
      away: { score: score(awayFactor) },
    });

    const homeXg = expectedGoals({ teamAvgScored: homeGoals.avgScored, opponentAvgConceded: awayGoals.avgConceded });
    const awayXg = expectedGoals({ teamAvgScored: awayGoals.avgScored, opponentAvgConceded: homeGoals.avgConceded });
    const predictedScore = {
      home: clamp(roundToInt(homeXg), 0, 6),
      away: clamp(roundToInt(awayXg), 0, 6),
    };

    const h2h = summarizeHeadToHead(h2hMatches, homeTeamId, awayTeamId);

    const homeName = match?.homeTeam?.name || 'Home';
    const awayName = match?.awayTeam?.name || 'Away';

    const insights = computeInsightStrings({
      home: { name: homeName, form: homeForm, goals: homeGoals, table: homeTable },
      away: { name: awayName, form: awayForm, goals: awayGoals, table: awayTable },
      h2h,
    });

    const tableContext = buildTableContext(homeTable, awayTable);
    const dataQuality = buildDataQuality({ homeForm, awayForm, homeTable, awayTable, h2h });

    return {
      match: compactMatchForClient(match),
      tableContext,
      dataQuality,
      winProbability: { home: pct(probs.home), draw: pct(probs.draw), away: pct(probs.away) },
      predictedScore,
      insights,
      breakdown: {
        home: {
          form: homeForm,
          formHome: homeFormHome,
          goals: homeGoals,
          goalsHome: homeGoalsHome,
          table: homeTable,
          factors: homeFactor,
          recentMatches: homeMatches.slice(0, 5).map((m) => compactRecentMatchForTeam(m, homeTeamId)),
        },
        away: {
          form: awayForm,
          formAway: awayFormAway,
          goals: awayGoals,
          goalsAway: awayGoalsAway,
          table: awayTable,
          factors: awayFactor,
          recentMatches: awayMatches.slice(0, 5).map((m) => compactRecentMatchForTeam(m, awayTeamId)),
        },
        headToHead: h2h,
      },
    };
  }
}
