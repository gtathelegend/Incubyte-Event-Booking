import { useEffect, useState } from "react";

interface VelaSlot {
  verb: string;
  gradClass: string;
  tint: string;
  accentBg: string;
}

const SLOTS: VelaSlot[] = [
  { verb: "Discover", gradClass: "vela-grad-lemon", tint: "#E9C22E", accentBg: "#F6DE68" },
  { verb: "Reserve", gradClass: "vela-grad-peach", tint: "#F2772F", accentBg: "#F99654" },
  { verb: "Experience", gradClass: "vela-grad-sage", tint: "#3FB874", accentBg: "#96CE96" },
  { verb: "Celebrate", gradClass: "vela-grad-rose", tint: "#C564C4", accentBg: "#DE96C8" },
];

function SlotGlyph({ index, tint }: { index: number; tint: string }) {
  return (
    <span
      className="vela-icon-bob inline-flex h-[0.92em] w-[0.92em] items-center justify-center rounded-[0.26em] shadow-sm"
      style={{
        background: `radial-gradient(circle at 30% 25%, #ffffffaa 0%, ${tint} 65%)`,
      }}
      aria-hidden="true"
    >
      {index === 0 && (
        <svg viewBox="0 0 24 24" className="h-[0.55em] w-[0.55em] text-[#0D0D0C]" fill="none" stroke="currentColor" strokeWidth="2.2">
          <path d="M12 3l2.2 5.3L20 10l-4.5 3.7 1.4 5.8L12 16.5 7.1 19.5l1.4-5.8L4 10l5.8-1.7L12 3z" strokeLinejoin="round" />
        </svg>
      )}
      {index === 1 && (
        <svg viewBox="0 0 24 24" className="h-[0.55em] w-[0.55em] text-[#0D0D0C]" fill="none" stroke="currentColor" strokeWidth="2.2">
          <rect x="3" y="6" width="18" height="12" rx="2.5" />
          <path d="M9 6v12M15 10h2M15 14h2" strokeLinecap="round" />
        </svg>
      )}
      {index === 2 && (
        <svg viewBox="0 0 24 24" className="h-[0.55em] w-[0.55em] text-[#0D0D0C]" fill="none" stroke="currentColor" strokeWidth="2.2">
          <circle cx="12" cy="12" r="8" />
          <path d="M10 9.5l5 2.5-5 2.5V9.5z" fill="currentColor" stroke="none" />
        </svg>
      )}
      {index === 3 && (
        <svg viewBox="0 0 24 24" className="h-[0.55em] w-[0.55em] text-[#0D0D0C]" fill="none" stroke="currentColor" strokeWidth="2.2">
          <path d="M12 3v3M12 18v3M4.9 4.9l2.1 2.1M17 17l2.1 2.1M3 12h3M18 12h3M4.9 19.1L7 17M17 7l2.1-2.1" strokeLinecap="round" />
          <circle cx="12" cy="12" r="3" />
        </svg>
      )}
    </span>
  );
}

interface VelaHeroProps {
  eventCount: number;
  availableSeatsCount: number;
}

export function VelaHero({ eventCount, availableSeatsCount }: VelaHeroProps) {
  const [activeIndex, setActiveIndex] = useState(0);

  useEffect(() => {
    const prefersReduced =
      typeof window !== "undefined" &&
      window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;
    if (prefersReduced) return;

    const timer = window.setInterval(() => {
      if (!document.hidden) {
        setActiveIndex((prev) => (prev + 1) % SLOTS.length);
      }
    }, 2400);

    return () => window.clearInterval(timer);
  }, []);

  const current = SLOTS[activeIndex];

  return (
    <div className="relative overflow-hidden rounded-3xl border border-[#0D0D0C]/10 shadow-xs">
      {/* Stacked pastel gradient layers */}
      <div className="relative px-6 pt-10 pb-20 sm:px-12 sm:pt-14 sm:pb-24">
        {SLOTS.map((slot, idx) => (
          <div
            key={slot.verb}
            aria-hidden="true"
            className={`vela-drift pointer-events-none absolute inset-0 transition-opacity duration-700 ${
              slot.gradClass
            } ${idx === activeIndex ? "opacity-100" : "opacity-0"}`}
          />
        ))}
        <div className="vela-grain pointer-events-none absolute inset-0" aria-hidden="true" />

        {/* Headline */}
        <div className="relative z-10 max-w-4xl">
          <p className="text-xs font-medium uppercase tracking-[0.14em] text-[#0D0D0C]/56">
            Curated Live Experiences
          </p>

          <div
            className="mt-3 text-4xl font-medium leading-[0.92] tracking-[-0.032em] text-[#0D0D0C] sm:text-6xl lg:text-7xl"
            aria-live="polite"
          >
            <div key={current.verb} className="vela-word-enter flex items-center gap-3 sm:gap-4">
              <SlotGlyph index={activeIndex} tint={current.tint} />
              <span>{current.verb}</span>
            </div>
            <div className="mt-1">on your terms</div>
          </div>

          <div className="mt-6 flex flex-wrap items-center gap-4">
            <p className="max-w-md text-sm leading-relaxed text-[#0D0D0C]/70 sm:text-base">
              Real-time seat availability, atomic reservation locks, and instant digital booking
              history — built with zero overselling.
            </p>
          </div>
        </div>

        {/* Curved S-notch cream footer */}
        <div className="pointer-events-none absolute inset-x-0 bottom-0 z-10">
          <svg
            viewBox="0 0 1440 62"
            preserveAspectRatio="none"
            className="block h-8 w-full sm:h-12"
            aria-hidden="true"
          >
            <path
              d="M0 62 H1062 C1092 62 1098 54 1116 34 C1138 9 1146 1 1178 1 H1440 V62 Z"
              fill="#FBF6EF"
            />
          </svg>
          <div className="hidden sm:block absolute right-8 bottom-2 text-xs font-medium text-[#0D0D0C]/45">
            &darr; Scroll to explore
          </div>
        </div>
      </div>

      {/* Cream stats strip */}
      <div className="relative z-10 flex flex-col gap-6 bg-[#FBF6EF] px-6 py-6 sm:flex-row sm:items-center sm:justify-between sm:px-12">
        <p className="text-lg font-medium leading-tight tracking-tight text-[#0D0D0C] sm:text-xl">
          Nothing great is
          <br />
          experienced alone
        </p>

        <div className="grid grid-cols-2 gap-6 sm:flex sm:items-center sm:gap-12">
          <div>
            <div className="text-2xl font-medium tracking-tight text-[#0D0D0C] sm:text-3xl">
              {eventCount}
            </div>
            <div className="text-xs text-[#0D0D0C]/56">Events listed</div>
          </div>
          <div>
            <div className="text-2xl font-medium tracking-tight text-[#0D0D0C] sm:text-3xl">
              {availableSeatsCount}
            </div>
            <div className="text-xs text-[#0D0D0C]/56">Seats open now</div>
          </div>
          <div className="col-span-2 sm:col-span-1">
            <div className="text-2xl font-medium tracking-tight text-[#0D0D0C] sm:text-3xl">
              100%
            </div>
            <div className="text-xs text-[#0D0D0C]/56">Atomic lock safety</div>
          </div>
        </div>

        {/* Line-art sprout */}
        <svg
          viewBox="0 0 40 40"
          className="hidden h-9 w-9 shrink-0 text-[#0D0D0C]/45 lg:block"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.5"
          aria-hidden="true"
        >
          <path d="M20 34V16" strokeLinecap="round" />
          <path d="M20 22c-6 0-10-4-10-10 6 0 10 4 10 10z" />
          <path d="M20 18c6 0 10-4 10-10-6 0-10 4-10 10z" />
          <path d="M10 34h20" strokeLinecap="round" />
        </svg>
      </div>
    </div>
  );
}
