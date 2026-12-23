"use client";

import type { ColumnData } from "../syntax/data";
import type { LanguageInfoData } from "../components/LanguageInfoColumn/LanguageInfoColumn";
import type { CSSProperties } from "react";
import brandFontFallbacks from "./brand-font-fallbacks.json";

export interface BrandColors {
  primary: string;
  secondary?: string;
  text: string;
}

export interface BrandTypography {
  fontFamily?: string;
  fontWeight?: number;
  letterSpacing?: string;
  fontStyle?: "normal" | "italic";
  description?: string;
  source?: string;
}

export interface BrandInfo {
  logo: string | null;
  color: BrandColors | null;
  typography: BrandTypography | null;
}

export function brandFontFamily(
  typography?: BrandTypography | null,
): string | undefined {
  if (!typography?.fontFamily?.trim()) return undefined;
  const family = typography.fontFamily.trim();
  const fallback = (brandFontFallbacks as Record<string, string>)[
    family.toLowerCase()
  ];
  return [
    JSON.stringify(family),
    ...(fallback ? [JSON.stringify(fallback)] : []),
    "var(--font-display)",
  ].join(", ");
}

export function brandTitleStyle(
  typography?: BrandTypography | null,
): CSSProperties | undefined {
  const fontFamily = brandFontFamily(typography);
  if (!fontFamily) return undefined;
  return {
    fontFamily,
    ...(typography?.fontWeight !== undefined
      ? { fontWeight: typography.fontWeight }
      : {}),
    ...(typography?.letterSpacing
      ? { letterSpacing: typography.letterSpacing }
      : {}),
    ...(typography?.fontStyle ? { fontStyle: typography.fontStyle } : {}),
  };
}

export function brandImageSource(svg?: string | null): string | undefined {
  return svg?.trimStart().startsWith("<svg")
    ? `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`
    : undefined;
}

function parseHexColor(hex?: string | null): [number, number, number] | null {
  if (typeof hex !== "string") return null;
  const match = /^#([0-9a-f]{3}|[0-9a-f]{6})$/i.exec(hex.trim());
  if (!match) return null;
  const raw = match[1];
  const full =
    raw.length === 3
      ? `${raw[0]}${raw[0]}${raw[1]}${raw[1]}${raw[2]}${raw[2]}`
      : raw;
  return [
    Number.parseInt(full.slice(0, 2), 16),
    Number.parseInt(full.slice(2, 4), 16),
    Number.parseInt(full.slice(4, 6), 16),
  ];
}

function relativeLuminance(rgb: [number, number, number]): number {
  const linear = rgb.map((channel) => {
    const c = channel / 255;
    return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * linear[0] + 0.7152 * linear[1] + 0.0722 * linear[2];
}

function rgbChroma(rgb: [number, number, number]): number {
  return Math.max(...rgb) - Math.min(...rgb);
}

export function contrastInkFor(
  hex?: string | null,
  fallback = "#171717",
): string {
  const rgb = parseHexColor(hex);
  if (!rgb) return fallback;
  const lum = relativeLuminance(rgb);
  const darkContrast = (lum + 0.05) / (0.0074 + 0.05);
  const lightContrast = (1.0 + 0.05) / (lum + 0.05);
  return darkContrast >= lightContrast ? "#171717" : "#fffefb";
}

export function brandDarkSurfaceAccent(color?: BrandColors | null): {
  accent: string;
  accentInk: string;
} | null {
  if (!color?.primary) return null;
  const primaryRgb = parseHexColor(color.primary);
  const secondaryRgb = parseHexColor(color.secondary);

  if (primaryRgb && relativeLuminance(primaryRgb) >= 0.2) {
    return {
      accent: color.primary,
      accentInk: color.text || contrastInkFor(color.primary),
    };
  }

  const primaryNeutral = !primaryRgb || rgbChroma(primaryRgb) < 25;
  const secondaryBright =
    secondaryRgb && relativeLuminance(secondaryRgb) >= 0.2;
  const secondaryChromatic = secondaryRgb && rgbChroma(secondaryRgb) >= 25;

  if (secondaryBright && (secondaryChromatic || primaryNeutral)) {
    return {
      accent: color.secondary!,
      accentInk: contrastInkFor(color.secondary),
    };
  }

  return {
    accent: `color-mix(in srgb, ${color.primary} 62%, #ffffff)`,
    accentInk: "#171717",
  };
}

export interface SyntaxSummary {
  id: string;
  name: string;
  languageInfo?: Partial<LanguageInfoData>;
  brandInfo?: BrandInfo | null;
  createdAt: string;
  updatedAt: string;
}

export interface DocumentContributor {
  adminId: string;
  name: string;
  permission?: "ULTIMATE" | "EDITOR";
  points: number;
  totalMeritPoints?: number;
  level?: {
    name: string;
    minPoints: number;
    nextPoints: number | null;
    progress: number;
  };
  columnsAdded?: number;
  boxesAdded?: number;
  fieldsFilled?: number;
  charsAdded?: number;
}

export interface SyntaxDocument extends SyntaxSummary {
  columns: ColumnData[];
  languageInfo?: LanguageInfoData;
  contributors?: DocumentContributor[];
}

async function getJson<T>(url: string): Promise<T> {
  const response = await fetch(url, { cache: "no-store" });
  const payload: unknown = await response.json().catch(() => null);

  if (!response.ok) {
    const message =
      typeof payload === "object" &&
      payload !== null &&
      "error" in payload &&
      typeof payload.error === "string"
        ? payload.error
        : `Request failed (${response.status})`;
    throw new Error(message);
  }

  return payload as T;
}

export function getSyntaxDocuments(): Promise<SyntaxSummary[]> {
  return getJson<SyntaxSummary[]>("/api/syntax");
}

export function getSyntaxDocumentById(id: string): Promise<SyntaxDocument> {
  const normalizedId = id.trim();
  if (!normalizedId) {
    throw new Error("A syntax document ID is required");
  }

  return getJson<SyntaxDocument>(
    `/api/syntax/${encodeURIComponent(normalizedId)}`,
  );
}
