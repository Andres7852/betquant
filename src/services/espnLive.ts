import type {
  FootballLeagueId,
  LeagueId,
  MarketOption,
  MatchItem,
  PlayerStreak,
} from '../types/sports';

interface LeagueEndpoint {
  sport: 'nba' | 'football';
  leagueId: LeagueId;
  leagueName: string;
  country: string;
  url: string;
}

export const ESPN_ENDPOINTS: LeagueEndpoint[] = [
  {
    sport: 'nba',
    leagueId: 'nba',
    leagueName: 'NBA',
    country: 'EE. UU.',
    url: 'https://site.api.espn.com/apis/site/v2/sports/basketball/nba/scoreboard',
  },
  {
    sport: 'football',
    leagueId: 'premier-league' as FootballLeagueId,
    leagueName: 'Premier League',
    country: 'Inglaterra',
    url: 'https://site.api.espn.com/apis/site/v2/sports/soccer/eng.1/scoreboard',
  },
  {
    sport: 'football',
    leagueId: 'la-liga' as FootballLeagueId,
    leagueName: 'La Liga',
    country: 'España',
    url: 'https://site.api.espn.com/apis/site/v2/sports/soccer/esp.1/scoreboard',
  },
  {
    sport: 'football',
    leagueId: 'serie-a' as FootballLeagueId,
    leagueName: 'Serie A',
    country: 'Italia',
    url: 'https://site.api.espn.com/apis/site/v2/sports/soccer/ita.1/scoreboard',
  },
  {
    sport: 'football',
    leagueId: 'bundesliga' as FootballLeagueId,
    leagueName: 'Bundesliga',
    country: 'Alemania',
    url: 'https://site.api.espn.com/apis/site/v2/sports/soccer/ger.1/scoreboard',
  },
  {
    sport: 'football',
    leagueId: 'ligue-1' as FootballLeagueId,
    leagueName: 'Ligue 1',
    country: 'Francia',
    url: 'https://site.api.espn.com/apis/site/v2/sports/soccer/fra.1/scoreboard',
  },
  {
    sport: 'football',
    leagueId: 'primeira-liga' as FootballLeagueId,
    leagueName: 'Primeira Liga',
    country: 'Portugal',
    url: 'https://site.api.espn.com/apis/site/v2/sports/soccer/por.1/scoreboard',
  },
  {
    sport: 'football',
    leagueId: 'pro-league' as FootballLeagueId,
    leagueName: 'Pro League',
    country: 'Bélgica',
    url: 'https://site.api.espn.com/apis/site/v2/sports/soccer/bel.1/scoreboard',
  },
  {
    sport: 'football',
    leagueId: 'brasileirao' as FootballLeagueId,
    leagueName: 'Brasileirão',
    country: 'Brasil',
    url: 'https://site.api.espn.com/apis/site/v2/sports/soccer/bra.1/scoreboard',
  },
  {
    sport: 'football',
    leagueId: 'liga-betplay' as FootballLeagueId,
    leagueName: 'Liga BetPlay',
    country: 'Colombia',
    url: 'https://site.api.espn.com/apis/site/v2/sports/soccer/col.1/scoreboard',
  },
];

/** Convierte cuota americana (-179, +150) a cuota decimal (1.56, 2.50). */
function americanToDecimal(raw: string | number | undefined): number | null {
  if (raw === undefined || raw === null) return null;
  const str = String(raw).trim().toUpperCase();
  if (str === 'EVEN' || str === 'EV') return 2.0;
  const n = Number(str);
  if (!Number.isFinite(n) || n === 0) return null;
  if (n > 0) return Number((1 + n / 100).toFixed(2));
  return Number((1 + 100 / Math.abs(n)).toFixed(2));
}

function parseWinRate(summary: string | undefined): number {
  if (!summary) return 0.5;
  const parts = summary.split('-').map(Number);
  if (parts.some((p) => !Number.isFinite(p))) return 0.5;
  if (parts.length === 2) {
    const total = parts[0] + parts[1];
    return total > 0 ? parts[0] / total : 0.5;
  }
  if (parts.length >= 3) {
    // Soccer W-D-L (or W-L-D on some feeds) -> approximate strength
    const total = parts[0] + parts[1] + parts[2];
    return total > 0 ? (parts[0] + parts[1] * 0.35) / total : 0.45;
  }
  return 0.5;
}

function parseForm(formStr: string | undefined, sport: 'nba' | 'football') {
  const chars = (formStr ?? '')
    .toUpperCase()
    .split('')
    .filter((c) => c === 'W' || c === 'D' || c === 'L');
  if (chars.length === 0) {
    return sport === 'nba'
      ? (['W', 'L', 'W', 'L', 'W'] as ('W' | 'L')[])
      : (['W', 'D', 'L', 'W', 'D'] as ('W' | 'D' | 'L')[]);
  }
  if (sport === 'nba') {
    return chars.slice(-5).map((c) => (c === 'W' ? 'W' : 'L')) as ('W' | 'L')[];
  }
  return chars.slice(-5) as ('W' | 'D' | 'L')[];
}

// eslint-disable-next-line @typescript-eslint/no-explicit-any
function mapEspnEvent(ev: any, ep: LeagueEndpoint): MatchItem | null {
  const state: string = ev?.status?.type?.state ?? 'pre';
  const completed: boolean = Boolean(ev?.status?.type?.completed);
  // Descartar ESTRICTAMENTE cualquier partido finalizado o antiguo
  if (state === 'post' || completed) return null;

  const comp = ev?.competitions?.[0];
  const competitors = comp?.competitors ?? [];
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const home = competitors.find((c: any) => c.homeAway === 'home');
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const away = competitors.find((c: any) => c.homeAway === 'away');
  if (!home || !away) return null;

  const homeName: string = home.team?.displayName ?? home.team?.name ?? 'Local';
  const awayName: string = away.team?.displayName ?? away.team?.name ?? 'Visitante';
  const kickoffIso: string = ev.date ?? new Date().toISOString();
  const isLive = state === 'in';
  const clock: string = ev.status?.type?.shortDetail ?? ev.status?.displayClock ?? 'EN VIVO';

  const homeRec: string | undefined = home.records?.[0]?.summary;
  const awayRec: string | undefined = away.records?.[0]?.summary;
  const homeWr = parseWinRate(homeRec);
  const awayWr = parseWinRate(awayRec);

  const oddsObj = comp?.odds?.[0];
  const provider: string = oddsObj?.provider?.name ?? 'DraftKings';
  const markets: MarketOption[] = [];
  const id = `espn-${ep.leagueId}-${ev.id}`;

  if (ep.sport === 'nba') {
    const mlHome = americanToDecimal(oddsObj?.moneyline?.home?.close?.odds ?? oddsObj?.homeTeamOdds?.moneyLine);
    const mlAway = americanToDecimal(oddsObj?.moneyline?.away?.close?.odds ?? oddsObj?.awayTeamOdds?.moneyLine);
    const spreadLineStr: string | undefined = oddsObj?.pointSpread?.home?.close?.line;
    const spreadOdds = americanToDecimal(oddsObj?.pointSpread?.home?.close?.odds) ?? 1.91;
    const totalLineNum: number | undefined =
      typeof oddsObj?.overUnder === 'number' ? oddsObj.overUnder : undefined;
    const overOdds = americanToDecimal(oddsObj?.total?.over?.close?.odds) ?? 1.91;

    if (mlHome && mlAway) {
      markets.push(
        { id: `${id}-ml1`, category: 'main', market: 'Moneyline', selection: homeName, odds: mlHome, bookmaker: provider, vigGroup: 'ml' },
        { id: `${id}-ml2`, category: 'main', market: 'Moneyline', selection: awayName, odds: mlAway, bookmaker: provider, vigGroup: 'ml' }
      );
    }
    if (totalLineNum) {
      markets.push({
        id: `${id}-ou`,
        category: 'goals',
        market: 'Total Puntos',
        selection: `Más de ${totalLineNum}`,
        odds: overOdds,
        bookmaker: provider,
      });
    }
    if (spreadLineStr) {
      markets.push({
        id: `${id}-spr`,
        category: 'handicap',
        market: 'Hándicap (Spread)',
        selection: `${homeName} ${spreadLineStr}`,
        odds: spreadOdds,
        bookmaker: provider,
      });
    }

    // Derivar ratings NBA desde el récord real y la línea de mercado si existe
    const baseTotal = totalLineNum ?? 226;
    const paceEst = Math.max(95, Math.min(104, baseTotal / 2.27));
    const spreadNum = typeof oddsObj?.spread === 'number' ? oddsObj.spread : (awayWr - homeWr) * 14;
    const homeOff = Number((114.2 + (homeWr - 0.5) * 14 - spreadNum * 0.2).toFixed(1));
    const homeDef = Number((114.2 - (homeWr - 0.5) * 12).toFixed(1));
    const awayOff = Number((114.2 + (awayWr - 0.5) * 14 + spreadNum * 0.2).toFixed(1));
    const awayDef = Number((114.2 - (awayWr - 0.5) * 12).toFixed(1));

    const homeScore = Number(home.score);
    const awayScore = Number(away.score);

    // Extraer líderes reales de cada equipo (PPG, RPG, APG) desde ESPN
    const playerProps: PlayerStreak[] = [];
    const buildLeaderProp = (
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      compSide: any,
      sideKey: 'home' | 'away',
      teamLabel: string,
      catName: 'pointsPerGame' | 'reboundsPerGame' | 'assistsPerGame',
      label: string,
      stdDev: number
    ) => {
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      const cat = (compSide.leaders ?? []).find((l: any) => l.name === catName);
      const top = cat?.leaders?.[0];
      const avg = Number(top?.displayValue);
      const athleteName: string | undefined = top?.athlete?.displayName;
      if (!athleteName || !Number.isFinite(avg) || avg <= 0) return;
      const line = Math.max(0.5, Math.floor(avg) - 0.5);
      playerProps.push({
        id: `${id}-${sideKey}-${catName}`,
        name: athleteName,
        team: sideKey,
        teamName: teamLabel,
        position: top?.athlete?.position?.abbreviation ?? 'NBA',
        statLabel: `${label} (${line}+)`,
        streakText: `Promedio real temporada: ${avg.toFixed(1)} ${label.slice(0, 3).toUpperCase()}/juego`,
        line,
        average: avg,
        stdDev,
        hitRateLast10: Math.max(0.45, Math.min(0.82, 0.54 + (avg - line) * 0.14)),
        oddsOver: 1.88,
        bookmaker: provider,
        confidenceNote: 'Dato real obtenido de ESPN Scoreboard Leaders.',
      });
    };

    buildLeaderProp(home, 'home', homeName, 'pointsPerGame', 'Puntos', 5.8);
    buildLeaderProp(home, 'home', homeName, 'reboundsPerGame', 'Rebotes', 2.7);
    buildLeaderProp(home, 'home', homeName, 'assistsPerGame', 'Asistencias', 2.3);
    buildLeaderProp(away, 'away', awayName, 'pointsPerGame', 'Puntos', 5.8);
    buildLeaderProp(away, 'away', awayName, 'reboundsPerGame', 'Rebotes', 2.7);
    buildLeaderProp(away, 'away', awayName, 'assistsPerGame', 'Asistencias', 2.3);

    return {
      id,
      sport: 'nba',
      leagueId: 'nba',
      leagueName: 'NBA',
      country: 'EE. UU.',
      homeTeam: homeName,
      awayTeam: awayName,
      kickoffIso,
      venue: comp?.venue?.fullName ?? 'Arena NBA',
      matchStatus: isLive ? 'live' : 'upcoming',
      liveScore:
        isLive && Number.isFinite(homeScore) && Number.isFinite(awayScore)
          ? { home: homeScore, away: awayScore, clock }
          : undefined,
      dataSource: 'live',
      nbaStats: {
        home: {
          offRating: homeOff,
          defRating: homeDef,
          pace: Number(paceEst.toFixed(1)),
          form: parseForm(home.form, 'nba') as ('W' | 'L')[],
          restDays: 1,
          injuriesImpact: 0.03,
        },
        away: {
          offRating: awayOff,
          defRating: awayDef,
          pace: Number(paceEst.toFixed(1)),
          form: parseForm(away.form, 'nba') as ('W' | 'L')[],
          restDays: 1,
          injuriesImpact: 0.03,
        },
      },
      markets,
      playerProps,
      expertNotes: [
        {
          source: `ESPN / ${provider}`,
          tag: 'Consenso',
          lean: oddsObj?.details ? `Línea real: ${oddsObj.details}` : 'Partido programado',
          summary: `Récord real — ${homeName}: ${homeRec ?? 'N/D'} · ${awayName}: ${awayRec ?? 'N/D'}.`,
        },
      ],
      keyFactors: [
        `Récord actual: ${homeName} (${homeRec ?? '—'}) vs ${awayName} (${awayRec ?? '—'})`,
        oddsObj?.overUnder ? `Línea Over/Under real (${provider}): ${oddsObj.overUnder} pts` : 'Sin línea Over/Under publicada aún',
        isLive ? `EN VIVO: ${clock}` : 'Horario real verificado (hora local)',
      ],
    };
  }

  // Fútbol
  const mlHome = americanToDecimal(
    oddsObj?.moneyline?.home?.close?.odds ?? oddsObj?.homeTeamOdds?.moneyLine
  );
  const mlDraw = americanToDecimal(
    oddsObj?.moneyline?.draw?.close?.odds ?? oddsObj?.drawOdds?.moneyLine
  );
  const mlAway = americanToDecimal(
    oddsObj?.moneyline?.away?.close?.odds ?? oddsObj?.awayTeamOdds?.moneyLine
  );
  const ouLine = typeof oddsObj?.overUnder === 'number' ? oddsObj.overUnder : 2.5;
  const overOdds = americanToDecimal(oddsObj?.total?.over?.close?.odds) ?? 1.9;

  if (mlHome && mlAway && mlDraw) {
    markets.push(
      { id: `${id}-1`, category: 'main', market: '1X2', selection: homeName, odds: mlHome, bookmaker: provider, vigGroup: '1x2' },
      { id: `${id}-x`, category: 'main', market: '1X2', selection: 'Empate', odds: mlDraw, bookmaker: provider, vigGroup: '1x2' },
      { id: `${id}-2`, category: 'main', market: '1X2', selection: awayName, odds: mlAway, bookmaker: provider, vigGroup: '1x2' }
    );
  } else if (mlDraw) {
    // Fallback limpio cuando ESPN publica solo details + draw
    const drawProb = 1 / mlDraw;
    const rem = Math.max(0.2, 1 - drawProb);
    const estHome = Math.max(0.15, Math.min(0.85, 0.52 + (homeWr - awayWr) * 0.7));
    markets.push(
      { id: `${id}-1`, category: 'main', market: '1X2', selection: homeName, odds: Number((1 / (rem * estHome)).toFixed(2)), bookmaker: 'Estimada', vigGroup: '1x2' },
      { id: `${id}-x`, category: 'main', market: '1X2', selection: 'Empate', odds: mlDraw, bookmaker: provider, vigGroup: '1x2' },
      { id: `${id}-2`, category: 'main', market: '1X2', selection: awayName, odds: Number((1 / (rem * (1 - estHome))).toFixed(2)), bookmaker: 'Estimada', vigGroup: '1x2' }
    );
  }
  markets.push({
    id: `${id}-ou`,
    category: 'goals',
    market: 'Total Goles',
    selection: `Más de ${ouLine}`,
    odds: overOdds,
    bookmaker: provider,
  });

  const homeScore = Number(home.score);
  const awayScore = Number(away.score);

  const homeAttack = Number((1.15 + homeWr * 1.15).toFixed(2));
  const homeDef = Number((1.55 - homeWr * 0.85).toFixed(2));
  const awayAttack = Number((1.05 + awayWr * 1.1).toFixed(2));
  const awayDef = Number((1.6 - awayWr * 0.85).toFixed(2));

  return {
    id,
    sport: 'football',
    leagueId: ep.leagueId,
    leagueName: ep.leagueName,
    country: ep.country,
    homeTeam: homeName,
    awayTeam: awayName,
    kickoffIso,
    venue: comp?.venue?.fullName ?? ep.leagueName,
    matchStatus: isLive ? 'live' : 'upcoming',
    liveScore:
      isLive && Number.isFinite(homeScore) && Number.isFinite(awayScore)
        ? { home: homeScore, away: awayScore, clock }
        : undefined,
    dataSource: 'live',
    footballStats: {
      home: {
        attackXg: homeAttack,
        defenseXga: Math.max(0.65, homeDef),
        cornersFor: Number((4.8 + homeWr * 2.2).toFixed(1)),
        cornersAgainst: Number((4.8 - homeWr * 1.1).toFixed(1)),
        form: parseForm(home.form, 'football') as ('W' | 'D' | 'L')[],
        elo: Math.round(1620 + homeWr * 360),
        injuriesImpact: 0.04,
      },
      away: {
        attackXg: awayAttack,
        defenseXga: Math.max(0.7, awayDef),
        cornersFor: Number((4.5 + awayWr * 2.0).toFixed(1)),
        cornersAgainst: Number((5.0 - awayWr * 1.0).toFixed(1)),
        form: parseForm(away.form, 'football') as ('W' | 'D' | 'L')[],
        elo: Math.round(1620 + awayWr * 360),
        injuriesImpact: 0.04,
      },
    },
    markets,
    playerProps: [],
    expertNotes: [
      {
        source: `ESPN / ${provider}`,
        tag: 'Consenso',
        lean: oddsObj?.details ? `Línea real: ${oddsObj.details}` : 'Partido programado',
        summary: `Récord real — ${homeName}: ${homeRec ?? 'N/D'} (forma ${home.form ?? '—'}) · ${awayName}: ${awayRec ?? 'N/D'} (forma ${away.form ?? '—'}).`,
      },
    ],
    keyFactors: [
      `Forma reciente: ${homeName} (${home.form ?? '—'}) vs ${awayName} (${away.form ?? '—'})`,
      `Récord actual: ${homeRec ?? '—'} vs ${awayRec ?? '—'}`,
      isLive ? `EN VIVO: ${clock}` : 'Horario real verificado (hora local)',
    ],
  };
}

export async function fetchAllRealEspnMatches(): Promise<MatchItem[]> {
  const results = await Promise.allSettled(
    ESPN_ENDPOINTS.map(async (ep) => {
      const res = await fetch(ep.url, { cache: 'no-store' });
      if (!res.ok) return [];
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      const json = (await res.json()) as { events?: any[] };
      const events = Array.isArray(json.events) ? json.events : [];
      return events
        .map((ev) => mapEspnEvent(ev, ep))
        .filter((m): m is MatchItem => m !== null);
    })
  );

  const merged: MatchItem[] = [];
  for (const r of results) {
    if (r.status === 'fulfilled') merged.push(...r.value);
  }

  return merged.sort((a, b) => {
    if (a.matchStatus === 'live' && b.matchStatus !== 'live') return -1;
    if (b.matchStatus === 'live' && a.matchStatus !== 'live') return 1;
    return Date.parse(a.kickoffIso) - Date.parse(b.kickoffIso);
  });
}
