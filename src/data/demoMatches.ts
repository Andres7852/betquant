import type { LeagueId, MatchItem } from '../types/sports';

export interface LeagueMeta {
  id: LeagueId | 'all';
  label: string;
  sport: 'all' | 'football' | 'nba';
  country: string;
  freeApiSupport: string;
}

export const LEAGUES: LeagueMeta[] = [
  { id: 'all', label: 'Todas', sport: 'all', country: 'Global', freeApiSupport: 'Mixto' },
  { id: 'premier-league', label: 'Premier League', sport: 'football', country: 'Inglaterra', freeApiSupport: 'football-data / Odds API' },
  { id: 'la-liga', label: 'La Liga', sport: 'football', country: 'España', freeApiSupport: 'football-data / Odds API' },
  { id: 'serie-a', label: 'Serie A', sport: 'football', country: 'Italia', freeApiSupport: 'football-data / Odds API' },
  { id: 'bundesliga', label: 'Bundesliga', sport: 'football', country: 'Alemania', freeApiSupport: 'football-data / Odds API' },
  { id: 'ligue-1', label: 'Ligue 1', sport: 'football', country: 'Francia', freeApiSupport: 'football-data / Odds API' },
  { id: 'primeira-liga', label: 'Primeira Liga', sport: 'football', country: 'Portugal', freeApiSupport: 'football-data / Odds API' },
  { id: 'pro-league', label: 'Pro League', sport: 'football', country: 'Bélgica', freeApiSupport: 'API-Football free' },
  { id: 'brasileirao', label: 'Brasileirão', sport: 'football', country: 'Brasil', freeApiSupport: 'football-data / API-Football' },
  { id: 'liga-betplay', label: 'Liga BetPlay', sport: 'football', country: 'Colombia', freeApiSupport: 'API-Football free' },
  { id: 'nba', label: 'NBA', sport: 'nba', country: 'EE. UU.', freeApiSupport: 'balldontlie / Odds API' },
];

export const DEMO_MATCHES: MatchItem[] = [
  {
    id: 'epl-ars-liv',
    sport: 'football',
    leagueId: 'premier-league',
    leagueName: 'Premier League',
    country: 'Inglaterra',
    homeTeam: 'Arsenal',
    awayTeam: 'Liverpool',
    kickoffIso: '2026-12-28T20:00:00Z',
    venue: 'Emirates Stadium',
    dataSource: 'demo',
    footballStats: {
      home: { attackXg: 2.08, defenseXga: 0.88, cornersFor: 6.4, cornersAgainst: 3.8, form: ['W', 'W', 'D', 'W', 'W'], elo: 1995, injuriesImpact: 0.05 },
      away: { attackXg: 2.02, defenseXga: 1.02, cornersFor: 6.1, cornersAgainst: 4.1, form: ['W', 'D', 'W', 'W', 'L'], elo: 1982, injuriesImpact: 0.08 },
    },
    markets: [
      { id: 'ars-liv-1', category: 'main', market: '1X2', selection: 'Arsenal', odds: 2.18, bookmaker: 'Bet365', vigGroup: '1x2' },
      { id: 'ars-liv-x', category: 'main', market: '1X2', selection: 'Empate', odds: 3.55, bookmaker: 'Pinnacle', vigGroup: '1x2' },
      { id: 'ars-liv-2', category: 'main', market: '1X2', selection: 'Liverpool', odds: 3.35, bookmaker: 'Betfair', vigGroup: '1x2' },
      { id: 'ars-liv-o25', category: 'goals', market: 'Total Goles', selection: 'Más de 2.5', odds: 1.82, bookmaker: 'Pinnacle' },
      { id: 'ars-liv-btts', category: 'goals', market: 'Ambos Anotan', selection: 'Sí', odds: 1.66, bookmaker: 'Bet365' },
      { id: 'ars-liv-c95', category: 'corners', market: 'Córners Totales', selection: 'Más de 9.5', odds: 1.91, bookmaker: 'Bet365' },
      { id: 'ars-liv-h15', category: 'handicap', market: 'Hándicap Asiático', selection: 'Arsenal -1.5', odds: 3.85, bookmaker: 'Pinnacle' },
    ],
    playerProps: [
      {
        id: 'p-saka', name: 'Bukayo Saka', team: 'home', teamName: 'Arsenal', position: 'EXT',
        statLabel: 'Gol en cualquier momento', streakText: 'Anotó o asistió en 7 de los últimos 9',
        line: 0.5, average: 0.56, stdDev: 0.7, hitRateLast10: 0.6, oddsOver: 2.65, bookmaker: 'Bet365',
        confidenceNote: 'Lanza penales y promedia 3.4 tiros por partido en casa.'
      },
      {
        id: 'p-salah', name: 'Mohamed Salah', team: 'away', teamName: 'Liverpool', position: 'EXT',
        statLabel: 'Tiros a puerta (1.5+)', streakText: '2+ tiros a puerta en 6 de últimos 8',
        line: 1.5, average: 1.85, stdDev: 0.9, hitRateLast10: 0.7, oddsOver: 1.88, bookmaker: 'Betfair',
        confidenceNote: 'Principal volumen ofensivo en transiciones.'
      }
    ],
    expertNotes: [
      { source: 'Modelo táctico', tag: 'Táctica', lean: 'Ambos anotan / Over 2.5', summary: 'Ambos superan 2.0 xG por partido y generan más de 6 córners promedio.' },
      { source: 'Reporte lesiones', tag: 'Bajas', lean: 'Leve ventaja local', summary: 'Liverpool llega con desgaste de rotación en laterales.' }
    ],
    keyFactors: ['Arsenal invicto en los últimos 8 en casa', 'Promedio combinado de 10.2 córners por partido', 'Duelo directo de alto xG esperado (~2.95 goles)']
  },
  {
    id: 'lal-rma-atm',
    sport: 'football',
    leagueId: 'la-liga',
    leagueName: 'La Liga',
    country: 'España',
    homeTeam: 'Real Madrid',
    awayTeam: 'Atlético de Madrid',
    kickoffIso: '2026-12-28T21:00:00Z',
    venue: 'Santiago Bernabéu',
    dataSource: 'demo',
    footballStats: {
      home: { attackXg: 2.15, defenseXga: 0.94, cornersFor: 6.2, cornersAgainst: 3.5, form: ['W', 'W', 'W', 'D', 'W'], elo: 2010, injuriesImpact: 0.06 },
      away: { attackXg: 1.52, defenseXga: 0.89, cornersFor: 4.8, cornersAgainst: 4.4, form: ['W', 'D', 'W', 'W', 'D'], elo: 1905, injuriesImpact: 0.04 },
    },
    markets: [
      { id: 'rma-atm-1', category: 'main', market: '1X2', selection: 'Real Madrid', odds: 1.83, bookmaker: 'Pinnacle', vigGroup: '1x2' },
      { id: 'rma-atm-x', category: 'main', market: '1X2', selection: 'Empate', odds: 3.70, bookmaker: 'Bet365', vigGroup: '1x2' },
      { id: 'rma-atm-2', category: 'main', market: '1X2', selection: 'Atlético de Madrid', odds: 4.55, bookmaker: 'Betfair', vigGroup: '1x2' },
      { id: 'rma-atm-o25', category: 'goals', market: 'Total Goles', selection: 'Más de 2.5', odds: 1.92, bookmaker: 'Pinnacle' },
      { id: 'rma-atm-btts', category: 'goals', market: 'Ambos Anotan', selection: 'Sí', odds: 1.78, bookmaker: 'Bet365' },
      { id: 'rma-atm-c85', category: 'corners', market: 'Córners Totales', selection: 'Más de 8.5', odds: 1.72, bookmaker: 'Bet365' },
      { id: 'rma-atm-h15', category: 'handicap', market: 'Hándicap Asiático', selection: 'Real Madrid -1.5', odds: 3.10, bookmaker: 'Pinnacle' },
    ],
    playerProps: [
      {
        id: 'p-mbappe', name: 'Kylian Mbappé', team: 'home', teamName: 'Real Madrid', position: 'DEL',
        statLabel: 'Gol en cualquier momento', streakText: 'Anotó en 8 de los últimos 10 partidos',
        line: 0.5, average: 0.78, stdDev: 0.75, hitRateLast10: 0.8, oddsOver: 2.05, bookmaker: 'Bet365',
        confidenceNote: 'Racha goleadora en el Bernabéu; promedia 4.6 remates por juego.'
      }
    ],
    expertNotes: [
      { source: 'Consenso mercado', tag: 'Consenso', lean: 'Real Madrid o BTTS', summary: 'Los últimos 5 derbis ligueros tuvieron gol de ambos equipos.' }
    ],
    keyFactors: ['Real Madrid +105 puntos Elo sobre Atlético', 'Ambos anotaron en 5 derbis consecutivos', 'Localía fuerte en tiros de esquina']
  },
  {
    id: 'col-nal-mil',
    sport: 'football',
    leagueId: 'liga-betplay',
    leagueName: 'Liga BetPlay',
    country: 'Colombia',
    homeTeam: 'Atlético Nacional',
    awayTeam: 'Millonarios',
    kickoffIso: '2026-12-28T23:30:00Z',
    venue: 'Atanasio Girardot',
    dataSource: 'demo',
    footballStats: {
      home: { attackXg: 1.68, defenseXga: 0.96, cornersFor: 5.9, cornersAgainst: 4.0, form: ['W', 'W', 'D', 'L', 'W'], elo: 1685, injuriesImpact: 0.04 },
      away: { attackXg: 1.38, defenseXga: 1.05, cornersFor: 5.1, cornersAgainst: 4.5, form: ['D', 'W', 'W', 'D', 'L'], elo: 1640, injuriesImpact: 0.07 },
    },
    markets: [
      { id: 'nal-mil-1', category: 'main', market: '1X2', selection: 'Atlético Nacional', odds: 2.05, bookmaker: 'BetPlay', vigGroup: '1x2' },
      { id: 'nal-mil-x', category: 'main', market: '1X2', selection: 'Empate', odds: 3.25, bookmaker: 'Wplay', vigGroup: '1x2' },
      { id: 'nal-mil-2', category: 'main', market: '1X2', selection: 'Millonarios', odds: 3.75, bookmaker: 'BetPlay', vigGroup: '1x2' },
      { id: 'nal-mil-o25', category: 'goals', market: 'Total Goles', selection: 'Más de 2.5', odds: 2.22, bookmaker: 'Wplay' },
      { id: 'nal-mil-btts', category: 'goals', market: 'Ambos Anotan', selection: 'Sí', odds: 1.98, bookmaker: 'BetPlay' },
      { id: 'nal-mil-c85', category: 'corners', market: 'Córners Totales', selection: 'Más de 8.5', odds: 1.76, bookmaker: 'BetPlay' },
      { id: 'nal-mil-h15', category: 'handicap', market: 'Hándicap Asiático', selection: 'Nacional -1.5', odds: 3.90, bookmaker: 'Wplay' },
    ],
    playerProps: [
      {
        id: 'p-morelos', name: 'Alfredo Morelos', team: 'home', teamName: 'Atlético Nacional', position: 'DEL',
        statLabel: 'Gol o asistencia', streakText: 'Participó en gol en 5 de últimos 7 en casa',
        line: 0.5, average: 0.62, stdDev: 0.68, hitRateLast10: 0.6, oddsOver: 2.15, bookmaker: 'BetPlay',
        confidenceNote: 'Referente de área en Medellín con buen juego aéreo.'
      }
    ],
    expertNotes: [
      { source: 'Tendencia FPC', tag: 'Tendencia', lean: 'Córners Over 8.5', summary: 'Clásico de mucha banda y centros; ambos superan 5 córners en promedio.' },
      { source: 'Contexto local', tag: 'Táctica', lean: 'Nacional DNB / 1X', summary: 'Altura y presión inicial en el Atanasio pesan en los primeros 30 min.' }
    ],
    keyFactors: ['Clásico histórico con ritmo intenso por bandas', 'Cobertura gratis vía API-Football recomendada', 'Millonarios con una baja en mediocampo']
  },
  {
    id: 'bra-pal-fla',
    sport: 'football',
    leagueId: 'brasileirao',
    leagueName: 'Brasileirão',
    country: 'Brasil',
    homeTeam: 'Palmeiras',
    awayTeam: 'Flamengo',
    kickoffIso: '2026-12-28T22:00:00Z',
    venue: 'Allianz Parque',
    dataSource: 'demo',
    footballStats: {
      home: { attackXg: 1.82, defenseXga: 0.85, cornersFor: 6.5, cornersAgainst: 3.9, form: ['W', 'W', 'W', 'D', 'W'], elo: 1815, injuriesImpact: 0.03 },
      away: { attackXg: 1.71, defenseXga: 0.99, cornersFor: 5.8, cornersAgainst: 4.3, form: ['W', 'L', 'W', 'W', 'D'], elo: 1795, injuriesImpact: 0.08 },
    },
    markets: [
      { id: 'pal-fla-1', category: 'main', market: '1X2', selection: 'Palmeiras', odds: 2.12, bookmaker: 'Bet365', vigGroup: '1x2' },
      { id: 'pal-fla-x', category: 'main', market: '1X2', selection: 'Empate', odds: 3.30, bookmaker: 'Pinnacle', vigGroup: '1x2' },
      { id: 'pal-fla-2', category: 'main', market: '1X2', selection: 'Flamengo', odds: 3.55, bookmaker: 'Betfair', vigGroup: '1x2' },
      { id: 'pal-fla-o25', category: 'goals', market: 'Total Goles', selection: 'Más de 2.5', odds: 2.08, bookmaker: 'Pinnacle' },
      { id: 'pal-fla-btts', category: 'goals', market: 'Ambos Anotan', selection: 'Sí', odds: 1.88, bookmaker: 'Bet365' },
      { id: 'pal-fla-c95', category: 'corners', market: 'Córners Totales', selection: 'Más de 9.5', odds: 1.83, bookmaker: 'Bet365' },
      { id: 'pal-fla-h15', category: 'handicap', market: 'Hándicap Asiático', selection: 'Palmeiras -1.5', odds: 4.10, bookmaker: 'Pinnacle' },
    ],
    playerProps: [
      {
        id: 'p-estevao', name: 'Estêvão', team: 'home', teamName: 'Palmeiras', position: 'EXT',
        statLabel: 'Remates a puerta (1.5+)', streakText: 'Superó 1.5 tiros en 7 de últimos 10',
        line: 1.5, average: 1.72, stdDev: 0.85, hitRateLast10: 0.7, oddsOver: 1.95, bookmaker: 'Bet365',
        confidenceNote: 'Alta frecuencia de regate hacia adentro y disparo lejano.'
      }
    ],
    expertNotes: [
      { source: 'Analítica Brasil', tag: 'Tendencia', lean: 'Córners Over 9.5', summary: 'Palmeiras es el equipo con mayor volumen de tiros de esquina del torneo en casa.' }
    ],
    keyFactors: ['Palmeiras césped sintético con gran rendimiento local', 'Duelo directo de los 2 mejores ataques de Sudamérica', 'Media combinada proyectada: 10.3 córners']
  },
  {
    id: 'por-scp-ben',
    sport: 'football',
    leagueId: 'primeira-liga',
    leagueName: 'Primeira Liga',
    country: 'Portugal',
    homeTeam: 'Sporting CP',
    awayTeam: 'Benfica',
    kickoffIso: '2026-12-28T20:30:00Z',
    venue: 'Estádio José Alvalade',
    dataSource: 'demo',
    footballStats: {
      home: { attackXg: 2.28, defenseXga: 0.84, cornersFor: 6.8, cornersAgainst: 3.2, form: ['W', 'W', 'W', 'W', 'D'], elo: 1920, injuriesImpact: 0.02 },
      away: { attackXg: 1.94, defenseXga: 0.96, cornersFor: 6.0, cornersAgainst: 3.9, form: ['W', 'W', 'D', 'W', 'W'], elo: 1885, injuriesImpact: 0.05 },
    },
    markets: [
      { id: 'scp-ben-1', category: 'main', market: '1X2', selection: 'Sporting CP', odds: 2.02, bookmaker: 'Pinnacle', vigGroup: '1x2' },
      { id: 'scp-ben-x', category: 'main', market: '1X2', selection: 'Empate', odds: 3.60, bookmaker: 'Bet365', vigGroup: '1x2' },
      { id: 'scp-ben-2', category: 'main', market: '1X2', selection: 'Benfica', odds: 3.65, bookmaker: 'Betfair', vigGroup: '1x2' },
      { id: 'scp-ben-o25', category: 'goals', market: 'Total Goles', selection: 'Más de 2.5', odds: 1.72, bookmaker: 'Pinnacle' },
      { id: 'scp-ben-btts', category: 'goals', market: 'Ambos Anotan', selection: 'Sí', odds: 1.64, bookmaker: 'Bet365' },
      { id: 'scp-ben-c95', category: 'corners', market: 'Córners Totales', selection: 'Más de 9.5', odds: 1.80, bookmaker: 'Bet365' },
      { id: 'scp-ben-h15', category: 'handicap', market: 'Hándicap Asiático', selection: 'Sporting -1.5', odds: 3.45, bookmaker: 'Pinnacle' },
    ],
    playerProps: [
      {
        id: 'p-gyokeres', name: 'Viktor Gyökeres', team: 'home', teamName: 'Sporting CP', position: 'DEL',
        statLabel: 'Gol en cualquier momento', streakText: 'Anotó en 11 de los últimos 13 partidos',
        line: 0.5, average: 0.92, stdDev: 0.8, hitRateLast10: 0.8, oddsOver: 1.92, bookmaker: 'Bet365',
        confidenceNote: 'Una de las rachas goleadoras más altas de Europa.'
      }
    ],
    expertNotes: [
      { source: 'Consenso Iberia', tag: 'Consenso', lean: 'Sporting CP + Over 2.5', summary: 'Ambos promedian cerca de 2.0 xG en liga; ritmo muy vertical.' }
    ],
    keyFactors: ['Sporting con 6.8 córners a favor de media', 'Racha élite de Gyökeres', 'Benfica llega invicto en sus últimos 5']
  },
  {
    id: 'bel-bru-usg',
    sport: 'football',
    leagueId: 'pro-league',
    leagueName: 'Pro League',
    country: 'Bélgica',
    homeTeam: 'Club Brugge',
    awayTeam: 'Union SG',
    kickoffIso: '2026-12-28T19:45:00Z',
    venue: 'Jan Breydel',
    dataSource: 'demo',
    footballStats: {
      home: { attackXg: 1.95, defenseXga: 1.04, cornersFor: 6.1, cornersAgainst: 4.1, form: ['W', 'W', 'D', 'W', 'L'], elo: 1755, injuriesImpact: 0.04 },
      away: { attackXg: 1.78, defenseXga: 0.98, cornersFor: 5.5, cornersAgainst: 4.2, form: ['W', 'D', 'W', 'W', 'W'], elo: 1742, injuriesImpact: 0.03 },
    },
    markets: [
      { id: 'bru-usg-1', category: 'main', market: '1X2', selection: 'Club Brugge', odds: 2.15, bookmaker: 'Bet365', vigGroup: '1x2' },
      { id: 'bru-usg-x', category: 'main', market: '1X2', selection: 'Empate', odds: 3.45, bookmaker: 'Pinnacle', vigGroup: '1x2' },
      { id: 'bru-usg-2', category: 'main', market: '1X2', selection: 'Union SG', odds: 3.30, bookmaker: 'Betfair', vigGroup: '1x2' },
      { id: 'bru-usg-o25', category: 'goals', market: 'Total Goles', selection: 'Más de 2.5', odds: 1.78, bookmaker: 'Pinnacle' },
      { id: 'bru-usg-btts', category: 'goals', market: 'Ambos Anotan', selection: 'Sí', odds: 1.68, bookmaker: 'Bet365' },
      { id: 'bru-usg-c95', category: 'corners', market: 'Córners Totales', selection: 'Más de 9.5', odds: 1.95, bookmaker: 'Bet365' },
      { id: 'bru-usg-h15', category: 'handicap', market: 'Hándicap Asiático', selection: 'Club Brugge -1.5', odds: 3.95, bookmaker: 'Pinnacle' },
    ],
    playerProps: [
      {
        id: 'p-vanaken', name: 'Hans Vanaken', team: 'home', teamName: 'Club Brugge', position: 'MED',
        statLabel: 'Gol o asistencia', streakText: 'Participó en gol en 6 de últimos 9',
        line: 0.5, average: 0.58, stdDev: 0.65, hitRateLast10: 0.6, oddsOver: 2.25, bookmaker: 'Bet365',
        confidenceNote: 'Llegada de segunda línea y balón parado.'
      }
    ],
    expertNotes: [
      { source: 'Tendencia Bélgica', tag: 'Tendencia', lean: 'Ambos anotan (BTTS)', summary: 'Partidos muy abiertos entre ambos en las últimas 2 temporadas.' }
    ],
    keyFactors: ['Ambos equipos superan 1.75 xG por encuentro', 'Muy parejos en rating Elo', 'Buen historial de BTTS']
  },
  {
    id: 'ita-int-nap',
    sport: 'football',
    leagueId: 'serie-a',
    leagueName: 'Serie A',
    country: 'Italia',
    homeTeam: 'Inter de Milán',
    awayTeam: 'Napoli',
    kickoffIso: '2026-12-28T19:45:00Z',
    venue: 'Giuseppe Meazza',
    dataSource: 'demo',
    footballStats: {
      home: { attackXg: 2.04, defenseXga: 0.82, cornersFor: 6.3, cornersAgainst: 3.6, form: ['W', 'W', 'W', 'W', 'D'], elo: 1965, injuriesImpact: 0.04 },
      away: { attackXg: 1.66, defenseXga: 0.91, cornersFor: 5.2, cornersAgainst: 4.1, form: ['W', 'D', 'W', 'W', 'W'], elo: 1895, injuriesImpact: 0.05 },
    },
    markets: [
      { id: 'int-nap-1', category: 'main', market: '1X2', selection: 'Inter de Milán', odds: 1.90, bookmaker: 'Pinnacle', vigGroup: '1x2' },
      { id: 'int-nap-x', category: 'main', market: '1X2', selection: 'Empate', odds: 3.50, bookmaker: 'Bet365', vigGroup: '1x2' },
      { id: 'int-nap-2', category: 'main', market: '1X2', selection: 'Napoli', odds: 4.25, bookmaker: 'Betfair', vigGroup: '1x2' },
      { id: 'int-nap-o25', category: 'goals', market: 'Total Goles', selection: 'Más de 2.5', odds: 1.95, bookmaker: 'Pinnacle' },
      { id: 'int-nap-btts', category: 'goals', market: 'Ambos Anotan', selection: 'Sí', odds: 1.84, bookmaker: 'Bet365' },
      { id: 'int-nap-c95', category: 'corners', market: 'Córners Totales', selection: 'Más de 9.5', odds: 1.98, bookmaker: 'Bet365' },
      { id: 'int-nap-h15', category: 'handicap', market: 'Hándicap Asiático', selection: 'Inter -1.5', odds: 3.35, bookmaker: 'Pinnacle' },
    ],
    playerProps: [
      {
        id: 'p-lautaro', name: 'Lautaro Martínez', team: 'home', teamName: 'Inter de Milán', position: 'DEL',
        statLabel: 'Gol en cualquier momento', streakText: 'Anotó en 6 de últimos 9 como local',
        line: 0.5, average: 0.66, stdDev: 0.72, hitRateLast10: 0.7, oddsOver: 2.30, bookmaker: 'Bet365',
        confidenceNote: 'Alta conversión en el área ante bloques medios.'
      }
    ],
    expertNotes: [
      { source: 'Serie A Tactical', tag: 'Táctica', lean: 'Inter / Menos riesgos', summary: 'Inter permite menos de 0.85 xGA por partido en San Siro.' }
    ],
    keyFactors: ['Defensa élite de Inter en casa', 'Napoli muy ordenado fuera de casa', 'Partido táctico de margen estrecho']
  },
  {
    id: 'ger-bay-b04',
    sport: 'football',
    leagueId: 'bundesliga',
    leagueName: 'Bundesliga',
    country: 'Alemania',
    homeTeam: 'Bayern Múnich',
    awayTeam: 'Bayer Leverkusen',
    kickoffIso: '2026-12-28T17:30:00Z',
    venue: 'Allianz Arena',
    dataSource: 'demo',
    footballStats: {
      home: { attackXg: 2.42, defenseXga: 1.05, cornersFor: 7.1, cornersAgainst: 3.3, form: ['W', 'W', 'W', 'D', 'W'], elo: 2005, injuriesImpact: 0.05 },
      away: { attackXg: 1.98, defenseXga: 1.02, cornersFor: 5.9, cornersAgainst: 3.9, form: ['W', 'D', 'W', 'W', 'W'], elo: 1945, injuriesImpact: 0.04 },
    },
    markets: [
      { id: 'bay-b04-1', category: 'main', market: '1X2', selection: 'Bayern Múnich', odds: 1.80, bookmaker: 'Pinnacle', vigGroup: '1x2' },
      { id: 'bay-b04-x', category: 'main', market: '1X2', selection: 'Empate', odds: 4.10, bookmaker: 'Bet365', vigGroup: '1x2' },
      { id: 'bay-b04-2', category: 'main', market: '1X2', selection: 'Bayer Leverkusen', odds: 4.00, bookmaker: 'Betfair', vigGroup: '1x2' },
      { id: 'bay-b04-o25', category: 'goals', market: 'Total Goles', selection: 'Más de 2.5', odds: 1.54, bookmaker: 'Pinnacle' },
      { id: 'bay-b04-btts', category: 'goals', market: 'Ambos Anotan', selection: 'Sí', odds: 1.58, bookmaker: 'Bet365' },
      { id: 'bay-b04-c95', category: 'corners', market: 'Córners Totales', selection: 'Más de 9.5', odds: 1.76, bookmaker: 'Bet365' },
      { id: 'bay-b04-h15', category: 'handicap', market: 'Hándicap Asiático', selection: 'Bayern -1.5', odds: 2.95, bookmaker: 'Pinnacle' },
    ],
    playerProps: [
      {
        id: 'p-kane', name: 'Harry Kane', team: 'home', teamName: 'Bayern Múnich', position: 'DEL',
        statLabel: 'Gol en cualquier momento', streakText: 'Anotó en 10 de los últimos 12 partidos',
        line: 0.5, average: 0.88, stdDev: 0.78, hitRateLast10: 0.8, oddsOver: 1.82, bookmaker: 'Bet365',
        confidenceNote: 'Penales + alto volumen de remates en el Allianz Arena.'
      }
    ],
    expertNotes: [
      { source: 'Bundesliga xG', tag: 'Tendencia', lean: 'Over 2.5 / BTTS', summary: 'Se proyectan más de 3.2 goles esperados en el choque de estilos.' }
    ],
    keyFactors: ['Bayern promedia 7.1 córners por juego', 'Racha letal de Harry Kane', 'Ambos superan 1.95 xG ofensivo']
  },
  {
    id: 'fra-psg-om',
    sport: 'football',
    leagueId: 'ligue-1',
    leagueName: 'Ligue 1',
    country: 'Francia',
    homeTeam: 'PSG',
    awayTeam: 'O. Marsella',
    kickoffIso: '2026-12-28T20:45:00Z',
    venue: 'Parc des Princes',
    dataSource: 'demo',
    footballStats: {
      home: { attackXg: 2.35, defenseXga: 0.92, cornersFor: 6.9, cornersAgainst: 3.1, form: ['W', 'W', 'D', 'W', 'W'], elo: 1960, injuriesImpact: 0.04 },
      away: { attackXg: 1.68, defenseXga: 1.15, cornersFor: 5.2, cornersAgainst: 4.6, form: ['W', 'L', 'W', 'W', 'D'], elo: 1810, injuriesImpact: 0.06 },
    },
    markets: [
      { id: 'psg-om-1', category: 'main', market: '1X2', selection: 'PSG', odds: 1.56, bookmaker: 'Pinnacle', vigGroup: '1x2' },
      { id: 'psg-om-x', category: 'main', market: '1X2', selection: 'Empate', odds: 4.50, bookmaker: 'Bet365', vigGroup: '1x2' },
      { id: 'psg-om-2', category: 'main', market: '1X2', selection: 'O. Marsella', odds: 5.40, bookmaker: 'Betfair', vigGroup: '1x2' },
      { id: 'psg-om-o25', category: 'goals', market: 'Total Goles', selection: 'Más de 2.5', odds: 1.62, bookmaker: 'Pinnacle' },
      { id: 'psg-om-btts', category: 'goals', market: 'Ambos Anotan', selection: 'Sí', odds: 1.72, bookmaker: 'Bet365' },
      { id: 'psg-om-c95', category: 'corners', market: 'Córners Totales', selection: 'Más de 9.5', odds: 1.84, bookmaker: 'Bet365' },
      { id: 'psg-om-h15', category: 'handicap', market: 'Hándicap Asiático', selection: 'PSG -1.5', odds: 2.38, bookmaker: 'Pinnacle' },
    ],
    playerProps: [
      {
        id: 'p-dembele', name: 'Ousmane Dembélé', team: 'home', teamName: 'PSG', position: 'EXT',
        statLabel: 'Gol o asistencia', streakText: 'Participó en gol en 7 de últimos 10',
        line: 0.5, average: 0.72, stdDev: 0.7, hitRateLast10: 0.7, oddsOver: 1.78, bookmaker: 'Bet365',
        confidenceNote: 'Mucho desequilibrio por banda derecha frente a línea alta.'
      }
    ],
    expertNotes: [
      { source: 'Le Classique Data', tag: 'Consenso', lean: 'PSG -1.5 o Over 2.5', summary: 'Diferencia Elo de +150 puntos a favor de PSG en París.' }
    ],
    keyFactors: ['PSG domina posesión y volumen de tiros en casa', 'Marsella concede 1.15 xGA de media', 'Buen ritmo de córners']
  },
  // ---------------- NBA ----------------
  {
    id: 'nba-bos-mil',
    sport: 'nba',
    leagueId: 'nba',
    leagueName: 'NBA',
    country: 'EE. UU.',
    homeTeam: 'Boston Celtics',
    awayTeam: 'Milwaukee Bucks',
    kickoffIso: '2026-12-29T00:30:00Z',
    venue: 'TD Garden',
    dataSource: 'demo',
    nbaStats: {
      home: { offRating: 120.4, defRating: 109.8, pace: 98.6, form: ['W', 'W', 'W', 'L', 'W'], restDays: 2, injuriesImpact: 0.02 },
      away: { offRating: 116.8, defRating: 113.5, pace: 100.1, form: ['W', 'L', 'W', 'W', 'L'], restDays: 1, injuriesImpact: 0.06 },
    },
    markets: [
      { id: 'bos-mil-ml1', category: 'main', market: 'Moneyline', selection: 'Boston Celtics', odds: 1.44, bookmaker: 'Pinnacle', vigGroup: 'ml' },
      { id: 'bos-mil-ml2', category: 'main', market: 'Moneyline', selection: 'Milwaukee Bucks', odds: 2.95, bookmaker: 'Bet365', vigGroup: 'ml' },
      { id: 'bos-mil-o', category: 'goals', market: 'Total Puntos', selection: 'Más de 228.5', odds: 1.91, bookmaker: 'Pinnacle' },
      { id: 'bos-mil-spr', category: 'handicap', market: 'Hándicap (Spread)', selection: 'Boston Celtics -6.5', odds: 1.93, bookmaker: 'Pinnacle' },
    ],
    playerProps: [
      {
        id: 'nba-tatum-pts', name: 'Jayson Tatum', team: 'home', teamName: 'Boston Celtics', position: 'SF',
        statLabel: 'Puntos (27.5+)', streakText: 'Superó 27.5 pts en 7 de últimos 10',
        line: 27.5, average: 29.2, stdDev: 5.8, hitRateLast10: 0.7, oddsOver: 1.87, bookmaker: 'Bet365',
        confidenceNote: 'Alto volumen de triples y tiros libres en TD Garden.'
      },
      {
        id: 'nba-tatum-3pm', name: 'Jayson Tatum', team: 'home', teamName: 'Boston Celtics', position: 'SF',
        statLabel: 'Triples anotados (3.5+)', streakText: '4+ triples en 6 de últimos 9',
        line: 3.5, average: 3.9, stdDev: 1.5, hitRateLast10: 0.6, oddsOver: 2.02, bookmaker: 'Betfair',
        confidenceNote: 'Milwaukee concede muchos intentos abiertos desde el perímetro.'
      },
      {
        id: 'nba-giannis-reb', name: 'Giannis Antetokounmpo', team: 'away', teamName: 'Milwaukee Bucks', position: 'PF',
        statLabel: 'Rebotes (11.5+)', streakText: '12+ rebotes en 8 de últimos 10',
        line: 11.5, average: 12.6, stdDev: 2.8, hitRateLast10: 0.8, oddsOver: 1.83, bookmaker: 'Bet365',
        confidenceNote: 'Ritmo alto + muchos tiros exteriores aumentan rebotes largos.'
      }
    ],
    expertNotes: [
      { source: 'NBA Net Rating', tag: 'Táctica', lean: 'Boston -6.5 / Over', summary: 'Boston llega descansado (+1 día) y con ventaja clara en eficiencia defensiva.' },
      { source: 'Props Scanner', tag: 'Tendencia', lean: 'Giannis +11.5 Reb', summary: 'Tasa de acierto del 80% en sus últimos 10 juegos.' }
    ],
    keyFactors: ['Boston +10.6 Net Rating en casa', 'Ventaja de descanso (+1 día)', 'Milwaukee back-to-back parcial']
  },
  {
    id: 'nba-lal-den',
    sport: 'nba',
    leagueId: 'nba',
    leagueName: 'NBA',
    country: 'EE. UU.',
    homeTeam: 'LA Lakers',
    awayTeam: 'Denver Nuggets',
    kickoffIso: '2026-12-29T03:00:00Z',
    venue: 'Crypto.com Arena',
    dataSource: 'demo',
    nbaStats: {
      home: { offRating: 115.2, defRating: 113.8, pace: 100.4, form: ['W', 'L', 'W', 'W', 'L'], restDays: 1, injuriesImpact: 0.05 },
      away: { offRating: 118.4, defRating: 112.6, pace: 97.9, form: ['W', 'W', 'W', 'D' as unknown as 'W', 'W'].map((x) => (x === 'W' ? 'W' : 'L')) as ('W' | 'L')[], restDays: 2, injuriesImpact: 0.03 },
    },
    markets: [
      { id: 'lal-den-ml1', category: 'main', market: 'Moneyline', selection: 'LA Lakers', odds: 2.38, bookmaker: 'Bet365', vigGroup: 'ml' },
      { id: 'lal-den-ml2', category: 'main', market: 'Moneyline', selection: 'Denver Nuggets', odds: 1.63, bookmaker: 'Pinnacle', vigGroup: 'ml' },
      { id: 'lal-den-o', category: 'goals', market: 'Total Puntos', selection: 'Más de 224.5', odds: 1.90, bookmaker: 'Pinnacle' },
      { id: 'lal-den-spr', category: 'handicap', market: 'Hándicap (Spread)', selection: 'LA Lakers +3.5', odds: 1.92, bookmaker: 'Pinnacle' },
    ],
    playerProps: [
      {
        id: 'nba-jokic-ast', name: 'Nikola Jokić', team: 'away', teamName: 'Denver Nuggets', position: 'C',
        statLabel: 'Asistencias (8.5+)', streakText: '9+ asistencias en 8 de últimos 10',
        line: 8.5, average: 9.8, stdDev: 2.3, hitRateLast10: 0.8, oddsOver: 1.79, bookmaker: 'Bet365',
        confidenceNote: 'Lakers doblan en poste bajo y liberan cortes de Denver.'
      },
      {
        id: 'nba-lebron-pts', name: 'LeBron James', team: 'home', teamName: 'LA Lakers', position: 'SF',
        statLabel: 'Puntos (23.5+)', streakText: 'Superó 23.5 pts en 6 de últimos 10',
        line: 23.5, average: 24.4, stdDev: 5.2, hitRateLast10: 0.6, oddsOver: 1.95, bookmaker: 'Betfair',
        confidenceNote: 'Alta cuota de minutos en partidos cerrados contra Denver.'
      }
    ],
    expertNotes: [
      { source: 'Matchup History', tag: 'Tendencia', lean: 'Denver ML / Jokić AST', summary: 'Denver ha dominado los cruces recientes gracias a la generación de Jokić.' }
    ],
    keyFactors: ['Denver +1 día extra de descanso', 'Jokić promedia 9.8 AST en últimos 10', 'Ritmo controlado por Denver']
  },
  {
    id: 'nba-okc-dal',
    sport: 'nba',
    leagueId: 'nba',
    leagueName: 'NBA',
    country: 'EE. UU.',
    homeTeam: 'OKC Thunder',
    awayTeam: 'Dallas Mavericks',
    kickoffIso: '2026-12-29T01:00:00Z',
    venue: 'Paycom Center',
    dataSource: 'demo',
    nbaStats: {
      home: { offRating: 119.1, defRating: 108.9, pace: 99.8, form: ['W', 'W', 'W', 'W', 'L'], restDays: 2, injuriesImpact: 0.03 },
      away: { offRating: 116.5, defRating: 112.9, pace: 99.2, form: ['W', 'W', 'L', 'W', 'W'], restDays: 1, injuriesImpact: 0.05 },
    },
    markets: [
      { id: 'okc-dal-ml1', category: 'main', market: 'Moneyline', selection: 'OKC Thunder', odds: 1.54, bookmaker: 'Pinnacle', vigGroup: 'ml' },
      { id: 'okc-dal-ml2', category: 'main', market: 'Moneyline', selection: 'Dallas Mavericks', odds: 2.60, bookmaker: 'Bet365', vigGroup: 'ml' },
      { id: 'okc-dal-o', category: 'goals', market: 'Total Puntos', selection: 'Más de 227.5', odds: 1.89, bookmaker: 'Pinnacle' },
      { id: 'okc-dal-spr', category: 'handicap', market: 'Hándicap (Spread)', selection: 'OKC Thunder -4.5', odds: 1.90, bookmaker: 'Pinnacle' },
    ],
    playerProps: [
      {
        id: 'nba-sga-pts', name: 'Shai Gilgeous-Alexander', team: 'home', teamName: 'OKC Thunder', position: 'PG',
        statLabel: 'Puntos (30.5+)', streakText: '31+ pts en 8 de últimos 10 partidos',
        line: 30.5, average: 32.1, stdDev: 5.4, hitRateLast10: 0.8, oddsOver: 1.91, bookmaker: 'Bet365',
        confidenceNote: 'Consistencia élite atacando la pintura y en la línea de libres.'
      },
      {
        id: 'nba-luka-3pm', name: 'Luka Dončić', team: 'away', teamName: 'Dallas Mavericks', position: 'PG',
        statLabel: 'Triples anotados (3.5+)', streakText: '4+ triples en 6 de últimos 10',
        line: 3.5, average: 3.8, stdDev: 1.6, hitRateLast10: 0.6, oddsOver: 1.98, bookmaker: 'Betfair',
        confidenceNote: 'Alto volumen de step-back desde la línea de tres.'
      }
    ],
    expertNotes: [
      { source: 'Eficiencia NBA', tag: 'Consenso', lean: 'OKC -4.5 / SGA PTS', summary: 'OKC es la #1 en defensive rating y llega más descansado.' }
    ],
    keyFactors: ['OKC mejor defensa de la liga (108.9)', 'Racha de 32.1 pts/juego de SGA', 'Duelo directo de Conferencia Oeste']
  },
];
