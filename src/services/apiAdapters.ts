import type { ApiKeysConfig, MatchItem } from '../types/sports';
import { DEMO_MATCHES } from '../data/demoMatches';

const KEYS_STORAGE = 'betquant_api_keys_v1';
const CACHE_STORAGE = 'betquant_odds_cache_v1';
const CACHE_TTL_MS = 1000 * 60 * 30; // 30 min cache para ahorrar peticiones gratis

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

interface CacheEnvelope {
  timestamp: number;
  matches: MatchItem[];
  sourceNote: string;
}

/**
 * Carga partidos combinando caché local + APIs gratuitas (si hay keys).
 * Si no hay keys o la API falla/excede límite, cae limpiamente a DEMO_MATCHES.
 */
export async function loadMatchesWithFallback(
  keys: ApiKeysConfig,
  forceRefresh = false
): Promise<{ matches: MatchItem[]; mode: 'demo' | 'live'; note: string }> {
  // 1. Intentar leer el archivo generado por GitHub Actions ($0 auto-sync) si no hay key local
  if (!hasAnyLiveKey(keys)) {
    try {
      const liveRes = await fetch('/live-data.json', { cache: 'no-store' });
      if (liveRes.ok) {
        const auto = (await liveRes.json()) as {
          updatedAt?: string;
          remainingRequests?: string;
          matches?: MatchItem[];
        };
        if (Array.isArray(auto.matches) && auto.matches.length > 0) {
          const when = auto.updatedAt ? auto.updatedAt.slice(0, 16).replace('T', ' ') : 'hoy';
          return {
            matches: [...auto.matches, ...DEMO_MATCHES],
            mode: 'live',
            note: `Auto-sync activo (${when} UTC · quedan ${auto.remainingRequests ?? '?'} req/mes).`,
          };
        }
      }
    } catch {
      // Sin live-data.json aún → caer a modo demo
    }
    return {
      matches: DEMO_MATCHES,
      mode: 'demo',
      note: 'Modo demo activo · Conecta una API key gratuita en Ajustes o en GitHub Secrets para cuotas en vivo.',
    };
  }

  if (!forceRefresh) {
    try {
      const rawCache = localStorage.getItem(CACHE_STORAGE);
      if (rawCache) {
        const parsed = JSON.parse(rawCache) as CacheEnvelope;
        if (Date.now() - parsed.timestamp < CACHE_TTL_MS && parsed.matches.length > 0) {
          return { matches: parsed.matches, mode: 'live', note: parsed.sourceNote };
        }
      }
    } catch {
      // Ignorar caché corrupta
    }
  }

  // Adaptador real de The Odds API (cuotas gratis: 500 req/mes)
  if (keys.oddsApiKey.trim()) {
    try {
      const url = `https://api.the-odds-api.com/v4/sports/upcoming/odds/?apiKey=${encodeURIComponent(
        keys.oddsApiKey.trim()
      )}&regions=eu&markets=h2h&oddsFormat=decimal`;
      const res = await fetch(url);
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
        const remaining = res.headers.get('x-requests-remaining');
        const note = `Conectado a The Odds API (quedan ${remaining ?? '?'} req/mes). Mostrando demo enriquecido + cuotas live.`;
        // Si hay eventos compatibles, los anexamos o mantenemos demo como base analítica
        const liveMatches: MatchItem[] = data.slice(0, 6).flatMap((ev) => {
          const isNba = ev.sport_key.includes('basketball_nba');
          const isSoccer = ev.sport_key.includes('soccer');
          if (!isNba && !isSoccer) return [];
          const bm = ev.bookmakers?.[0];
          const outcomes = bm?.markets?.[0]?.outcomes ?? [];
          if (outcomes.length < 2) return [];
          return [
            {
              id: `live-${ev.id}`,
              sport: isNba ? 'nba' : 'football',
              leagueId: isNba ? 'nba' : 'premier-league',
              leagueName: ev.sport_title,
              country: 'Live API',
              homeTeam: ev.home_team,
              awayTeam: ev.away_team,
              kickoffIso: ev.commence_time,
              venue: 'Por confirmar',
              dataSource: 'live',
              footballStats: isSoccer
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
                  lean: 'Cuotas en vivo',
                  summary: 'Estadísticas base estimadas; conecta API-Football o balldontlie para xG y props exactos.',
                },
              ],
              keyFactors: ['Cuota real actualizada desde The Odds API', 'Caché local 30 min activa'],
            },
          ];
        });

        const merged = [...liveMatches, ...DEMO_MATCHES];
        const envelope: CacheEnvelope = { timestamp: Date.now(), matches: merged, sourceNote: note };
        localStorage.setItem(CACHE_STORAGE, JSON.stringify(envelope));
        return { matches: merged, mode: 'live', note };
      }
    } catch {
      // Fallback limpio abajo
    }
  }

  return {
    matches: DEMO_MATCHES,
    mode: 'demo',
    note: 'No se pudo conectar a la API externa (revisa la key o límite). Mostrando datos demo.',
  };
}
