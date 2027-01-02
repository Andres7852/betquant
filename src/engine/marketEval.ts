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

/** Clasifica mercados reales y props en 3 niveles para el talón recomendado. */
export function buildStatisticalPicks(
  enriched: Array<{ match: MatchItem; sim: SimResult }>
): { safe: RecommendedPick[]; balanced: RecommendedPick[]; risky: RecommendedPick[] } {
  const pool: Omit<RecommendedPick, 'tier'>[] = [];

  for (const { match, sim } of enriched) {
    const matchLabel = `${match.homeTeam} vs ${match.awayTeam}`;
    const evals = evaluateMatchMarkets(match, sim);
    for (const ev of evals) {
      pool.push({
        id: ev.option.id,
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
        reason: `${sim.runs.toLocaleString()} sim. Monte Carlo · cuota justa ${(1 / Math.max(0.02, ev.modelProb)).toFixed(2)}`,
      });
    }
    for (const p of match.playerProps) {
      const prob = propOverProbability(p.average, p.stdDev, p.line, p.hitRateLast10, match.sport);
      const evPct = expectedValuePct(prob, p.oddsOver);
      pool.push({
        id: p.id,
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
      });
    }
  }

  const safe = pool
    .filter((p) => p.modelProb >= 0.62 && p.odds >= 1.15 && p.odds <= 1.85)
    .sort((a, b) => b.modelProb - a.modelProb || b.evPct - a.evPct)
    .slice(0, 8)
    .map((p) => ({ ...p, tier: 'safe' as const }));

  const usedIds = new Set(safe.map((p) => p.id));

  const balanced = pool
    .filter((p) => !usedIds.has(p.id) && p.evPct >= 2 && p.modelProb >= 0.42 && p.modelProb <= 0.78)
    .sort((a, b) => b.evPct - a.evPct)
    .slice(0, 8)
    .map((p) => ({ ...p, tier: 'balanced' as const }));

  balanced.forEach((p) => usedIds.add(p.id));

  const risky = pool
    .filter((p) => !usedIds.has(p.id) && p.odds >= 2.1 && p.modelProb >= 0.25)
    .sort((a, b) => b.evPct - a.evPct || b.modelProb - a.modelProb)
    .slice(0, 8)
    .map((p) => ({ ...p, tier: 'risky' as const }));

  return { safe, balanced, risky };
}
