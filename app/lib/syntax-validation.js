export function isBrandInfo(value) {
  if (value === null || value === undefined) return true;
  if (typeof value !== "object" || Array.isArray(value)) return false;
  const svg = (item) =>
    item == null ||
    (typeof item === "string" && item.trimStart().startsWith("<svg"));
  const color = value.color;
  const typography = value.typography;
  return (
    svg(value.logo) &&
    (color == null ||
      (typeof color === "object" &&
        !Array.isArray(color) &&
        ["primary", "secondary", "text"].every(
          (key) =>
            color[key] == null ||
            (typeof color[key] === "string" &&
              /^#(?:[0-9a-f]{3}|[0-9a-f]{6})$/i.test(color[key])),
        ))) &&
    (typography == null ||
      (typeof typography === "object" &&
        !Array.isArray(typography) &&
        (typography.description == null ||
          typeof typography.description === "string") &&
        (typography.source == null || typeof typography.source === "string") &&
        (typography.fontFamily == null ||
          typeof typography.fontFamily === "string") &&
        (typography.fontWeight == null ||
          Number.isFinite(typography.fontWeight)) &&
        (typography.letterSpacing == null ||
          typeof typography.letterSpacing === "string") &&
        (typography.fontStyle == null ||
          ["normal", "italic"].includes(typography.fontStyle))))
  );
}

export function escapeRegex(value) {
  return value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

export const LANGUAGE_INFO_STRING_FIELDS = [
  "name",
  "tagline",
  "description",
  "category",
  "createdBy",
  "latestVersion",
  "license",
  "website",
  "githubStars",
  "weeklyDownloads",
  "history",
  "popularityRank",
  "ecosystem",
];

export const LANGUAGE_INFO_ARRAY_FIELDS = ["usedBy", "keyFeatures", "useCases"];

export function isLanguageInfo(value) {
  if (!value || typeof value !== "object" || Array.isArray(value)) return false;

  const validStrings = LANGUAGE_INFO_STRING_FIELDS.every(
    (field) => value[field] === undefined || typeof value[field] === "string",
  );
  const validName = typeof value.name === "string";

  const year = value.yearCreated;
  const validYear =
    year === undefined ||
    year === null ||
    (Number.isInteger(year) && year >= 0 && year <= 9999);

  const validArrays = LANGUAGE_INFO_ARRAY_FIELDS.every(
    (field) =>
      value[field] === undefined ||
      (Array.isArray(value[field]) &&
        value[field].every((item) => typeof item === "string")),
  );

  return validName && validStrings && validYear && validArrays;
}

export function sanitizeColumnsForStorage(columns) {
  if (!Array.isArray(columns)) return [];

  const validOrigins = new Set(["ai", "human", "mixed"]);
  const normalizeOrigin = (value) => {
    if (typeof value !== "string") return "";
    const trimmed = value.trim().toLowerCase();
    return validOrigins.has(trimmed) ? trimmed : "";
  };

  return columns.map((rawCol, index) => {
    const col = rawCol && typeof rawCol === "object" ? rawCol : {};
    const rawBlocks = Array.isArray(col.blocks) ? col.blocks : [];
    const colOrigin = normalizeOrigin(col.origin);

    return {
      id: typeof col.id === "string" && col.id.trim() ? col.id.trim() : "",
      number:
        typeof col.number === "number" && Number.isFinite(col.number)
          ? col.number
          : index + 1,
      title: typeof col.title === "string" ? col.title : "",
      ...(colOrigin ? { origin: colOrigin } : {}),
      blocks: rawBlocks.map((rawBlock) => {
        const block = rawBlock && typeof rawBlock === "object" ? rawBlock : {};
        const rawExpl =
          block.explanation && typeof block.explanation === "object"
            ? block.explanation
            : {};
        const blockOrigin = normalizeOrigin(block.origin);
        const explOrigin = normalizeOrigin(rawExpl.origin);

        const memoryUsage =
          typeof rawExpl.memoryUsage === "number" &&
          Number.isFinite(rawExpl.memoryUsage) &&
          rawExpl.memoryUsage >= 0
            ? rawExpl.memoryUsage
            : null;

        const difficulty =
          rawExpl.difficulty === "beginner" ||
          rawExpl.difficulty === "intermediate" ||
          rawExpl.difficulty === "advanced"
            ? rawExpl.difficulty
            : "";

        return {
          id:
            typeof block.id === "string" && block.id.trim()
              ? block.id.trim()
              : "",
          title: typeof block.title === "string" ? block.title : "",
          code: typeof block.code === "string" ? block.code : "",
          language: typeof block.language === "string" ? block.language : "",
          ...(block.unique === true ? { unique: true } : {}),
          ...(blockOrigin ? { origin: blockOrigin } : {}),
          explanation: {
            blockTitle:
              typeof rawExpl.blockTitle === "string"
                ? rawExpl.blockTitle
                : typeof block.title === "string"
                  ? block.title
                  : "",
            what: typeof rawExpl.what === "string" ? rawExpl.what : "",
            how: typeof rawExpl.how === "string" ? rawExpl.how : "",
            example: typeof rawExpl.example === "string" ? rawExpl.example : "",
            tip: typeof rawExpl.tip === "string" ? rawExpl.tip : "",
            version: typeof rawExpl.version === "string" ? rawExpl.version : "",
            ...(explOrigin ? { origin: explOrigin } : {}),
            ...(difficulty ? { difficulty } : {}),
            ...(memoryUsage !== null ? { memoryUsage } : {}),
          },
        };
      }),
    };
  });
}
