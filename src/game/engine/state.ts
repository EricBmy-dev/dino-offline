import { getDailyChallengeSeed, getDailyChallengeWorld } from '../titles';
import {
  AlphaBossState,
  CoinPickup,
  DinoState,
  FloatingCallout,
  FrenzyPhase,
  GameMode,
  GameState,
  GhostSample,
  GravityPortal,
  HatId,
  HazardAlertKind,
  Obstacle,
  Particle,
  PowerUp,
  PowerUpKind,
  RunModifierId,
  RunStats,
  SceneryProp,
  SkinId,
  SpecialEventKind,
  SpecialEventStatus,
  TimedPowerUp,
  TrailId,
  TutorialPrompt,
  WorldConfig,
  WorldHazard,
  WorldId,
} from '../types';
import {
  BOSS_TOTAL_PASSES,
  BOSS_WARNING_DURATION,
  FRENZY_STEP_SCORE,
  PARTICLE_POOL_SIZE,
  SPECIAL_EVENT_STEP_SCORE,
} from './constants';
import type { TutorialState } from './tutorial';

/** Separate random sequences, so that one never shifts another in the daily challenge. */
type RandomStream = 'obstacles' | 'hazards' | 'events' | 'bonuses';

export interface EngineCallbacks {
  onScoreChange: (score: number, milestoneActive: boolean) => void;
  onRunCoinsChange: (coins: number) => void;
  onDifficultyChange: (tier: number, speedMultiplier: number) => void;
  onShieldChange: (active: boolean) => void;
  onComboChange: (combo: number, nearMissCount: number, timerRatio: number) => void;
  onHazardChange: (alert: HazardAlertKind) => void;
  onFrenzyChange: (phase: FrenzyPhase, timerRatio: number, waveCount: number) => void;
  onSpecialEventChange: (status: SpecialEventStatus) => void;
  onPowerUpChange: (kind: 'none' | TimedPowerUp, timerRatio: number) => void;
  onTutorialChange: (prompt: TutorialPrompt) => void;
  onTutorialEnd: () => void;
  onActiveWorldChange: (world: WorldConfig) => void;
  onGameOver: (stats: RunStats, recordedGhost: GhostSample[]) => void;
}

export interface EngineLocalizedLabels {
  worldNames: Record<WorldId, string>;
  nearMiss: string;
  overtake: string;
  ghost: string;
  frenzyCleared: string;
  starfallClear: string;
  alphaDefeated: string;
  alphaDuck: string;
  alphaJump: string;
  powerUps: Record<PowerUpKind, string>;
  spareShield: (coins: number) => string;
}

/** A run on a chosen course, outside the modes of the menu. */
export interface CourseSettings {
  world: WorldConfig;
  /** Same seed, same course. Random if missing. */
  seed?: number;
  /** Keeps this speed (1 is the starting speed of the world) instead of accelerating */
  steadySpeed?: number;
  /** Starts with the difficulty of this score */
  startProgress?: number;
}

export function createInitialDino(): DinoState {
  return {
    x: 78,
    y: 0,
    vy: 0,
    width: 44,
    height: 48,
    isGrounded: true,
    isDucking: false,
    isDead: false,
    runFrame: 0,
    runTimer: 0,
    squashX: 1,
    squashY: 1,
    jumpHoldTime: 0,
    jumpBufferTimer: 0,
  };
}

/** Everything the simulation and the drawing share. The rules live in the other files. */
export class EngineState {
  public canvas: HTMLCanvasElement;
  public ctx: CanvasRenderingContext2D;
  public world: WorldConfig;
  public selectedSoloWorld: WorldConfig;
  public dailyWorld: WorldConfig = getDailyChallengeWorld();
  public dailySeed = getDailyChallengeSeed();
  /** The course of the current run comes entirely from this number */
  public runSeed = 1;
  public prngStates: Record<RandomStream, number> = {
    obstacles: 1,
    hazards: 1,
    events: 1,
    bonuses: 1,
  };
  public callbacks: EngineCallbacks;

  public mode: GameMode = 'world';
  public relayIndex = 0;
  public worldsVisited: WorldId[] = [];
  public biomeBannerAlpha = 0;

  public labels: EngineLocalizedLabels = {
    worldNames: {
      'classic-desert': 'Désert Chrome',
      'volcanic-cinder': "Caldeira d'Obsidienne",
      'arctic-glacier': 'Toundra Glaciaire',
      'kyoto-dusk': 'Crépuscule de Kyoto',
      'lunar-orbit': 'Cratère Lunaire',
      'primal-jungle': 'Jungle Primitive',
      'sunken-reef': 'Récif Englouti',
    },
    nearMiss: 'FRÔLÉ',
    overtake: 'DÉPASSÉ !',
    ghost: 'RECORD',
    frenzyCleared: 'FRÉNÉSIE !',
    starfallClear: 'ÉTOILES DORÉES !',
    alphaDefeated: 'COFFRE BOSS +15',
    alphaDuck: 'BAISSER !',
    alphaJump: 'SAUTER !',
    powerUps: {
      shield: 'BOUCLIER !',
      'slow-motion': 'RALENTI !',
      'double-coins': 'PIÈCES ×2 !',
    },
    spareShield: (coins) => `+${coins}`,
  };

  public gameState: GameState = 'TITLE_MENU';
  public lastTimestamp = 0;
  public simAccumulator = 0;
  public scrollSpeed = 0;
  public timeSec = 0;
  public runTimeSec = 0;

  public width = 1200;
  public height = 720;
  public dpr = 1;
  public viewScale = 1;
  public groundY = 520;

  public speed = 420;
  public peakSpeed = 420;
  public scrollDist = 0;
  /** Added to the distance to place the scenery: what was run before the start of the run */
  public scrollOffset = 0;
  public distanceScore = 0;
  public lastReportedScore = -1;
  public lastMilestoneHundred = 0;
  public milestoneFlashTimer = 0;
  public obstaclesCleared = 0;
  public highScore = 0;

  public nightBlend = 0;
  public hitstopTimer = 0;
  public shakeTimer = 0;
  public shakeIntensity = 0;
  public flashAlpha = 0;

  public nextObstacleDist = 360;
  public obstacleIdCounter = 1;
  public coinIdCounter = 1;
  public hazardIdCounter = 1;
  public ambientSpawnTimer = 0;
  public difficultyTier = 1;
  public lastReportedMult = 1.0;
  public queuedHighFlyer = false;

  public runCoins = 0;
  public trackCoins = 0;
  public skinId: SkinId = 'biome-classic';
  public hatId: HatId = 'none';
  public hatTint: string | null = null;
  public trailId: TrailId = 'none';
  public magnetLevel = 0;
  public coinGreedLevel = 0;
  public shieldActive = false;
  public invulnerableTimer = 0;
  public headStartTimer = 0;

  /** Training: constant speed, 0 otherwise */
  public steadySpeed = 0;
  /** Points of difficulty the run starts with */
  public startProgress = 0;

  // Accessibility
  public highContrast = false;
  public reducedEffects = false;

  // Power-ups found on the track
  public powerUps: PowerUp[] = [];
  public nextPowerUpDist = 0;
  public activePowerUp: TimedPowerUp | null = null;
  public powerUpTimer = 0;
  public powerUpsCollected = 0;

  public tutorial: TutorialState | null = null;
  public tutorialPrompt: TutorialPrompt = 'none';

  // Near-miss & streak combo state
  public nearMissCombo = 0;
  public nearMissCount = 0;
  public maxCombo = 0;
  public comboTimer = 0;
  public lastReportedCombo = 0;
  public callouts: FloatingCallout[] = [];

  // Inverted gravity: heights are measured from the ceiling while `onCeiling`
  public onCeiling = false;
  public gravityPortal: GravityPortal | null = null;
  public nextPortalDist = 0;
  public flipTimer = 0;

  // World-specific hazard state
  public hazards: WorldHazard[] = [];
  public hazardCooldown = 8;
  public activeHazardAlert: HazardAlertKind = 'none';
  public weatherAlertTimer = 0;
  public lastHazardDist = -Infinity;

  // Ghost runner state
  public ghostPlayback: GhostSample[] = [];
  public ghostRecording: GhostSample[] = [];
  public ghostSampleAccum = 0;
  public wasGhostAhead: boolean | null = null;
  public hadGhostAtStart = false;

  // Frenzy wave state
  public frenzyPhase: FrenzyPhase = 'none';
  public frenzyTimer = 0;
  public frenzyWaveCount = 0;
  public frenziesCleared = 0;
  public frenzyBonusCoins = 0;
  public nextFrenzyScore = FRENZY_STEP_SCORE;

  // Run Modifiers & 1,000-pt Special Events (Starfall / Alpha Boss)
  public activeModifiers: RunModifierId[] = [];
  public specialEventKind: SpecialEventKind = 'none';
  public specialEventPhase: 'none' | 'warning' | 'active' = 'none';
  public specialEventTimer = 0;
  public nextEventScore = SPECIAL_EVENT_STEP_SCORE;
  public eventCycleIndex = 0;
  public starfallCoinTimer = 0;
  public eventsCleared = 0;
  public bossesDefeated = 0;
  public alphaBoss: AlphaBossState = {
    active: false,
    phase: 'warning',
    pass: 0,
    totalPasses: BOSS_TOTAL_PASSES,
    lane: 'high',
    x: 0,
    y: 34,
    width: 82,
    height: 42,
    timer: 0,
    maxTimer: BOSS_WARNING_DURATION,
    flapTimer: 0,
    flapFrame: 0,
    hitPlayerThisPass: false,
  };

  public heldJump = false;
  public heldDuck = false;
  public lobbyHopTimer = 3.6;

  public dino: DinoState;
  public obstacles: Obstacle[] = [];
  public coins: CoinPickup[] = [];
  public particles: Particle[] = [];
  public sceneryProps: SceneryProp[] = [];

  constructor(
    canvas: HTMLCanvasElement,
    initialWorld: WorldConfig,
    initialMode: GameMode,
    initialHighScore: number,
    initialSkin: SkinId,
    initialHat: HatId,
    initialTrail: TrailId,
    magnetLevel: number,
    coinGreedLevel: number,
    initialGhost: GhostSample[],
    callbacks: EngineCallbacks,
    initialHatTint: string | null = null,
  ) {
    this.canvas = canvas;
    const context = canvas.getContext('2d');
    if (!context) {
      throw new Error('Could not initialize 2D canvas context');
    }
    this.ctx = context;
    this.world = initialWorld;
    this.selectedSoloWorld = initialWorld;
    this.mode = initialMode;
    this.highScore = initialHighScore;
    this.skinId = initialSkin;
    this.hatId = initialHat;
    this.hatTint = initialHatTint;
    this.trailId = initialTrail;
    this.magnetLevel = magnetLevel;
    this.coinGreedLevel = coinGreedLevel;
    this.ghostPlayback = initialGhost;
    this.callbacks = callbacks;

    this.dino = createInitialDino();
    for (let i = 0; i < PARTICLE_POOL_SIZE; i++) {
      this.particles.push({
        active: false,
        x: 0,
        y: 0,
        vx: 0,
        vy: 0,
        size: 3,
        alpha: 1,
        life: 0,
        maxLife: 1,
        color: '#888888',
        kind: 'dust',
        rotation: 0,
        vRot: 0,
      });
    }
  }

  public rand(stream: RandomStream): number {
    let t = (this.prngStates[stream] += 0x6d2b79f5);
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  }

  /**
   * What drives difficulty and events. It ignores bonus points, otherwise a near miss would change
   * the rest of a course that others play too. The relay changes world with the score.
   */
  public getCourseProgress(): number {
    return this.mode === 'relay' ? this.distanceScore : this.startProgress + this.scrollDist / 44;
  }
}
