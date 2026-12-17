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

export const LANGUAGE_INFO_ARRAY_FIELDS = [
  "usedBy",
  "keyFeatures",
  "useCases",
];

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

  return columns.map((rawCol, index) => {
    const col = rawCol && typeof rawCol === "object" ? rawCol : {};
    const rawBlocks = Array.isArray(col.blocks) ? col.blocks : [];

    return {
      id: typeof col.id === "string" && col.id.trim() ? col.id.trim() : "",
      number:
        typeof col.number === "number" && Number.isFinite(col.number)
          ? col.number
          : index + 1,
      title: typeof col.title === "string" ? col.title : "",
      blocks: rawBlocks.map((rawBlock) => {
        const block = rawBlock && typeof rawBlock === "object" ? rawBlock : {};
        const rawExpl =
          block.explanation && typeof block.explanation === "object"
            ? block.explanation
            : {};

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
            ...(difficulty ? { difficulty } : {}),
            ...(memoryUsage !== null ? { memoryUsage } : {}),
          },
        };
      }),
    };
  });
}
