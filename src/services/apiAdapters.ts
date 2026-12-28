import type { ApiKeysConfig, MatchItem } from '../types/sports';
import { fetchAllRealEspnMatches } from './espnLive';

const KEYS_STORAGE = 'betquant_api_keys_v1';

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

/**
 * Carga 100% partidos REALES (EN VIVO y próximos) desde ESPN Scoreboards (gratis, sin key, con CORS *).
 * Nunca inyecta partidos falsos ni muestra juegos finalizados de ayer.
 */
export async function loadMatchesWithFallback(
  _keys: ApiKeysConfig,
  _forceRefresh = false
): Promise<{ matches: MatchItem[]; mode: 'demo' | 'live'; note: string }> {
  try {
    const liveMatches = await fetchAllRealEspnMatches();
    if (liveMatches.length > 0) {
      const liveCount = liveMatches.filter((m) => m.matchStatus === 'live').length;
      const nowStr = new Date().toLocaleTimeString('es-CO', {
        hour: '2-digit',
        minute: '2-digit',
        hour12: false,
      });
      return {
        matches: liveMatches,
        mode: 'live',
        note: `Datos reales verificados (act. ${nowStr} · ${liveCount} en vivo · ${liveMatches.length} vigentes).`,
      };
    }
  } catch {
    // intentar caché de GitHub Actions abajo
  }

  // Backup real: /live-data.json generado por GitHub Actions (sin partidos inventados)
  try {
    const liveRes = await fetch('/live-data.json', { cache: 'no-store' });
    if (liveRes.ok) {
      const auto = (await liveRes.json()) as { updatedAt?: string; matches?: MatchItem[] };
      const valid = (auto.matches ?? []).filter((m) => m.matchStatus !== 'finished');
      if (valid.length > 0) {
        return {
          matches: valid,
          mode: 'live',
          note: `Respaldo real sincronizado (${auto.updatedAt?.slice(0, 16).replace('T', ' ') ?? 'hoy'} UTC).`,
        };
      }
    }
  } catch {
    // ignorar
  }

  return {
    matches: [],
    mode: 'demo',
    note: 'No se pudieron obtener partidos reales en este momento. Pulsa Actualizar.',
  };
}
