export type GameMode = 'quick' | 'endless' | 'chase';

export type Innings = 1 | 2;

export type DifficultyLevel = 'easy' | 'normal' | 'hard' | 'extreme';

export interface GameSettings {
  soundEnabled: boolean;
  vibrationEnabled: boolean;
  adsEnabled?: boolean;
  difficulty: DifficultyLevel;
}

export interface PlayerStats {
  quickMatchWins: number;
  quickMatchPlayed: number;
  endlessHighScore: number;
  chaseLevelsCompleted: number;
  totalRuns: number;
  totalBalls: number;
  totalWicketsTaken: number;
}

export interface GameState {
  mode: GameMode;
  isPlaying: boolean;
  isGameOver: boolean;
  score: number;
  wickets: number;
  maxWickets: number;
  balls: number;
  maxBalls: number;
  target: number | null;
  innings: Innings;
  userChoice: 'bat' | 'bowl' | null;
  currentRole: 'bat' | 'bowl';
  lastPlayerNum: number | null;
  lastComputerNum: number | null;
  outOccurred: boolean;
  statusMessage: string;
  revivesUsed: number;
  chaseScenario: ChaseScenario | null;
}

export interface ChaseScenario {
  id: number;
  title: string;
  target: number;
  ballsAllowed: number;
  wicketsAllowed: number;
  clue: string;
  aiPersonality?: 'predictor' | 'chaos' | 'mind_reader' | 'pro_bowler' | 'tricky_spinner' | 'attacking_slogger' | 'captains_read';
}
