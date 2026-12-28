import fs from 'node:fs/promises';
import path from 'node:path';

/**
 * Script de sincronización automática ($0) para ejecutar vía GitHub Actions.
 * Obtiene SOLO partidos próximos o EN JUEGO (con marcadores en vivo cuando estén disponibles).
 * Descarta automáticamente cualquier partido finalizado o antiguo.
 */
const apiKey = process.env.THE_ODDS_API_KEY || '';
const outPath = path.resolve(process.cwd(), 'public', 'live-data.json');

if (!apiKey) {
  console.log('Sin THE_ODDS_API_KEY configurado. Se omite la actualización live.');
  process.exit(0);
}

const nowMs = Date.now();
const MAX_LIVE_AGE_MS = 1000 * 60 * 60 * 3.5; // 3.5h para fútbol/NBA en juego sin marcar completed

// 1. Obtener próximos y en juego con cuotas (1 petición)
const oddsUrl = `https://api.the-odds-api.com/v4/sports/upcoming/odds/?apiKey=${encodeURIComponent(
  apiKey
)}&regions=eu&markets=h2h&oddsFormat=decimal`;

const res = await fetch(oddsUrl);
if (!res.ok) {
  console.error(`Error en The Odds API (odds): ${res.status} ${res.statusText}`);
  process.exit(1);
}

const data = await res.json();
let remaining = res.headers.get('x-requests-remaining') ?? '?';

// Filtrar únicamente deportes de interés (fútbol y NBA) y excluir partidos viejos
const relevantEvents = data.filter((ev) => {
  const isNba = ev.sport_key?.includes('basketball_nba');
  const isSoccer = ev.sport_key?.includes('soccer');
  if (!isNba && !isSoccer) return false;
  const startMs = Date.parse(ev.commence_time);
  if (!Number.isFinite(startMs)) return false;
  return startMs >= nowMs - MAX_LIVE_AGE_MS;
});

// 2. Para los deportes que tienen partidos ya iniciados (en juego), consultar marcadores en vivo
//    (máximo 3 sport_keys para cuidar la cuota gratuita de 500 req/mes)
const startedSportKeys = [
  ...new Set(
    relevantEvents
      .filter((ev) => Date.parse(ev.commence_time) <= nowMs)
      .map((ev) => ev.sport_key)
  ),
].slice(0, 3);

const scoreMap = new Map();

for (const sportKey of startedSportKeys) {
  try {
    const scoreUrl = `https://api.the-odds-api.com/v4/sports/${encodeURIComponent(
      sportKey
    )}/scores/?apiKey=${encodeURIComponent(apiKey)}&daysFrom=1`;
    const sRes = await fetch(scoreUrl);
    if (!sRes.ok) continue;
    remaining = sRes.headers.get('x-requests-remaining') ?? remaining;
    const scoreRows = await sRes.json();
    for (const row of scoreRows) {
      scoreMap.set(row.id, row);
    }
  } catch (err) {
    console.warn(`No se pudieron leer scores para ${sportKey}:`, err?.message ?? err);
  }
}

const matches = relevantEvents.flatMap((ev) => {
  const isNba = ev.sport_key?.includes('basketball_nba');
  const startMs = Date.parse(ev.commence_time);
  const scoreInfo = scoreMap.get(ev.id);

  // Si la API de scores dice que ya terminó -> descartar
  if (scoreInfo?.completed === true) return [];

  const isStarted = startMs <= nowMs;
  // Si empezó hace >3h y NO tenemos marcador en vivo activo -> descartar
  if (isStarted && !scoreInfo?.scores && nowMs - startMs > 1000 * 60 * 60 * 3) {
    return [];
  }

  const bm = ev.bookmakers?.[0];
  const outcomes = bm?.markets?.[0]?.outcomes ?? [];
  if (outcomes.length < 2) return [];

  let liveScore = undefined;
  if (Array.isArray(scoreInfo?.scores) && scoreInfo.scores.length >= 2) {
    const homeRow = scoreInfo.scores.find((s) => s.name === ev.home_team);
    const awayRow = scoreInfo.scores.find((s) => s.name === ev.away_team);
    const hVal = Number(homeRow?.score);
    const aVal = Number(awayRow?.score);
    if (Number.isFinite(hVal) && Number.isFinite(aVal)) {
      liveScore = { home: hVal, away: aVal, clock: isStarted ? 'EN VIVO' : undefined };
    }
  }

  const status = isStarted ? 'live' : 'upcoming';

  return [
    {
      id: `auto-${ev.id}`,
      sport: isNba ? 'nba' : 'football',
      leagueId: isNba ? 'nba' : mapSoccerLeague(ev.sport_key),
      leagueName: ev.sport_title,
      country: isNba ? 'EE. UU.' : 'En vivo',
      homeTeam: ev.home_team,
      awayTeam: ev.away_team,
      kickoffIso: ev.commence_time,
      venue: isStarted ? 'En juego' : 'Programado',
      matchStatus: status,
      liveScore,
      dataSource: 'live',
      footballStats: !isNba
        ? {
            home: { attackXg: 1.58, defenseXga: 1.12, cornersFor: 5.3, cornersAgainst: 4.5, form: ['W', 'D', 'W', 'L', 'D'], elo: 1760, injuriesImpact: 0.04 },
            away: { attackXg: 1.4, defenseXga: 1.2, cornersFor: 4.8, cornersAgainst: 4.9, form: ['D', 'W', 'L', 'W', 'D'], elo: 1725, injuriesImpact: 0.04 },
          }
        : undefined,
      nbaStats: isNba
        ? {
            home: { offRating: 115.6, defRating: 112.9, pace: 99.6, form: ['W', 'L', 'W', 'W', 'L'], restDays: 1, injuriesImpact: 0.04 },
            away: { offRating: 114.3, defRating: 113.7, pace: 99.1, form: ['L', 'W', 'W', 'L', 'W'], restDays: 1, injuriesImpact: 0.04 },
          }
        : undefined,
      markets: outcomes.map((o, idx) => ({
        id: `auto-${ev.id}-${idx}`,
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
          source: 'The Odds API Auto-Sync',
          tag: 'Consenso',
          lean: status === 'live' ? 'Partido en juego' : 'Cuota pre-partido actualizada',
          summary: `Actualizado el ${new Date().toISOString().slice(0, 16).replace('T', ' ')} UTC.`,
        },
      ],
      keyFactors: [
        status === 'live' ? 'Partido EN VIVO en este momento' : 'Partido próximo a disputarse',
        `Cuotas reales vía GitHub Actions ($0) · quedan ${remaining} req/mes`,
      ],
    },
  ];
});

// Ordenar: primero EN VIVO, luego más próximos por hora
matches.sort((a, b) => {
  if (a.matchStatus === 'live' && b.matchStatus !== 'live') return -1;
  if (b.matchStatus === 'live' && a.matchStatus !== 'live') return 1;
  return Date.parse(a.kickoffIso) - Date.parse(b.kickoffIso);
});

function mapSoccerLeague(sportKey = '') {
  if (sportKey.includes('epl')) return 'premier-league';
  if (sportKey.includes('spain_la_liga')) return 'la-liga';
  if (sportKey.includes('italy_serie_a')) return 'serie-a';
  if (sportKey.includes('germany_bundesliga')) return 'bundesliga';
  if (sportKey.includes('france_ligue_one')) return 'ligue-1';
  if (sportKey.includes('portugal_primeira_liga')) return 'primeira-liga';
  if (sportKey.includes('belgium_first_div')) return 'pro-league';
  if (sportKey.includes('brazil_campeonato')) return 'brasileirao';
  if (sportKey.includes('colombia')) return 'liga-betplay';
  return 'premier-league';
}

await fs.mkdir(path.dirname(outPath), { recursive: true });
await fs.writeFile(
  outPath,
  JSON.stringify(
    {
      updatedAt: new Date().toISOString(),
      remainingRequests: remaining,
      matches,
    },
    null,
    2
  )
);
console.log(
  `Actualizados ${matches.length} partidos activos/próximos (${startedSportKeys.length} ligas con scores consultados, quedan ${remaining} req/mes).`
);
