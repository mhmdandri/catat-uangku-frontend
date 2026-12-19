import type { CSSProperties } from "react";

export const DEFAULT_CATEGORY_COLOR = "#6B7280";

type RGB = { r: number; g: number; b: number };
type HSL = { h: number; s: number; l: number };
export type CategoryColorTheme = "light" | "dark";

const NAMED_HEX_COLORS: Record<string, string> = {
  white: "#FFFFFF",
  black: "#000000",
};

/**
 * Normalizes a hex color string (#RGB, #RRGGBB, #RRGGBBAA, or "white"/"black")
 * into uppercase 6-digit #RRGGBB format. Returns null if not recognized.
 */
export function normalizeHexColor(color?: string | null): string | null {
  if (!color) return null;
  const trimmed = color.trim();
  if (!trimmed) return null;

  const named = NAMED_HEX_COLORS[trimmed.toLowerCase()];
  if (named) return named;

  if (!trimmed.startsWith("#")) return null;
  const hex = trimmed.slice(1);

  if (/^[0-9a-fA-F]{3}$/.test(hex)) {
    const expanded = hex
      .split("")
      .map((c) => c + c)
      .join("");
    return `#${expanded.toUpperCase()}`;
  }

  if (/^[0-9a-fA-F]{6}$/.test(hex)) {
    return `#${hex.toUpperCase()}`;
  }

  if (/^[0-9a-fA-F]{8}$/.test(hex)) {
    return `#${hex.slice(0, 6).toUpperCase()}`;
  }

  return null;
}

function hexToRgb(hex: string): RGB {
  return {
    r: parseInt(hex.slice(1, 3), 16),
    g: parseInt(hex.slice(3, 5), 16),
    b: parseInt(hex.slice(5, 7), 16),
  };
}

function rgbToHex({ r, g, b }: RGB): string {
  const toHex = (value: number) =>
    Math.max(0, Math.min(255, Math.round(value)))
      .toString(16)
      .padStart(2, "0");
  return `#${toHex(r)}${toHex(g)}${toHex(b)}`.toUpperCase();
}

function channelToLinear(channel: number): number {
  const srgb = channel / 255;
  return srgb <= 0.03928
    ? srgb / 12.92
    : Math.pow((srgb + 0.055) / 1.055, 2.4);
}

/** WCAG 2.1 relative luminance in [0, 1]. */
function getRelativeLuminance({ r, g, b }: RGB): number {
  return (
    0.2126 * channelToLinear(r) +
    0.7152 * channelToLinear(g) +
    0.0722 * channelToLinear(b)
  );
}

function rgbToHsl({ r, g, b }: RGB): HSL {
  const rn = r / 255;
  const gn = g / 255;
  const bn = b / 255;
  const max = Math.max(rn, gn, bn);
  const min = Math.min(rn, gn, bn);
  const l = (max + min) / 2;

  if (max === min) {
    return { h: 0, s: 0, l };
  }

  const d = max - min;
  const s = l > 0.5 ? d / (2 - max - min) : d / (max + min);

  let h = 0;
  switch (max) {
    case rn:
      h = (gn - bn) / d + (gn < bn ? 6 : 0);
      break;
    case gn:
      h = (bn - rn) / d + 2;
      break;
    default:
      h = (rn - gn) / d + 4;
      break;
  }

  return { h: h * 60, s, l };
}

function hslToRgb({ h, s, l }: HSL): RGB {
  if (s === 0) {
    const v = Math.round(l * 255);
    return { r: v, g: v, b: v };
  }

  const hueToRgb = (p: number, q: number, t: number) => {
    let tn = t;
    if (tn < 0) tn += 1;
    if (tn > 1) tn -= 1;
    if (tn < 1 / 6) return p + (q - p) * 6 * tn;
    if (tn < 1 / 2) return q;
    if (tn < 2 / 3) return p + (q - p) * (2 / 3 - tn) * 6;
    return p;
  };

  const q = l < 0.5 ? l * (1 + s) : l + s - l * s;
  const p = 2 * l - q;
  const hk = h / 360;

  return {
    r: Math.round(hueToRgb(p, q, hk + 1 / 3) * 255),
    g: Math.round(hueToRgb(p, q, hk) * 255),
    b: Math.round(hueToRgb(p, q, hk - 1 / 3) * 255),
  };
}

/**
 * Returns a high-contrast foreground color (#111827 or #F9FAFB) for icons/text
 * placed directly on top of a solid category color background.
 */
export function getContrastColor(color?: string | null): string | undefined {
  const hex = normalizeHexColor(color);
  if (!hex) return undefined;
  const { r, g, b } = hexToRgb(hex);
  const perceivedLuminance = 0.2126 * r + 0.7152 * g + 0.0722 * b;
  return perceivedLuminance > 160 ? "#111827" : "#F9FAFB";
}

/**
 * Resolves a category color for the given theme.
 * - In light mode, very light colors (e.g. white #FFFFFF) invert lightness so they remain visible on light surfaces.
 * - In dark mode, very dark colors (e.g. black #000000) invert lightness so they remain visible on dark surfaces.
 */
export function resolveCategoryColor(
  color?: string | null,
  theme: CategoryColorTheme = "light"
): string {
  const trimmed = color?.trim();
  if (!trimmed) return DEFAULT_CATEGORY_COLOR;

  const hex = normalizeHexColor(trimmed);
  if (!hex) {
    // Non-hex CSS color (e.g. rgb(...), hsl(...), var(...)) - pass through as-is
    return trimmed;
  }

  const rgb = hexToRgb(hex);
  const luminance = getRelativeLuminance(rgb);

  if (theme === "light" && luminance > 0.65) {
    const hsl = rgbToHsl(rgb);
    const invertedL = Math.min(1 - hsl.l, 0.35);
    return rgbToHex(hslToRgb({ ...hsl, l: invertedL }));
  }

  if (theme === "dark" && luminance < 0.045) {
    const hsl = rgbToHsl(rgb);
    const invertedL = Math.max(1 - hsl.l, 0.72);
    return rgbToHex(hslToRgb({ ...hsl, l: invertedL }));
  }

  return hex;
}

function toSoftBackground(color: string): string {
  const hex = normalizeHexColor(color);
  if (hex) {
    return `${hex}20`;
  }
  return `color-mix(in srgb, ${color} 12%, transparent)`;
}

/**
 * Returns CSS custom properties consumed by the `.category-adaptive` utility
 * in globals.css so light/dark inversion updates instantaneously via CSS without
 * hydration mismatches.
 */
export function getAdaptiveCategoryColorVars(
  color?: string | null
): CSSProperties {
  const light = resolveCategoryColor(color, "light");
  const dark = resolveCategoryColor(color, "dark");
  const lightContrast = getContrastColor(light) ?? "#F9FAFB";
  const darkContrast = getContrastColor(dark) ?? "#111827";

  return {
    "--category-light": light,
    "--category-light-bg": toSoftBackground(light),
    "--category-light-contrast": lightContrast,
    "--category-dark": dark,
    "--category-dark-bg": toSoftBackground(dark),
    "--category-dark-contrast": darkContrast,
  } as CSSProperties;
}
