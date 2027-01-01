import { soundSynth } from '../audio';
import {
  GameMode,
  GameState,
  GhostSample,
  HatId,
  RunModifierId,
  SkinId,
  TrailId,
  WorldConfig,
} from '../types';
import { WORLDS } from '../worlds';
import { resize } from './camera';
import { SIM_STEP } from './constants';
import { clearAmbientParticles, initSceneryProps } from './particles';
import { getTimeScale } from './powerUps';
import { render } from './render';
import { resetEntities, update } from './simulation';
import { CourseSettings, EngineLocalizedLabels, EngineState } from './state';
import { endTutorial, startTutorial } from './tutorial';

/** The game, without the interface: owns the loop and receives the player's actions. */
export class DinoEngine {
  public readonly state: EngineState;
  private rafId: number | null = null;

  constructor(...args: ConstructorParameters<typeof EngineState>) {
    this.state = new EngineState(...args);
    initSceneryProps(this.state);
    resize(this.state);
  }

  public resize() {
    resize(this.state);
  }

  public setLocalizedLabels(labels: EngineLocalizedLabels) {
    this.state.labels = labels;
  }

  public setDailyChallenge(seed: number, dailyWorld: WorldConfig) {
    this.state.dailySeed = seed >>> 0 || 1;
    this.state.dailyWorld = dailyWorld;
    if (this.state.mode === 'daily' && this.state.gameState === 'TITLE_MENU') {
      this.enterStartWorld();
    }
  }

  public setWorld(world: WorldConfig, highScore: number) {
    this.state.selectedSoloWorld = world;
    this.state.world = world;
    this.state.highScore = highScore;
    soundSynth.setPitchScale(world.audioPitchOffset);
    clearAmbientParticles(this.state);
  }

  public setGameMode(mode: GameMode, highScore: number, ghostSamples: GhostSample[]) {
    this.state.mode = mode;
    this.state.highScore = highScore;
    this.state.ghostPlayback = ghostSamples;
    this.enterStartWorld();
    clearAmbientParticles(this.state);
  }

  /** The world where the current mode starts. */
  private enterStartWorld() {
    const s = this.state;
    s.world =
      s.mode === 'relay' ? WORLDS[0] : s.mode === 'daily' ? s.dailyWorld : s.selectedSoloWorld;
    soundSynth.setPitchScale(s.world.audioPitchOffset);
  }

  public setGhostRun(ghostSamples: GhostSample[]) {
    this.state.ghostPlayback = ghostSamples;
  }

  public setHighScore(highScore: number) {
    this.state.highScore = highScore;
  }

  public setCosmetics(
    skinId: SkinId,
    hatId: HatId,
    trailId: TrailId,
    hatTint: string | null = null,
  ) {
    this.state.skinId = skinId;
    this.state.hatId = hatId;
    this.state.trailId = trailId;
    this.state.hatTint = hatTint;
  }

  public setUpgrades(magnetLevel: number, coinGreedLevel: number) {
    this.state.magnetLevel = magnetLevel;
    this.state.coinGreedLevel = coinGreedLevel;
  }

  public setAccessibility(highContrast: boolean, reducedEffects: boolean) {
    this.state.highContrast = highContrast;
    this.state.reducedEffects = reducedEffects;
  }

  public setGameState(nextState: GameState) {
    this.state.gameState = nextState;
    if (nextState === 'TITLE_MENU') {
      this.enterStartWorld();
      resetEntities(this.state, false, false, false);
    }
  }

  /**
   * The tutorial comes before the run. It is meant for the standard rules, without boosts.
   * With a `course`, the run leaves the selected mode: call `setGameMode` to come back to it.
   */
  public startNewRun(
    useShield = false,
    useHeadStart = false,
    modifiers: RunModifierId[] = [],
    withTutorial = false,
    course: CourseSettings | null = null,
  ) {
    const s = this.state;
    if (course) s.mode = 'world';
    s.runSeed =
      s.mode === 'daily'
        ? s.dailySeed
        : (course?.seed ?? Math.floor(Math.random() * 4294967296)) >>> 0;
    s.prngStates = {
      obstacles: s.runSeed,
      hazards: (s.runSeed ^ 0x9e3779b9) >>> 0,
      events: (s.runSeed ^ 0x3c6ef372) >>> 0,
      bonuses: (s.runSeed ^ 0x78dde6e4) >>> 0,
    };
    s.steadySpeed = course?.steadySpeed ?? 0;
    s.startProgress = course?.startProgress ?? 0;
    s.simAccumulator = 0;
    s.activeModifiers = [...modifiers];
    s.relayIndex = 0;

    this.enterStartWorld();
    if (course) {
      s.world = course.world;
      soundSynth.setPitchScale(s.world.audioPitchOffset);
    }
    s.callbacks.onActiveWorldChange(s.world);
    s.worldsVisited = [s.world.id];

    const boostsAllowed = !modifiers.includes('hardcore-zero-error');
    resetEntities(s, true, boostsAllowed && useShield, boostsAllowed && useHeadStart);
    if (s.mode !== 'world') {
      s.biomeBannerAlpha = 1.45;
    }
    if (withTutorial) startTutorial(s);
    s.gameState = 'PLAYING';
  }

  public skipTutorial() {
    this.state.obstacles = this.state.obstacles.filter((o) => o !== this.state.tutorial?.obstacle);
    endTutorial(this.state);
  }

  public startLoop() {
    if (this.rafId !== null) return;
    const s = this.state;
    s.lastTimestamp = performance.now();
    const tick = (now: number) => {
      const elapsed = (now - s.lastTimestamp) / 1000;
      s.lastTimestamp = now;
      s.simAccumulator += Math.min(Math.max(elapsed, 0), 0.05) * getTimeScale(s);
      while (s.simAccumulator >= SIM_STEP) {
        s.simAccumulator -= SIM_STEP;
        update(s, SIM_STEP);
      }
      render(s);
      this.rafId = requestAnimationFrame(tick);
    };
    this.rafId = requestAnimationFrame(tick);
  }

  public stopLoop() {
    if (this.rafId !== null) {
      cancelAnimationFrame(this.rafId);
      this.rafId = null;
    }
  }

  public handleJumpDown() {
    this.state.heldJump = true;
    if (this.state.gameState !== 'PLAYING' || this.state.dino.isDead) return;
    this.state.dino.jumpBufferTimer = 0.11;
  }

  public handleJumpUp() {
    this.state.heldJump = false;
  }

  public handleDuckDown() {
    this.state.heldDuck = true;
  }

  public handleDuckUp() {
    this.state.heldDuck = false;
  }

  public clearInputs() {
    this.state.heldJump = false;
    this.state.heldDuck = false;
  }
}
