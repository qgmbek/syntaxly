export type OriginTag = "ai" | "human" | "mixed" | "";

export interface OriginMeta {
  value: Exclude<OriginTag, "">;
  label: string;
  icon: string;
}

export const ORIGIN_OPTIONS: readonly OriginMeta[] = [
  { value: "ai", label: "AI generated", icon: "ri-sparkling-2-line" },
  { value: "human", label: "Written by human", icon: "ri-quill-pen-line" },
  { value: "mixed", label: "Mixed", icon: "ri-quill-pen-ai-line" },
] as const;

const ORIGIN_MAP = new Map<string, OriginMeta>(
  ORIGIN_OPTIONS.map((option) => [option.value, option]),
);

export function normalizeOrigin(value: unknown): OriginTag {
  if (typeof value !== "string") return "";
  const normalized = value.trim().toLowerCase();
  return ORIGIN_MAP.has(normalized)
    ? (normalized as Exclude<OriginTag, "">)
    : "";
}

export function getOriginMeta(value: unknown): OriginMeta | null {
  const normalized = normalizeOrigin(value);
  return normalized ? (ORIGIN_MAP.get(normalized) ?? null) : null;
}
