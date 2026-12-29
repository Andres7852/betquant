import { describe, expect, it } from 'vitest';
import {
  bookmakerMargin,
  dixonColesAdjustment,
  expectedValuePct,
  fairOdds,
  formatEv,
  formatPct,
  impliedProbability,
  kellyStakePct,
  normalCdf,
  poissonPmf,
  propOverProbability,
  removeVig,
} from '../src/engine/probability';

describe('probability engine', () => {
  it('converts decimal odds to implied probability', () => {
    expect(impliedProbability(2.0)).toBeCloseTo(0.5, 6);
    expect(impliedProbability(4.0)).toBeCloseTo(0.25, 6);
    expect(impliedProbability(1.0)).toBe(0);
    expect(impliedProbability(0)).toBe(0);
  });

  it('removes bookmaker vig so probabilities sum to 1', () => {
    const clean = removeVig([1.91, 1.91]);
    expect(clean[0]).toBeCloseTo(0.5, 6);
    expect(clean[1]).toBeCloseTo(0.5, 6);
    expect(clean[0] + clean[1]).toBeCloseTo(1, 6);

    const threeWay = removeVig([2.1, 3.4, 3.5]);
    const sum = threeWay.reduce((a, b) => a + b, 0);
    expect(sum).toBeCloseTo(1, 6);
  });

  it('calculates bookmaker overround margin accurately', () => {
    expect(bookmakerMargin([2.0, 2.0])).toBeCloseTo(0, 6);
    expect(bookmakerMargin([1.9, 1.9])).toBeGreaterThan(5);
  });

  it('computes expected value and fractional Kelly stake', () => {
    expect(expectedValuePct(0.55, 2.0)).toBeCloseTo(10, 4);
    expect(expectedValuePct(0.45, 2.0)).toBeCloseTo(-10, 4);

    // Negative EV must return 0 stake
    expect(kellyStakePct(0.4, 2.0, 0.25, 5)).toBe(0);
    // Positive EV is capped at maxPct
    expect(kellyStakePct(0.9, 3.0, 1, 5)).toBe(5);
    expect(kellyStakePct(0.55, 2.0, 0.25, 5)).toBeCloseTo(2.5, 4);
  });

  it('computes Poisson PMF and Dixon-Coles adjustments', () => {
    expect(poissonPmf(0, 1.5)).toBeCloseTo(Math.exp(-1.5), 6);
    const total = Array.from({ length: 12 }, (_, k) => poissonPmf(k, 1.6)).reduce(
      (a, b) => a + b,
      0
    );
    expect(total).toBeGreaterThan(0.999);
    expect(dixonColesAdjustment(2, 1, 1.5, 1.2)).toBe(1);
    expect(dixonColesAdjustment(0, 0, 1.5, 1.2, -0.06)).toBeGreaterThan(1);
  });

  it('computes normal CDF and prop over probabilities within bounds', () => {
    expect(normalCdf(20, 20, 5)).toBeCloseTo(0.5, 3);
    expect(normalCdf(30, 20, 5)).toBeGreaterThan(0.95);
    expect(normalCdf(10, 20, 5)).toBeLessThan(0.05);

    const pNba = propOverProbability(28, 5.5, 26.5, 0.7, 'nba');
    expect(pNba).toBeGreaterThan(0.55);
    expect(pNba).toBeLessThanOrEqual(0.95);

    const pFoot = propOverProbability(0.75, 0.7, 0.5, 0.7, 'football');
    expect(pFoot).toBeGreaterThan(0.5);
    expect(pFoot).toBeLessThanOrEqual(0.95);
  });

  it('formats percentages, EV, and fair odds safely', () => {
    expect(formatPct(0.5234)).toBe('52.3%');
    expect(formatEv(4.25)).toBe('+4.3%');
    expect(formatEv(-2.1)).toBe('-2.1%');
    expect(fairOdds(0.5)).toBe('2.00');
    expect(fairOdds(0)).toBe('—');
  });
});
