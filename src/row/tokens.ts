export const spacing = {
  xs: 4,
  sm: 8,
  md: 12,
  lg: 16,
  xl: 24,
} as const;

export const row = {
  minHeight: 52,
  px: 14,
  py: 10,
  gap: 12,
  /** Dense item list (POLISH §8 minimal) — ≥44pt touch target; tighter vertical padding than list. */
  minimal: {
    minHeight: 44,
    py: 6,
  },
} as const;

export const iconSize = {
  row: 20,
  chevron: 14,
  empty: 42,
  inline: 14,
} as const;

export const card = {
  radius: 10,
  bentoRadius: 16,
  bentoMinHeight: 140,
  /** Showcase home hero (full-width cover photo card). */
  heroRadius: 24,
  heroHeight: 260,
} as const;
