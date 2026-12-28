import type { ApiKeysConfig, MatchItem } from '../types/sports';
import { DEMO_MATCHES } from '../data/demoMatches';
import { computeLiveStatus, isMatchActiveOrUpcoming } from '../utils/time';

const KEYS_STORAGE = 'betquant_api_keys_v1';
const CACHE_STORAGE = 'betquant_odds_cache_v2';
const CACHE_TTL_MS = 1000 * 60 * 10; // 10 min cache para frescura de partidos en vivo

export function loadApiKeys(): ApiKeysConfig {
  const envDefaults: ApiKeysConfig = {
    oddsApiKey: import.meta.env.VITE_ODDS_API_KEY ?? '',
    footballDataKey: import.meta.env.VITE_FOOTBALL_DATA_KEY ?? '',
    apiFootballKey: import.meta.env.VITE_API_FOOTBALL_KEY ?? '',
    ballDontLieKey: import.meta.env.VITE_BALLDONTLIE_KEY ?? '',
  };
  try {
    const raw = localStorage.getItem(KEYS_STORAGE);
    if (!raw) return envDefaults;
    const saved = JSON.parse(raw) as Partial<ApiKeysConfig>;
    return {
      oddsApiKey: saved.oddsApiKey || envDefaults.oddsApiKey,
      footballDataKey: saved.footballDataKey || envDefaults.footballDataKey,
      apiFootballKey: saved.apiFootballKey || envDefaults.apiFootballKey,
      ballDontLieKey: saved.ballDontLieKey || envDefaults.ballDontLieKey,
    };
  } catch {
    return envDefaults;
  }
}

export function saveApiKeys(keys: ApiKeysConfig): void {
  localStorage.setItem(KEYS_STORAGE, JSON.stringify(keys));
}

export function hasAnyLiveKey(keys: ApiKeysConfig): boolean {
  return Boolean(
    keys.oddsApiKey.trim() ||
      keys.footballDataKey.trim() ||
      keys.apiFootballKey.trim() ||
      keys.ballDontLieKey.trim()
  );
}

/** Ajusta fechas de partidos demo a HOY/próximas horas para nunca mostrar fechas de ayer. */
function getFreshDemoMatches(): MatchItem[] {
  const now = Date.now();
  return DEMO_MATCHES.map((m, idx) => {
    const offsetHours = idx === 0 ? -0.6 : idx * 1.1; // El 1ro aparece EN VIVO de ejemplo
    const kickoffIso = new Date(now + offsetHours * 3600 * 1000).toISOString();
    const isLive = idx === 0;
    return {
      ...m,
      kickoffIso,
      matchStatus: isLive ? 'live' : 'upcoming',
      liveScore: isLive
        ? m.sport === 'nba'
          ? { home: 62, away: 58, clock: 'EN VIVO' }
          : { home: 1, away: 1, clock: 'EN VIVO' }
        : undefined,
    };
  });
}

function normalizeAndFilterLive(rawMatches: MatchItem[]): MatchItem[] {
  return rawMatches
    .map((m) => ({
      ...m,
      matchStatus: computeLiveStatus(m.kickoffIso, m.matchStatus),
    }))
    .filter((m) => isMatchActiveOrUpcoming(m.kickoffIso, m.matchStatus))
    .sort((a, b) => {
      if (a.matchStatus === 'live' && b.matchStatus !== 'live') return -1;
      if (b.matchStatus === 'live' && a.matchStatus !== 'live') return 1;
      return Date.parse(a.kickoffIso) - Date.parse(b.kickoffIso);
    });
}

interface CacheEnvelope {
  timestamp: number;
  matches: MatchItem[];
  sourceNote: string;
}

/**
 * Carga SOLO partidos próximos o EN JUEGO (con scores en vivo cuando estén disponibles).
 * Nunca mezcla partidos de ayer ni finalizados.
 */
export async function loadMatchesWithFallback(
  keys: ApiKeysConfig,
  forceRefresh = false
): Promise<{ matches: MatchItem[]; mode: 'demo' | 'live'; note: string }> {
  // 1. Si no hay key en navegador, leer el archivo auto-sync de GitHub Actions (/live-data.json)
  if (!hasAnyLiveKey(keys)) {
    try {
      const liveRes = await fetch('/live-data.json', { cache: 'no-store' });
      if (liveRes.ok) {
        const auto = (await liveRes.json()) as {
          updatedAt?: string;
          remainingRequests?: string;
          matches?: MatchItem[];
        };
        const active = normalizeAndFilterLive(auto.matches ?? []);
        if (active.length > 0) {
          const when = auto.updatedAt
            ? new Date(auto.updatedAt).toLocaleTimeString('es-CO', {
                hour: '2-digit',
                minute: '2-digit',
                hour12: false,
              })
            : 'hoy';
          return {
            matches: active,
            mode: 'live',
            note: `En vivo / próximos (act. ${when} · quedan ${auto.remainingRequests ?? '?'} req/mes).`,
          };
        }
      }
    } catch {
      // Sin live-data.json aún → caer a modo demo con fechas de hoy
    }
    return {
      matches: getFreshDemoMatches(),
      mode: 'demo',
      note: 'Modo demo (horarios de hoy) · Activa GitHub Actions o pega una API key para cuotas reales.',
    };
  }

  if (!forceRefresh) {
    try {
      const rawCache = localStorage.getItem(CACHE_STORAGE);
      if (rawCache) {
        const parsed = JSON.parse(rawCache) as CacheEnvelope;
        const active = normalizeAndFilterLive(parsed.matches);
        if (Date.now() - parsed.timestamp < CACHE_TTL_MS && active.length > 0) {
          return { matches: active, mode: 'live', note: parsed.sourceNote };
        }
      }
    } catch {
      // Ignorar caché corrupta
    }
  }

  // 2. Adaptador en vivo de The Odds API (próximos + en juego + scores)
  if (keys.oddsApiKey.trim()) {
    try {
      const apiKey = encodeURIComponent(keys.oddsApiKey.trim());
      const res = await fetch(
        `https://api.the-odds-api.com/v4/sports/upcoming/odds/?apiKey=${apiKey}&regions=eu&markets=h2h&oddsFormat=decimal`
      );
      if (res.ok) {
        const data = (await res.json()) as Array<{
          id: string;
          sport_key: string;
          sport_title: string;
          commence_time: string;
          home_team: string;
          away_team: string;
          bookmakers?: Array<{
            title: string;
            markets?: Array<{ outcomes?: Array<{ name: string; price: number }> }>;
          }>;
        }>;
        let remaining = res.headers.get('x-requests-remaining') ?? '?';
        const nowMs = Date.now();

        const relevant = data.filter((ev) => {
          const isNba = ev.sport_key.includes('basketball_nba');
          const isSoccer = ev.sport_key.includes('soccer');
          if (!isNba && !isSoccer) return false;
          const startMs = Date.parse(ev.commence_time);
          return Number.isFinite(startMs) && startMs >= nowMs - 1000 * 60 * 60 * 3.5;
        });

        // Consultar scores para ligas con partidos en juego (máx. 2 llamadas para cuidar cuota)
        const startedKeys = [
          ...new Set(
            relevant
              .filter((ev) => Date.parse(ev.commence_time) <= nowMs)
              .map((ev) => ev.sport_key)
          ),
        ].slice(0, 2);

        const scoreMap = new Map<
          string,
          { completed?: boolean; scores?: Array<{ name: string; score: string }> | null }
        >();
        for (const sk of startedKeys) {
          try {
            const sRes = await fetch(
              `https://api.the-odds-api.com/v4/sports/${encodeURIComponent(sk)}/scores/?apiKey=${apiKey}&daysFrom=1`
            );
            if (!sRes.ok) continue;
            remaining = sRes.headers.get('x-requests-remaining') ?? remaining;
            const rows = (await sRes.json()) as Array<{
              id: string;
              completed?: boolean;
              scores?: Array<{ name: string; score: string }> | null;
            }>;
            rows.forEach((r) => scoreMap.set(r.id, r));
          } catch {
            // continuar sin scores para esta liga
          }
        }

        const liveMatches: MatchItem[] = relevant.flatMap((ev) => {
          const isNba = ev.sport_key.includes('basketball_nba');
          const startMs = Date.parse(ev.commence_time);
          const sInfo = scoreMap.get(ev.id);
          if (sInfo?.completed === true) return [];
          const isLive = startMs <= nowMs;
          const bm = ev.bookmakers?.[0];
          const outcomes = bm?.markets?.[0]?.outcomes ?? [];
          if (outcomes.length < 2) return [];

          let liveScore: MatchItem['liveScore'];
          if (Array.isArray(sInfo?.scores) && sInfo.scores.length >= 2) {
            const hRow = sInfo.scores.find((s) => s.name === ev.home_team);
            const aRow = sInfo.scores.find((s) => s.name === ev.away_team);
            const h = Number(hRow?.score);
            const a = Number(aRow?.score);
            if (Number.isFinite(h) && Number.isFinite(a)) {
              liveScore = { home: h, away: a, clock: isLive ? 'EN VIVO' : undefined };
            }
          }

          return [
            {
              id: `live-${ev.id}`,
              sport: isNba ? 'nba' : 'football',
              leagueId: isNba ? 'nba' : 'premier-league',
              leagueName: ev.sport_title,
              country: isLive ? 'En juego' : 'Próximo',
              homeTeam: ev.home_team,
              awayTeam: ev.away_team,
              kickoffIso: ev.commence_time,
              venue: isLive ? 'En juego' : 'Programado',
              matchStatus: isLive ? 'live' : 'upcoming',
              liveScore,
              dataSource: 'live',
              footballStats: !isNba
                ? {
                    home: { attackXg: 1.55, defenseXga: 1.15, cornersFor: 5.2, cornersAgainst: 4.6, form: ['W', 'D', 'W', 'L', 'D'], elo: 1750, injuriesImpact: 0.04 },
                    away: { attackXg: 1.38, defenseXga: 1.22, cornersFor: 4.9, cornersAgainst: 4.9, form: ['D', 'W', 'L', 'W', 'D'], elo: 1720, injuriesImpact: 0.04 },
                  }
                : undefined,
              nbaStats: isNba
                ? {
                    home: { offRating: 115.5, defRating: 113.0, pace: 99.5, form: ['W', 'L', 'W', 'W', 'L'], restDays: 1, injuriesImpact: 0.04 },
                    away: { offRating: 114.2, defRating: 113.8, pace: 99.2, form: ['L', 'W', 'W', 'L', 'W'], restDays: 1, injuriesImpact: 0.04 },
                  }
                : undefined,
              markets: outcomes.map((o, idx) => ({
                id: `live-${ev.id}-${idx}`,
                category: 'main',
                market: isNba ? 'Moneyline' : '1X2',
                selection: o.name === 'Draw' ? 'Empate' : o.name,
                odds: o.price,
                bookmaker: bm?.title ?? 'Live Book',
                vigGroup: isNba ? 'ml' : '1x2',
              })),
              playerProps: [],
              expertNotes: [
                {
                  source: 'The Odds API',
                  tag: 'Consenso',
                  lean: isLive ? 'Partido EN VIVO' : 'Cuotas pre-partido reales',
                  summary: 'Solo partidos vigentes (se ocultan los finalizados automáticamente).',
                },
              ],
              keyFactors: [
                isLive ? 'Partido en curso' : 'Próximo a iniciar',
                `Caché 10 min · quedan ${remaining} req/mes`,
              ],
            },
          ];
        });

        const active = normalizeAndFilterLive(liveMatches);
        if (active.length > 0) {
          const note = `En vivo / próximos desde The Odds API (quedan ${remaining} req/mes).`;
          const envelope: CacheEnvelope = { timestamp: Date.now(), matches: active, sourceNote: note };
          localStorage.setItem(CACHE_STORAGE, JSON.stringify(envelope));
          return { matches: active, mode: 'live', note };
        }
      }
    } catch {
      // Fallback limpio abajo
    }
  }

  return {
    matches: getFreshDemoMatches(),
    mode: 'demo',
    note: 'No se encontraron partidos vigentes en la API o se alcanzó el límite. Mostrando demo de hoy.',
  };
}
