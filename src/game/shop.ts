import {
  GREED_COSTS,
  HAT_MAP,
  HEADSTART_COST,
  MAGNET_COSTS,
  MAX_BOOST_STACK,
  normalizeHatTint,
  SHIELD_COST,
  SKIN_MAP,
  TRAIL_MAP,
} from './cosmetics';
import { ProgressPatch } from './progress';
import { ACHIEVEMENTS, ensureCurrentDailyState, evaluateAchievements } from './quests';
import { evaluateUnlockedTitles } from './titles';
import { AchievementId, HatId, SavedProgress, SkinId, TrailId } from './types';

// Each function returns what changes in the progress, or null when it is not allowed

/** Equips an item, or buys then equips it. */
function pickItem<Id extends string>(
  progress: SavedProgress,
  item: { id: Id; cost: number } | undefined,
  unlocked: Id[],
  equip: (id: Id) => ProgressPatch,
  unlock: (ids: Id[]) => ProgressPatch
): ProgressPatch | null {
  if (!item) return null;
  if (unlocked.includes(item.id)) return equip(item.id);
  if (progress.coins < item.cost) return null;

  const patch = { ...equip(item.id), ...unlock([...unlocked, item.id]) };
  const next = { ...progress, ...patch };
  return {
    ...patch,
    coins: progress.coins - item.cost,
    achievements: evaluateAchievements(
      next.achievements,
      next.lifetimeStats,
      next.totalRuns,
      next.unlockedSkins,
      next.unlockedHats,
      next.unlockedTrails
    ).next,
    unlockedTitles: evaluateUnlockedTitles(
      next.unlockedTitles,
      next.lifetimeStats,
      next.totalRuns,
      next.unlockedSkins,
      next.unlockedHats,
      next.unlockedTrails
    ),
  };
}

export function pickSkin(progress: SavedProgress, id: SkinId): ProgressPatch | null {
  return pickItem(
    progress,
    SKIN_MAP[id],
    progress.unlockedSkins,
    (selectedSkin) => ({ selectedSkin }),
    (unlockedSkins) => ({ unlockedSkins })
  );
}

export function pickHat(progress: SavedProgress, id: HatId): ProgressPatch | null {
  return pickItem(
    progress,
    HAT_MAP[id],
    progress.unlockedHats,
    (selectedHat) => ({ selectedHat }),
    (unlockedHats) => ({ unlockedHats })
  );
}

export function pickTrail(progress: SavedProgress, id: TrailId): ProgressPatch | null {
  return pickItem(
    progress,
    TRAIL_MAP[id],
    progress.unlockedTrails,
    (selectedTrail) => ({ selectedTrail }),
    (unlockedTrails) => ({ unlockedTrails })
  );
}

/** Tints an unlocked hat; null gives its original colour back. */
export function tintHat(
  progress: SavedProgress,
  id: HatId,
  tint: string | null
): ProgressPatch | null {
  if (id === 'none' || !HAT_MAP[id] || !progress.unlockedHats.includes(id)) return null;
  const hatTints = { ...progress.hatTints };
  const cleanTint = normalizeHatTint(tint);
  if (cleanTint) {
    hatTints[id] = cleanTint;
  } else {
    delete hatTints[id];
  }
  return { hatTints };
}

function buyLevel(
  progress: SavedProgress,
  key: 'magnetLevel' | 'coinGreedLevel' | 'shieldCharges' | 'headStartCharges',
  costs: number[]
): ProgressPatch | null {
  const cost = costs[progress[key]];
  if (cost === undefined || progress.coins < cost) return null;
  return { coins: progress.coins - cost, [key]: progress[key] + 1 };
}

const sameCost = (cost: number) => Array<number>(MAX_BOOST_STACK).fill(cost);

export const buyMagnetUpgrade = (progress: SavedProgress) =>
  buyLevel(progress, 'magnetLevel', MAGNET_COSTS);
export const buyGreedUpgrade = (progress: SavedProgress) =>
  buyLevel(progress, 'coinGreedLevel', GREED_COSTS);
export const buyShield = (progress: SavedProgress) =>
  buyLevel(progress, 'shieldCharges', sameCost(SHIELD_COST));
export const buyHeadStart = (progress: SavedProgress) =>
  buyLevel(progress, 'headStartCharges', sameCost(HEADSTART_COST));

/** Claims every finished quest and achievement, or only the given one. */
export function claimRewards(
  progress: SavedProgress,
  only?: { questId: string } | { achievementId: AchievementId }
): ProgressPatch | null {
  let reward = 0;

  const daily = ensureCurrentDailyState(progress.dailyState);
  const quests = daily.quests.map((quest) => {
    const isWanted = !only || ('questId' in only && only.questId === quest.id);
    if (!isWanted || quest.claimed || quest.progress < quest.target) return quest;
    reward += quest.reward;
    return { ...quest, claimed: true };
  });

  const achievements = { ...progress.achievements };
  for (const { id, reward: achievementReward } of ACHIEVEMENTS) {
    const isWanted = !only || ('achievementId' in only && only.achievementId === id);
    const status = achievements[id];
    if (!isWanted || !status?.unlocked || status.claimed) continue;
    reward += achievementReward;
    achievements[id] = { ...status, claimed: true };
  }

  if (reward === 0) return null;
  return { coins: progress.coins + reward, dailyState: { ...daily, quests }, achievements };
}
