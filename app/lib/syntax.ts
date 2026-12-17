"use client";

import type { ColumnData } from "../syntax/data";
import type { LanguageInfoData } from "../components/LanguageInfoColumn/LanguageInfoColumn";

export interface SyntaxSummary {
  id: string;
  name: string;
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
