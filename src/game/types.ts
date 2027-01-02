export type GameState = 'TITLE_MENU' | 'PLAYING' | 'PAUSED' | 'GAME_OVER';

export type Language = 'fr' | 'en';

export type GameMode = 'world' | 'relay' | 'daily';

export type FrenzyPhase = 'none' | 'warning' | 'active';

export type RunModifierId =
  | 'turbo-15'
  | 'inverted-gravity'
  | 'chaos-waves'
  | 'hardcore-zero-error';

/** Found on the track during a run. */
export type PowerUpKind = 'shield' | TimedPowerUp;
export type TimedPowerUp = 'slow-motion' | 'double-coins';

/** What the tutorial asks for. 'go' announces the start of the real run. */
export type TutorialPrompt = 'none' | 'jump' | 'duck' | 'go';

export type SpecialEventKind = 'none' | 'starfall' | 'alpha-boss';

export interface SpecialEventStatus {
  kind: SpecialEventKind;
  phase: 'none' | 'warning' | 'active';
  timerRatio: number;
  bossPass: number;
  bossTotal: number;
  bossLane: 'none' | 'high' | 'low';
}

export interface AlphaBossState {
  active: boolean;
  phase: 'warning' | 'telegraph' | 'swoop';
  pass: number;
  totalPasses: number;
  lane: 'high' | 'low';
  x: number;
  y: number;
  width: number;
  height: number;
  timer: number;
  maxTimer: number;
  flapTimer: number;
  flapFrame: number;
  hitPlayerThisPass: boolean;
}

export type HazardAlertKind =
  | 'none'
  | 'sandstorm'
  | 'eruption'
  | 'tailwind'
  | 'headwind'
  | 'sakura-wind'
  | 'meteor'
  | 'log'
  | 'puffer';

export type WorldId =
  | 'classic-desert'
  | 'volcanic-cinder'
  | 'arctic-glacier'
  | 'kyoto-dusk'
  | 'lunar-orbit'
  | 'primal-jungle'
  | 'sunken-reef';

export type ObstacleKind =
  | 'ground-small'
  | 'ground-tall'
  | 'ground-cluster'
  | 'air-flyer';

export interface WorldPalette {
  skyTop: string;
  skyBottom: string;
  /** Used during night cycle in Classic Desert or deep atmosphere */
  nightSkyTop: string;
  nightSkyBottom: string;
  groundFill: string;
  groundLine: string;
  groundDetail: string;
  dinoPrimary: string;
  dinoAccent: string;
  dinoEye: string;
  obstaclePrimary: string;
  obstacleSecondary: string;
  flyerPrimary: string;
  flyerAccent: string;
  parallaxFar: string;
  parallaxMid: string;
  particleColor: string;
  particleAlt: string;
  uiSurface: string;
  uiSurfaceBorder: string;
  uiText: string;
  uiMuted: string;
  uiAccent: string;
  uiAccentText: string;
  isDarkTheme: boolean;
}

export interface WorldConfig {
  id: WorldId;
  name: string;
  subtitle: string;
  trait: string;
  hazardSummary: string;
  gravityScale: number;
  jumpScale: number;
  baseSpeed: number;
  maxSpeed: number;
  hasDayNightCycle: boolean;
  audioPitchOffset: number;
  palette: WorldPalette;
}

export interface Hitbox {
  x: number;
  y: number;
  w: number;
  h: number;
}

export interface DinoState {
  x: number;
  y: number; // height above ground (0 = grounded)
  vy: number;
  width: number;
  height: number;
  isGrounded: boolean;
  isDucking: boolean;
  isDead: boolean;
  runFrame: number;
  runTimer: number;
  squashX: number;
  squashY: number;
  jumpHoldTime: number;
  jumpBufferTimer: number;
}

export interface Obstacle {
  id: number;
  kind: ObstacleKind;
  variant: number; // 0, 1, 2 for visual variation
  x: number;
  y: number; // height above ground (0 for ground obstacles, >0 for flyers)
  baseY: number;
  waveAmp: number;
  wavePhase: number;
  speedMult: number;
  width: number;
  height: number;
  flapTimer: number;
  flapFrame: number;
  passed: boolean;
  minClearance: number;
}

export interface WorldHazard {
  id: number;
  kind: 'magma-plume' | 'lunar-meteor' | 'sakura-swirl' | 'rolling-log' | 'puffer-fish';
  x: number;
  y: number;
  vx: number;
  vy: number;
  width: number;
  height: number;
  timer: number;
  maxTimer: number;
  warned: boolean;
  erupted: boolean;
  passed: boolean;
  minClearance: number;
}

export interface GravityPortal {
  x: number;
  toCeiling: boolean;
  crossed: boolean;
}

export interface GhostSample {
  d: number;
  /** Height above the surface it runs on */
  y: number;
  duck?: boolean;
  onCeiling?: boolean;
}

export interface FloatingCallout {
  text: string;
  x: number;
  y: number;
  vy: number;
  life: number;
  maxLife: number;
  color: string;
}

export type SkinId =
  | 'biome-classic'
  | 'jade-emerald'
  | 'golden-rex'
  | 'frost-mint'
  | 'crimson-ash'
  | 'sunset-coral'
  | 'cyber-cobalt'
  | 'midnight-plum'
  | 'obsidian-ghost'
  | 'prismatic-gold'
  | 'moss-hide'
  | 'lagoon-scales';

export type HatId =
  | 'none'
  | 'cap'
  | 'bandana'
  | 'tophat'
  | 'strawhat'
  | 'propeller'
  | 'viking'
  | 'headphones'
  | 'crown'
  | 'wizard'
  | 'halo'
  | 'explorer'
  | 'diving-mask';

export type TrailId =
  | 'none'
  | 'ember-sparks'
  | 'frost-crystals'
  | 'sakura-wind'
  | 'gold-glitter'
  | 'starlight-wake'
  | 'firefly-glow'
  | 'bubble-stream';

export interface CoinPickup {
  id: number;
  x: number;
  y: number; // height above ground
  radius: number;
  collected: boolean;
  bobOffset: number;
}

export interface PowerUp {
  kind: PowerUpKind;
  x: number;
  y: number; // height above ground
}

export interface Particle {
  active: boolean;
  x: number;
  y: number;
  vx: number;
  vy: number;
  size: number;
  alpha: number;
  life: number;
  maxLife: number;
  color: string;
  kind: 'dust' | 'ambient' | 'burst' | 'bubble';
  rotation: number;
  vRot: number;
}

export interface SceneryProp {
  x: number;
  yRatio: number; // 0..1 of sky height
  speedFactor: number;
  scale: number;
  variant: number;
}

export interface RunStats {
  mode: GameMode;
  score: number;
  obstaclesCleared: number;
  peakSpeed: number;
  peakMultiplier: number;
  difficultyTier: number;
  isNewBest: boolean;
  /** All coins gained while running: picked up on the track, plus combo, frenzy and boss bonuses */
  coinsCollected: number;
  /** Only the coins picked up on the track */
  trackCoins: number;
  distanceBonusCoins: number;
  totalCoinsEarned: number;
  nearMissCount: number;
  maxCombo: number;
  worldsVisited: WorldId[];
  frenziesCleared: number;
  frenzyBonusCoins: number;
  beatGhost: boolean;
  eventsCleared: number;
  bossesDefeated: number;
  modifiers: RunModifierId[];
  powerUpsCollected: number;
  /** Gives the same course again, null when it cannot be replayed */
  courseSeed: number | null;
}

export type DailyQuestKind =
  | 'single-score'
  | 'total-score'
  | 'track-coins'
  | 'clear-obstacles'
  | 'worlds-today'
  | 'world-score';

export interface DailyQuestProgress {
  id: string;
  kind: DailyQuestKind;
  title: string;
  description: string;
  target: number;
  progress: number;
  reward: number;
  claimed: boolean;
  targetWorldId?: WorldId;
}

export interface DailyQuestState {
  dateKey: string;
  quests: DailyQuestProgress[];
  worldsPlayedToday: WorldId[];
}

export type AchievementId =
  | 'first-run'
  | 'score-100'
  | 'score-500'
  | 'score-1000'
  | 'all-worlds'
  | 'coins-50'
  | 'obstacles-150'
  | 'cosmetics-3'
  | 'stars-7'
  | 'stars-21'
  | 'streak-3'
  | 'streak-7'
  | 'daily-10'
  | 'boss-1'
  | 'frenzies-10'
  | 'near-misses-100'
  | 'combo-10'
  | 'relay-900'
  | 'power-ups-20';

export interface AchievementProgress {
  unlocked: boolean;
  claimed: boolean;
}

export type TitleId =
  | 'rookie'
  | 'acrobat'
  | 'frenzy-survivor'
  | 'ghost-slayer'
  | 'world-hopper'
  | 'relay-champion'
  | 'daily-challenger'
  | 'apex-dino';

export interface DailyChallengeState {
  dateKey: string;
  highScore: number;
  runs: number;
}

/** Best score of a past daily challenge, without modifiers (0 if only played with some). */
export interface DailyHistoryEntry {
  dateKey: string;
  worldId: WorldId;
  score: number;
}

export interface DailyStreak {
  /** Days in a row with a daily challenge, up to `lastDateKey` */
  count: number;
  best: number;
  lastDateKey: string;
}

export interface LifetimeStats {
  totalObstaclesCleared: number;
  totalTrackCoins: number;
  bestSingleScore: number;
  worldsPlayed: WorldId[];
  totalScore: number;
  totalNearMisses: number;
  bestCombo: number;
  totalCoinsEarned: number;
  peakSpeed: number;
  peakMultiplier: number;
  relayRuns: number;
  worldRuns: Record<WorldId, number>;
  totalFrenziesCleared: number;
  totalGhostsBeaten: number;
  dailyRuns: number;
  bestRelayScore: number;
  bestDailyScore: number;
  totalEventsCleared?: number;
  totalBossesDefeated?: number;
  totalPowerUps?: number;
}

export interface SavedProgress {
  playerName: string;
  profileCreatedAt: string;
  language: Language;
  selectedMode: GameMode;
  selectedWorld: WorldId;
  selectedModifiers: RunModifierId[];
  muted: boolean;
  /** From 0 to 1. `muted` silences both. */
  musicVolume: number;
  effectsVolume: number;
  vibrationOn: boolean;
  /** Fades the scenery and frames what must be avoided */
  highContrast: boolean;
  /** No shaking, flashes, weather or blinking during a run */
  reducedEffects: boolean;
  tutorialDone: boolean;
  highScores: Record<WorldId, number>;
  relayHighScore: number;
  dailyChallenge: DailyChallengeState;
  dailyStreak: DailyStreak;
  /** Most recent day first */
  dailyHistory: DailyHistoryEntry[];
  /** The three goals of each world, see stars.ts */
  worldStars: Partial<Record<WorldId, boolean[]>>;
  /** Best scores of runs with modifiers, by record key (see records.ts) */
  modifiedScores: Partial<Record<string, number>>;
  ghostRuns: Partial<Record<string, GhostSample[]>>;
  totalRuns: number;
  coins: number;
  selectedSkin: SkinId;
  selectedHat: HatId;
  selectedTrail: TrailId;
  selectedTitle: TitleId;
  hatTints?: Partial<Record<HatId, string>>;
  unlockedSkins: SkinId[];
  unlockedHats: HatId[];
  unlockedTrails: TrailId[];
  unlockedTitles: TitleId[];
  magnetLevel: number;
  coinGreedLevel: number;
  shieldCharges: number;
  headStartCharges: number;
  dailyState: DailyQuestState;
  lifetimeStats: LifetimeStats;
  achievements: Record<AchievementId, AchievementProgress>;
}
