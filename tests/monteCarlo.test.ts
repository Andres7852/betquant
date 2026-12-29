import { describe, expect, it } from 'vitest';
import {
  computeDixonColesMatrix,
  getFootballLambdas,
  runMatchSimulation,
} from '../src/engine/monteCarlo';
import { evaluateMatchMarkets } from '../src/engine/marketEval';
import { DEFAULT_OVERRIDES } from '../src/types/sports';
import type { MatchItem } from '../src/types/sports';

const sampleFootball: MatchItem = {
  id: 'test-foot-1',
  sport: 'football',
  leagueId: 'premier-league',
  leagueName: 'Premier League',
  country: 'Inglaterra',
  homeTeam: 'Local FC',
  awayTeam: 'Visita FC',
  kickoffIso: new Date(Date.now() + 3600_000).toISOString(),
  venue: 'Estadio Test',
  dataSource: 'custom',
  footballStats: {
    home: { attackXg: 1.9, defenseXga: 0.9, cornersFor: 6, cornersAgainst: 3.8, form: ['W', 'W', 'D', 'W', 'W'], elo: 1850, injuriesImpact: 0.04 },
    away: { attackXg: 1.2, defenseXga: 1.35, cornersFor: 4.5, cornersAgainst: 5.2, form: ['L', 'D', 'W', 'L', 'L'], elo: 1680, injuriesImpact: 0.06 },
  },
  markets: [
    { id: 'm1', category: 'main', market: '1X2', selection: 'Local FC', odds: 1.85, bookmaker: 'Test', vigGroup: '1x2' },
    { id: 'mx', category: 'main', market: '1X2', selection: 'Empate', odds: 3.6, bookmaker: 'Test', vigGroup: '1x2' },
    { id: 'm2', category: 'main', market: '1X2', selection: 'Visita FC', odds: 4.2, bookmaker: 'Test', vigGroup: '1x2' },
    { id: 'mo', category: 'goals', market: 'Total Goles', selection: 'Más de 2.5', odds: 1.9, bookmaker: 'Test' },
  ],
  playerProps: [],
  expertNotes: [],
  keyFactors: [],
};

const sampleNba: MatchItem = {
  id: 'test-nba-1',
  sport: 'nba',
  leagueId: 'nba',
  leagueName: 'NBA',
  country: 'EE. UU.',
  homeTeam: 'Home Five',
  awayTeam: 'Away Five',
  kickoffIso: new Date(Date.now() + 3600_000).toISOString(),
  venue: 'Arena Test',
  dataSource: 'custom',
  nbaStats: {
    home: { offRating: 119, defRating: 110, pace: 100, form: ['W', 'W', 'W', 'L', 'W'], restDays: 2, injuriesImpact: 0.02 },
    away: { offRating: 113, defRating: 115, pace: 99, form: ['L', 'W', 'L', 'L', 'W'], restDays: 1, injuriesImpact: 0.04 },
  },
  markets: [
    { id: 'n1', category: 'main', market: 'Moneyline', selection: 'Home Five', odds: 1.45, bookmaker: 'Test', vigGroup: 'ml' },
    { id: 'n2', category: 'main', market: 'Moneyline', selection: 'Away Five', odds: 2.8, bookmaker: 'Test', vigGroup: 'ml' },
    { id: 'no', category: 'goals', market: 'Total Puntos', selection: 'Más de 226.5', odds: 1.91, bookmaker: 'Test' },
  ],
  playerProps: [],
  expertNotes: [],
  keyFactors: [],
};

describe('monteCarlo engine', () => {
  it('normalizes Dixon-Coles 5x5 matrix to 1.0', () => {
    const matrix = computeDixonColesMatrix(1.7, 1.25, 4);
    const sum = matrix.flat().reduce((a, b) => a + b, 0);
    expect(matrix.length).toBe(5);
    expect(matrix[0].length).toBe(5);
    expect(sum).toBeCloseTo(1, 6);
  });

  it('responds monotonically to scenario modes (ideal > normal > adverse)', () => {
    const ideal = getFootballLambdas(sampleFootball, 'ideal', DEFAULT_OVERRIDES);
    const normal = getFootballLambdas(sampleFootball, 'normal', DEFAULT_OVERRIDES);
    const adverse = getFootballLambdas(sampleFootball, 'adverse', DEFAULT_OVERRIDES);

    expect(ideal.lambdaHome).toBeGreaterThan(normal.lambdaHome);
    expect(normal.lambdaHome).toBeGreaterThan(adverse.lambdaHome);
  });

  it('produces reproducible football probabilities summing to 1', () => {
    const sim1 = runMatchSimulation(sampleFootball, 'normal', 4000, 0);
    const sim2 = runMatchSimulation(sampleFootball, 'normal', 4000, 0);
    if (sim1.sport !== 'football' || sim2.sport !== 'football') {
      throw new Error('Expected football sim');
    }
    expect(sim1.homeWin).toBe(sim2.homeWin);
    expect(sim1.homeWin + sim1.draw + sim1.awayWin).toBeCloseTo(1, 5);
    expect(sim1.homeWin).toBeGreaterThan(sim1.awayWin);
  });

  it('produces NBA probabilities summing to 1 and evaluates markets cleanly', () => {
    const sim = runMatchSimulation(sampleNba, 'normal', 4000, 0);
    if (sim.sport !== 'nba') throw new Error('Expected nba sim');
    expect(sim.homeWin + sim.awayWin).toBeCloseTo(1, 5);
    expect(sim.homeWin).toBeGreaterThan(0.5);

    const evals = evaluateMatchMarkets(sampleNba, sim);
    expect(evals.length).toBe(sampleNba.markets.length);
    const noVigSum = evals
      .filter((e) => e.option.vigGroup === 'ml')
      .reduce((acc, e) => acc + e.impliedProbNoVig, 0);
    expect(noVigSum).toBeCloseTo(1, 5);
  });
});
