import { createInitialDino } from './engine';
import { TranslationBundle } from './i18n';
import { describeRun } from './share';
import { drawDino, drawGround, drawObstacle, drawWorldSkyAndParallax } from './sprites';
import { Obstacle, RunStats, SavedProgress, SceneryProp, WorldConfig } from './types';

const SIZE = 1080;
/** The scene is drawn like in the game, then enlarged */
const ZOOM = 2.7;
const WIDTH = SIZE / ZOOM;
const GROUND_Y = 318;
// Where the scenery is at its best
const SCROLL = 5200;

const SCENERY: SceneryProp[] = [
  { x: 60, yRatio: 0.34, speedFactor: 0.1, scale: 0.8, variant: 0 },
  { x: 290, yRatio: 0.44, speedFactor: 0.1, scale: 1, variant: 1 },
];

const OBSTACLE: Obstacle = {
  id: 1,
  kind: 'ground-tall',
  variant: 0,
  x: 284,
  y: 0,
  baseY: 0,
  waveAmp: 0,
  wavePhase: 0,
  speedMult: 1,
  width: 30,
  height: 52,
  flapTimer: 0,
  flapFrame: 0,
  passed: false,
  minClearance: 999,
};

type Look = Pick<SavedProgress, 'selectedSkin' | 'selectedHat' | 'hatTints'>;

/** A square picture of the score, with the world and the dino as the player dressed it. */
export async function createScoreImage(
  t: TranslationBundle,
  stats: RunStats,
  world: WorldConfig,
  look: Look
): Promise<Blob | null> {
  const canvas = document.createElement('canvas');
  canvas.width = SIZE;
  canvas.height = SIZE;
  const ctx = canvas.getContext('2d');
  if (!ctx) return null;
  // The fonts may not have been used yet; without them the picture still works
  await Promise.all(
    ['400 90px Silkscreen', '500 20px "DM Sans"'].map((font) => document.fonts?.load(font))
  ).catch(() => {});

  const p = world.palette;
  ctx.save();
  ctx.scale(ZOOM, ZOOM);
  drawWorldSkyAndParallax(ctx, world, WIDTH, GROUND_Y, SCROLL, 0, 1, SCENERY);
  drawGround(ctx, world, WIDTH, WIDTH, GROUND_Y, SCROLL, 0);
  drawObstacle(ctx, OBSTACLE, world, GROUND_Y, 0, 1);
  const dino = { ...createInitialDino(), x: 176, y: 62, isGrounded: false };
  const tint = look.hatTints?.[look.selectedHat] ?? null;
  drawDino(ctx, dino, world, GROUND_Y, 0, look.selectedSkin, look.selectedHat, 1, false, false, false, tint);
  ctx.restore();

  // Text on a panel: readable whatever the world
  ctx.fillStyle = p.uiSurface;
  ctx.strokeStyle = p.uiSurfaceBorder;
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.roundRect(70, 60, SIZE - 140, 440, 36);
  ctx.fill();
  ctx.stroke();

  ctx.textAlign = 'center';
  const write = (text: string, y: number, font: string, size: number, color: string) => {
    ctx.fillStyle = color;
    ctx.font = font.replace('SIZE', `${size}px`);
    const room = (SIZE - 220) / ctx.measureText(text).width;
    if (room < 1) ctx.font = font.replace('SIZE', `${Math.floor(size * room)}px`);
    ctx.fillText(text, SIZE / 2, y);
  };
  const sans = '600 SIZE "DM Sans", sans-serif';
  const display = '400 SIZE Silkscreen, monospace';
  write('DINO OFFLINE', 142, display, 46, p.uiAccent);
  write(String(stats.score), 322, display, 190, p.uiText);
  write(t.share.points, 378, sans, 38, p.uiMuted);
  write(describeRun(t, stats, world.id), 452, sans, 40, p.uiText);

  return new Promise((resolve) => canvas.toBlob(resolve, 'image/png'));
}
