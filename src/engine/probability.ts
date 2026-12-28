/** Convierte cuota decimal en probabilidad implícita bruta (con margen de la casa). */
export function impliedProbability(odds: number): number {
  if (!Number.isFinite(odds) || odds <= 1) return 0;
  return 1 / odds;
}

/** Quita el margen (vig) de un grupo de cuotas mutuamente excluyentes mediante normalización multiplicativa. */
export function removeVig(oddsList: number[]): number[] {
  const raw = oddsList.map(impliedProbability);
  const sum = raw.reduce((acc, v) => acc + v, 0);
  if (sum <= 0) return raw.map(() => 0);
  return raw.map((p) => p / sum);
}

/** Calcula el overround (margen) de una casa en porcentaje. */
export function bookmakerMargin(oddsList: number[]): number {
  const sum = oddsList.reduce((acc, o) => acc + impliedProbability(o), 0);
  return Math.max(0, (sum - 1) * 100);
}

/** Expected Value (EV) como porcentaje sobre lo apostado: (p * cuota - 1) * 100. */
export function expectedValuePct(modelProb: number, odds: number): number {
  return (modelProb * odds - 1) * 100;
}

/** Criterio de Kelly fraccional (default 1/4 Kelly) con tope máximo de seguridad. */
export function kellyStakePct(
  modelProb: number,
  odds: number,
  fraction = 0.25,
  maxPct = 5
): number {
  const b = odds - 1;
  if (b <= 0) return 0;
  const q = 1 - modelProb;
  const fullKelly = (b * modelProb - q) / b;
  if (fullKelly <= 0) return 0;
  return Math.min(maxPct, fullKelly * fraction * 100);
}

/** Función de masa de probabilidad de Poisson. */
export function poissonPmf(k: number, lambda: number): number {
  if (lambda <= 0) return k === 0 ? 1 : 0;
  let fact = 1;
  for (let i = 2; i <= k; i++) fact *= i;
  return (Math.pow(lambda, k) * Math.exp(-lambda)) / fact;
}

/** Ajuste ligero Dixon-Coles para marcadores bajos (0-0, 1-0, 0-1, 1-1). */
export function dixonColesAdjustment(
  homeGoals: number,
  awayGoals: number,
  lambdaHome: number,
  lambdaAway: number,
  rho = -0.06
): number {
  if (homeGoals === 0 && awayGoals === 0) return 1 - lambdaHome * lambdaAway * rho;
  if (homeGoals === 0 && awayGoals === 1) return 1 + lambdaHome * rho;
  if (homeGoals === 1 && awayGoals === 0) return 1 + lambdaAway * rho;
  if (homeGoals === 1 && awayGoals === 1) return 1 - rho;
  return 1;
}

/** Distribución normal acumulada aproximada (Abramowitz-Stegun) para props NBA. */
export function normalCdf(x: number, mean: number, stdDev: number): number {
  if (stdDev <= 0) return x >= mean ? 1 : 0;
  const z = (x - mean) / stdDev;
  const t = 1 / (1 + 0.2316419 * Math.abs(z));
  const d = 0.3989423 * Math.exp((-z * z) / 2);
  const prob =
    d *
    t *
    (0.3193815 +
      t * (-0.3565638 + t * (1.781478 + t * (-1.821256 + t * 1.330274))));
  return z > 0 ? 1 - prob : prob;
}

/** Probabilidad de superar una línea Over en un prop numérico (con ajuste de racha reciente). */
export function propOverProbability(
  average: number,
  stdDev: number,
  line: number,
  hitRateLast10: number,
  sport: 'football' | 'nba'
): number {
  if (sport === 'football') {
    // Para fútbol (goles/tiros/asistencias), Poisson modela mejor eventos discretos bajos
    const pUnderOrEqual = Math.floor(line) < 0
      ? 0
      : Array.from({ length: Math.floor(line) + 1 }, (_, k) => poissonPmf(k, average)).reduce(
          (a, b) => a + b,
          0
        );
    const poissonOver = Math.max(0.01, Math.min(0.99, 1 - pUnderOrEqual));
    return Math.max(0.05, Math.min(0.95, poissonOver * 0.65 + hitRateLast10 * 0.35));
  }
  // NBA: Normal continua alrededor de media y desviación estándar + peso ligero de racha
  const normalOver = 1 - normalCdf(line, average, stdDev);
  return Math.max(0.05, Math.min(0.95, normalOver * 0.72 + hitRateLast10 * 0.28));
}

export function formatPct(value01: number, decimals = 1): string {
  return `${(value01 * 100).toFixed(decimals)}%`;
}

export function formatEv(evPct: number): string {
  const sign = evPct > 0 ? '+' : '';
  return `${sign}${evPct.toFixed(1)}%`;
}

export function fairOdds(prob01: number): string {
  if (prob01 <= 0.01) return '—';
  return (1 / prob01).toFixed(2);
}
