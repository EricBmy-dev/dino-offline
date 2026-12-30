import { useEffect } from 'react';
import { HudStore } from '../game/hud';
import { music } from '../game/music';
import { WorldId } from '../game/types';

/** Plays the music of the world while `playing`, faster during frenzies and special events. */
export function useMusic(hud: HudStore, worldId: WorldId, playing: boolean) {
  useEffect(() => {
    if (playing) music.play(worldId);
    else music.stop();
  }, [playing, worldId]);

  useEffect(() => {
    const unsubscribe = hud.subscribe(() => {
      const { frenzyPhase, specialEvent } = hud.get();
      music.setRush(frenzyPhase === 'active' || specialEvent.phase === 'active');
    });
    return () => {
      unsubscribe();
      music.stop();
    };
  }, [hud]);
}
