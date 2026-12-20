import type { Config } from "tailwindcss";

export default {
  content: ["./index.html", "./src/**/*.{ts,tsx}"],
  darkMode: ["class", '[data-theme="night"]'],
  theme: {
    extend: {
      colors: {
        olive: "var(--olive)",
        "olive-deep": "var(--olive-deep)",
        "sage-panel": "var(--sage-panel)",
        "sage-wave": "var(--sage-wave)",
        leaf: "var(--leaf)",
        paper: "var(--paper)",
        "paper-2": "var(--paper-2)",
        sand: "var(--sand)",
        "sand-deep": "var(--sand-deep)",
        sage: "var(--sage)",
        ink: "var(--ink)",
        "ink-soft": "var(--ink-soft)",
        canopy: "var(--canopy)",
        fern: "var(--fern)",
        moss: "var(--moss)",
        mist: "var(--mist)",
        "night-0": "var(--night-0)",
        "night-1": "var(--night-1)",
        moon: "var(--moon)",
        eyeshine: "var(--eyeshine)",
        alert: "var(--alert)",
      },
      fontFamily: {
        display: ['"Poppins"', '"Montserrat"', "system-ui", "sans-serif"],
        script: ['"Kristi"', "cursive"],
        sans: ['"Montserrat"', '"Poppins"', "system-ui", "sans-serif"],
        mono: ['"IBM Plex Mono"', "ui-monospace", "monospace"],
      },
      transitionTimingFunction: {
        expo: "cubic-bezier(0.16, 1, 0.3, 1)",
      },
    },
  },
  plugins: [],
} satisfies Config;
