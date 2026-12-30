import { Star } from 'lucide-react';
import { WorldConfig } from '../game/types';

const GOLD = '#EAB308';

/** Three stars, filled when won. `label` is read aloud in their place. */
export function Stars({
  stars,
  world,
  label,
  size = 13,
}: {
  stars: boolean[];
  world: WorldConfig;
  label: string;
  size?: number;
}) {
  return (
    <span className="inline-flex items-center gap-0.5 shrink-0" role="img" aria-label={label}>
      {stars.map((won, index) => (
        <Star
          key={index}
          width={size}
          height={size}
          fill={won ? GOLD : 'none'}
          stroke={won ? GOLD : world.palette.uiMuted}
          strokeWidth={won ? 2 : 1.6}
        />
      ))}
    </span>
  );
}
