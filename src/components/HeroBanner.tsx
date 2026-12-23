import React, { useId } from 'react';

interface HeroBannerProps {
  title: React.ReactNode;
  subtitle?: string;
  badge?: React.ReactNode;
  stats?: React.ReactNode;
  actions?: React.ReactNode;
}

export const HeroBanner: React.FC<HeroBannerProps> = ({
  title,
  subtitle,
  badge,
  stats,
  actions,
}) => {
  const uid = useId().replace(/[^a-zA-Z0-9_-]/g, '') || 'hero';
  const wave1Id = `wave1_${uid}`;
  const wave2Id = `wave2_${uid}`;
  const wave3Id = `wave3_${uid}`;

  return (
    <div className="aq-hero-banner w-full min-w-0 bg-gradient-to-r from-[#8b0000] via-[#b22222] to-white rounded-2xl shadow-md border border-red-100 p-6 sm:p-8 md:p-10 relative overflow-hidden">
      {/* Safari-safe soft flowing gradient waves background */}
      <div
        aria-hidden="true"
        className="pointer-events-none select-none absolute inset-0 bg-[radial-gradient(ellipse_at_75%_85%,rgba(255,255,255,0.28)_0%,rgba(255,255,255,0)_60%)]"
      />
      <svg
        aria-hidden="true"
        className="pointer-events-none select-none absolute inset-0 w-full h-full"
        viewBox="0 0 1200 320"
        preserveAspectRatio="none"
        fill="none"
      >
        <defs>
          <linearGradient id={wave1Id} x1="0" y1="80" x2="1200" y2="300" gradientUnits="userSpaceOnUse">
            <stop offset="0%" style={{ stopColor: 'var(--aq-hero-wave-1, #ffffff)' }} stopOpacity="0.08" />
            <stop offset="50%" style={{ stopColor: 'var(--aq-hero-wave-1, #ffffff)' }} stopOpacity="0.22" />
            <stop offset="100%" style={{ stopColor: 'var(--aq-hero-mid, #b22222)' }} stopOpacity="0.08" />
          </linearGradient>
          <linearGradient id={wave2Id} x1="120" y1="120" x2="1200" y2="320" gradientUnits="userSpaceOnUse">
            <stop offset="0%" style={{ stopColor: 'var(--aq-hero-wave-2, #fecaca)' }} stopOpacity="0.06" />
            <stop offset="55%" style={{ stopColor: 'var(--aq-hero-wave-2, #fecaca)' }} stopOpacity="0.18" />
            <stop offset="100%" style={{ stopColor: 'var(--aq-hero-start, #8b0000)' }} stopOpacity="0.10" />
          </linearGradient>
          <linearGradient id={wave3Id} x1="0" y1="0" x2="1200" y2="240" gradientUnits="userSpaceOnUse">
            <stop offset="0%" style={{ stopColor: 'var(--aq-hero-wave-1, #ffffff)' }} stopOpacity="0.04" />
            <stop offset="65%" style={{ stopColor: 'var(--aq-hero-wave-1, #ffffff)' }} stopOpacity="0.14" />
            <stop offset="100%" style={{ stopColor: 'var(--aq-hero-wave-3, #dc2626)' }} stopOpacity="0.05" />
          </linearGradient>
        </defs>

        <path
          d="M-40 245 C 220 145, 480 315, 780 185 C 970 105, 1110 165, 1240 85 L 1240 340 L -40 340 Z"
          fill={`url(#${wave1Id})`}
        />
        <path
          d="M-40 285 C 290 215, 560 335, 870 230 C 1030 175, 1140 210, 1240 165 L 1240 340 L -40 340 Z"
          fill={`url(#${wave2Id})`}
        />
        <path
          d="M160 -20 C 420 95, 670 -10, 950 95 C 1090 148, 1170 90, 1240 55 L 1240 -20 Z"
          fill={`url(#${wave3Id})`}
        />
      </svg>

      <div className="relative z-10 flex flex-col md:flex-row justify-between items-start md:items-center gap-6 min-w-0">
        <div className="w-full md:w-auto max-w-2xl min-w-0">
          {badge && <div className="mb-3">{badge}</div>}
          <h1 className="aq-hero-title text-[1.2rem] md:text-[1.8rem] font-black tracking-tight text-white mb-2 drop-shadow-sm break-words">
            {title}
          </h1>
          {subtitle && (
            <p className="aq-hero-subtitle text-red-50 text-xs md:text-sm leading-relaxed font-medium drop-shadow-xs break-words">
              {subtitle}
            </p>
          )}
          {stats && (
            <div className="mt-3 grid grid-cols-2 md:flex md:flex-wrap items-stretch md:items-center justify-center md:justify-start gap-2.5 w-full md:w-auto">
              {stats}
            </div>
          )}
        </div>

        {actions && (
          <div className="flex flex-wrap items-center justify-center md:justify-end gap-2 shrink-0 w-full md:w-auto">
            {actions}
          </div>
        )}
      </div>
    </div>
  );
};
