import { describe, expect, it } from 'vitest';
import { computeLiveStatus, formatKickoffLocal, isMatchActiveOrUpcoming } from '../src/utils/time';

describe('time utilities', () => {
  it('marks future games as upcoming and active', () => {
    const futureIso = new Date(Date.now() + 2 * 3600_000).toISOString();
    expect(computeLiveStatus(futureIso)).toBe('upcoming');
    expect(isMatchActiveOrUpcoming(futureIso)).toBe(true);
  });

  it('marks recently started games as live and active', () => {
    const startedIso = new Date(Date.now() - 45 * 60_000).toISOString();
    expect(computeLiveStatus(startedIso)).toBe('live');
    expect(isMatchActiveOrUpcoming(startedIso)).toBe(true);
  });

  it('hides finished games and old kickoff times', () => {
    const oldIso = new Date(Date.now() - 8 * 3600_000).toISOString();
    expect(computeLiveStatus(oldIso)).toBe('finished');
    expect(isMatchActiveOrUpcoming(oldIso)).toBe(false);
    expect(isMatchActiveOrUpcoming(new Date(Date.now() + 3600_000).toISOString(), 'finished')).toBe(
      false
    );
  });

  it('formats invalid date strings safely', () => {
    expect(formatKickoffLocal('not-a-date')).toBe('Por confirmar');
  });
});
