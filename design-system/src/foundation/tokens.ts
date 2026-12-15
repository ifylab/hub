// AUTO-GENERATED from tokens/tokens.json by tokens/build.mjs. Do not edit by hand.
// SPDX-License-Identifier: Apache-2.0
export const tokens = {
  "color": {
    "light": {
      "bg": "oklch(99% 0.004 196)",
      "surface": "oklch(97% 0.006 196)",
      "surface-2": "oklch(94.5% 0.008 196)",
      "ink": "oklch(25% 0.022 200)",
      "ink-muted": "oklch(45% 0.022 190)",
      "ink-subtle": "oklch(51% 0.022 188)",
      "line": "oklch(90% 0.010 196)",
      "line-strong": "oklch(82% 0.012 196)",
      "accent": "oklch(50.9% 0.0506 195.7)",
      "accent-strong": "oklch(43% 0.060 196)",
      "accent-muted": "oklch(93% 0.022 196)",
      "on-accent": "oklch(99% 0.005 196)",
      "warm": "oklch(88.7% 0.0922 73.6)",
      "warm-strong": "oklch(52% 0.120 66)",
      "warm-surface": "oklch(95.4% 0.0339 80.3)",
      "on-warm": "oklch(25% 0.030 70)",
      "wire-rest": "oklch(56% 0.030 176)",
      "wire-active": "var(--ify-accent-strong)",
      "socket": "var(--ify-accent)",
      "focus": "var(--ify-accent-strong)"
    },
    "dark": {
      "bg": "oklch(22% 0.018 200)",
      "surface": "oklch(26% 0.018 200)",
      "surface-2": "oklch(30% 0.018 200)",
      "ink": "oklch(94% 0.010 196)",
      "ink-muted": "oklch(76% 0.014 190)",
      "ink-subtle": "oklch(64% 0.016 186)",
      "line": "oklch(34% 0.018 200)",
      "line-strong": "oklch(42% 0.018 200)",
      "accent": "oklch(68% 0.080 194)",
      "accent-strong": "oklch(76% 0.090 192)",
      "accent-muted": "oklch(34% 0.040 198)",
      "on-accent": "oklch(20% 0.020 200)",
      "warm": "oklch(86% 0.110 74)",
      "warm-strong": "oklch(86% 0.110 74)",
      "warm-surface": "oklch(32% 0.040 70)",
      "on-warm": "oklch(20% 0.030 70)",
      "wire-rest": "oklch(63% 0.050 194)",
      "wire-active": "var(--ify-accent-strong)",
      "socket": "var(--ify-accent)",
      "focus": "var(--ify-accent-strong)"
    }
  },
  "font": {
    "display": "'Jost Variable', system-ui, sans-serif",
    "text": "'Hanken Grotesk Variable', system-ui, sans-serif",
    "mono": "'Commit Mono', ui-monospace, monospace",
    "label": "'Fragment Mono', ui-monospace, monospace"
  },
  "weight": {
    "thin": "100",
    "light": "300",
    "regular": "400",
    "medium": "500",
    "semibold": "600",
    "bold": "800"
  },
  "text": {
    "xs": "0.75rem",
    "sm": "0.875rem",
    "base": "1rem",
    "lg": "1.125rem",
    "xl": "1.375rem",
    "2xl": "1.75rem"
  },
  "display": {
    "sm": "clamp(1.75rem, 1.2rem + 2.6vw, 2.75rem)",
    "md": "clamp(2.25rem, 1.4rem + 4vw, 4rem)",
    "lg": "clamp(2.75rem, 1.4rem + 6.4vw, 6rem)"
  },
  "leading": {
    "tight": "1.1",
    "snug": "1.25",
    "normal": "1.55",
    "relaxed": "1.7"
  },
  "tracking": {
    "display": "-0.03em",
    "tight": "-0.01em",
    "normal": "0",
    "wide": "0.06em"
  },
  "measure": "68ch",
  "space": {
    "0": "0",
    "1": "0.25rem",
    "2": "0.5rem",
    "3": "0.75rem",
    "4": "1rem",
    "5": "1.5rem",
    "6": "2rem",
    "7": "3rem",
    "8": "4rem",
    "9": "6rem",
    "10": "8rem"
  },
  "radius": {
    "none": "0",
    "sm": "2px",
    "md": "4px",
    "lg": "8px",
    "pill": "999px"
  },
  "wire": {
    "stroke": "1.75px",
    "stroke-active": "2.25px",
    "socket-radius": "4px",
    "socket-stroke": "1.5px",
    "sag-factor": 0.25,
    "exit-strength": 0.5
  },
  "motion": {
    "dur-fast": "120ms",
    "dur": "240ms",
    "dur-slow": "480ms",
    "dur-wire": "1100ms",
    "dur-dissolve": "380ms",
    "dur-enter": "640ms",
    "dur-morph": "760ms",
    "stagger": "90ms",
    "handover-out": "160ms",
    "handover-delay": "140ms",
    "scroll-fade-range": "entry 0% entry 38%",
    "ease-out": "cubic-bezier(0.16, 1, 0.3, 1)",
    "ease-out-soft": "cubic-bezier(0.22, 1, 0.36, 1)",
    "ease-in-out": "cubic-bezier(0.65, 0, 0.35, 1)"
  }
} as const

export type Tokens = typeof tokens

/** Numeric constants the wire engine needs (mirrors the --ify-wire-* CSS vars). */
export const wireDefaults = {
  sagFactor: tokens.wire["sag-factor"],
  exitStrength: tokens.wire["exit-strength"],
} as const
