export function isMatchActiveOrUpcoming(
  kickoffIso: string,
  matchStatus?: 'upcoming' | 'live' | 'finished'
): boolean {
  if (matchStatus === 'finished') return false;
  const startMs = Date.parse(kickoffIso);
  if (!Number.isFinite(startMs)) return true;
  const nowMs = Date.now();
  // Mantener partidos futuros y partidos iniciados en las últimas 3.5 horas (en juego)
  return startMs >= nowMs - 1000 * 60 * 60 * 3.5;
}

export function computeLiveStatus(
  kickoffIso: string,
  explicitStatus?: 'upcoming' | 'live' | 'finished'
): 'upcoming' | 'live' | 'finished' {
  if (explicitStatus === 'finished') return 'finished';
  const startMs = Date.parse(kickoffIso);
  if (!Number.isFinite(startMs)) return explicitStatus ?? 'upcoming';
  const nowMs = Date.now();
  if (startMs <= nowMs && nowMs - startMs <= 1000 * 60 * 60 * 3.5) {
    return 'live';
  }
  if (nowMs - startMs > 1000 * 60 * 60 * 3.5) {
    return 'finished';
  }
  return 'upcoming';
}

export function formatKickoffLocal(kickoffIso: string): string {
  const d = new Date(kickoffIso);
  if (Number.isNaN(d.getTime())) return 'Por confirmar';

  const now = new Date();
  const sameDay =
    d.getFullYear() === now.getFullYear() &&
    d.getMonth() === now.getMonth() &&
    d.getDate() === now.getDate();

  const tomorrow = new Date(now);
  tomorrow.setDate(now.getDate() + 1);
  const isTomorrow =
    d.getFullYear() === tomorrow.getFullYear() &&
    d.getMonth() === tomorrow.getMonth() &&
    d.getDate() === tomorrow.getDate();

  const timeStr = d.toLocaleTimeString('es-CO', {
    hour: '2-digit',
    minute: '2-digit',
    hour12: false,
  });

  if (sameDay) return `Hoy ${timeStr}`;
  if (isTomorrow) return `Mañana ${timeStr}`;

  const dateStr = d.toLocaleDateString('es-CO', {
    day: '2-digit',
    month: 'short',
  });
  return `${dateStr} ${timeStr}`;
}
