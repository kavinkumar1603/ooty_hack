import { useState } from "react";
import { Link, useLocation } from "react-router-dom";
import { motion, AnimatePresence } from "framer-motion";
import { usePrefsStore } from "@/store/prefsStore";
import { useQueueStore } from "@/store/queueStore";
import { EXPO_EASE } from "./MotionPrimitives";
import clsx from "clsx";

function LeafOIcon({ className = "h-5 w-5" }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" className={className} aria-hidden="true">
      <circle cx="12" cy="12" r="10" fill="var(--leaf)" />
      <path
        d="M6.5 16.5C9.5 12 13.5 9.2 18.5 7.5C15.8 11.8 12.2 14.8 6.5 16.5Z"
        fill="#FFFFFF"
        opacity="0.92"
      />
    </svg>
  );
}

export function Header() {
  const { theme, toggleTheme, useMock } = usePrefsStore();
  const [menuOpen, setMenuOpen] = useState(false);
  const location = useLocation();

  const activeCount = useQueueStore(
    (s) =>
      Object.values(s.jobs).filter(
        (j) =>
          j.stage !== "done" &&
          j.stage !== "failed" &&
          j.stage !== "cancelled"
      ).length
  );

  const navItems = [
    { to: "/", label: "HOME" },
    { to: "/analyze", label: "ANALYZE" },
    { to: "/jobs", label: activeCount > 0 ? `HISTORY (${activeCount})` : "HISTORY" },
    { to: "/settings", label: "SETTINGS" },
  ];

  return (
    <header className="sticky top-0 z-40 bg-[var(--surface-olive)] text-white">
      <div className="mx-auto flex max-w-7xl items-center justify-between px-5 py-4 sm:px-8">
        {/* EcoScience-inspired Wordmark with green leaf-O */}
        <Link
          to="/"
          onClick={() => setMenuOpen(false)}
          className="flex flex-col leading-none text-white"
        >
          <span className="flex items-center gap-0.5 font-display text-lg font-extrabold tracking-wide">
            CAN
            <LeafOIcon className="mx-0.5 h-4 w-4" />
            PY
          </span>
          <span className="font-display text-xs font-bold tracking-[0.22em] text-[var(--sage-wave)]">
            SCOPE.
          </span>
        </Link>

        {/* Clean spaced uppercase navigation (from both templates) */}
        <nav
          aria-label="Primary"
          className="hidden items-center gap-2 md:flex"
        >
          {navItems.map((item) => {
            const isActive =
              item.to === "/"
                ? location.pathname === "/"
                : location.pathname.startsWith(item.to);
            return (
              <Link
                key={item.to}
                to={item.to}
                className={clsx(
                  "relative px-4 py-1.5 font-sans text-xs font-semibold tracking-[0.14em] transition-colors",
                  isActive
                    ? "text-white"
                    : "text-white/75 hover:text-white"
                )}
              >
                {isActive && (
                  <motion.span
                    layoutId="header-eco-active"
                    transition={{ duration: 0.3, ease: EXPO_EASE }}
                    className="absolute inset-0 rounded-[4px] bg-[var(--leaf)]"
                  />
                )}
                <span className="relative z-10">{item.label}</span>
              </Link>
            );
          })}
        </nav>

        {/* Right Actions */}
        <div className="hidden items-center gap-3 md:flex">
          {useMock && (
            <span
              className="rounded-[4px] border border-white/25 px-2.5 py-1 font-mono text-[10px] tracking-wider text-[var(--sage-wave)]"
              title="Running in offline mock mode (VITE_USE_MOCK=true)"
            >
              DEMO
            </span>
          )}
          <button
            type="button"
            onClick={toggleTheme}
            aria-label={`Switch to ${theme === "day" ? "night" : "day"} theme`}
            className="rounded-[4px] border border-white/25 px-3 py-1.5 font-sans text-[11px] font-semibold tracking-[0.1em] text-white/90 transition-colors hover:border-white/50 hover:bg-white/10"
          >
            {theme === "day" ? "NIGHT" : "DAY"}
          </button>
          <Link
            to="/analyze"
            className="rounded-[4px] bg-[var(--leaf)] px-4 py-1.5 font-sans text-[11px] font-bold tracking-[0.12em] text-white transition-colors hover:bg-[#547a0e]"
          >
            ANALYZE ▸
          </Link>
        </div>

        {/* Mobile menu toggle */}
        <button
          type="button"
          onClick={() => setMenuOpen((v) => !v)}
          aria-label="Toggle navigation menu"
          aria-expanded={menuOpen}
          className="flex h-10 w-10 flex-col items-center justify-center gap-1.5 md:hidden"
        >
          <span
            className={clsx(
              "h-0.5 w-6 bg-white transition-transform duration-200",
              menuOpen && "translate-y-[4px] rotate-45"
            )}
          />
          <span
            className={clsx(
              "h-0.5 w-6 bg-white transition-transform duration-200",
              menuOpen && "-translate-y-[4px] -rotate-45"
            )}
          />
        </button>
      </div>

      {/* Mobile drawer */}
      <AnimatePresence>
        {menuOpen && (
          <motion.div
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: "auto", opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            transition={{ duration: 0.25, ease: EXPO_EASE }}
            className="overflow-hidden border-t border-white/15 bg-[var(--surface-olive-deep)] md:hidden"
          >
            <div className="flex flex-col gap-3 px-5 py-5">
              {navItems.map((item) => (
                <Link
                  key={item.to}
                  to={item.to}
                  onClick={() => setMenuOpen(false)}
                  className="font-display text-lg font-bold tracking-[0.12em] text-white"
                >
                  {item.label}
                </Link>
              ))}
              <div className="mt-2 flex items-center gap-3 border-t border-white/15 pt-4">
                <button
                  type="button"
                  onClick={toggleTheme}
                  className="rounded-[4px] border border-white/30 px-3.5 py-1.5 text-xs font-semibold tracking-wider text-white"
                >
                  {theme === "day" ? "NIGHT MODE" : "DAY MODE"}
                </button>
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </header>
  );
}
