import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { useAuth } from "../../context/AuthContext";

interface HeroSlot {
  verb: string;
  gradClass: string;
  tint: string;
}

const HERO_SLOTS: HeroSlot[] = [
  { verb: "Discover", gradClass: "vela-grad-lemon", tint: "#E9C22E" },
  { verb: "Reserve", gradClass: "vela-grad-peach", tint: "#F2772F" },
  { verb: "Experience", gradClass: "vela-grad-sage", tint: "#3FB874" },
  { verb: "Celebrate", gradClass: "vela-grad-rose", tint: "#C564C4" },
];

function HeroGlyph({ index, tint }: { index: number; tint: string }) {
  return (
    <span
      className="vela-icon-bob inline-flex h-[0.92em] w-[0.92em] shrink-0 items-center justify-center rounded-[0.26em] shadow-sm"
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

const FEATURE_CARDS = [
  {
    tag: "Discovery",
    grad: "vela-grad-lemon",
    title: "Smart Event Search",
    body: "Filter upcoming conferences, concerts, and workshops by name, venue, category, date range, and ticket price with instant pagination.",
  },
  {
    tag: "Concurrency",
    grad: "vela-grad-peach",
    title: "Zero Overselling",
    body: "Every reservation acquires a PostgreSQL row-level lock before decrementing seat inventory, keeping concurrent checkouts 100% atomic.",
  },
  {
    tag: "Flexibility",
    grad: "vela-grad-sage",
    title: "Flexible Cancellations",
    body: "Cancel confirmed bookings anytime before an event begins. Booked seats are restored immediately while preserving your booking history.",
  },
  {
    tag: "Management",
    grad: "vela-grad-rose",
    title: "Organizer Console",
    body: "Admins can publish events, adjust capacity, add seats, and manage schedules while protecting existing reservations.",
  },
];

export function HomePage() {
  const { isAuthenticated, isAdmin } = useAuth();
  const [activeIndex, setActiveIndex] = useState(0);

  useEffect(() => {
    const prefersReduced =
      typeof window !== "undefined" &&
      window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;
    if (prefersReduced) {
      setActiveIndex(1);
      return;
    }

    const timer = window.setInterval(() => {
      if (!document.hidden) {
        setActiveIndex((prev) => (prev + 1) % HERO_SLOTS.length);
      }
    }, 1750);

    return () => window.clearInterval(timer);
  }, []);

  const current = HERO_SLOTS[activeIndex];
  const flashPrimaryButton = activeIndex === 3;

  return (
    <div className="space-y-16 pb-12">
      {/* One-screen Vela-inspired hero + curved S-notch cream stats strip */}
      <section className="overflow-hidden rounded-3xl border border-[#0D0D0C]/10 shadow-xs">
        <div className="relative px-6 pt-14 pb-24 sm:px-14 sm:pt-20 sm:pb-32">
          {HERO_SLOTS.map((slot, idx) => (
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
          <div className="relative z-10 max-w-5xl">
            <h1
              className="text-[clamp(48px,11vw,120px)] font-medium leading-[0.88] tracking-[-0.032em] text-[#0D0D0C]"
              aria-live="polite"
            >
              <span key={current.verb} className="vela-word-enter flex items-center gap-3 sm:gap-5">
                <HeroGlyph index={activeIndex} tint={current.tint} />
                <span>{current.verb}</span>
              </span>
              <span className="mt-1 block">on your terms</span>
            </h1>

            {/* Action row + 2-line caption */}
            <div className="mt-10 flex flex-col gap-5 sm:mt-14 sm:flex-row sm:items-center sm:gap-8">
              <div className="flex flex-wrap items-center gap-3">
                <Link
                  to="/events"
                  className={`inline-flex h-12 items-center gap-2 rounded-[7px] border-[1.4px] border-[#0D0D0C] px-5 text-sm font-medium transition-colors duration-300 focus:outline-none focus:ring-2 focus:ring-[#0D0D0C] ${
                    flashPrimaryButton
                      ? "bg-[#0D0D0C] text-[#FBF6EF]"
                      : "bg-transparent text-[#0D0D0C] hover:bg-[#0D0D0C] hover:text-[#FBF6EF]"
                  }`}
                >
                  <svg viewBox="0 0 24 24" className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden="true">
                    <rect x="3" y="5" width="18" height="14" rx="2.5" />
                    <path d="M8 10h8M8 14h5" strokeLinecap="round" />
                  </svg>
                  <span>Browse Events</span>
                </Link>

                {isAuthenticated ? (
                  <Link
                    to="/bookings"
                    className="inline-flex h-12 items-center gap-2 rounded-[7px] border-[1.4px] border-[#0D0D0C] bg-transparent px-5 text-sm font-medium text-[#0D0D0C] transition-colors hover:bg-[#0D0D0C] hover:text-[#FBF6EF] focus:outline-none focus:ring-2 focus:ring-[#0D0D0C]"
                  >
                    <svg viewBox="0 0 24 24" className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden="true">
                      <path d="M5 12h14M13 6l6 6-6 6" strokeLinecap="round" strokeLinejoin="round" />
                    </svg>
                    <span>View My Bookings</span>
                  </Link>
                ) : (
                  <Link
                    to="/register"
                    className="inline-flex h-12 items-center gap-2 rounded-[7px] border-[1.4px] border-[#0D0D0C] bg-transparent px-5 text-sm font-medium text-[#0D0D0C] transition-colors hover:bg-[#0D0D0C] hover:text-[#FBF6EF] focus:outline-none focus:ring-2 focus:ring-[#0D0D0C]"
                  >
                    <svg viewBox="0 0 24 24" className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden="true">
                      <path d="M5 12h14M13 6l6 6-6 6" strokeLinecap="round" strokeLinejoin="round" />
                    </svg>
                    <span>Create Account</span>
                  </Link>
                )}
              </div>

              <p className="max-w-md text-sm leading-relaxed text-[#0D0D0C]/70 sm:text-base">
                EventHub is a full-stack event ticketing platform with atomic seat locking,
                real-time availability, and instant booking history.
              </p>
            </div>
          </div>

          {/* Curved S-notch */}
          <div className="absolute inset-x-0 bottom-0 z-10">
            <svg
              viewBox="0 0 1440 62"
              preserveAspectRatio="none"
              className="pointer-events-none block h-8 w-full sm:h-12"
              aria-hidden="true"
            >
              <path
                d="M0 62 H1062 C1092 62 1098 54 1116 34 C1138 9 1146 1 1178 1 H1440 V62 Z"
                fill="#FBF6EF"
              />
            </svg>
            <a
              href="#platform-features"
              className="hidden sm:inline-block absolute right-8 bottom-2 text-xs font-medium text-[#0D0D0C]/42 hover:text-[#0D0D0C] transition-colors"
            >
              &darr; Scroll to learn more
            </a>
          </div>
        </div>

        {/* Cream stats strip */}
        <div className="relative z-10 flex flex-col gap-6 bg-[#FBF6EF] px-6 py-8 sm:flex-row sm:items-center sm:justify-between sm:px-14">
          <p className="text-xl font-medium leading-tight tracking-tight text-[#0D0D0C] sm:text-2xl">
            Nothing great is
            <br />
            experienced alone
          </p>

          <div className="grid grid-cols-2 gap-6 sm:flex sm:items-center sm:gap-14">
            <div>
              <div className="text-3xl font-medium tracking-tight text-[#0D0D0C] sm:text-4xl">
                100%
              </div>
              <div className="mt-0.5 text-xs text-[#0D0D0C]/56 sm:text-sm">Atomic lock safety</div>
            </div>
            <div>
              <div className="text-3xl font-medium tracking-tight text-[#0D0D0C] sm:text-4xl">
                0
              </div>
              <div className="mt-0.5 text-xs text-[#0D0D0C]/56 sm:text-sm">Oversold seats</div>
            </div>
            <div className="col-span-2 sm:col-span-1">
              <div className="text-3xl font-medium tracking-tight text-[#0D0D0C] sm:text-4xl">
                24/7
              </div>
              <div className="mt-0.5 text-xs text-[#0D0D0C]/56 sm:text-sm">Instant reservations</div>
            </div>
          </div>

          <svg
            viewBox="0 0 40 40"
            className="hidden h-10 w-10 shrink-0 text-[#0D0D0C]/45 lg:block"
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
      </section>

      {/* Platform information section */}
      <section id="platform-features" className="space-y-8">
        <div className="flex flex-col gap-2 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <p className="text-xs font-medium uppercase tracking-[0.14em] text-[#0D0D0C]/56">
              How EventHub Works
            </p>
            <h2 className="mt-1 text-2xl font-medium tracking-[-0.02em] text-[#0D0D0C] sm:text-3xl">
              Built for speed, clarity, and seat integrity
            </h2>
          </div>
          <Link
            to="/events"
            className="text-sm font-medium text-[#0D0D0C] underline underline-offset-4 hover:opacity-70"
          >
            Explore all upcoming events &rarr;
          </Link>
        </div>

        <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
          {FEATURE_CARDS.map((card) => (
            <article
              key={card.title}
              className="relative overflow-hidden rounded-2xl border border-[#0D0D0C]/10 p-7"
            >
              <div
                className={`pointer-events-none absolute inset-0 opacity-65 ${card.grad}`}
                aria-hidden="true"
              />
              <div className="vela-grain pointer-events-none absolute inset-0" aria-hidden="true" />
              <div className="relative z-10">
                <span className="inline-block rounded-full border border-[#0D0D0C]/15 bg-[#FBF6EF]/80 px-3 py-0.5 text-xs font-semibold text-[#0D0D0C]">
                  {card.tag}
                </span>
                <h3 className="mt-4 text-xl font-semibold tracking-tight text-[#0D0D0C]">
                  {card.title}
                </h3>
                <p className="mt-2 text-sm leading-relaxed text-[#0D0D0C]/70">{card.body}</p>
              </div>
            </article>
          ))}
        </div>
      </section>

      {/* Footer navigation */}
      <footer className="flex flex-col gap-4 border-t border-[#0D0D0C]/12 pt-8 text-sm text-[#0D0D0C]/60 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-center gap-2 font-medium text-[#0D0D0C]">
          <span className="inline-block h-2.5 w-2.5 rounded-full bg-[#0D0D0C]" aria-hidden="true" />
          <span>EventHub</span>
        </div>

        <div className="flex flex-wrap items-center gap-5">
          <Link to="/" className="hover:text-[#0D0D0C]">
            Home
          </Link>
          <Link to="/events" className="hover:text-[#0D0D0C]">
            Events
          </Link>
          <Link to="/bookings" className="hover:text-[#0D0D0C]">
            My Bookings
          </Link>
          {isAdmin && (
            <Link to="/admin" className="hover:text-[#0D0D0C]">
              Admin
            </Link>
          )}
          {!isAuthenticated && (
            <>
              <Link to="/login" className="hover:text-[#0D0D0C]">
                Sign in
              </Link>
              <Link to="/register" className="hover:text-[#0D0D0C]">
                Register
              </Link>
            </>
          )}
        </div>
      </footer>
    </div>
  );
}
