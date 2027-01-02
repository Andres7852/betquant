import type { MarketOption, MatchItem, SimResult } from '../types/sports';
import {
  expectedValuePct,
  impliedProbability,
  kellyStakePct,
  propOverProbability,
  removeVig,
} from './probability';

export interface EvaluatedMarket {
  option: MarketOption;
  modelProb: number;
  impliedProbNoVig: number;
  evPct: number;
  kellyPct: number;
  rating: 'value' | 'fair' | 'avoid';
}

export function evaluateMatchMarkets(
  match: MatchItem,
  sim: SimResult
): EvaluatedMarket[] {
  const vigGroups = new Map<string, number[]>();
  for (const m of match.markets) {
    if (!m.vigGroup) continue;
    const list = vigGroups.get(m.vigGroup) ?? [];
    list.push(m.odds);
    vigGroups.set(m.vigGroup, list);
  }

  const noVigMap = new Map<string, number>();
  vigGroups.forEach((oddsList, group) => {
    const clean = removeVig(oddsList);
    match.markets
      .filter((m) => m.vigGroup === group)
      .forEach((m, idx) => {
        noVigMap.set(m.id, clean[idx] ?? impliedProbability(m.odds));
      });
  });

  return match.markets.map((option) => {
    const sel = option.selection.toLowerCase();
    const marketName = option.market.toLowerCase();
    let modelProb = option.modelProb ?? impliedProbability(option.odds);

    if (sim.sport === 'football') {
      if (marketName === '1x2') {
        if (sel === match.homeTeam.toLowerCase()) modelProb = sim.homeWin;
        else if (sel === 'empate') modelProb = sim.draw;
        else if (sel === match.awayTeam.toLowerCase()) modelProb = sim.awayWin;
      } else if (marketName.includes('doble oportunidad')) {
        modelProb = sel.includes('1x') ? sim.doubleChance1X : sim.doubleChanceX2;
      } else if (marketName.includes('sin empate') || marketName.includes('dnb')) {
        modelProb = sel.includes(match.homeTeam.toLowerCase()) ? sim.dnbHome : sim.dnbAway;
      } else if (marketName.includes('total goles')) {
        if (sel.includes('1.5')) modelProb = sim.over15;
        else if (sel.includes('2.5')) modelProb = sim.over25;
        else if (sel.includes('3.5')) modelProb = sim.over35;
      } else if (marketName.includes('ambos anotan')) {
        modelProb = sim.btts;
      } else if (marketName.includes('córners') || marketName.includes('corners')) {
        modelProb = sel.includes('8.5') ? sim.over85Corners : sim.over95Corners;
      } else if (marketName.includes('tarjetas') || marketName.includes('amarillas')) {
        modelProb = sel.includes('4.5') ? sim.over45Cards : sim.over35Cards;
      } else if (marketName.includes('faltas')) {
        modelProb = sim.over215Fouls;
      } else if (marketName.includes('hándicap')) {
        modelProb = sel.includes('-1.5') ? sim.homeMinus15 : sim.awayPlus15;
      }
    } else {
      if (marketName === 'moneyline') {
        modelProb = sel === match.homeTeam.toLowerCase() ? sim.homeWin : sim.awayWin;
      } else if (marketName.includes('total puntos')) {
        modelProb = sim.overLineProb;
      } else if (marketName.includes('hándicap') || marketName.includes('spread')) {
        modelProb = sel.includes(match.homeTeam.toLowerCase())
          ? sim.homeCoverProb
          : 1 - sim.homeCoverProb;
      }
    }

    const impliedNoVig = noVigMap.get(option.id) ?? impliedProbability(option.odds);
    const evPct = expectedValuePct(modelProb, option.odds);
    const kellyPct = kellyStakePct(modelProb, option.odds, 0.25, 4);
    const rating: EvaluatedMarket['rating'] =
      evPct >= 3 ? 'value' : evPct >= -1.5 ? 'fair' : 'avoid';

    return {
      option,
      modelProb,
      impliedProbNoVig: impliedNoVig,
      evPct,
      kellyPct,
      rating,
    };
  });
}

export interface EvaluatedPropRow {
  matchId: string;
  matchLabel: string;
  leagueName: string;
  sport: 'football' | 'nba';
  playerName: string;
  teamName: string;
  position: string;
  statLabel: string;
  streakText: string;
  line: number;
  average: number;
  hitRateLast10: number;
  oddsOver: number;
  bookmaker: string;
  confidenceNote: string;
  modelProb: number;
  evPct: number;
  kellyPct: number;
}

export function evaluateAllProps(matches: MatchItem[]): EvaluatedPropRow[] {
  const rows: EvaluatedPropRow[] = [];
  for (const match of matches) {
    for (const p of match.playerProps) {
      const modelProb = propOverProbability(
        p.average,
        p.stdDev,
        p.line,
        p.hitRateLast10,
        match.sport
      );
      const evPct = expectedValuePct(modelProb, p.oddsOver);
      rows.push({
        matchId: match.id,
        matchLabel: `${match.homeTeam} vs ${match.awayTeam}`,
        leagueName: match.leagueName,
        sport: match.sport,
        playerName: p.name,
        teamName: p.teamName,
        position: p.position,
        statLabel: p.statLabel,
        streakText: p.streakText,
        line: p.line,
        average: p.average,
        hitRateLast10: p.hitRateLast10,
        oddsOver: p.oddsOver,
        bookmaker: p.bookmaker,
        confidenceNote: p.confidenceNote,
        modelProb,
        evPct,
        kellyPct: kellyStakePct(modelProb, p.oddsOver, 0.25, 3.5),
      });
    }
  }
  return rows.sort((a, b) => b.evPct - a.evPct);
}

export interface RecommendedPick {
  id: string;
  tier: 'safe' | 'balanced' | 'risky';
  matchId: string;
  matchLabel: string;
  leagueName: string;
  sport: 'football' | 'nba';
  market: string;
  selection: string;
  odds: number;
  bookmaker: string;
  modelProb: number;
  evPct: number;
  kellyPct: number;
  reason: string;
}

/**
 * Clasifica mercados reales y props de TODOS los partidos en 3 niveles,
 * además de devolver el mejor pick estadístico de cada partido individual.
 */
export function buildStatisticalPicks(
  enriched: Array<{ match: MatchItem; sim: SimResult }>
): {
  all: RecommendedPick[];
  byMatch: RecommendedPick[];
  safe: RecommendedPick[];
  balanced: RecommendedPick[];
  risky: RecommendedPick[];
} {
  const pool: RecommendedPick[] = [];
  const byMatch: RecommendedPick[] = [];

  for (const { match, sim } of enriched) {
    const matchLabel = `${match.homeTeam} vs ${match.awayTeam}`;
    const evals = evaluateMatchMarkets(match, sim);
    const matchCandidates: RecommendedPick[] = [];

    for (const ev of evals) {
      const tier: RecommendedPick['tier'] =
        ev.modelProb >= 0.62 && ev.option.odds <= 1.9
          ? 'safe'
          : ev.evPct >= 2 && ev.modelProb >= 0.4
          ? 'balanced'
          : 'risky';
      const item: RecommendedPick = {
        id: ev.option.id,
        tier,
        matchId: match.id,
        matchLabel,
        leagueName: match.leagueName,
        sport: match.sport,
        market: ev.option.market,
        selection: ev.option.selection,
        odds: ev.option.odds,
        bookmaker: ev.option.bookmaker,
        modelProb: ev.modelProb,
        evPct: ev.evPct,
        kellyPct: ev.kellyPct,
        reason: `${sim.runs.toLocaleString()} sim. · cuota justa ${(1 / Math.max(0.02, ev.modelProb)).toFixed(2)}`,
      };
      pool.push(item);
      matchCandidates.push(item);
    }

    for (const p of match.playerProps) {
      const prob = propOverProbability(p.average, p.stdDev, p.line, p.hitRateLast10, match.sport);
      const evPct = expectedValuePct(prob, p.oddsOver);
      const tier: RecommendedPick['tier'] =
        prob >= 0.62 ? 'safe' : evPct >= 2 ? 'balanced' : 'risky';
      const item: RecommendedPick = {
        id: p.id,
        tier,
        matchId: match.id,
        matchLabel,
        leagueName: match.leagueName,
        sport: match.sport,
        market: 'Player Prop',
        selection: `${p.name} · ${p.statLabel}`,
        odds: p.oddsOver,
        bookmaker: p.bookmaker,
        modelProb: prob,
        evPct,
        kellyPct: kellyStakePct(prob, p.oddsOver, 0.25, 3.5),
        reason: p.streakText,
      };
      pool.push(item);
      matchCandidates.push(item);
    }

    // Garantizar que CADA partido tenga al menos su mejor pick estadístico en el talón
    if (matchCandidates.length > 0) {
      const bestForMatch = [...matchCandidates].sort(
        (a, b) => b.evPct * 0.6 + b.modelProb * 100 * 0.4 - (a.evPct * 0.6 + a.modelProb * 100 * 0.4)
      )[0];
      byMatch.push(bestForMatch);
    }
  }

  const safe = pool
    .filter((p) => p.modelProb >= 0.62 && p.odds >= 1.12 && p.odds <= 1.9)
    .sort((a, b) => b.modelProb - a.modelProb || b.evPct - a.evPct);

  const balanced = pool
    .filter((p) => p.evPct >= 2 && p.modelProb >= 0.4 && p.modelProb <= 0.85)
    .sort((a, b) => b.evPct - a.evPct);

  const risky = pool
    .filter((p) => p.odds >= 2.05 && p.modelProb >= 0.22)
    .sort((a, b) => b.evPct - a.evPct || b.modelProb - a.modelProb);

  const all = [...pool].sort((a, b) => b.evPct - a.evPct);

  return { all, byMatch, safe, balanced, risky };
}
