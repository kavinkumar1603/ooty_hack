import { useEffect, useState } from "react";
import { Link, useLocation } from "react-router-dom";
import { motion, AnimatePresence } from "framer-motion";
import { usePrefsStore } from "@/store/prefsStore";
import { useQueueStore } from "@/store/queueStore";
import { EXPO_EASE } from "./MotionPrimitives";
import clsx from "clsx";

export function Header() {
  const { theme, toggleTheme, useMock } = usePrefsStore();
  const [menuOpen, setMenuOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  const location = useLocation();
  const isHome = location.pathname === "/";

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 40);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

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
    {
      to: "/jobs",
      label: activeCount > 0 ? `HISTORY (${activeCount})` : "HISTORY",
    },
    { to: "/settings", label: "SETTINGS" },
  ];

  return (
    <header
      className={clsx(
        "top-0 left-0 right-0 z-40 text-[#F4F2E8] transition-all duration-300",
        isHome ? "fixed" : "sticky",
        isHome && !scrolled && !menuOpen
          ? "border-b border-transparent bg-transparent"
          : "border-b border-[#24A17B]/20 bg-[#0D100F]/92 shadow-[0_10px_32px_-16px_rgba(14,77,58,0.55)] backdrop-blur-md"
      )}
    >
      <div className="mx-auto flex max-w-7xl items-center justify-between px-5 py-3 sm:px-8">
        {/* Real Zyrex AI Logo Lockup (blended seamlessly on dark obsidian) */}
        <Link
          to="/"
          onClick={() => setMenuOpen(false)}
          className="flex items-center gap-2.5 focus:outline-none"
          aria-label="Zyrex AI Home"
        >
          <img
            src="/images/zyrex-logo.png"
            alt="Zyrex AI Logo"
            className="h-9 w-auto object-contain"
          />
        </Link>

        {/* Center Navigation */}
        <nav aria-label="Primary" className="hidden items-center gap-1.5 md:flex">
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
                    ? "text-[#F4F2E8]"
                    : "text-[#F4F2E8]/72 hover:text-[#F4F2E8]"
                )}
              >
                {isActive && (
                  <motion.span
                    layoutId="zyrex-nav-pill"
                    transition={{ duration: 0.3, ease: EXPO_EASE }}
                    className="absolute inset-0 rounded-[6px] bg-[#0E4D3A] shadow-[0_0_16px_rgba(36,161,123,0.35)]"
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
              className="rounded-[5px] border border-[#24A17B]/35 bg-[#0E4D3A]/30 px-2.5 py-1 font-mono text-[10px] tracking-wider text-[#D4E8DF]"
              title="Running in offline mock mode (VITE_USE_MOCK=true)"
            >
              DEMO
            </span>
          )}
          <button
            type="button"
            onClick={toggleTheme}
            aria-label={`Switch to ${theme === "day" ? "night" : "day"} theme`}
            className="rounded-[5px] border border-[#F4F2E8]/25 px-3 py-1.5 font-sans text-[11px] font-semibold tracking-[0.1em] text-[#F4F2E8]/90 transition-colors hover:border-[#24A17B] hover:text-[#24A17B]"
          >
            {theme === "day" ? "NIGHT" : "DAY"}
          </button>
          <Link
            to="/analyze"
            className="rounded-[5px] bg-[#146B51] px-4 py-1.5 font-sans text-[11px] font-bold tracking-[0.12em] text-[#F4F2E8] shadow-[0_0_18px_rgba(20,107,81,0.45)] transition-colors hover:bg-[#1E8768]"
          >
            ANALYZE ▸
          </Link>
        </div>

        {/* Mobile menu button */}
        <button
          type="button"
          onClick={() => setMenuOpen((v) => !v)}
          aria-label="Toggle navigation menu"
          aria-expanded={menuOpen}
          className="flex h-10 w-10 flex-col items-center justify-center gap-1.5 md:hidden"
        >
          <span
            className={clsx(
              "h-0.5 w-6 bg-[#F4F2E8] transition-transform duration-200",
              menuOpen && "translate-y-[4px] rotate-45"
            )}
          />
          <span
            className={clsx(
              "h-0.5 w-6 bg-[#F4F2E8] transition-transform duration-200",
              menuOpen && "-translate-y-[4px] -rotate-45"
            )}
          />
        </button>
      </div>

      {/* Mobile Drawer */}
      <AnimatePresence>
        {menuOpen && (
          <motion.div
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: "auto", opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            transition={{ duration: 0.25, ease: EXPO_EASE }}
            className="overflow-hidden border-t border-[#24A17B]/20 bg-[#0D100F] md:hidden"
          >
            <div className="flex flex-col gap-3 px-5 py-5">
              {navItems.map((item) => (
                <Link
                  key={item.to}
                  to={item.to}
                  onClick={() => setMenuOpen(false)}
                  className="font-display text-lg font-bold tracking-[0.12em] text-[#F4F2E8]"
                >
                  {item.label}
                </Link>
              ))}
              <div className="mt-2 flex items-center gap-3 border-t border-white/10 pt-4">
                <button
                  type="button"
                  onClick={toggleTheme}
                  className="rounded-[5px] border border-white/25 px-3.5 py-1.5 text-xs font-semibold tracking-wider text-[#F4F2E8]"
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
