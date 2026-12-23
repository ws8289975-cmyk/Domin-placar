export type AppView =
  | 'home'
  | 'new-match'
  | 'scoreboard'
  | 'history'
  | 'stats'
  | 'settings';

export type TeamColorKey =
  | 'emerald'
  | 'ink'
  | 'blue'
  | 'amber'
  | 'crimson'
  | 'teal'
  | 'violet'
  | 'slate';

/**
 * Customizable rule for how "gatos" affect the game:
 * - 'points_to_gato': every X points automatically earns 1 gato (default: 4 pts = 1 gato).
 * - 'separate': counted independently on the scoreboard only.
 * - 'bonus_points': each gato automatically adds X points to either the same team or opponents.
 * - 'auto_win': reaching N gatos automatically wins the match (in addition to score target).
 */
export type GatoRuleMode =
  | 'points_to_gato'
  | 'separate'
  | 'bonus_points'
  | 'auto_win';

export type GatoAppliesTo = 'self' | 'opponent';

export interface TeamColorPreset {
  key: TeamColorKey;
  label: string;
  swatch: string;
  textLight: string;
  textDark: string;
  softBg: string;
  softBgDark: string;
  ring: string;
  buttonBg: string;
  buttonHover: string;
  buttonText: string;
  barHex: string;
}

export interface FavoriteTeam {
  id: string;
  name: string;
  color: TeamColorKey;
  createdAt: string;
}

export interface MatchConfig {
  targetScore: number;
  maxRounds: number; // 0 = livre
  gatoRuleMode: GatoRuleMode;
  pointsPerGato: number; // used when gatoRuleMode === 'points_to_gato' (default 4)
  gatoPointsValue: number; // used when gatoRuleMode === 'bonus_points'
  gatoAppliesTo: GatoAppliesTo; // used when gatoRuleMode === 'bonus_points'
  gatoWinThreshold: number; // used when gatoRuleMode === 'auto_win'
  quickPointValues: number[];
}

export interface TeamState {
  id: string;
  name: string;
  color: TeamColorKey;
  points: number;
  gatos: number;
}

export interface ScoreEvent {
  id: string;
  timestamp: string;
  round: number;
  teamId: string;
  type: 'points' | 'gato';
  delta: number; // points delta or gato delta (+1 / -1)
  autoGatosDelta?: number; // gatos earned/lost automatically from crossing pointsPerGato threshold
  bonusPointsDelta?: number; // extra points applied by gato rule
  bonusTargetIds?: string[]; // team IDs receiving bonus points
  label: string;
}

export interface RoundTeamSnapshot {
  teamId: string;
  name: string;
  points: number;
  gatos: number;
  deltaPoints: number;
  deltaGatos: number;
}

export interface RoundSummary {
  number: number;
  teams: RoundTeamSnapshot[];
  closedAt: string;
  note?: string;
}

export interface DuelResult {
  id: string;
  finishedAt: string;
  winnerId: string;
  loserId: string;
  winnerName: string;
  loserName: string;
  winnerGatos: number;
  loserGatos: number;
}

export interface Match {
  id: string;
  status: 'in_progress' | 'finished';
  createdAt: string;
  updatedAt: string;
  finishedAt?: string;
  winnerIds?: string[]; // 1 id for single winner, >1 for tie
  winReason?: string;
  config: MatchConfig;
  teams: TeamState[];
  activeTeamIds?: string[]; // exactly 2 teams currently on the table
  queueTeamIds?: string[]; // waiting teams in FIFO order
  duelHistory?: DuelResult[];
  currentRound: number;
  events: ScoreEvent[];
  rounds: RoundSummary[];
  roundStartSnapshots: Record<string, { points: number; gatos: number }>;
}

export interface AppSettings {
  appName: string;
  theme: 'light' | 'dark';
  soundEnabled: boolean;
  vibrationEnabled: boolean;
  defaultTargetScore: number;
  defaultMaxRounds: number;
  defaultGatoRuleMode: GatoRuleMode;
  defaultPointsPerGato: number;
  defaultGatoPointsValue: number;
  defaultGatoAppliesTo: GatoAppliesTo;
  defaultGatoWinThreshold: number;
  defaultTeamAColor: TeamColorKey;
  defaultTeamBColor: TeamColorKey;
  quickPointValues: number[];
  ruleVersion?: number;
}

export interface PersistedBackup {
  version: number;
  exportedAt: string;
  settings: AppSettings;
  matches: Match[];
  favoriteTeams: FavoriteTeam[];
  activeMatchId: string | null;
}

export interface TeamAggregateStat {
  name: string;
  color: TeamColorKey;
  matchesPlayed: number;
  wins: number;
  losses: number;
  ties: number;
  totalPoints: number;
  totalGatos: number;
  avgPoints: number;
  highestScore: number;
  winRate: number;
}
