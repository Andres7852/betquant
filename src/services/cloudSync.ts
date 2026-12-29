import type { BetEntry, MatchItem } from '../types/sports';

export interface BetQuantBackup {
  version: 1;
  exportedAt: string;
  bankroll: number;
  kellyFraction: number;
  bets: BetEntry[];
  customMatches: MatchItem[];
}

export function buildBackupPayload(data: Omit<BetQuantBackup, 'version' | 'exportedAt'>): BetQuantBackup {
  return {
    version: 1,
    exportedAt: new Date().toISOString(),
    ...data,
  };
}

export function downloadBackupJson(payload: BetQuantBackup): void {
  const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `betquant-backup-${payload.exportedAt.slice(0, 10)}.json`;
  a.click();
  URL.revokeObjectURL(url);
}

export function parseBackupJson(raw: string): BetQuantBackup {
  const parsed = JSON.parse(raw) as Partial<BetQuantBackup>;
  if (
    parsed.version !== 1 ||
    typeof parsed.bankroll !== 'number' ||
    !Number.isFinite(parsed.bankroll) ||
    parsed.bankroll <= 0 ||
    !Array.isArray(parsed.bets)
  ) {
    throw new Error('Archivo de respaldo inválido o incompatible.');
  }
  const safeKelly =
    typeof parsed.kellyFraction === 'number' &&
    [0.125, 0.25, 0.5, 1].includes(parsed.kellyFraction)
      ? parsed.kellyFraction
      : 0.25;

  const safeBets: BetEntry[] = parsed.bets.filter(
    (b): b is BetEntry =>
      Boolean(b) &&
      typeof b.id === 'string' &&
      typeof b.matchLabel === 'string' &&
      typeof b.selection === 'string' &&
      typeof b.odds === 'number' &&
      Number.isFinite(b.odds) &&
      b.odds > 1 &&
      typeof b.stake === 'number' &&
      Number.isFinite(b.stake) &&
      b.stake > 0
  );

  const safeCustom = Array.isArray(parsed.customMatches)
    ? parsed.customMatches.filter(
        (m): m is MatchItem =>
          Boolean(m) &&
          typeof m.id === 'string' &&
          typeof m.homeTeam === 'string' &&
          typeof m.awayTeam === 'string'
      )
    : [];

  return {
    version: 1,
    exportedAt: typeof parsed.exportedAt === 'string' ? parsed.exportedAt : new Date().toISOString(),
    bankroll: parsed.bankroll,
    kellyFraction: safeKelly,
    bets: safeBets,
    customMatches: safeCustom,
  };
}
