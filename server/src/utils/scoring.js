export function clamp(n, min, max) {
  return Math.min(max, Math.max(min, n));
}

export function roundToInt(n) {
  if (!Number.isFinite(n)) return 0;
  return Math.round(n);
}

export function safeDiv(n, d, fallback = 0) {
  if (!Number.isFinite(n) || !Number.isFinite(d) || d === 0) return fallback;
  return n / d;
}

/**
 * Compute last-N form based on finished matches.
 * @param {any[]} matches
 * @param {number} teamId
 */
export function computeForm(matches, teamId) {
  const form = { played: 0, wins: 0, draws: 0, losses: 0, points: 0 };
  for (const m of matches || []) {
    const homeId = m?.homeTeam?.id;
    const awayId = m?.awayTeam?.id;
    if (homeId !== teamId && awayId !== teamId) continue;
    if (m?.status !== 'FINISHED') continue;
    const homeGoals = m?.score?.fullTime?.home;
    const awayGoals = m?.score?.fullTime?.away;
    if (!Number.isFinite(homeGoals) || !Number.isFinite(awayGoals)) continue;

    form.played += 1;
    const isHome = homeId === teamId;
    const teamGoals = isHome ? homeGoals : awayGoals;
    const oppGoals = isHome ? awayGoals : homeGoals;

    if (teamGoals > oppGoals) {
      form.wins += 1;
      form.points += 3;
    } else if (teamGoals === oppGoals) {
      form.draws += 1;
      form.points += 1;
    } else {
      form.losses += 1;
    }
  }

  const maxPoints = 15;
  const formScore = clamp(safeDiv(form.points, maxPoints, 0), 0, 1);
  return { ...form, formScore };
}

function isTeamHome(match, teamId) {
  return match?.homeTeam?.id === teamId;
}

/**
 * Compute form restricted to when the team played home or away.
 * @param {any[]} matches
 * @param {number} teamId
 * @param {'HOME'|'AWAY'} side
 */
export function computeFormBySide(matches, teamId, side) {
  const filtered = (matches || []).filter((m) => {
    if (m?.status !== 'FINISHED') return false;
    if (side === 'HOME') return isTeamHome(m, teamId);
    return m?.awayTeam?.id === teamId;
  });
  return computeForm(filtered, teamId);
}

/**
 * Average goals scored/conceded over finished matches.
 * @param {any[]} matches
 * @param {number} teamId
 */
export function computeGoalAverages(matches, teamId) {
  let played = 0;
  let scored = 0;
  let conceded = 0;

  for (const m of matches || []) {
    const homeId = m?.homeTeam?.id;
    const awayId = m?.awayTeam?.id;
    if (homeId !== teamId && awayId !== teamId) continue;
    if (m?.status !== 'FINISHED') continue;

    const homeGoals = m?.score?.fullTime?.home;
    const awayGoals = m?.score?.fullTime?.away;
    if (!Number.isFinite(homeGoals) || !Number.isFinite(awayGoals)) continue;

    const isHome = homeId === teamId;
    scored += isHome ? homeGoals : awayGoals;
    conceded += isHome ? awayGoals : homeGoals;
    played += 1;
  }

  return {
    played,
    avgScored: safeDiv(scored, played, 0),
    avgConceded: safeDiv(conceded, played, 0),
  };
}

/**
 * Average goals scored/conceded restricted to when the team played home or away.
 * @param {any[]} matches
 * @param {number} teamId
 * @param {'HOME'|'AWAY'} side
 */
export function computeGoalAveragesBySide(matches, teamId, side) {
  const filtered = (matches || []).filter((m) => {
    if (m?.status !== 'FINISHED') return false;
    if (side === 'HOME') return isTeamHome(m, teamId);
    return m?.awayTeam?.id === teamId;
  });
  return computeGoalAverages(filtered, teamId);
}

/**
 * Extract league position & goal difference for a team.
 * @param {any} standingsResp
 * @param {number} teamId
 */
export function computeStandingsMetrics(standingsResp, teamId) {
  const standings = standingsResp?.standings || [];
  const totalTable = standings.find((s) => s?.type === 'TOTAL') || standings[0];
  const table = totalTable?.table || [];

  const entry = table.find((row) => row?.team?.id === teamId);
  if (!entry) return null;

  const positions = table
    .map((row) => row?.position)
    .filter((p) => Number.isFinite(p));

  const goalDiffs = table
    .map((row) => row?.goalDifference)
    .filter((gd) => Number.isFinite(gd));

  const tableSize = Math.max(positions.length, table.length, 1);
  const position = entry.position;
  const points = entry.points;
  const playedGames = entry.playedGames;
  const won = entry.won;
  const draw = entry.draw;
  const lost = entry.lost;
  const goalsFor = entry.goalsFor;
  const goalsAgainst = entry.goalsAgainst;
  const goalDifference = entry.goalDifference;

  const positionScore = Number.isFinite(position)
    ? clamp(1 - safeDiv(position - 1, tableSize - 1, 0), 0, 1)
    : null;

  const minGd = goalDiffs.length ? Math.min(...goalDiffs) : null;
  const maxGd = goalDiffs.length ? Math.max(...goalDiffs) : null;
  const goalDiffScore =
    Number.isFinite(goalDifference) && Number.isFinite(minGd) && Number.isFinite(maxGd) && maxGd !== minGd
      ? clamp((goalDifference - minGd) / (maxGd - minGd), 0, 1)
      : null;

  return {
    position,
    points,
    playedGames,
    won,
    draw,
    lost,
    goalsFor,
    goalsAgainst,
    goalDifference,
    positionScore,
    goalDiffScore,
    tableSize,
  };
}

/**
 * @param {{ teamAvgScored: number, opponentAvgConceded: number }} inputs
 */
export function expectedGoals({ teamAvgScored, opponentAvgConceded }) {
  const a = Number.isFinite(teamAvgScored) ? teamAvgScored : 0;
  const b = Number.isFinite(opponentAvgConceded) ? opponentAvgConceded : 0;
  return clamp((a + b) / 2, 0, 6);
}

/**
 * Convert weighted factors into probabilities.
 * Uses a bounded draw model based on how close the teams are.
 * @param {{ home: { score: number }, away: { score: number } }} inputs
 */
export function toProbabilities(inputs) {
  const sHome = clamp(inputs?.home?.score ?? 0.5, 0.0001, 10);
  const sAway = clamp(inputs?.away?.score ?? 0.5, 0.0001, 10);

  const diff = Math.abs(sHome - sAway);
  const draw = clamp(0.3 - diff * 0.5, 0.1, 0.35);

  const total = sHome + sAway;
  const nonDraw = 1 - draw;
  const home = nonDraw * (sHome / total);
  const away = nonDraw * (sAway / total);

  // Numeric safety: ensure 0..1 and totals within float tolerance.
  return {
    home: clamp(home, 0, 1),
    draw: clamp(draw, 0, 1),
    away: clamp(away, 0, 1),
  };
}

export function pct(n) {
  return Math.round(clamp(n, 0, 1) * 100);
}
