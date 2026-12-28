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
  // Precalcular probabilidades sin vig para grupos mutuamente excluyentes (ej. 1X2 o ML)
  const vigGroups = new Map<string, number[]>();
  const vigIndex = new Map<string, number>();

  for (const m of match.markets) {
    if (!m.vigGroup) continue;
    const list = vigGroups.get(m.vigGroup) ?? [];
    vigIndex.set(m.id, list.length);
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
      } else if (marketName.includes('total goles')) {
        if (sel.includes('1.5')) modelProb = sim.over15;
        else if (sel.includes('2.5')) modelProb = sim.over25;
        else if (sel.includes('3.5')) modelProb = sim.over35;
      } else if (marketName.includes('ambos anotan')) {
        modelProb = sim.btts;
      } else if (marketName.includes('córners') || marketName.includes('corners')) {
        modelProb = sel.includes('8.5') ? sim.over85Corners : sim.over95Corners;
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
