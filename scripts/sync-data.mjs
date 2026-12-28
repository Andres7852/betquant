import fs from 'node:fs/promises';
import path from 'node:path';

/**
 * Script de sincronización automática ($0) para ejecutar vía GitHub Actions.
 * Lee THE_ODDS_API_KEY desde secrets y genera public/live-data.json con cuotas frescas.
 */
const apiKey = process.env.THE_ODDS_API_KEY || '';
const outPath = path.resolve(process.cwd(), 'public', 'live-data.json');

if (!apiKey) {
  console.log('Sin THE_ODDS_API_KEY configurado. Se omite la actualización live.');
  process.exit(0);
}

const url = `https://api.the-odds-api.com/v4/sports/upcoming/odds/?apiKey=${encodeURIComponent(
  apiKey
)}&regions=eu&markets=h2h&oddsFormat=decimal`;

const res = await fetch(url);
if (!res.ok) {
  console.error(`Error en The Odds API: ${res.status} ${res.statusText}`);
  process.exit(1);
}

const data = await res.json();
const remaining = res.headers.get('x-requests-remaining') ?? '?';

const matches = data.slice(0, 12).flatMap((ev) => {
  const isNba = ev.sport_key?.includes('basketball_nba');
  const isSoccer = ev.sport_key?.includes('soccer');
  if (!isNba && !isSoccer) return [];
  const bm = ev.bookmakers?.[0];
  const outcomes = bm?.markets?.[0]?.outcomes ?? [];
  if (outcomes.length < 2) return [];

  return [
    {
      id: `auto-${ev.id}`,
      sport: isNba ? 'nba' : 'football',
      leagueId: isNba ? 'nba' : 'premier-league',
      leagueName: ev.sport_title,
      country: 'Auto-Sync',
      homeTeam: ev.home_team,
      awayTeam: ev.away_team,
      kickoffIso: ev.commence_time,
      venue: 'Por confirmar',
      dataSource: 'live',
      footballStats: isSoccer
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
          source: 'GitHub Actions Auto-Sync',
          tag: 'Consenso',
          lean: 'Cuota real actualizada',
          summary: `Sincronizado automáticamente el ${new Date().toISOString().slice(0, 16)}Z.`,
        },
      ],
      keyFactors: ['Cuota real diaria vía GitHub Actions ($0)', `Peticiones restantes: ${remaining}`],
    },
  ];
});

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
console.log(`Actualizados ${matches.length} partidos en ${outPath} (quedan ${remaining} req/mes).`);
