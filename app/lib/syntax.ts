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

export function brandTitleStyle(typography?: BrandTypography | null): CSSProperties | undefined {
  if (!typography?.fontFamily?.trim()) return undefined;
  const family = typography.fontFamily.trim();
  const fallback = (brandFontFallbacks as Record<string, string>)[family.toLowerCase()];
  const fontFamily = [JSON.stringify(family), ...(fallback ? [JSON.stringify(fallback)] : []), "var(--font-display)"].join(", ");
  return {
    fontFamily,
    ...(typography.fontWeight !== undefined ? { fontWeight: typography.fontWeight } : {}),
    ...(typography.letterSpacing ? { letterSpacing: typography.letterSpacing } : {}),
    ...(typography.fontStyle ? { fontStyle: typography.fontStyle } : {}),
  };
}

export function brandImageSource(svg?: string | null): string | undefined {
  return svg?.trimStart().startsWith("<svg")
    ? `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`
    : undefined;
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
