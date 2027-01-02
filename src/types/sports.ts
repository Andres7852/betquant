export type Sport = 'football' | 'nba';

export type FootballLeagueId =
  | 'premier-league'
  | 'la-liga'
  | 'serie-a'
  | 'bundesliga'
  | 'ligue-1'
  | 'primeira-liga'
  | 'pro-league'
  | 'brasileirao'
  | 'liga-betplay';

export type LeagueId = FootballLeagueId | 'nba';

export type ScenarioMode = 'normal' | 'ideal' | 'adverse';

export type MarketCategory = 'main' | 'goals' | 'corners' | 'cards' | 'fouls' | 'handicap' | 'props';

export interface SimulationOverrides {
  homeAttackMult: number; // 0.7..1.35
  awayAttackMult: number; // 0.7..1.35
  tempoMult: number; // 0.8..1.25
  homeEdgeMult: number; // 0.85..1.2
}

export const DEFAULT_OVERRIDES: SimulationOverrides = {
  homeAttackMult: 1,
  awayAttackMult: 1,
  tempoMult: 1,
  homeEdgeMult: 1,
};

export interface MarketOption {
  id: string;
  category: MarketCategory;
  market: string;
  selection: string;
  odds: number;
  bookmaker: string;
  modelProb?: number;
  vigGroup?: string;
}

export interface PlayerStreak {
  id: string;
  name: string;
  team: 'home' | 'away';
  teamName: string;
  position: string;
  statLabel: string;
  streakText: string;
  line: number;
  average: number;
  stdDev: number;
  hitRateLast10: number;
  oddsOver: number;
  bookmaker: string;
  confidenceNote: string;
}

export interface ExpertNote {
  source: string;
  lean: string;
  summary: string;
  tag: 'Táctica' | 'Bajas' | 'Tendencia' | 'Consenso';
}

export interface FootballTeamStats {
  attackXg: number;
  defenseXga: number;
  cornersFor: number;
  cornersAgainst: number;
  yellowCardsAvg?: number;
  foulsAvg?: number;
  gamesPlayed?: number;
  form: ('W' | 'D' | 'L')[];
  elo: number;
  injuriesImpact: number;
}

export interface NbaTeamStats {
  offRating: number;
  defRating: number;
  pace: number;
  form: ('W' | 'L')[];
  restDays: number;
  injuriesImpact: number;
}

export interface MatchItem {
  id: string;
  sport: Sport;
  leagueId: LeagueId;
  leagueName: string;
  country: string;
  homeTeam: string;
  awayTeam: string;
  kickoffIso: string;
  venue: string;
  matchStatus?: 'upcoming' | 'live' | 'finished';
  liveScore?: {
    home: number;
    away: number;
    clock?: string;
  };
  footballStats?: {
    home: FootballTeamStats;
    away: FootballTeamStats;
  };
  nbaStats?: {
    home: NbaTeamStats;
    away: NbaTeamStats;
  };
  markets: MarketOption[];
  playerProps: PlayerStreak[];
  expertNotes: ExpertNote[];
  keyFactors: string[];
  dataSource: 'demo' | 'live' | 'custom';
}

export interface ScoreBucket {
  label: string;
  probability: number;
  count: number;
}

export interface FootballSimResult {
  sport: 'football';
  runs: number;
  scenario: ScenarioMode;
  homeWin: number;
  draw: number;
  awayWin: number;
  over15: number;
  over25: number;
  over35: number;
  btts: number;
  avgHomeGoals: number;
  avgAwayGoals: number;
  avgTotalCorners: number;
  over85Corners: number;
  over95Corners: number;
  avgTotalCards: number;
  over35Cards: number;
  over45Cards: number;
  avgTotalFouls: number;
  over215Fouls: number;
  doubleChance1X: number;
  doubleChanceX2: number;
  dnbHome: number;
  dnbAway: number;
  homeMinus15: number;
  awayPlus15: number;
  topScores: ScoreBucket[];
  totalGoalsDist: ScoreBucket[];
  scoreMatrix: number[][]; // 5x5 exact score matrix (Dixon-Coles adjusted)
}

export interface NbaSimResult {
  sport: 'nba';
  runs: number;
  scenario: ScenarioMode;
  homeWin: number;
  awayWin: number;
  avgHomePts: number;
  avgAwayPts: number;
  avgTotalPts: number;
  spreadHome: number;
  overLineProb: number;
  totalLine: number;
  homeCoverProb: number;
  spreadLine: number;
  totalPtsDist: ScoreBucket[];
  marginDist: ScoreBucket[];
}

export type SimResult = FootballSimResult | NbaSimResult;

export interface BetEntry {
  id: string;
  date: string;
  matchLabel: string;
  leagueName: string;
  selection: string;
  odds: number;
  stake: number;
  modelProb: number;
  status: 'pending' | 'won' | 'lost' | 'void';
}

export interface ParlayLeg {
  id: string;
  matchId: string;
  matchLabel: string;
  leagueName: string;
  selection: string;
  odds: number;
  modelProb: number;
}

export interface ApiKeysConfig {
  oddsApiKey: string;
  footballDataKey: string;
  apiFootballKey: string;
  ballDontLieKey: string;
}
