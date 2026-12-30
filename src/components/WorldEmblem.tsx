import { WorldId } from '../game/types';

export function TitleLockup({
  textColor,
  mutedColor,
  accentColor,
  title = 'DINO OFFLINE',
  subtitle = 'No internet connection · Choose a biome and sprint across the horizon',
}: {
  textColor: string;
  mutedColor: string;
  accentColor: string;
  title?: string;
  subtitle?: string;
}) {
  return (
    <div className="flex flex-col items-center text-center select-none">
      {/* Classic "No Internet" Signal Disconnected Pixel Icon + Bespoke SVG Dino Crest */}
      <svg
        width="52"
        height="36"
        viewBox="0 0 56 40"
        fill="none"
        aria-hidden="true"
        className="w-10 h-7 sm:w-[52px] sm:h-[36px] mb-1 sm:mb-2"
      >
        {/* Pixel Dino Mini Silhouette */}
        <g className="animate-dino-crest">
          <rect x="26" y="4" width="16" height="11" fill={textColor} />
          <rect x="28" y="2" width="12" height="3" fill={textColor} />
          <rect
            x="30"
            y="6"
            width="3"
            height="3"
            fill={accentColor}
            className="animate-dino-eye"
          />
          <rect x="20" y="13" width="12" height="15" fill={textColor} />
          <rect x="14" y="17" width="12" height="12" fill={textColor} />
          <rect x="10" y="15" width="6" height="8" fill={textColor} />
          <rect x="18" y="28" width="4" height="8" fill={textColor} />
          <rect x="26" y="28" width="4" height="5" fill={textColor} />
          <rect x="32" y="19" width="5" height="2" fill={textColor} />
        </g>
        {/* Signal slash bar */}
        <line x1="6" y1="34" x2="48" y2="34" stroke={mutedColor} strokeWidth="2" />
      </svg>

      <h1
        className="font-display text-2xl sm:text-4xl lg:text-5xl tracking-tight leading-none"
        style={{ color: textColor }}
      >
        {title}
      </h1>
      <p
        className="mt-1 sm:mt-1.5 max-w-xl text-xs sm:text-sm font-medium tracking-normal leading-snug"
        style={{ color: mutedColor }}
      >
        {subtitle}
      </p>
    </div>
  );
}

export function WorldEmblem({ worldId }: { worldId: WorldId }) {
  switch (worldId) {
    case 'classic-desert':
      return (
        <svg width="36" height="28" viewBox="0 0 36 28" fill="none" aria-hidden="true">
          <rect width="36" height="28" rx="4" fill="#F4F4F5" />
          <rect x="15" y="7" width="4" height="17" fill="#52525B" />
          <rect x="10" y="11" width="3" height="7" fill="#52525B" />
          <rect x="10" y="16" width="6" height="2.5" fill="#52525B" />
          <rect x="21" y="9" width="3" height="8" fill="#52525B" />
          <rect x="18" y="15" width="6" height="2.5" fill="#52525B" />
          <rect x="3" y="24" width="30" height="1.5" fill="#52525B" />
        </svg>
      );
    case 'volcanic-cinder':
      return (
        <svg width="36" height="28" viewBox="0 0 36 28" fill="none" aria-hidden="true">
          <rect width="36" height="28" rx="4" fill="#231115" />
          <path d="M5 24L14 7L19 10L23 6L31 24H5Z" fill="#4A252A" />
          <rect x="15" y="7" width="7" height="2" fill="#FB923C" />
          <rect x="7" y="24" width="22" height="1.5" fill="#F97316" />
          <circle cx="27" cy="9" r="1.5" fill="#FACC15" />
        </svg>
      );
    case 'arctic-glacier':
      return (
        <svg width="36" height="28" viewBox="0 0 36 28" fill="none" aria-hidden="true">
          <rect width="36" height="28" rx="4" fill="#E0F2FE" />
          <path d="M5 24L13 8L20 24H5Z" fill="#0369A1" />
          <path d="M13 8L18 24H13V8Z" fill="#7DD3FC" />
          <path d="M17 24L24 12L31 24H17Z" fill="#0284C7" />
          <rect x="3" y="24" width="30" height="1.5" fill="#1E3A5F" />
        </svg>
      );
    case 'kyoto-dusk':
      return (
        <svg width="36" height="28" viewBox="0 0 36 28" fill="none" aria-hidden="true">
          <rect width="36" height="28" rx="4" fill="#FDEEE0" />
          <circle cx="24" cy="11" r="5" fill="#F59E0B" fillOpacity="0.45" />
          <rect x="11" y="10" width="2.5" height="14" fill="#C83E2B" />
          <rect x="22" y="10" width="2.5" height="14" fill="#C83E2B" />
          <rect x="8" y="8" width="20" height="2.5" fill="#C83E2B" />
          <rect x="10" y="13" width="16" height="2" fill="#C83E2B" />
          <rect x="3" y="24" width="30" height="1.5" fill="#24202C" />
        </svg>
      );
    case 'lunar-orbit':
      return (
        <svg width="36" height="28" viewBox="0 0 36 28" fill="none" aria-hidden="true">
          <rect width="36" height="28" rx="4" fill="#0B1220" />
          <circle cx="25" cy="9" r="4.5" fill="#2563EB" />
          <circle cx="24" cy="8" r="1.5" fill="#34D399" />
          <circle cx="9" cy="7" r="1" fill="#E2E8F0" />
          <circle cx="15" cy="11" r="0.8" fill="#E2E8F0" />
          <path d="M7 24L12 13L17 24H7Z" fill="#64748B" />
          <rect x="11.5" y="15" width="1.5" height="7" fill="#38BDF8" />
          <rect x="3" y="24" width="30" height="1.5" fill="#94A3B8" />
        </svg>
      );
    case 'primal-jungle':
      return (
        <svg width="36" height="28" viewBox="0 0 36 28" fill="none" aria-hidden="true">
          <rect width="36" height="28" rx="4" fill="#DDECCB" />
          <path d="M3 24C7 14 13 14 17 24H3Z" fill="#90B987" />
          <rect x="21" y="13" width="2.5" height="11" fill="#2F6B3A" />
          <path d="M22 14L14 9L20 9L22 14Z" fill="#2F6B3A" />
          <path d="M22 14L30 9L24 9L22 14Z" fill="#2F6B3A" />
          <path d="M22 14L18 5L22 8L26 5L22 14Z" fill="#3F8A4C" />
          <circle cx="9" cy="8" r="1.3" fill="#CA8A04" />
          <rect x="3" y="24" width="30" height="1.5" fill="#2F4A2C" />
        </svg>
      );
    case 'sunken-reef':
      return (
        <svg width="36" height="28" viewBox="0 0 36 28" fill="none" aria-hidden="true">
          <rect width="36" height="28" rx="4" fill="#0E5F78" />
          <path d="M19 12a6 6 0 0 1 12 0Z" fill="#D8B4FE" />
          <path d="M21 13v5M25 13v6M29 13v5" stroke="#F0ABFC" strokeWidth="1.5" />
          <path d="M10 24V11M10 19H6V14M10 17h4v-4" stroke="#FB7185" strokeWidth="2.5" />
          <circle cx="16" cy="6" r="1.3" fill="#A5F3FC" />
          <circle cx="5" cy="8" r="1" fill="#A5F3FC" />
          <rect x="3" y="24" width="30" height="1.5" fill="#E9D8A6" />
        </svg>
      );
  }
}
