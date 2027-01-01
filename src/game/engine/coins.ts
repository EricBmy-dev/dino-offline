import { soundSynth } from '../audio';
import { isOnCeiling } from './gravity';
import { spawnParticle } from './particles';
import { EngineState } from './state';

/** Moves coins, applies the magnet and picks them up. */
export function updateCoins(s: EngineState, dt: number, effectiveSpeed: number) {
  const dinoLeft = s.dino.x - 4;
  const dinoRight = s.dino.x + s.dino.width + 4;
  const dinoTop = s.groundY - s.dino.y - s.dino.height - 4;
  const dinoBottom = s.groundY - s.dino.y + 4;
  const dinoCenterX = s.dino.x + s.dino.width * 0.5;
  const dinoCenterY = s.groundY - s.dino.y - s.dino.height * 0.5;
  const magnetRadius =
    s.magnetLevel === 1 ? 80 : s.magnetLevel === 2 ? 130 : s.magnetLevel >= 3 ? 185 : 0;

  for (let i = s.coins.length - 1; i >= 0; i--) {
    const coin = s.coins[i];
    coin.x -= effectiveSpeed * dt;
    if (!coin.collected && isOnCeiling(s, coin.x) === s.onCeiling) {
      let coinY = s.groundY - coin.y;
      if (magnetRadius > 0) {
        const mdx = dinoCenterX - coin.x;
        const mdy = dinoCenterY - coinY;
        const distSq = mdx * mdx + mdy * mdy;
        if (distSq < magnetRadius * magnetRadius && distSq > 1) {
          const dist = Math.sqrt(distSq);
          const pullSpeed = 480 + s.magnetLevel * 140;
          coin.x += (mdx / dist) * pullSpeed * dt;
          coin.y -= (mdy / dist) * pullSpeed * dt;
          coinY = s.groundY - coin.y;
        }
      }

      const nearestX = Math.max(dinoLeft, Math.min(coin.x, dinoRight));
      const nearestY = Math.max(dinoTop, Math.min(coinY, dinoBottom));
      const dx = coin.x - nearestX;
      const dy = coinY - nearestY;
      if (dx * dx + dy * dy <= (coin.radius + 3) * (coin.radius + 3)) {
        coin.collected = true;
        s.runCoins += s.activePowerUp === 'double-coins' ? 2 : 1;
        s.trackCoins += 1;
        s.callbacks.onRunCoinsChange(s.runCoins);
        soundSynth.playCoin();
        for (let p = 0; p < 6; p++) {
          const ang = (Math.PI * 2 * p) / 6;
          spawnParticle(
            s,
            coin.x,
            coinY,
            Math.cos(ang) * 90,
            Math.sin(ang) * 90 - 20,
            3.5,
            0.3,
            p % 2 === 0 ? '#FDE047' : '#F59E0B',
            'burst',
          );
        }
      }
    }
    if (coin.collected || coin.x < -40) {
      s.coins.splice(i, 1);
    }
  }
}
