import type {
  FootballSimResult,
  MatchItem,
  NbaSimResult,
  ScenarioMode,
  ScoreBucket,
  SimResult,
  SimulationOverrides,
} from '../types/sports';
import { DEFAULT_OVERRIDES } from '../types/sports';
import { dixonColesAdjustment, poissonPmf } from './probability';

/** Generador de números pseudoaleatorios rápido y reproducible (Mulberry32). */
function mulberry32(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function samplePoisson(lambda: number, rand: () => number): number {
  if (lambda <= 0) return 0;
  if (lambda > 25) {
    return Math.max(0, Math.round(lambda + Math.sqrt(lambda) * sampleNormal(rand)));
  }
  const L = Math.exp(-lambda);
  let k = 0;
  let p = 1;
  do {
    k++;
    p *= rand();
  } while (p > L && k < 30);
  return k - 1;
}

function sampleNormal(rand: () => number): number {
  let u = 0;
  let v = 0;
  while (u === 0) u = rand();
  while (v === 0) v = rand();
  return Math.sqrt(-2.0 * Math.log(u)) * Math.cos(2.0 * Math.PI * v);
}

function hashString(str: string): number {
  let h = 2166136261;
  for (let i = 0; i < str.length; i++) {
    h ^= str.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

/** Calcula lambdas esperados para fútbol según escenario y ajustes What-If. */
export function getFootballLambdas(
  match: MatchItem,
  scenario: ScenarioMode,
  overrides: SimulationOverrides = DEFAULT_OVERRIDES
): {
  lambdaHome: number;
  lambdaAway: number;
  lambdaCorners: number;
  lambdaCards: number;
  lambdaFouls: number;
} {
  const stats = match.footballStats!;
  const homeAdvantage = 1.12 * overrides.homeEdgeMult;
  const eloDiff = stats.home.elo - stats.away.elo;
  const eloFactorHome = 1 + Math.max(-0.22, Math.min(0.22, eloDiff / 1000));
  const eloFactorAway = 1 - Math.max(-0.22, Math.min(0.22, eloDiff / 1100));

  let baseHome =
    ((stats.home.attackXg + stats.away.defenseXga) / 2) *
    homeAdvantage *
    eloFactorHome *
    (1 - stats.home.injuriesImpact * 0.45) *
    overrides.homeAttackMult *
    overrides.tempoMult;

  let baseAway =
    ((stats.away.attackXg + stats.home.defenseXga) / 2) *
    eloFactorAway *
    (1 - stats.away.injuriesImpact * 0.45) *
    overrides.awayAttackMult *
    overrides.tempoMult;

  let baseCorners =
    ((stats.home.cornersFor + stats.away.cornersAgainst) / 2 +
      (stats.away.cornersFor + stats.home.cornersAgainst) / 2) *
    overrides.tempoMult;

  let baseCards =
    ((stats.home.yellowCardsAvg ?? 2.15) + (stats.away.yellowCardsAvg ?? 2.25)) *
    (scenario === 'adverse' ? 1.18 : scenario === 'ideal' ? 0.92 : 1);

  let baseFouls =
    ((stats.home.foulsAvg ?? 11.4) + (stats.away.foulsAvg ?? 11.8)) *
    (scenario === 'adverse' ? 1.12 : scenario === 'ideal' ? 0.94 : 1);

  if (scenario === 'ideal') {
    baseHome *= 1.14;
    baseAway *= 1.1;
    baseCorners *= 1.1;
  } else if (scenario === 'adverse') {
    baseHome *= 0.84;
    baseAway *= 0.82;
    baseCorners *= 0.88;
  }

  return {
    lambdaHome: Math.max(0.3, Math.min(4.6, baseHome)),
    lambdaAway: Math.max(0.25, Math.min(4.2, baseAway)),
    lambdaCorners: Math.max(4.0, Math.min(18.0, baseCorners)),
    lambdaCards: Math.max(1.8, Math.min(9.5, baseCards)),
    lambdaFouls: Math.max(12, Math.min(38, baseFouls)),
  };
}

/** Matriz analítica 5x5 de marcadores exactos ajustada con Dixon-Coles. */
export function computeDixonColesMatrix(
  lambdaHome: number,
  lambdaAway: number,
  maxGoals = 4
): number[][] {
  const raw: number[][] = [];
  let sum = 0;
  for (let h = 0; h <= maxGoals; h++) {
    const row: number[] = [];
    for (let a = 0; a <= maxGoals; a++) {
      const p =
        poissonPmf(h, lambdaHome) *
        poissonPmf(a, lambdaAway) *
        Math.max(0.2, dixonColesAdjustment(h, a, lambdaHome, lambdaAway, -0.06));
      row.push(p);
      sum += p;
    }
    raw.push(row);
  }
  if (sum <= 0) return raw;
  return raw.map((row) => row.map((v) => v / sum));
}

export function simulateFootballMatch(
  match: MatchItem,
  scenario: ScenarioMode,
  runs = 10000,
  seedOffset = 0,
  overrides: SimulationOverrides = DEFAULT_OVERRIDES
): FootballSimResult {
  const { lambdaHome, lambdaAway, lambdaCorners, lambdaCards, lambdaFouls } = getFootballLambdas(
    match,
    scenario,
    overrides
  );
  const rand = mulberry32(hashString(`${match.id}-${scenario}`) + seedOffset);

  let homeWin = 0;
  let draw = 0;
  let awayWin = 0;
  let over15 = 0;
  let over25 = 0;
  let over35 = 0;
  let btts = 0;
  let sumHome = 0;
  let sumAway = 0;
  let sumCorners = 0;
  let over85Corners = 0;
  let over95Corners = 0;
  let sumCards = 0;
  let over35Cards = 0;
  let over45Cards = 0;
  let sumFouls = 0;
  let over215Fouls = 0;
  let homeMinus15 = 0;
  let awayPlus15 = 0;

  const scoreCounts = new Map<string, number>();
  const goalsCounts = new Map<string, number>();

  for (let i = 0; i < runs; i++) {
    const h = samplePoisson(lambdaHome, rand);
    const a = samplePoisson(lambdaAway, rand);
    const c = samplePoisson(lambdaCorners, rand);
    const yc = samplePoisson(lambdaCards, rand);
    const fl = samplePoisson(lambdaFouls, rand);

    sumHome += h;
    sumAway += a;
    sumCorners += c;
    sumCards += yc;
    sumFouls += fl;

    if (h > a) homeWin++;
    else if (h === a) draw++;
    else awayWin++;

    const total = h + a;
    if (total >= 2) over15++;
    if (total >= 3) over25++;
    if (total >= 4) over35++;
    if (h > 0 && a > 0) btts++;

    if (c >= 9) over85Corners++;
    if (c >= 10) over95Corners++;
    if (yc >= 4) over35Cards++;
    if (yc >= 5) over45Cards++;
    if (fl >= 22) over215Fouls++;

    if (h - a >= 2) homeMinus15++;
    if (a - h > -2) awayPlus15++;

    const scoreKey = `${Math.min(h, 5)}-${Math.min(a, 5)}`;
    scoreCounts.set(scoreKey, (scoreCounts.get(scoreKey) ?? 0) + 1);

    const gKey = total >= 6 ? '6+' : String(total);
    goalsCounts.set(gKey, (goalsCounts.get(gKey) ?? 0) + 1);
  }

  const topScores: ScoreBucket[] = Array.from(scoreCounts.entries())
    .sort((x, y) => y[1] - x[1])
    .slice(0, 6)
    .map(([label, count]) => ({
      label,
      count,
      probability: count / runs,
    }));

  const goalOrder = ['0', '1', '2', '3', '4', '5', '6+'];
  const totalGoalsDist: ScoreBucket[] = goalOrder.map((label) => {
    const count = goalsCounts.get(label) ?? 0;
    return { label, count, probability: count / runs };
  });

  const decisive = Math.max(1, homeWin + awayWin);
  return {
    sport: 'football',
    runs,
    scenario,
    homeWin: homeWin / runs,
    draw: draw / runs,
    awayWin: awayWin / runs,
    over15: over15 / runs,
    over25: over25 / runs,
    over35: over35 / runs,
    btts: btts / runs,
    avgHomeGoals: sumHome / runs,
    avgAwayGoals: sumAway / runs,
    avgTotalCorners: sumCorners / runs,
    over85Corners: over85Corners / runs,
    over95Corners: over95Corners / runs,
    avgTotalCards: sumCards / runs,
    over35Cards: over35Cards / runs,
    over45Cards: over45Cards / runs,
    avgTotalFouls: sumFouls / runs,
    over215Fouls: over215Fouls / runs,
    doubleChance1X: (homeWin + draw) / runs,
    doubleChanceX2: (awayWin + draw) / runs,
    dnbHome: homeWin / decisive,
    dnbAway: awayWin / decisive,
    homeMinus15: homeMinus15 / runs,
    awayPlus15: awayPlus15 / runs,
    topScores,
    totalGoalsDist,
    scoreMatrix: computeDixonColesMatrix(lambdaHome, lambdaAway, 4),
  };
}

export function simulateNbaMatch(
  match: MatchItem,
  scenario: ScenarioMode,
  runs = 10000,
  seedOffset = 0,
  overrides: SimulationOverrides = DEFAULT_OVERRIDES
): NbaSimResult {
  const stats = match.nbaStats!;
  const rand = mulberry32(hashString(`${match.id}-${scenario}`) + seedOffset);

  const avgPace = ((stats.home.pace + stats.away.pace) / 2) * overrides.tempoMult;
  const leagueAvg = 114.2;
  const homeCourt = 2.6 * overrides.homeEdgeMult;
  const restAdj = (stats.home.restDays - stats.away.restDays) * 0.7;

  let expectedHome =
    ((stats.home.offRating * overrides.homeAttackMult + stats.away.defRating - leagueAvg) *
      (avgPace / 100)) +
    homeCourt +
    restAdj -
    stats.home.injuriesImpact * 28;

  let expectedAway =
    ((stats.away.offRating * overrides.awayAttackMult + stats.home.defRating - leagueAvg) *
      (avgPace / 100)) -
    stats.away.injuriesImpact * 28;

  let ptsStd = 11.8;

  if (scenario === 'ideal') {
    expectedHome += 5.5;
    expectedAway += 4.5;
    ptsStd = 10.6;
  } else if (scenario === 'adverse') {
    expectedHome -= 6.5;
    expectedAway -= 5.0;
    ptsStd = 13.4;
  }

  const totalMarket = match.markets.find(
    (m) => m.category === 'goals' && m.selection.toLowerCase().includes('más de')
  );
  const totalLineMatch = totalMarket?.selection.match(/([\d.]+)/);
  const totalLine = totalLineMatch
    ? parseFloat(totalLineMatch[1])
    : Math.round((expectedHome + expectedAway) * 2) / 2;

  const spreadMarket = match.markets.find((m) => m.category === 'handicap');
  const spreadMatch = spreadMarket?.selection.match(/([+-][\d.]+)/);
  const spreadLine = spreadMatch ? parseFloat(spreadMatch[1]) : -4.5;

  let homeWin = 0;
  let sumHome = 0;
  let sumAway = 0;
  let overLine = 0;
  let homeCover = 0;

  const totalBuckets = new Map<string, number>();
  const marginBuckets = new Map<string, number>();

  for (let i = 0; i < runs; i++) {
    const paceShock = sampleNormal(rand) * 3.8;
    const h = Math.max(
      82,
      Math.round(expectedHome + paceShock + sampleNormal(rand) * (ptsStd - 1.5))
    );
    const a = Math.max(
      80,
      Math.round(expectedAway + paceShock + sampleNormal(rand) * (ptsStd - 1.5))
    );

    sumHome += h;
    sumAway += a;
    if (h >= a) homeWin++;

    const total = h + a;
    if (total > totalLine) overLine++;

    const margin = h - a;
    if (margin + spreadLine > 0) homeCover++;

    const tBucket =
      total < 210
        ? '<210'
        : total < 220
        ? '210-219'
        : total < 230
        ? '220-229'
        : total < 240
        ? '230-239'
        : total < 250
        ? '240-249'
        : '250+';
    totalBuckets.set(tBucket, (totalBuckets.get(tBucket) ?? 0) + 1);

    const mBucket =
      margin <= -15
        ? 'Vis 15+'
        : margin <= -6
        ? 'Vis 6-14'
        : margin <= -1
        ? 'Vis 1-5'
        : margin <= 5
        ? 'Loc 1-5'
        : margin <= 14
        ? 'Loc 6-14'
        : 'Loc 15+';
    marginBuckets.set(mBucket, (marginBuckets.get(mBucket) ?? 0) + 1);
  }

  const totalOrder = ['<210', '210-219', '220-229', '230-239', '240-249', '250+'];
  const marginOrder = ['Vis 15+', 'Vis 6-14', 'Vis 1-5', 'Loc 1-5', 'Loc 6-14', 'Loc 15+'];

  return {
    sport: 'nba',
    runs,
    scenario,
    homeWin: homeWin / runs,
    awayWin: 1 - homeWin / runs,
    avgHomePts: sumHome / runs,
    avgAwayPts: sumAway / runs,
    avgTotalPts: (sumHome + sumAway) / runs,
    spreadHome: (sumHome - sumAway) / runs,
    overLineProb: overLine / runs,
    totalLine,
    homeCoverProb: homeCover / runs,
    spreadLine,
    totalPtsDist: totalOrder.map((label) => {
      const count = totalBuckets.get(label) ?? 0;
      return { label, count, probability: count / runs };
    }),
    marginDist: marginOrder.map((label) => {
      const count = marginBuckets.get(label) ?? 0;
      return { label, count, probability: count / runs };
    }),
  };
}

export function runMatchSimulation(
  match: MatchItem,
  scenario: ScenarioMode,
  runs = 10000,
  seedOffset = 0,
  overrides: SimulationOverrides = DEFAULT_OVERRIDES
): SimResult {
  if (match.sport === 'nba') {
    return simulateNbaMatch(match, scenario, runs, seedOffset, overrides);
  }
  return simulateFootballMatch(match, scenario, runs, seedOffset, overrides);
}
