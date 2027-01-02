import { resolveHatColors, SKIN_MAP } from './cosmetics';
import {
  AlphaBossState,
  CoinPickup,
  DinoState,
  FloatingCallout,
  FrenzyPhase,
  HatId,
  HazardAlertKind,
  Obstacle,
  Particle,
  PowerUp,
  SceneryProp,
  SkinId,
  SpecialEventStatus,
  WorldConfig,
  WorldHazard,
} from './types';

function lerpColor(hexA: string, hexB: string, t: number): string {
  const clamped = Math.max(0, Math.min(1, t));
  const a = parseInt(hexA.slice(1), 16);
  const b = parseInt(hexB.slice(1), 16);
  const ar = (a >> 16) & 255;
  const ag = (a >> 8) & 255;
  const ab = a & 255;
  const br = (b >> 16) & 255;
  const bg = (b >> 8) & 255;
  const bb = b & 255;
  const r = Math.round(ar + (br - ar) * clamped);
  const g = Math.round(ag + (bg - ag) * clamped);
  const bl = Math.round(ab + (bb - ab) * clamped);
  return `rgb(${r}, ${g}, ${bl})`;
}

export function drawWorldSkyAndParallax(
  ctx: CanvasRenderingContext2D,
  world: WorldConfig,
  width: number,
  groundY: number,
  scrollDist: number,
  nightBlend: number,
  timeSec: number,
  props: SceneryProp[]
) {
  const p = world.palette;
  const skyTop = world.hasDayNightCycle
    ? lerpColor(p.skyTop, p.nightSkyTop, nightBlend)
    : p.skyTop;
  const skyBottom = world.hasDayNightCycle
    ? lerpColor(p.skyBottom, p.nightSkyBottom, nightBlend)
    : p.skyBottom;

  const grad = ctx.createLinearGradient(0, 0, 0, groundY);
  grad.addColorStop(0, skyTop);
  grad.addColorStop(1, skyBottom);
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, width, groundY);

  // World-specific celestial & horizon artwork
  if (world.id === 'classic-desert') {
    // Twinkling stars & crescent moon during night cycle
    if (nightBlend > 0.05) {
      ctx.save();
      ctx.globalAlpha = nightBlend * 0.85;
      ctx.fillStyle = '#E4E4E7';
      for (let i = 0; i < 24; i++) {
        const sx = ((i * 197 + 43 - scrollDist * 0.03) % (width + 80) + width + 80) % (width + 80) - 40;
        const sy = 36 + ((i * 89) % Math.max(80, groundY * 0.45));
        const size = i % 3 === 0 ? 3 : 2;
        ctx.fillRect(Math.floor(sx), Math.floor(sy), size, size);
      }
      // Crescent moon
      const moonX = width * 0.78;
      const moonY = groundY * 0.22;
      ctx.beginPath();
      ctx.arc(moonX, moonY, 18, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = skyTop;
      ctx.beginPath();
      ctx.arc(moonX - 7, moonY - 3, 15, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }

    // Crisp pixel clouds
    ctx.fillStyle = nightBlend > 0.5 ? '#2E2E35' : p.parallaxFar;
    for (const prop of props) {
      const cx = prop.x;
      const cy = groundY * prop.yRatio;
      const s = prop.scale;
      ctx.fillRect(cx, cy, 46 * s, 10 * s);
      ctx.fillRect(cx + 10 * s, cy - 8 * s, 26 * s, 10 * s);
      ctx.fillRect(cx + 18 * s, cy - 13 * s, 14 * s, 7 * s);
    }

    // Subtle distant desert mesa silhouettes
    ctx.fillStyle = nightBlend > 0.5 ? '#24242B' : p.parallaxMid;
    const mesaSpan = 420;
    const offset = (scrollDist * 0.12) % mesaSpan;
    for (let x = -mesaSpan; x < width + mesaSpan; x += mesaSpan) {
      const mx = x - offset;
      ctx.beginPath();
      ctx.moveTo(mx, groundY);
      ctx.lineTo(mx + 45, groundY - 26);
      ctx.lineTo(mx + 125, groundY - 26);
      ctx.lineTo(mx + 155, groundY);
      ctx.lineTo(mx + 225, groundY);
      ctx.lineTo(mx + 260, groundY - 40);
      ctx.lineTo(mx + 335, groundY - 40);
      ctx.lineTo(mx + 375, groundY);
      ctx.closePath();
      ctx.fill();
    }
  } else if (world.id === 'volcanic-cinder') {
    // Glowing magma horizon haze
    const haze = ctx.createLinearGradient(0, groundY - 120, 0, groundY);
    haze.addColorStop(0, 'rgba(234, 88, 12, 0)');
    haze.addColorStop(1, 'rgba(234, 88, 12, 0.24)');
    ctx.fillStyle = haze;
    ctx.fillRect(0, groundY - 120, width, 120);

    // Distant volcanic calderas
    ctx.fillStyle = p.parallaxFar;
    const span = 520;
    const offFar = (scrollDist * 0.08) % span;
    for (let x = -span; x < width + span; x += span) {
      const vx = x - offFar;
      ctx.beginPath();
      ctx.moveTo(vx, groundY);
      ctx.lineTo(vx + 130, groundY - 135);
      ctx.lineTo(vx + 185, groundY - 122);
      ctx.lineTo(vx + 220, groundY - 138);
      ctx.lineTo(vx + 360, groundY);
      ctx.closePath();
      ctx.fill();

      // Glowing caldera rim
      ctx.fillStyle = 'rgba(249, 115, 22, 0.35)';
      ctx.fillRect(vx + 135, groundY - 136, 80, 4);
      ctx.fillStyle = p.parallaxFar;
    }

    // Mid basalt ridges
    ctx.fillStyle = p.parallaxMid;
    const midSpan = 360;
    const offMid = (scrollDist * 0.18) % midSpan;
    for (let x = -midSpan; x < width + midSpan; x += midSpan) {
      const mx = x - offMid;
      ctx.beginPath();
      ctx.moveTo(mx, groundY);
      ctx.lineTo(mx + 60, groundY - 58);
      ctx.lineTo(mx + 125, groundY - 35);
      ctx.lineTo(mx + 195, groundY - 72);
      ctx.lineTo(mx + 290, groundY);
      ctx.closePath();
      ctx.fill();
    }

    // Ash clouds
    ctx.fillStyle = 'rgba(87, 45, 45, 0.45)';
    for (const prop of props) {
      const cx = prop.x;
      const cy = groundY * prop.yRatio;
      const s = prop.scale;
      ctx.beginPath();
      ctx.ellipse(cx + 25 * s, cy, 34 * s, 9 * s, 0, 0, Math.PI * 2);
      ctx.fill();
    }
  } else if (world.id === 'arctic-glacier') {
    // Shimmering aurora ribbons
    ctx.save();
    for (let band = 0; band < 2; band++) {
      const baseH = groundY * (0.16 + band * 0.1);
      const aurGrad = ctx.createLinearGradient(0, baseH - 28, 0, baseH + 34);
      aurGrad.addColorStop(0, 'rgba(56, 189, 248, 0)');
      aurGrad.addColorStop(0.5, band === 0 ? 'rgba(45, 212, 191, 0.22)' : 'rgba(56, 189, 248, 0.18)');
      aurGrad.addColorStop(1, 'rgba(56, 189, 248, 0)');
      ctx.fillStyle = aurGrad;
      ctx.beginPath();
      ctx.moveTo(0, baseH + 30);
      for (let x = 0; x <= width; x += 40) {
        const wave = Math.sin(x * 0.008 + timeSec * 0.9 + band * 2) * 16;
        ctx.lineTo(x, baseH + wave - 20);
      }
      ctx.lineTo(width, baseH + 34);
      ctx.closePath();
      ctx.fill();
    }
    ctx.restore();

    // Far glacier peaks
    ctx.fillStyle = p.parallaxFar;
    const farSpan = 460;
    const offFar = (scrollDist * 0.09) % farSpan;
    for (let x = -farSpan; x < width + farSpan; x += farSpan) {
      const gx = x - offFar;
      ctx.beginPath();
      ctx.moveTo(gx, groundY);
      ctx.lineTo(gx + 95, groundY - 120);
      ctx.lineTo(gx + 175, groundY - 62);
      ctx.lineTo(gx + 265, groundY - 142);
      ctx.lineTo(gx + 390, groundY);
      ctx.closePath();
      ctx.fill();
    }

    // Mid snow ridges
    ctx.fillStyle = p.parallaxMid;
    const midSpan = 340;
    const offMid = (scrollDist * 0.18) % midSpan;
    for (let x = -midSpan; x < width + midSpan; x += midSpan) {
      const mx = x - offMid;
      ctx.beginPath();
      ctx.moveTo(mx, groundY);
      ctx.lineTo(mx + 80, groundY - 56);
      ctx.lineTo(mx + 165, groundY - 28);
      ctx.lineTo(mx + 250, groundY - 66);
      ctx.lineTo(mx + 340, groundY);
      ctx.closePath();
      ctx.fill();
    }
  } else if (world.id === 'kyoto-dusk') {
    // Large twilight sun behind hills
    ctx.save();
    ctx.fillStyle = 'rgba(224, 109, 83, 0.35)';
    ctx.beginPath();
    ctx.arc(width * 0.72, groundY * 0.48, 66, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = 'rgba(255, 224, 189, 0.45)';
    ctx.beginPath();
    ctx.arc(width * 0.72, groundY * 0.48, 50, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();

    // Rolling misty hills
    ctx.fillStyle = p.parallaxFar;
    const farSpan = 500;
    const offFar = (scrollDist * 0.07) % farSpan;
    for (let x = -farSpan; x < width + farSpan; x += farSpan) {
      const hx = x - offFar;
      ctx.beginPath();
      ctx.moveTo(hx, groundY);
      ctx.quadraticCurveTo(hx + 140, groundY - 115, hx + 290, groundY - 40);
      ctx.quadraticCurveTo(hx + 400, groundY - 88, hx + 500, groundY);
      ctx.closePath();
      ctx.fill();
    }

    // Mid ridge with distant Pagoda & Torii silhouettes
    ctx.fillStyle = p.parallaxMid;
    const midSpan = 560;
    const offMid = (scrollDist * 0.16) % midSpan;
    for (let x = -midSpan; x < width + midSpan; x += midSpan) {
      const mx = x - offMid;
      ctx.beginPath();
      ctx.moveTo(mx, groundY);
      ctx.quadraticCurveTo(mx + 120, groundY - 45, mx + 260, groundY - 22);
      ctx.quadraticCurveTo(mx + 410, groundY - 52, mx + 560, groundY);
      ctx.closePath();
      ctx.fill();

      // Distant pagoda silhouette
      const px = mx + 120;
      const py = groundY - 34;
      ctx.fillRect(px - 10, py - 34, 20, 36);
      for (let tier = 0; tier < 3; tier++) {
        const ty = py - 12 - tier * 12;
        const w = 34 - tier * 6;
        ctx.beginPath();
        ctx.moveTo(px - w / 2, ty);
        ctx.lineTo(px + w / 2, ty);
        ctx.lineTo(px + w / 2 - 5, ty - 6);
        ctx.lineTo(px - w / 2 + 5, ty - 6);
        ctx.closePath();
        ctx.fill();
      }
      ctx.fillRect(px - 1, py - 48, 2, 14);

      // Distant torii gate silhouette
      const tx = mx + 390;
      const ty = groundY - 28;
      ctx.fillStyle = 'rgba(200, 62, 43, 0.35)';
      ctx.fillRect(tx - 12, ty - 26, 3, 28);
      ctx.fillRect(tx + 9, ty - 26, 3, 28);
      ctx.fillRect(tx - 17, ty - 28, 34, 4);
      ctx.fillRect(tx - 14, ty - 20, 28, 3);
      ctx.fillStyle = p.parallaxMid;
    }
  } else if (world.id === 'lunar-orbit') {
    // Crisp starfield
    ctx.fillStyle = '#E2E8F0';
    for (let i = 0; i < 42; i++) {
      const sx = ((i * 173 + 19 - scrollDist * 0.025) % (width + 60) + width + 60) % (width + 60) - 30;
      const sy = 18 + ((i * 71) % Math.max(80, groundY * 0.72));
      const twinkle = 0.45 + 0.55 * Math.sin(timeSec * 2 + i);
      ctx.globalAlpha = twinkle;
      const sz = i % 5 === 0 ? 2.5 : 1.5;
      ctx.fillRect(sx, sy, sz, sz);
    }
    ctx.globalAlpha = 1;

    // Distant Earth hanging in cosmos
    const earthX = width * 0.76;
    const earthY = groundY * 0.28;
    const earthR = 34;
    ctx.save();
    ctx.beginPath();
    ctx.arc(earthX, earthY, earthR, 0, Math.PI * 2);
    ctx.fillStyle = '#1D4ED8';
    ctx.fill();
    ctx.clip();
    // Continents
    ctx.fillStyle = '#34D399';
    ctx.beginPath();
    ctx.ellipse(earthX - 10, earthY - 6, 14, 9, 0.4, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.ellipse(earthX + 12, earthY + 10, 11, 13, -0.3, 0, Math.PI * 2);
    ctx.fill();
    // Atmospheric shadow crescent
    ctx.fillStyle = 'rgba(7, 11, 20, 0.55)';
    ctx.beginPath();
    ctx.arc(earthX + 14, earthY + 8, earthR * 1.05, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();

    // Distant crater rim ridges
    ctx.fillStyle = p.parallaxFar;
    const span = 480;
    const offFar = (scrollDist * 0.1) % span;
    for (let x = -span; x < width + span; x += span) {
      const cx = x - offFar;
      ctx.beginPath();
      ctx.moveTo(cx, groundY);
      ctx.lineTo(cx + 70, groundY - 44);
      ctx.quadraticCurveTo(cx + 160, groundY - 16, cx + 250, groundY - 48);
      ctx.lineTo(cx + 340, groundY - 22);
      ctx.lineTo(cx + 480, groundY);
      ctx.closePath();
      ctx.fill();
    }
  } else if (world.id === 'primal-jungle') {
    // Sun through the mist
    ctx.fillStyle = 'rgba(253, 224, 71, 0.22)';
    ctx.beginPath();
    ctx.arc(width * 0.7, groundY * 0.4, 58, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = 'rgba(253, 224, 71, 0.4)';
    ctx.beginPath();
    ctx.arc(width * 0.7, groundY * 0.4, 38, 0, Math.PI * 2);
    ctx.fill();

    // Rounded canopy in the distance
    ctx.fillStyle = p.parallaxFar;
    const farSpan = 150;
    const offFar = (scrollDist * 0.07) % farSpan;
    ctx.fillRect(0, groundY - 58, width, 58);
    for (let x = -farSpan; x < width + farSpan; x += farSpan) {
      const cx = x - offFar;
      ctx.beginPath();
      ctx.arc(cx + 40, groundY - 58, 44, 0, Math.PI * 2);
      ctx.arc(cx + 110, groundY - 52, 56, 0, Math.PI * 2);
      ctx.fill();
    }

    // Tall palms swaying in front of it
    const midSpan = 340;
    const offMid = (scrollDist * 0.16) % midSpan;
    for (let x = -midSpan; x < width + midSpan; x += midSpan) {
      drawPalm(ctx, x - offMid + 60, groundY, 128, p.parallaxMid, timeSec);
      drawPalm(ctx, x - offMid + 225, groundY, 92, p.parallaxMid, timeSec + 2);
    }
  } else if (world.id === 'sunken-reef') {
    // Sunlight falling through the surface
    ctx.fillStyle = 'rgba(165, 243, 252, 0.07)';
    for (let i = 0; i < 4; i++) {
      const topX = width * (0.12 + i * 0.25) + Math.sin(timeSec * 0.4 + i) * 14;
      ctx.beginPath();
      ctx.moveTo(topX, 0);
      ctx.lineTo(topX + 46, 0);
      ctx.lineTo(topX - 40, groundY);
      ctx.lineTo(topX - 150, groundY);
      ctx.closePath();
      ctx.fill();
    }

    // Broken columns of a drowned city
    ctx.fillStyle = p.parallaxFar;
    const farSpan = 420;
    const offFar = (scrollDist * 0.08) % farSpan;
    for (let x = -farSpan; x < width + farSpan; x += farSpan) {
      const cx = x - offFar;
      ctx.fillRect(cx + 30, groundY - 104, 20, 104);
      ctx.fillRect(cx + 86, groundY - 104, 20, 104);
      ctx.fillRect(cx + 20, groundY - 118, 96, 14);
      ctx.fillRect(cx + 142, groundY - 62, 20, 62);
      ctx.beginPath();
      ctx.moveTo(cx + 190, groundY);
      ctx.quadraticCurveTo(cx + 280, groundY - 86, cx + 390, groundY);
      ctx.fill();
    }

    // A small shoal
    const shoalX = width + 80 - ((scrollDist * 0.12 + timeSec * 14) % (width + 260));
    for (let i = 0; i < 7; i++) {
      const fx = shoalX + (i % 4) * 22 + (i > 3 ? 11 : 0);
      const fy = groundY * 0.42 + (i > 3 ? 14 : 0) + Math.sin(timeSec * 2 + i) * 3;
      ctx.beginPath();
      ctx.moveTo(fx, fy);
      ctx.lineTo(fx + 9, fy - 4);
      ctx.lineTo(fx + 17, fy + 3);
      ctx.lineTo(fx + 17, fy - 3);
      ctx.lineTo(fx + 9, fy + 4);
      ctx.closePath();
      ctx.fill();
    }

    // Kelp swaying in front of it
    ctx.strokeStyle = p.parallaxMid;
    ctx.lineCap = 'round';
    const midSpan = 260;
    const offMid = (scrollDist * 0.17) % midSpan;
    for (let x = -midSpan; x < width + midSpan; x += midSpan) {
      const stems = [[40, 96], [56, 132], [74, 82], [176, 110], [192, 70]];
      for (const [dx, height] of stems) {
        const footX = x - offMid + dx;
        const sway = Math.sin(timeSec * 1.1 + dx) * 9;
        ctx.lineWidth = 7;
        ctx.beginPath();
        ctx.moveTo(footX, groundY);
        ctx.bezierCurveTo(
          footX - 12,
          groundY - height * 0.4,
          footX + 14 + sway * 0.5,
          groundY - height * 0.7,
          footX + sway,
          groundY - height
        );
        ctx.stroke();
      }
    }
    ctx.lineCap = 'butt';
  }
}

function drawPalm(
  ctx: CanvasRenderingContext2D,
  x: number,
  groundY: number,
  height: number,
  color: string,
  timeSec: number
) {
  const topX = x + 12 + Math.sin(timeSec * 0.8) * 2;
  const topY = groundY - height;
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.moveTo(x - 5, groundY);
  ctx.quadraticCurveTo(x - 2, groundY - height * 0.5, topX - 3, topY);
  ctx.lineTo(topX + 3, topY);
  ctx.quadraticCurveTo(x + 6, groundY - height * 0.5, x + 6, groundY);
  ctx.closePath();
  ctx.fill();
  for (const [dx, dy] of [[-40, 16], [-32, -8], [0, -26], [32, -8], [40, 16]]) {
    ctx.beginPath();
    ctx.moveTo(topX, topY + 3);
    ctx.quadraticCurveTo(topX + dx * 0.5, topY + dy - 14, topX + dx, topY + dy);
    ctx.quadraticCurveTo(topX + dx * 0.5, topY + dy - 2, topX, topY + 3);
    ctx.closePath();
    ctx.fill();
  }
}

export function drawGround(
  ctx: CanvasRenderingContext2D,
  world: WorldConfig,
  width: number,
  height: number,
  groundY: number,
  scrollDist: number,
  nightBlend: number
) {
  const p = world.palette;
  const groundFill = world.hasDayNightCycle
    ? lerpColor(p.groundFill, '#1E1E24', nightBlend)
    : p.groundFill;
  const groundLine = world.hasDayNightCycle
    ? lerpColor(p.groundLine, '#A1A1AA', nightBlend)
    : p.groundLine;
  const groundDetail = world.hasDayNightCycle
    ? lerpColor(p.groundDetail, '#52525B', nightBlend)
    : p.groundDetail;

  ctx.fillStyle = groundFill;
  ctx.fillRect(0, groundY, width, height - groundY);

  // Main crisp ground horizon line
  ctx.fillStyle = groundLine;
  ctx.fillRect(0, groundY, width, 2);

  // Scrolling ground pebbles, cracks, or craters
  const tile = 90;
  const offset = scrollDist % tile;
  for (let x = -tile; x < width + tile; x += tile) {
    const gx = Math.floor(x - offset);
    if (world.id === 'volcanic-cinder') {
      // Glowing magma fissures
      ctx.fillStyle = '#EA580C';
      ctx.fillRect(gx + 16, groundY + 9, 18, 2);
      ctx.fillRect(gx + 28, groundY + 11, 10, 2);
      ctx.fillStyle = groundDetail;
      ctx.fillRect(gx + 58, groundY + 18, 12, 3);
    } else if (world.id === 'lunar-orbit') {
      // Moon craters
      ctx.fillStyle = groundDetail;
      ctx.beginPath();
      ctx.ellipse(gx + 34, groundY + 14, 14, 4, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#0F172A';
      ctx.beginPath();
      ctx.ellipse(gx + 34, groundY + 15, 10, 2.5, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = groundDetail;
      ctx.fillRect(gx + 72, groundY + 8, 5, 2);
    } else if (world.id === 'arctic-glacier') {
      ctx.fillStyle = '#FFFFFF';
      ctx.fillRect(gx + 10, groundY + 5, 24, 3);
      ctx.fillStyle = groundDetail;
      ctx.fillRect(gx + 54, groundY + 14, 14, 2);
    } else if (world.id === 'primal-jungle') {
      // Grass tufts
      ctx.fillStyle = groundDetail;
      ctx.fillRect(gx + 12, groundY + 7, 2, 6);
      ctx.fillRect(gx + 16, groundY + 5, 2, 8);
      ctx.fillRect(gx + 20, groundY + 8, 2, 5);
      ctx.fillRect(gx + 58, groundY + 15, 13, 2);
    } else if (world.id === 'sunken-reef') {
      // Ripples in the sand and a shell
      ctx.fillStyle = groundDetail;
      ctx.fillRect(gx + 8, groundY + 9, 20, 2);
      ctx.fillRect(gx + 18, groundY + 14, 24, 2);
      ctx.fillStyle = groundLine;
      ctx.beginPath();
      ctx.arc(gx + 68, groundY + 14, 5, Math.PI, 0);
      ctx.fill();
    } else {
      ctx.fillStyle = groundDetail;
      ctx.fillRect(gx + 14, groundY + 8, 8, 2);
      ctx.fillRect(gx + 46, groundY + 15, 4, 2);
      ctx.fillRect(gx + 70, groundY + 6, 12, 2);
    }
  }
}

export function drawDino(
  ctx: CanvasRenderingContext2D,
  dino: DinoState,
  world: WorldConfig,
  groundY: number,
  nightBlend: number,
  skinId: SkinId = 'biome-classic',
  hatId: HatId = 'none',
  timeSec = 0,
  hasShield = false,
  isInvulnerable = false,
  isIdlePreview = false,
  hatTint: string | null = null
) {
  const skin = SKIN_MAP[skinId];
  const useWorldColors = !skin || skin.useWorldNative;

  const p = world.palette;
  const primary = useWorldColors
    ? world.hasDayNightCycle
      ? lerpColor(p.dinoPrimary, '#E4E4E7', nightBlend)
      : p.dinoPrimary
    : skin.primary;
  const accent = useWorldColors
    ? world.hasDayNightCycle
      ? lerpColor(p.dinoAccent, '#A1A1AA', nightBlend)
      : p.dinoAccent
    : skin.accent;
  const eyeColor = useWorldColors
    ? world.hasDayNightCycle
      ? lerpColor(p.dinoEye, '#18181B', nightBlend)
      : p.dinoEye
    : skin.eye;

  const footY = groundY - dino.y;
  const centerX = dino.x + dino.width / 2;

  ctx.save();
  if (isInvulnerable) {
    ctx.globalAlpha = Math.sin(timeSec * 30) > 0 ? 0.48 : 0.95;
  }
  ctx.translate(centerX, footY);
  ctx.scale(dino.squashX, dino.squashY);
  ctx.translate(-centerX, -footY);

  if (dino.isDucking && dino.isGrounded) {
    // Low-profile sprinting T-Rex (58w x 30h)
    const x = dino.x;
    const y = footY - 30;

    ctx.fillStyle = primary;
    // Tail
    ctx.fillRect(x, y + 6, 12, 8);
    ctx.fillRect(x - 4, y + 4, 6, 6);
    // Horizontal torso
    ctx.fillRect(x + 10, y + 4, 26, 16);
    // Forward head
    ctx.fillRect(x + 34, y, 24, 15);
    ctx.fillRect(x + 38, y + 14, 16, 4); // jaw
    // Tiny arm
    ctx.fillRect(x + 30, y + 18, 6, 3);

    // Legs alternating
    const legA = dino.runFrame === 0 ? 10 : 4;
    const legB = dino.runFrame === 0 ? 4 : 10;
    ctx.fillRect(x + 16, y + 20, 5, legA);
    ctx.fillRect(x + 26, y + 20, 5, legB);

    // Custom skin dorsal accent on ducking pose
    if (!useWorldColors) {
      ctx.fillStyle = accent;
      ctx.fillRect(x + 14, y + 2, 6, 3);
      ctx.fillRect(x + 23, y + 2, 6, 3);
      ctx.fillRect(x + 16, y + 14, 14, 4);
    }

    // Eye
    ctx.fillStyle = eyeColor;
    ctx.fillRect(x + 41, y + 4, 4, 4);

    if (useWorldColors && (hatId === 'none' || world.id !== 'lunar-orbit')) {
      drawDinoWorldFlair(ctx, world, x + 34, y, true, accent, dino.runFrame);
    }
    if (hatId !== 'none') {
      drawDinoHat(ctx, hatId, x + 34, y, true, timeSec, hatTint);
    }
  } else {
    // Standing / Running T-Rex (44w x 48h)
    const x = dino.x;
    const baseY = footY - 48;
    const idleBob = isIdlePreview && dino.isGrounded ? Math.round(Math.sin(timeSec * 4.6)) : 0;
    const tailWag = isIdlePreview ? Math.round(Math.sin(timeSec * 6.4)) : 0;
    const armBob = isIdlePreview ? Math.round(Math.cos(timeSec * 5.2)) : 0;
    const isBlinking = isIdlePreview && !dino.isDead && timeSec % 3.4 > 3.24;
    const y = baseY + idleBob;

    ctx.fillStyle = primary;
    // Head & Snout
    ctx.fillRect(x + 20, y, 22, 16);
    ctx.fillRect(x + 22, y - 2, 18, 4);
    // Jaw
    ctx.fillRect(x + 20, y + 15, 16, 4);
    // Neck & Torso
    ctx.fillRect(x + 14, y + 12, 14, 22);
    ctx.fillRect(x + 8, y + 18, 18, 18);
    // Tail (with subtle idle wag on tip)
    ctx.fillRect(x, y + 16, 10, 12);
    ctx.fillRect(x - 4, y + 12 + tailWag, 6, 10);
    // Tiny T-Rex arm (with subtle idle bob)
    ctx.fillRect(x + 28, y + 22 + armBob, 7, 3);
    ctx.fillRect(x + 33, y + 22 + armBob, 2, 6);

    // Custom skin dorsal plates & belly stripe
    if (!useWorldColors) {
      ctx.fillStyle = accent;
      ctx.fillRect(x + 11, y + 12, 4, 5);
      ctx.fillRect(x + 6, y + 19, 4, 5);
      ctx.fillRect(x + 2, y + 25, 4, 5);
      ctx.fillRect(x + 22, y + 20, 4, 13);
    }

    // Legs stay anchored to groundY via baseY
    ctx.fillStyle = primary;
    if (!dino.isGrounded || dino.isDead) {
      ctx.fillRect(x + 12, baseY + 36, 5, 12);
      ctx.fillRect(x + 12, baseY + 46, 8, 2);
      ctx.fillRect(x + 22, baseY + 36, 5, 12);
      ctx.fillRect(x + 22, baseY + 46, 8, 2);
    } else if (dino.runFrame === 0) {
      ctx.fillRect(x + 12, baseY + 36, 5, 12);
      ctx.fillRect(x + 12, baseY + 46, 8, 2);
      ctx.fillRect(x + 22, baseY + 36, 5, 6);
    } else {
      ctx.fillRect(x + 12, baseY + 36, 5, 6);
      ctx.fillRect(x + 22, baseY + 36, 5, 12);
      ctx.fillRect(x + 22, baseY + 46, 8, 2);
    }

    // Eye (shocked wide eye when dead, crisp blink during lobby idle)
    ctx.fillStyle = eyeColor;
    if (dino.isDead) {
      ctx.fillRect(x + 25, y + 3, 7, 7);
      ctx.fillStyle = primary;
      ctx.fillRect(x + 27, y + 5, 3, 3);
    } else if (isBlinking) {
      ctx.fillRect(x + 26, y + 6, 4, 1.5);
    } else {
      ctx.fillRect(x + 26, y + 4, 4, 4);
    }

    if (useWorldColors && (hatId === 'none' || world.id !== 'lunar-orbit')) {
      drawDinoWorldFlair(ctx, world, x, y, false, accent, dino.runFrame);
    }
    if (hatId !== 'none') {
      drawDinoHat(ctx, hatId, x + 20, y - 2, false, timeSec, hatTint);
    }
  }

  // Active Shield Bubble around Dino
  if (hasShield && !dino.isDead) {
    const bubbleY = footY - dino.height / 2 - 2;
    const radius = Math.max(dino.width, dino.height) * 0.68;
    ctx.strokeStyle = '#38BDF8';
    ctx.lineWidth = 2;
    ctx.fillStyle = 'rgba(56, 189, 248, 0.14)';
    ctx.beginPath();
    ctx.arc(centerX, bubbleY, radius, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  }

  ctx.restore();
}

function drawDinoHat(
  ctx: CanvasRenderingContext2D,
  hatId: HatId,
  headLeftX: number,
  headTopY: number,
  isDucking: boolean,
  timeSec: number,
  hatTint: string | null = null
) {
  const hx = isDucking ? headLeftX + 1 : headLeftX;
  const hy = headTopY;
  const colors = resolveHatColors(hatId, hatTint);

  switch (hatId) {
    case 'cap': {
      ctx.fillStyle = colors.primary;
      ctx.fillRect(hx + 2, hy - 7, 17, 7);
      ctx.fillStyle = colors.accent;
      ctx.fillRect(hx + 6, hy - 6, 6, 4);
      ctx.fillStyle = colors.secondary;
      ctx.fillRect(hx + 2, hy - 2, 24, 3); // front visor
      break;
    }
    case 'tophat': {
      ctx.fillStyle = colors.primary;
      ctx.fillRect(hx - 1, hy - 3, 22, 3); // brim
      ctx.fillRect(hx + 3, hy - 16, 14, 13); // tall crown
      ctx.fillStyle = colors.accent;
      ctx.fillRect(hx + 3, hy - 6, 14, 3); // ribbon band
      break;
    }
    case 'propeller': {
      ctx.fillStyle = colors.primary;
      ctx.fillRect(hx + 2, hy - 7, 16, 7);
      ctx.fillStyle = colors.secondary;
      ctx.fillRect(hx + 7, hy - 7, 6, 7);
      ctx.fillStyle = colors.detail;
      ctx.fillRect(hx + 9, hy - 11, 2, 4);
      // Spinning blades
      const bladeWidth = Math.max(4, Math.abs(Math.cos(timeSec * 16)) * 18);
      ctx.fillStyle = colors.accent;
      ctx.fillRect(hx + 10 - bladeWidth / 2, hy - 12, bladeWidth, 2.5);
      break;
    }
    case 'viking': {
      ctx.fillStyle = colors.primary;
      ctx.fillRect(hx + 1, hy - 8, 18, 8);
      ctx.fillStyle = colors.secondary;
      ctx.fillRect(hx + 1, hy - 3, 18, 3);
      // Curved horns
      ctx.fillStyle = colors.accent;
      ctx.fillRect(hx - 4, hy - 11, 5, 4);
      ctx.fillRect(hx - 5, hy - 15, 3, 5);
      ctx.fillRect(hx + 18, hy - 11, 5, 4);
      ctx.fillRect(hx + 21, hy - 15, 3, 5);
      break;
    }
    case 'crown': {
      ctx.fillStyle = colors.primary;
      ctx.fillRect(hx + 2, hy - 6, 16, 6);
      ctx.fillRect(hx + 2, hy - 11, 3.5, 5);
      ctx.fillRect(hx + 8, hy - 12, 4, 6);
      ctx.fillRect(hx + 14.5, hy - 11, 3.5, 5);
      ctx.fillStyle = colors.accent;
      ctx.fillRect(hx + 8.5, hy - 5, 3, 3);
      break;
    }
    case 'wizard': {
      ctx.fillStyle = colors.primary;
      ctx.fillRect(hx - 2, hy - 3, 24, 3); // brim
      ctx.beginPath();
      ctx.moveTo(hx + 2, hy - 3);
      ctx.lineTo(hx + 10, hy - 21);
      ctx.lineTo(hx + 18, hy - 3);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = colors.accent;
      ctx.fillRect(hx + 3, hy - 6, 14, 2.5);
      ctx.fillRect(hx + 9, hy - 14, 2.5, 2.5);
      break;
    }
    case 'bandana': {
      ctx.fillStyle = colors.primary;
      ctx.fillRect(hx - 1, hy + 2, 22, 4);
      const wave = Math.sin(timeSec * 14) * 2;
      ctx.fillRect(hx - 10, hy + 1 + wave, 9, 3);
      ctx.fillRect(hx - 8, hy + 5 - wave * 0.5, 7, 2.5);
      break;
    }
    case 'strawhat': {
      ctx.fillStyle = colors.primary;
      ctx.fillRect(hx - 4, hy - 3, 28, 3); // wide sun brim
      ctx.fillRect(hx + 3, hy - 10, 14, 7);
      ctx.fillStyle = colors.accent;
      ctx.fillRect(hx + 3, hy - 5, 14, 2.5); // ribbon
      break;
    }
    case 'headphones': {
      ctx.fillStyle = colors.primary;
      ctx.fillRect(hx + 3, hy - 4, 14, 3.5); // headband arch
      ctx.fillRect(hx + 2, hy - 1, 3, 9);
      ctx.fillStyle = colors.accent;
      ctx.fillRect(hx + 1, hy + 5, 7, 9); // padded earcup
      ctx.fillStyle = colors.secondary;
      ctx.fillRect(hx + 2.5, hy + 6.5, 4, 6);
      break;
    }
    case 'halo': {
      const floatY = Math.sin(timeSec * 4.5) * 1.8;
      ctx.strokeStyle = colors.primary;
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.ellipse(hx + 10, hy - 10 + floatY, 10, 3, 0, 0, Math.PI * 2);
      ctx.stroke();
      ctx.strokeStyle = colors.secondary;
      ctx.lineWidth = 1;
      ctx.stroke();
      break;
    }
    case 'explorer': {
      ctx.fillStyle = colors.primary;
      ctx.beginPath();
      ctx.arc(hx + 10, hy + 1, 10, Math.PI, 0);
      ctx.fill();
      ctx.fillRect(hx - 4, hy, 29, 3); // brim
      ctx.fillStyle = colors.accent;
      ctx.fillRect(hx, hy - 3, 20, 3);
      ctx.fillStyle = colors.secondary;
      ctx.fillRect(hx + 8.5, hy - 11, 3, 3);
      break;
    }
    case 'diving-mask': {
      // Strap, glass over the eye, then the snorkel behind the head
      ctx.fillStyle = colors.primary;
      ctx.fillRect(hx - 1, hy + 7, 6, 3);
      ctx.fillRect(hx - 3, hy - 10, 3, 20);
      ctx.fillRect(hx - 3, hy + 8, 6, 3);
      ctx.fillStyle = colors.accent;
      ctx.fillRect(hx - 3, hy - 13, 3, 5);
      ctx.fillStyle = 'rgba(186, 230, 253, 0.4)';
      ctx.fillRect(hx + 4, hy + 3, 12, 9);
      ctx.strokeStyle = colors.primary;
      ctx.lineWidth = 2.5;
      ctx.strokeRect(hx + 4, hy + 3, 12, 9);
      ctx.fillStyle = '#FFFFFF';
      ctx.fillRect(hx + 12, hy + 5, 2, 3);
      break;
    }
    default:
      break;
  }
}

/** A red frame on a grey plate around something to avoid, for the high contrast option. */
export function drawDangerPlate(
  ctx: CanvasRenderingContext2D,
  item: { x: number; y: number; width: number; height: number },
  groundY: number
) {
  const pad = 5;
  const x = item.x - pad;
  const y = groundY - item.y - item.height - pad;
  const width = item.width + pad * 2;
  const height = item.height + pad * (item.y > 0 ? 2 : 1);
  ctx.save();
  // Light enough for dark obstacles, dark enough for white ones
  ctx.fillStyle = '#B8BEC7';
  ctx.strokeStyle = '#000000';
  ctx.lineWidth = 7;
  ctx.strokeRect(x, y, width, height);
  ctx.fillRect(x, y, width, height);
  ctx.strokeStyle = '#FF2D2D';
  ctx.lineWidth = 3.5;
  ctx.strokeRect(x, y, width, height);
  ctx.restore();
}

/** A bubble with a symbol without any writing: it is mirrored on the ceiling. */
export function drawPowerUp(
  ctx: CanvasRenderingContext2D,
  item: PowerUp,
  color: string,
  groundY: number,
  timeSec: number
) {
  ctx.save();
  ctx.translate(item.x, groundY - item.y + Math.sin(timeSec * 4) * 3);
  ctx.fillStyle = 'rgba(15, 23, 42, 0.88)';
  ctx.strokeStyle = color;
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.arc(0, 0, 15, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = color;
  ctx.beginPath();
  if (item.kind === 'shield') {
    ctx.moveTo(-7, -6);
    ctx.lineTo(0, -9);
    ctx.lineTo(7, -6);
    ctx.lineTo(6, 3);
    ctx.lineTo(0, 9);
    ctx.lineTo(-6, 3);
    ctx.closePath();
    ctx.fill();
  } else if (item.kind === 'slow-motion') {
    // Hourglass
    ctx.moveTo(-6, -8);
    ctx.lineTo(6, -8);
    ctx.lineTo(-6, 8);
    ctx.lineTo(6, 8);
    ctx.closePath();
    ctx.fill();
    ctx.fillRect(-8, -9, 16, 2.5);
    ctx.fillRect(-8, 7, 16, 2.5);
  } else {
    ctx.arc(-3.5, 2, 6, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#F59E0B';
    ctx.beginPath();
    ctx.arc(4, -2, 6, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#FDE047';
    ctx.beginPath();
    ctx.arc(4, -2, 4, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}

export function drawCoin(
  ctx: CanvasRenderingContext2D,
  coin: CoinPickup,
  groundY: number,
  timeSec: number
) {
  if (coin.collected) return;
  const cx = coin.x;
  const bob = Math.sin(timeSec * 5 + coin.bobOffset) * 3;
  const cy = groundY - coin.y + bob;
  const spinScale = Math.max(0.28, Math.abs(Math.cos(timeSec * 4.5 + coin.bobOffset)));

  ctx.save();
  ctx.translate(cx, cy);
  ctx.scale(spinScale, 1);

  // Outer rim
  ctx.fillStyle = '#F59E0B';
  ctx.beginPath();
  ctx.arc(0, 0, coin.radius, 0, Math.PI * 2);
  ctx.fill();

  // Inner bright face
  ctx.fillStyle = '#FDE047';
  ctx.beginPath();
  ctx.arc(0, 0, coin.radius * 0.72, 0, Math.PI * 2);
  ctx.fill();

  // Center slot detail
  ctx.fillStyle = '#D97706';
  ctx.fillRect(-1.5, -coin.radius * 0.42, 3, coin.radius * 0.84);

  ctx.restore();
}

function drawDinoWorldFlair(
  ctx: CanvasRenderingContext2D,
  world: WorldConfig,
  headX: number,
  y: number,
  isDucking: boolean,
  accent: string,
  runFrame: number
) {
  if (world.id === 'volcanic-cinder') {
    // Glowing magma dorsal plates
    ctx.fillStyle = accent;
    if (isDucking) {
      ctx.fillRect(headX - 20, y + 1, 6, 4);
      ctx.fillRect(headX - 11, y + 1, 6, 4);
    } else {
      ctx.fillRect(headX + 11, y + 12, 4, 5);
      ctx.fillRect(headX + 6, y + 19, 4, 5);
      ctx.fillRect(headX + 2, y + 25, 4, 5);
    }
  } else if (world.id === 'arctic-glacier') {
    // Cozy cobalt winter scarf trailing in the breeze
    ctx.fillStyle = accent;
    const flap = runFrame === 0 ? 0 : 2;
    if (isDucking) {
      ctx.fillRect(headX - 4, y + 9, 10, 5);
      ctx.fillRect(headX - 16, y + 7 + flap, 12, 4);
    } else {
      ctx.fillRect(headX + 14, y + 14, 16, 5);
      ctx.fillRect(headX + 2, y + 13 + flap, 13, 4);
      ctx.fillRect(headX - 4, y + 15 + flap, 7, 3);
    }
  } else if (world.id === 'kyoto-dusk') {
    // Fluttering vermilion headband
    ctx.fillStyle = accent;
    const flap = runFrame === 0 ? -1 : 2;
    if (isDucking) {
      ctx.fillRect(headX, y + 2, 24, 3);
      ctx.fillRect(headX - 11, y + 1 + flap, 11, 3);
    } else {
      ctx.fillRect(headX + 20, y + 2, 22, 3);
      ctx.fillRect(headX + 9, y + 2 + flap, 11, 3);
    }
  } else if (world.id === 'lunar-orbit') {
    // Glass astronaut helmet dome + oxygen pack
    if (!isDucking) {
      ctx.fillStyle = '#94A3B8';
      ctx.fillRect(headX + 7, y + 18, 6, 12); // O2 pack
      ctx.strokeStyle = accent;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.roundRect(headX + 17, y - 5, 29, 25, 8);
      ctx.stroke();
      ctx.fillStyle = 'rgba(56, 189, 248, 0.16)';
      ctx.fillRect(headX + 18, y - 4, 27, 23);
    } else {
      ctx.strokeStyle = accent;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.roundRect(headX - 2, y - 3, 28, 22, 7);
      ctx.stroke();
      ctx.fillStyle = 'rgba(56, 189, 248, 0.16)';
      ctx.fillRect(headX - 1, y - 2, 26, 20);
    }
  } else if (world.id === 'primal-jungle') {
    // Leaves along the spine
    ctx.fillStyle = '#65A30D';
    const sway = runFrame === 0 ? 0 : 1;
    if (isDucking) {
      ctx.fillRect(headX - 22, y + 1 - sway, 7, 3);
      ctx.fillRect(headX - 12, y + sway, 7, 4);
    } else {
      ctx.fillRect(headX + 9, y + 11 - sway, 6, 4);
      ctx.fillRect(headX + 3, y + 18 + sway, 6, 4);
      ctx.fillRect(headX - 1, y + 25 - sway, 6, 4);
    }
  } else if (world.id === 'sunken-reef') {
    // Snorkel, and fins along the spine
    const x = isDucking ? headX - 6 : headX + 14;
    const top = isDucking ? y - 7 : y - 9;
    ctx.fillStyle = accent;
    ctx.fillRect(x, top, 3, 16);
    ctx.fillRect(x, top + 14, 8, 3);
    ctx.fillStyle = '#FDE047';
    ctx.fillRect(x, top - 2, 3, 4);
    ctx.fillStyle = accent;
    const sway = runFrame === 0 ? 0 : 1;
    if (isDucking) {
      ctx.fillRect(headX - 22, y + 1 - sway, 7, 4);
    } else {
      ctx.fillRect(headX + 6, y + 14 - sway, 7, 5);
      ctx.fillRect(headX + 1, y + 22 + sway, 6, 5);
    }
  }
}

export function drawObstacle(
  ctx: CanvasRenderingContext2D,
  obs: Obstacle,
  world: WorldConfig,
  groundY: number,
  nightBlend: number,
  timeSec: number
) {
  const p = world.palette;
  const primary = world.hasDayNightCycle
    ? lerpColor(p.obstaclePrimary, '#D4D4D8', nightBlend)
    : p.obstaclePrimary;
  const secondary = world.hasDayNightCycle
    ? lerpColor(p.obstacleSecondary, '#A1A1AA', nightBlend)
    : p.obstacleSecondary;
  const flyerPrimary = world.hasDayNightCycle
    ? lerpColor(p.flyerPrimary, '#E4E4E7', nightBlend)
    : p.flyerPrimary;
  const flyerAccent = world.hasDayNightCycle
    ? lerpColor(p.flyerAccent, '#A1A1AA', nightBlend)
    : p.flyerAccent;

  const baseX = obs.x;
  const baseY = groundY - obs.y;

  if (obs.kind === 'air-flyer') {
    const x = baseX;
    const y = baseY - obs.height;
    const flapUp = obs.flapFrame === 0;

    // Subtle slipstream lines for high/fast flying obstacles
    if (obs.baseY >= 70 || obs.speedMult > 1.08) {
      ctx.save();
      ctx.globalAlpha = 0.42;
      ctx.fillStyle = flyerAccent;
      const pulse = Math.sin(timeSec * 14 + obs.id) * 4;
      ctx.fillRect(x + obs.width + 6, y + 8, 16 + pulse, 2);
      ctx.fillRect(x + obs.width + 12, y + 17, 22 - pulse * 0.5, 2);
      ctx.restore();
    }

    if (world.id === 'classic-desert') {
      // Classic Pterodactyl
      ctx.fillStyle = flyerPrimary;
      ctx.fillRect(x, y + 10, 14, 6); // beak
      ctx.fillRect(x + 12, y + 6, 10, 10); // head
      ctx.fillRect(x + 18, y + 12, 18, 8); // body
      ctx.fillRect(x + 36, y + 14, 10, 4); // tail
      if (flapUp) {
        ctx.fillRect(x + 16, y, 14, 12);
        ctx.fillRect(x + 20, y - 4, 8, 6);
      } else {
        ctx.fillRect(x + 16, y + 18, 14, 12);
      }
    } else if (world.id === 'volcanic-cinder') {
      // Fiery Wyvern Drake
      ctx.fillStyle = flyerPrimary;
      ctx.fillRect(x + 2, y + 12, 14, 6);
      ctx.fillRect(x + 14, y + 10, 20, 9);
      ctx.fillStyle = flyerAccent;
      ctx.beginPath();
      if (flapUp) {
        ctx.moveTo(x + 16, y + 12);
        ctx.lineTo(x + 26, y - 4);
        ctx.lineTo(x + 38, y + 12);
      } else {
        ctx.moveTo(x + 16, y + 16);
        ctx.lineTo(x + 26, y + 32);
        ctx.lineTo(x + 38, y + 16);
      }
      ctx.closePath();
      ctx.fill();
    } else if (world.id === 'arctic-glacier') {
      // Snowy Owl / Ice Falcon
      ctx.fillStyle = '#FFFFFF';
      ctx.beginPath();
      ctx.ellipse(x + 22, y + 15, 16, 7, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = flyerAccent;
      ctx.beginPath();
      if (flapUp) {
        ctx.moveTo(x + 12, y + 14);
        ctx.lineTo(x + 26, y - 2);
        ctx.lineTo(x + 34, y + 14);
      } else {
        ctx.moveTo(x + 12, y + 16);
        ctx.lineTo(x + 26, y + 32);
        ctx.lineTo(x + 34, y + 16);
      }
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = flyerPrimary;
      ctx.fillRect(x + 4, y + 13, 6, 4);
    } else if (world.id === 'kyoto-dusk') {
      // Origami Crane / Crow Flyer
      ctx.fillStyle = flyerPrimary;
      ctx.beginPath();
      ctx.moveTo(x, y + 14);
      ctx.lineTo(x + 16, y + 10);
      ctx.lineTo(x + 44, y + 15);
      ctx.lineTo(x + 16, y + 20);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = flyerAccent;
      ctx.beginPath();
      if (flapUp) {
        ctx.moveTo(x + 14, y + 13);
        ctx.lineTo(x + 25, y - 3);
        ctx.lineTo(x + 34, y + 13);
      } else {
        ctx.moveTo(x + 14, y + 17);
        ctx.lineTo(x + 25, y + 33);
        ctx.lineTo(x + 34, y + 17);
      }
      ctx.closePath();
      ctx.fill();
    } else if (world.id === 'primal-jungle') {
      // Giant prehistoric dragonfly
      ctx.fillStyle = flyerPrimary;
      ctx.fillRect(x + 2, y + 11, 9, 9); // head
      ctx.fillRect(x + 10, y + 12, 13, 7); // thorax
      ctx.fillRect(x + 23, y + 14, 23, 3); // tail
      ctx.fillStyle = '#F43F5E';
      ctx.fillRect(x + 3, y + 13, 3, 3);
      ctx.save();
      ctx.globalAlpha = 0.72;
      ctx.fillStyle = flyerAccent;
      ctx.beginPath();
      const wingTip = flapUp ? y - 4 : y + 33;
      ctx.moveTo(x + 11, y + 15);
      ctx.lineTo(x + 6, wingTip);
      ctx.lineTo(x + 17, wingTip);
      ctx.lineTo(x + 17, y + 15);
      ctx.lineTo(x + 28, wingTip + (flapUp ? 3 : -3));
      ctx.lineTo(x + 36, wingTip + (flapUp ? 6 : -6));
      ctx.lineTo(x + 22, y + 15);
      ctx.closePath();
      ctx.fill();
      ctx.restore();
    } else if (world.id === 'sunken-reef') {
      // Jellyfish: the bell squeezes as it swims
      const cx = x + obs.width / 2;
      const bellW = flapUp ? 20 : 17;
      const bellH = flapUp ? 15 : 18;
      ctx.fillStyle = flyerAccent;
      for (let i = 0; i < 4; i++) {
        const tx = cx - 13 + i * 8;
        const drift = Math.sin(timeSec * 7 + i + obs.id) * 2;
        ctx.fillRect(tx + drift, y + 17, 3, 8);
        ctx.fillRect(tx - drift, y + 23, 3, 7 - (i % 2) * 2);
      }
      ctx.fillStyle = flyerPrimary;
      ctx.beginPath();
      ctx.ellipse(cx, y + 18, bellW, bellH, 0, Math.PI, 0);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = '#FAF5FF';
      ctx.fillRect(cx - 9, y + 8, 5, 4);
      ctx.fillStyle = '#581C87';
      ctx.fillRect(cx - 8, y + 13, 3, 3);
      ctx.fillRect(cx + 3, y + 13, 3, 3);
    } else {
      // Lunar UFO Saucer
      const hover = Math.sin(timeSec * 8 + obs.id) * 2;
      ctx.fillStyle = flyerAccent;
      ctx.beginPath();
      ctx.arc(x + obs.width / 2, y + 13 + hover, 10, Math.PI, 0);
      ctx.fill();
      ctx.fillStyle = flyerPrimary;
      ctx.beginPath();
      ctx.ellipse(x + obs.width / 2, y + 16 + hover, obs.width / 2, 6, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#38BDF8';
      ctx.fillRect(x + 10, y + 15 + hover, 4, 2);
      ctx.fillRect(x + 21, y + 15 + hover, 4, 2);
      ctx.fillRect(x + 32, y + 15 + hover, 4, 2);
    }
    return;
  }

  // Ground Obstacles per World
  if (world.id === 'classic-desert') {
    const count = obs.kind === 'ground-cluster' ? 3 : obs.variant === 1 && obs.kind === 'ground-small' ? 2 : 1;
    const unitW = obs.width / count;
    for (let i = 0; i < count; i++) {
      drawPixelCactus(ctx, baseX + i * unitW, baseY, unitW, obs.height - (i === 1 && count === 3 ? 6 : 0), primary);
    }
  } else if (world.id === 'volcanic-cinder') {
    // Jagged Obsidian Spires with glowing magma veins
    const spikes = obs.kind === 'ground-cluster' ? 3 : obs.kind === 'ground-tall' ? 2 : 1;
    const sw = obs.width / spikes;
    for (let i = 0; i < spikes; i++) {
      const sx = baseX + i * sw;
      const sh = obs.height - (i % 2 === 1 ? 8 : 0);
      ctx.fillStyle = primary;
      ctx.beginPath();
      ctx.moveTo(sx + 1, baseY);
      ctx.lineTo(sx + sw * 0.45, baseY - sh);
      ctx.lineTo(sx + sw * 0.65, baseY - sh + 5);
      ctx.lineTo(sx + sw - 1, baseY);
      ctx.closePath();
      ctx.fill();

      ctx.fillStyle = secondary;
      ctx.fillRect(sx + sw * 0.45, baseY - sh + 6, 2, sh * 0.55);
    }
  } else if (world.id === 'arctic-glacier') {
    // Faceted Glacial Ice Spikes
    const shards = obs.kind === 'ground-cluster' ? 3 : 2;
    const sw = obs.width / shards;
    for (let i = 0; i < shards; i++) {
      const sx = baseX + i * sw;
      const sh = obs.height - (i === 1 && shards === 3 ? 10 : i === 0 && shards === 2 ? 8 : 0);
      ctx.fillStyle = primary;
      ctx.beginPath();
      ctx.moveTo(sx, baseY);
      ctx.lineTo(sx + sw * 0.5, baseY - sh);
      ctx.lineTo(sx + sw, baseY);
      ctx.closePath();
      ctx.fill();

      ctx.fillStyle = secondary;
      ctx.beginPath();
      ctx.moveTo(sx + sw * 0.5, baseY - sh);
      ctx.lineTo(sx + sw * 0.85, baseY);
      ctx.lineTo(sx + sw * 0.5, baseY);
      ctx.closePath();
      ctx.fill();
    }
  } else if (world.id === 'kyoto-dusk') {
    if (obs.kind === 'ground-small' && obs.variant === 0) {
      // Stone garden lantern (Toro)
      const cx = baseX + obs.width / 2;
      ctx.fillStyle = '#57534E';
      ctx.fillRect(cx - 8, baseY - 8, 16, 8);
      ctx.fillRect(cx - 4, baseY - 24, 8, 16);
      ctx.fillRect(cx - 9, baseY - 34, 18, 10);
      ctx.fillStyle = '#F59E0B';
      ctx.fillRect(cx - 4, baseY - 31, 8, 5);
      ctx.fillStyle = '#44403C';
      ctx.beginPath();
      ctx.moveTo(cx - 13, baseY - 34);
      ctx.lineTo(cx, baseY - obs.height);
      ctx.lineTo(cx + 13, baseY - 34);
      ctx.closePath();
      ctx.fill();
    } else {
      // Bamboo stalk clusters
      const stalks = obs.kind === 'ground-cluster' ? 3 : 2;
      const sw = obs.width / stalks;
      for (let i = 0; i < stalks; i++) {
        const bx = baseX + i * sw + sw * 0.25;
        const bh = obs.height - (i % 2 === 1 ? 8 : 0);
        ctx.fillStyle = primary;
        ctx.fillRect(bx, baseY - bh, 7, bh);
        // Bamboo nodes
        ctx.fillStyle = '#A3E635';
        for (let ny = baseY - 12; ny > baseY - bh; ny -= 14) {
          ctx.fillRect(bx - 1, ny, 9, 2);
        }
        // Leaf tuft
        ctx.fillStyle = primary;
        ctx.fillRect(bx + 6, baseY - bh + 6, 7, 3);
      }
    }
  } else if (world.id === 'lunar-orbit') {
    if (obs.kind === 'ground-tall') {
      // Lunar Rover Beacon / Antenna
      const cx = baseX + obs.width / 2;
      ctx.fillStyle = primary;
      ctx.fillRect(cx - 9, baseY - 14, 18, 14);
      ctx.fillRect(cx - 2, baseY - obs.height + 6, 4, obs.height - 20);
      ctx.fillStyle = secondary;
      ctx.beginPath();
      ctx.arc(cx, baseY - obs.height + 5, 4 + Math.sin(timeSec * 6) * 1, 0, Math.PI * 2);
      ctx.fill();
    } else {
      // Jagged Moon Crystal Cluster
      const crystals = obs.kind === 'ground-cluster' ? 3 : 2;
      const cw = obs.width / crystals;
      for (let i = 0; i < crystals; i++) {
        const cx = baseX + i * cw;
        const ch = obs.height - (i % 2 === 1 ? 9 : 0);
        ctx.fillStyle = primary;
        ctx.beginPath();
        ctx.moveTo(cx + 2, baseY);
        ctx.lineTo(cx + cw * 0.45, baseY - ch);
        ctx.lineTo(cx + cw - 2, baseY);
        ctx.closePath();
        ctx.fill();

        ctx.fillStyle = secondary;
        ctx.fillRect(cx + cw * 0.45 - 1, baseY - ch + 4, 2, ch * 0.6);
      }
    }
  } else if (world.id === 'primal-jungle') {
    if (obs.kind === 'ground-tall') {
      // Mossy stone totem
      const top = baseY - obs.height;
      ctx.fillStyle = '#57534E';
      ctx.fillRect(baseX + 3, top + 6, obs.width - 6, obs.height - 6);
      ctx.fillRect(baseX, baseY - 9, obs.width, 9);
      ctx.fillStyle = primary;
      ctx.fillRect(baseX + 1, top, obs.width - 2, 7);
      ctx.fillRect(baseX + 5, top + 7, 4, 6);
      ctx.fillStyle = '#FDE68A';
      ctx.fillRect(baseX + 8, top + 18, 5, 4);
      ctx.fillRect(baseX + obs.width - 13, top + 18, 5, 4);
      ctx.fillStyle = '#292524';
      ctx.fillRect(baseX + 8, top + 29, obs.width - 16, 4);
    } else {
      // Snapping plants
      const plants = obs.kind === 'ground-cluster' ? 3 : obs.variant === 1 ? 2 : 1;
      const pw = obs.width / plants;
      for (let i = 0; i < plants; i++) {
        const cx = baseX + (i + 0.5) * pw;
        const h = obs.height - (i % 2 === 1 ? 8 : 0);
        const r = Math.min(10, pw * 0.42);
        const mouthY = baseY - h + r;
        const open = 0.35 + Math.sin(timeSec * 5 + obs.id + i) * 0.15;
        ctx.fillStyle = primary;
        ctx.fillRect(cx - 2, mouthY, 4, h - r);
        ctx.fillRect(cx - 9, baseY - 5, 8, 4);
        ctx.fillRect(cx + 1, baseY - 8, 8, 4);
        // Head turned towards the dino
        ctx.fillStyle = secondary;
        ctx.beginPath();
        ctx.arc(cx, mouthY, r, Math.PI + open, Math.PI - open);
        ctx.lineTo(cx, mouthY);
        ctx.closePath();
        ctx.fill();
        ctx.fillStyle = '#FEF3C7';
        ctx.fillRect(cx - r * 0.7, mouthY - r * 0.55, 3, 3);
        ctx.fillRect(cx - r * 0.7, mouthY + r * 0.25, 3, 3);
      }
    }
  } else if (world.id === 'sunken-reef') {
    if (obs.kind === 'ground-tall') {
      // Broken column of the drowned city
      const top = baseY - obs.height;
      ctx.fillStyle = '#CBD5C0';
      ctx.fillRect(baseX + 4, top + 4, obs.width - 8, obs.height - 4);
      ctx.fillRect(baseX, baseY - 8, obs.width, 8);
      ctx.fillRect(baseX, top + 9, obs.width, 6);
      ctx.fillRect(baseX + 4, top, 9, 6);
      ctx.fillStyle = '#8FA596';
      ctx.fillRect(baseX + 10, top + 17, 2, obs.height - 27);
      ctx.fillRect(baseX + 18, top + 17, 2, obs.height - 27);
      ctx.fillStyle = primary;
      ctx.fillRect(baseX + obs.width - 9, baseY - 18, 6, 10);
    } else {
      // Branching corals
      const corals = obs.kind === 'ground-cluster' ? 3 : obs.variant === 1 ? 2 : 1;
      const cw = obs.width / corals;
      for (let i = 0; i < corals; i++) {
        const cx = baseX + (i + 0.5) * cw;
        const h = obs.height - (i % 2 === 1 ? 8 : 0);
        const arm = Math.min(9, cw * 0.36);
        ctx.fillStyle = i % 2 === 1 ? '#FDBA74' : primary;
        ctx.fillRect(cx - 3, baseY - h, 6, h);
        ctx.fillRect(cx - arm - 2, baseY - h * 0.5, arm + 2, 5);
        ctx.fillRect(cx - arm - 2, baseY - h * 0.82, 5, h * 0.36);
        ctx.fillRect(cx, baseY - h * 0.38, arm + 2, 5);
        ctx.fillRect(cx + arm - 3, baseY - h * 0.72, 5, h * 0.4);
        ctx.fillStyle = secondary;
        ctx.fillRect(cx - 2, baseY - h, 4, 3);
        ctx.fillRect(cx - arm - 1, baseY - h * 0.82, 3, 3);
        ctx.fillRect(cx + arm - 2, baseY - h * 0.72, 3, 3);
      }
    }
  }
}

function drawPixelCactus(
  ctx: CanvasRenderingContext2D,
  x: number,
  baseY: number,
  w: number,
  h: number,
  color: string
) {
  ctx.fillStyle = color;
  const trunkW = Math.max(6, Math.floor(w * 0.34));
  const trunkX = Math.floor(x + (w - trunkW) / 2);
  ctx.fillRect(trunkX, baseY - h, trunkW, h);

  // Left arm
  const armW = Math.max(4, Math.floor(w * 0.24));
  const leftArmY = Math.floor(baseY - h * 0.65);
  ctx.fillRect(trunkX - armW - 2, leftArmY, armW, Math.floor(h * 0.28));
  ctx.fillRect(trunkX - armW - 2, leftArmY + Math.floor(h * 0.22), armW + 4, 4);

  // Right arm
  const rightArmY = Math.floor(baseY - h * 0.78);
  ctx.fillRect(trunkX + trunkW + 2, rightArmY, armW, Math.floor(h * 0.32));
  ctx.fillRect(trunkX + trunkW - 1, rightArmY + Math.floor(h * 0.26), armW + 3, 4);
}

/** Ambient particles are the weather: they ignore which way gravity goes. */
export function drawParticles(
  ctx: CanvasRenderingContext2D,
  particles: Particle[],
  layer: 'ambient' | 'track'
) {
  for (let i = 0; i < particles.length; i++) {
    const pt = particles[i];
    if (!pt.active || (pt.kind === 'ambient') !== (layer === 'ambient')) continue;
    ctx.save();
    ctx.globalAlpha = Math.max(0, pt.alpha);
    ctx.translate(pt.x, pt.y);
    if (pt.rotation !== 0) ctx.rotate(pt.rotation);
    if (pt.kind === 'bubble') {
      ctx.strokeStyle = pt.color;
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.arc(0, 0, pt.size * 0.8, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
      continue;
    }
    ctx.fillStyle = pt.color;
    ctx.fillRect(-pt.size / 2, -pt.size / 2, pt.size, pt.size * (pt.kind === 'ambient' ? 0.75 : 1));
    ctx.restore();
  }
}

/** A curtain of light across the track, with chevrons showing which way the dino will fall. */
export function drawGravityPortal(
  ctx: CanvasRenderingContext2D,
  x: number,
  toCeiling: boolean,
  ceilingY: number,
  groundY: number,
  timeSec: number
) {
  const height = groundY - ceilingY;
  const dir = toCeiling ? -1 : 1;
  ctx.save();
  const glow = ctx.createLinearGradient(x - 26, 0, x + 26, 0);
  glow.addColorStop(0, 'rgba(14, 165, 233, 0)');
  glow.addColorStop(0.5, 'rgba(14, 165, 233, 0.42)');
  glow.addColorStop(1, 'rgba(14, 165, 233, 0)');
  ctx.fillStyle = glow;
  ctx.fillRect(x - 26, ceilingY, 52, height);
  ctx.fillStyle = '#0EA5E9';
  ctx.fillRect(x - 1.5, ceilingY, 3, height);
  ctx.fillRect(x - 14, ceilingY, 28, 5);
  ctx.fillRect(x - 14, groundY - 5, 28, 5);

  ctx.strokeStyle = '#0284C7';
  ctx.lineWidth = 4;
  const step = height / 5;
  const slide = (timeSec * 90) % step;
  for (let i = 0; i < 5; i++) {
    const along = i * step + slide;
    const cy = toCeiling ? groundY - along : ceilingY + along;
    ctx.globalAlpha = Math.sin((along / height) * Math.PI);
    ctx.beginPath();
    ctx.moveTo(x - 11, cy - dir * 7);
    ctx.lineTo(x, cy + dir * 4);
    ctx.lineTo(x + 11, cy - dir * 7);
    ctx.stroke();
  }
  ctx.restore();
}

export function drawGhostDino(
  ctx: CanvasRenderingContext2D,
  x: number,
  yAboveGround: number,
  isDucking: boolean,
  world: WorldConfig,
  groundY: number,
  timeSec: number,
  label: string,
  unflipText = false,
  textScale = 1
) {
  const footY = groundY - yAboveGround;
  const tint = world.palette.isDarkTheme ? '#38BDF8' : '#0284C7';
  const pulse = 0.24 + Math.sin(timeSec * 6) * 0.04;

  ctx.save();
  ctx.globalAlpha = pulse;
  ctx.fillStyle = tint;

  if (isDucking) {
    const py = footY - 30;
    ctx.fillRect(x, py + 6, 12, 8);
    ctx.fillRect(x + 10, py + 4, 26, 16);
    ctx.fillRect(x + 34, py, 24, 15);
    ctx.fillRect(x + 16, py + 20, 5, 8);
    ctx.fillRect(x + 26, py + 20, 5, 6);
  } else {
    const py = footY - 48;
    ctx.fillRect(x + 20, py, 22, 16);
    ctx.fillRect(x + 20, py + 15, 16, 4);
    ctx.fillRect(x + 14, py + 12, 14, 22);
    ctx.fillRect(x + 8, py + 18, 18, 18);
    ctx.fillRect(x, py + 16, 10, 12);
    ctx.fillRect(x + 12, py + 36, 5, 11);
    ctx.fillRect(x + 22, py + 36, 5, 8);
  }

  ctx.globalAlpha = 0.72;
  ctx.font = `700 ${10 * textScale}px "JetBrains Mono", monospace`;
  ctx.textAlign = 'center';
  ctx.fillStyle = tint;
  const tx = x + (isDucking ? 29 : 22);
  const ty = footY - (isDucking ? 36 : 55);
  if (unflipText) {
    ctx.save();
    ctx.translate(tx, ty);
    ctx.scale(1, -1);
    ctx.fillText(label, 0, 0);
    ctx.restore();
  } else {
    ctx.fillText(label, tx, ty);
  }
  ctx.restore();
}

export function drawWorldHazard(
  ctx: CanvasRenderingContext2D,
  hazard: WorldHazard,
  groundY: number,
  timeSec: number
) {
  ctx.save();
  if (hazard.kind === 'magma-plume') {
    const baseX = hazard.x;
    if (!hazard.erupted) {
      // Telegraph glowing magma fissure
      const blink = 0.55 + Math.sin(timeSec * 22) * 0.35;
      ctx.globalAlpha = blink;
      ctx.fillStyle = '#F97316';
      ctx.fillRect(baseX - 2, groundY - 3, hazard.width + 4, 5);
      ctx.fillStyle = '#FDE047';
      ctx.fillRect(baseX + 4, groundY - 2, hazard.width - 8, 3);
      // Warning triangle above vent
      ctx.beginPath();
      ctx.moveTo(baseX + hazard.width * 0.5, groundY - 22);
      ctx.lineTo(baseX + hazard.width * 0.5 - 6, groundY - 11);
      ctx.lineTo(baseX + hazard.width * 0.5 + 6, groundY - 11);
      ctx.closePath();
      ctx.fill();
    } else {
      // Active erupting lava column
      const jitter = Math.sin(timeSec * 36 + hazard.id) * 2;
      const h = hazard.height;
      ctx.fillStyle = '#EA580C';
      ctx.fillRect(baseX, groundY - h, hazard.width, h);
      ctx.fillStyle = '#F97316';
      ctx.fillRect(baseX + 3, groundY - h + 3, hazard.width - 6, h - 3);
      ctx.fillStyle = '#FDE047';
      ctx.fillRect(baseX + 7, groundY - h + 8, Math.max(4, hazard.width - 14), h - 8);
      // Molten cap
      ctx.fillStyle = '#FEF08A';
      ctx.fillRect(baseX - 2 + jitter, groundY - h - 4, hazard.width + 4, 6);
    }
  } else if (hazard.kind === 'lunar-meteor') {
    const cx = hazard.x + hazard.width * 0.5;
    const cy = groundY - hazard.y - hazard.height * 0.5;

    // Dashed descent telegraph when airborne
    if (hazard.y > 4) {
      const impactX = hazard.x + (hazard.y / Math.max(1, Math.abs(hazard.vy))) * hazard.vx;
      ctx.strokeStyle = 'rgba(56, 189, 248, 0.42)';
      ctx.lineWidth = 1.5;
      ctx.setLineDash([4, 4]);
      ctx.beginPath();
      ctx.moveTo(cx, cy);
      ctx.lineTo(impactX, groundY);
      ctx.stroke();
      ctx.setLineDash([]);

      // Ground target pulse
      const pulseR = 10 + Math.sin(timeSec * 16) * 3;
      ctx.strokeStyle = 'rgba(250, 204, 21, 0.72)';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.ellipse(impactX, groundY, pulseR, 3.5, 0, 0, Math.PI * 2);
      ctx.stroke();
    }

    // Blazing meteor rock
    ctx.fillStyle = '#F97316';
    ctx.beginPath();
    ctx.arc(cx, cy, hazard.width * 0.55, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#38BDF8';
    ctx.beginPath();
    ctx.arc(cx - 2, cy + 1, hazard.width * 0.36, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#FEF08A';
    ctx.beginPath();
    ctx.arc(cx - 3, cy + 2, hazard.width * 0.18, 0, Math.PI * 2);
    ctx.fill();
  } else if (hazard.kind === 'rolling-log') {
    const r = hazard.height / 2;
    ctx.translate(hazard.x + hazard.width / 2, groundY - r);
    ctx.rotate(-(timeSec * 13) % (Math.PI * 2));
    ctx.fillStyle = '#6B3F1D';
    ctx.beginPath();
    ctx.arc(0, 0, r, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#D6A05F';
    ctx.beginPath();
    ctx.arc(0, 0, r - 4, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#8B5A2B';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(0, 0, r - 8, 0, Math.PI * 1.6);
    ctx.stroke();
    ctx.fillStyle = '#65A30D';
    ctx.fillRect(r - 5, -4, 6, 8);
  } else if (hazard.kind === 'puffer-fish') {
    const r = hazard.height / 2;
    const cx = hazard.x + hazard.width / 2;
    const cy = groundY - r;
    // Spines come out as it swells
    ctx.fillStyle = '#FEF3C7';
    for (let i = 0; i < 10; i++) {
      const angle = (i / 10) * Math.PI * 2 + 0.3;
      ctx.beginPath();
      ctx.moveTo(cx + Math.cos(angle - 0.16) * r * 0.9, cy + Math.sin(angle - 0.16) * r * 0.9);
      ctx.lineTo(cx + Math.cos(angle) * (r + r * 0.24), cy + Math.sin(angle) * (r + r * 0.12));
      ctx.lineTo(cx + Math.cos(angle + 0.16) * r * 0.9, cy + Math.sin(angle + 0.16) * r * 0.9);
      ctx.closePath();
      ctx.fill();
    }
    ctx.fillStyle = '#F59E0B';
    ctx.fillRect(cx + r * 0.8, cy - 5 + Math.sin(timeSec * 12) * 2, 9, 8);
    ctx.fillStyle = '#FBBF24';
    ctx.beginPath();
    ctx.arc(cx, cy, r, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#FFFBEB';
    ctx.beginPath();
    ctx.arc(cx, cy, r - 1, 0.25, Math.PI - 0.25);
    ctx.fill();
    ctx.fillStyle = '#07304A';
    ctx.fillRect(cx - r * 0.65, cy - r * 0.4, 4, 5);
    ctx.fillRect(cx - r * 0.98, cy + 1, 5, 3);
  } else if (hazard.kind === 'sakura-swirl') {
    const cx = hazard.x;
    const cy = groundY - hazard.y;
    ctx.strokeStyle = 'rgba(244, 114, 182, 0.65)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(cx, cy, 18, timeSec * 7, timeSec * 7 + Math.PI * 1.45);
    ctx.stroke();
    ctx.strokeStyle = 'rgba(251, 207, 232, 0.85)';
    ctx.beginPath();
    ctx.arc(cx, cy, 11, -timeSec * 9, -timeSec * 9 + Math.PI * 1.3);
    ctx.stroke();
  }
  ctx.restore();
}

export function drawWeatherOverlay(
  ctx: CanvasRenderingContext2D,
  alert: HazardAlertKind,
  width: number,
  groundY: number,
  timeSec: number
) {
  if (alert !== 'sandstorm' && alert !== 'tailwind' && alert !== 'headwind') return;

  ctx.save();
  if (alert === 'sandstorm') {
    ctx.strokeStyle = 'rgba(217, 119, 6, 0.25)';
    ctx.lineWidth = 2;
    for (let i = 0; i < 14; i++) {
      const y = ((i * 53) % Math.max(80, groundY - 24)) + 16;
      const x = width - (((timeSec * 680 + i * 190) % (width + 240)) - 120);
      ctx.beginPath();
      ctx.moveTo(x, y);
      ctx.lineTo(x + 75, y + 6);
      ctx.stroke();
    }
  } else {
    const dir = alert === 'tailwind' ? 1 : -1;
    ctx.strokeStyle = 'rgba(56, 189, 248, 0.35)';
    ctx.lineWidth = 1.75;
    for (let i = 0; i < 14; i++) {
      const y = ((i * 47) % Math.max(80, groundY - 24)) + 18;
      const raw = (timeSec * 520 + i * 170) % (width + 220);
      const x = dir > 0 ? raw - 110 : width + 110 - raw;
      ctx.beginPath();
      ctx.moveTo(x, y);
      ctx.lineTo(x + dir * 64, y);
      ctx.stroke();
    }
  }
  ctx.restore();
}

export function drawFloatingCallouts(
  ctx: CanvasRenderingContext2D,
  callouts: FloatingCallout[],
  unflipText = false,
  textScale = 1
) {
  if (callouts.length === 0) return;
  ctx.save();
  ctx.font = `700 ${13 * textScale}px "JetBrains Mono", monospace`;
  ctx.textAlign = 'center';
  for (let i = 0; i < callouts.length; i++) {
    const c = callouts[i];
    const alpha = Math.max(0, 1 - c.life / c.maxLife);
    ctx.globalAlpha = alpha;
    if (unflipText) {
      ctx.save();
      ctx.translate(c.x, c.y);
      ctx.scale(1, -1);
      ctx.fillStyle = 'rgba(0, 0, 0, 0.55)';
      ctx.fillText(c.text, 1, 1);
      ctx.fillStyle = c.color;
      ctx.fillText(c.text, 0, 0);
      ctx.restore();
    } else {
      ctx.fillStyle = 'rgba(0, 0, 0, 0.55)';
      ctx.fillText(c.text, c.x + 1, c.y + 1);
      ctx.fillStyle = c.color;
      ctx.fillText(c.text, c.x, c.y);
    }
  }
  ctx.restore();
}

export function drawBiomeBanner(
  ctx: CanvasRenderingContext2D,
  world: WorldConfig,
  worldName: string,
  width: number,
  groundY: number,
  alpha: number,
  textScale = 1
) {
  if (alpha <= 0.02) return;
  ctx.save();
  ctx.globalAlpha = Math.min(1, alpha * 1.4);
  ctx.fillStyle = world.palette.uiSurface;
  const boxW = Math.min(320 * textScale, width - 48);
  const boxH = 44 * textScale;
  const bx = (width - boxW) / 2;
  const by = Math.max(76 * textScale, groundY * 0.24);
  ctx.strokeStyle = world.palette.uiAccent;
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.roundRect(bx, by, boxW, boxH, 8);
  ctx.fill();
  ctx.stroke();

  ctx.fillStyle = world.palette.uiText;
  ctx.font = `700 ${15 * textScale}px "Silkscreen", monospace`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(worldName.toUpperCase(), width / 2, by + boxH / 2);
  ctx.restore();
}

export function drawFrenzyOverlay(
  ctx: CanvasRenderingContext2D,
  phase: FrenzyPhase,
  width: number,
  groundY: number,
  timeSec: number
) {
  if (phase === 'none') return;
  ctx.save();
  if (phase === 'warning') {
    const pulse = 0.25 + 0.25 * Math.sin(timeSec * 14);
    ctx.strokeStyle = `rgba(245, 158, 11, ${pulse})`;
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(0, groundY - 2);
    ctx.lineTo(width, groundY - 2);
    ctx.stroke();
  } else {
    // Active Frenzy: sweeping golden speed lines & glowing track edge
    ctx.strokeStyle = 'rgba(245, 158, 11, 0.3)';
    ctx.lineWidth = 2;
    for (let i = 0; i < 10; i++) {
      const y = ((i * 59) % Math.max(80, groundY - 30)) + 20;
      const x = width - (((timeSec * 960 + i * 210) % (width + 260)) - 130);
      ctx.beginPath();
      ctx.moveTo(x, y);
      ctx.lineTo(x + 90, y);
      ctx.stroke();
    }
    const pulse = 0.5 + 0.35 * Math.sin(timeSec * 18);
    ctx.strokeStyle = `rgba(250, 204, 21, ${pulse})`;
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.moveTo(0, groundY - 1);
    ctx.lineTo(width, groundY - 1);
    ctx.stroke();
  }
  ctx.restore();
}

export function drawSpecialEventOverlay(
  ctx: CanvasRenderingContext2D,
  status: SpecialEventStatus,
  width: number,
  groundY: number,
  timeSec: number
) {
  if (status.kind === 'none' || status.phase === 'none') return;
  ctx.save();

  if (status.kind === 'starfall') {
    const isWarn = status.phase === 'warning';
    const starCount = isWarn ? 4 : 9;
    const skySpan = Math.max(110, groundY - 30);

    // Subtle warm golden aura near the horizon
    const glow = ctx.createLinearGradient(0, groundY - 130, 0, groundY);
    glow.addColorStop(0, 'rgba(250, 204, 21, 0)');
    glow.addColorStop(1, isWarn ? 'rgba(250, 204, 21, 0.08)' : 'rgba(250, 204, 21, 0.16)');
    ctx.fillStyle = glow;
    ctx.fillRect(0, groundY - 130, width, 130);

    for (let i = 0; i < starCount; i++) {
      const progress = (timeSec * (0.95 + (i % 3) * 0.22) + i * 0.31) % 1;
      const sx = width * (0.15 + ((i * 0.19) % 0.95)) - progress * 240;
      const sy = Math.max(18, (i * 43) % (skySpan * 0.48)) + progress * (skySpan * 0.55);
      const len = isWarn ? 36 : 56;

      ctx.strokeStyle = i % 2 === 0 ? 'rgba(253, 224, 71, 0.85)' : 'rgba(245, 158, 11, 0.8)';
      ctx.lineWidth = isWarn ? 1.5 : 2.2;
      ctx.beginPath();
      ctx.moveTo(sx, sy);
      ctx.lineTo(sx + len, sy - len * 0.55);
      ctx.stroke();

      ctx.fillStyle = '#FEF08A';
      ctx.beginPath();
      ctx.arc(sx, sy, isWarn ? 2 : 3, 0, Math.PI * 2);
      ctx.fill();
    }
  } else if (status.kind === 'alpha-boss') {
    const pulse = 0.16 + 0.12 * Math.sin(timeSec * 12);
    const edge = ctx.createLinearGradient(width - 140, 0, width, 0);
    edge.addColorStop(0, 'rgba(239, 68, 68, 0)');
    edge.addColorStop(1, `rgba(239, 68, 68, ${pulse})`);
    ctx.fillStyle = edge;
    ctx.fillRect(width - 140, 0, 140, groundY);
  }

  ctx.restore();
}

export function drawAlphaBoss(
  ctx: CanvasRenderingContext2D,
  boss: AlphaBossState,
  world: WorldConfig,
  groundY: number,
  timeSec: number,
  duckLabel: string,
  jumpLabel: string,
  unflipText = false,
  textScale = 1
) {
  if (!boss.active) return;

  ctx.save();
  const baseY = groundY - boss.y;
  const topY = baseY - boss.height;
  const midY = topY + boss.height * 0.5;
  const isHigh = boss.lane === 'high';

  if (boss.phase === 'telegraph') {
    const pulse = 0.5 + 0.45 * Math.sin(timeSec * 24);
    const laneColor = isHigh ? '#F59E0B' : '#EF4444';

    // Danger corridor tint
    ctx.fillStyle = isHigh ? 'rgba(245, 158, 11, 0.11)' : 'rgba(239, 68, 68, 0.12)';
    ctx.fillRect(0, topY, boss.x + 120, boss.height);

    // Dashed centerline telegraph
    ctx.strokeStyle = laneColor;
    ctx.globalAlpha = pulse;
    ctx.lineWidth = 2;
    ctx.setLineDash([8, 6]);
    ctx.beginPath();
    ctx.moveTo(0, midY);
    ctx.lineTo(boss.x, midY);
    ctx.stroke();
    ctx.setLineDash([]);

    // Right-edge directional action cue (DUCK / JUMP)
    const cueX = Math.max(120, boss.x - 16);
    const cueText = isHigh ? `↓ ${duckLabel}` : `↑ ${jumpLabel}`;
    ctx.globalAlpha = 0.96;
    ctx.font = `700 ${13 * textScale}px "JetBrains Mono", monospace`;
    const textW = Math.max(76, ctx.measureText(cueText).width + 18);
    const boxH = 28 * textScale;
    const boxX = cueX - textW;
    const boxY = midY - boxH / 2;

    ctx.fillStyle = '#0F172A';
    ctx.strokeStyle = laneColor;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.roundRect(boxX, boxY, textW, boxH, 6);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = isHigh ? '#FDE047' : '#FCA5A5';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    const tx = boxX + textW / 2;
    const ty = midY;
    if (unflipText) {
      ctx.save();
      ctx.translate(tx, ty);
      ctx.scale(1, -1);
      ctx.fillText(cueText, 0, 0);
      ctx.restore();
    } else {
      ctx.fillText(cueText, tx, ty);
    }
  } else if (boss.phase === 'swoop') {
    const x = boss.x;
    const y = topY;
    const flapUp = boss.flapFrame === 0;
    const bodyColor = world.palette.isDarkTheme ? '#F97316' : '#B91C1C';
    const crestColor = '#FACC15';
    const wingColor = '#EF4444';

    // Trailing speed streaks behind Alpha Boss
    ctx.fillStyle = 'rgba(250, 204, 21, 0.55)';
    ctx.fillRect(x + boss.width + 4, y + 10, 32, 2.5);
    ctx.fillRect(x + boss.width + 12, y + 20, 44, 2.5);
    ctx.fillStyle = 'rgba(239, 68, 68, 0.45)';
    ctx.fillRect(x + boss.width + 8, y + 29, 26, 2);

    // Oversized Alpha Pterodactyl silhouette + golden crown crest
    ctx.fillStyle = bodyColor;
    ctx.fillRect(x, y + 14, 24, 8); // sharp beak
    ctx.fillRect(x + 20, y + 8, 18, 14); // armored skull
    ctx.fillRect(x + 30, y + 14, 34, 13); // heavy torso
    ctx.fillRect(x + 64, y + 17, 16, 6); // tail spear

    // Golden horn crest & glowing eye
    ctx.fillStyle = crestColor;
    ctx.fillRect(x + 28, y + 2, 14, 7);
    ctx.fillRect(x + 36, y - 3, 10, 6);
    ctx.fillStyle = '#FEF08A';
    ctx.fillRect(x + 24, y + 12, 5, 4);

    // Sweeping crimson wings
    ctx.fillStyle = wingColor;
    ctx.beginPath();
    if (flapUp) {
      ctx.moveTo(x + 28, y + 16);
      ctx.lineTo(x + 48, y - 14);
      ctx.lineTo(x + 66, y + 16);
    } else {
      ctx.moveTo(x + 28, y + 24);
      ctx.lineTo(x + 48, y + boss.height + 12);
      ctx.lineTo(x + 66, y + 24);
    }
    ctx.closePath();
    ctx.fill();
  }

  ctx.restore();
}

