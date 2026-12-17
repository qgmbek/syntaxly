import { randomUUID } from "node:crypto";

export const EDITOR_LEVELS = [
  { name: "Beginner", minPoints: 0, nextPoints: 1000 },
  { name: "Apprentice", minPoints: 1000, nextPoints: 5000 },
  { name: "Architect", minPoints: 5000, nextPoints: 10000 },
  { name: "Wizard", minPoints: 10000, nextPoints: 100000 },
  { name: "Grandmaster", minPoints: 100000, nextPoints: null },
];

export const MERIT_WEIGHTS = {
  FIELD_FILLED: 10,
  BOX_COMPLETED: 20,
  COLUMN_QUALIFIED: 50,
  DELETION_PENALTY: 30,
};

const BLOCK_TEXT_FIELDS = ["title", "code", "language"];
const EXPLANATION_TEXT_FIELDS = ["what", "how", "example", "tip", "version"];
const LANGUAGE_INFO_STRING_FIELDS = [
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
const LANGUAGE_INFO_ARRAY_FIELDS = ["usedBy", "keyFeatures", "useCases"];

/**
 * Returns the editor's level metadata for a given merit point total.
 */
export function getEditorLevel(points = 0) {
  const safePoints = Math.max(0, Number.isFinite(points) ? Math.floor(points) : 0);
  let current = EDITOR_LEVELS[0];

  for (const tier of EDITOR_LEVELS) {
    if (safePoints >= tier.minPoints) {
      current = tier;
    }
  }

  const progress =
    current.nextPoints === null
      ? 100
      : Math.min(
          100,
          Math.max(
            0,
            Math.round(
              ((safePoints - current.minPoints) /
                (current.nextPoints - current.minPoints)) *
                100,
            ),
          ),
        );

  return {
    name: current.name,
    minPoints: current.minPoints,
    nextPoints: current.nextPoints,
    progress,
  };
}

function trimStr(value) {
  return typeof value === "string" ? value.trim() : "";
}

function stripWhitespace(value) {
  return value.replace(/\s+/g, "");
}

function countWords(value) {
  const trimmed = trimStr(value);
  return trimmed ? trimmed.split(/\s+/).length : 0;
}

/**
 * Maps inserted/changed character count to merit points:
 * 1-5 -> 1, 6-20 -> 2, 21-50 -> 3, 51+ -> 5.
 */
export function scoreCharDelta(charsChanged) {
  if (charsChanged <= 0) return 0;
  if (charsChanged <= 5) return 1;
  if (charsChanged <= 20) return 2;
  if (charsChanged <= 50) return 3;
  return 5;
}

function lcsLength(a, b) {
  const m = a.length;
  const n = b.length;
  if (m === 0 || n === 0) return 0;

  let prev = new Uint32Array(n + 1);
  let curr = new Uint32Array(n + 1);

  for (let i = 1; i <= m; i += 1) {
    const chA = a.charCodeAt(i - 1);
    for (let j = 1; j <= n; j += 1) {
      if (chA === b.charCodeAt(j - 1)) {
        curr[j] = prev[j - 1] + 1;
      } else {
        curr[j] = prev[j] >= curr[j - 1] ? prev[j] : curr[j - 1];
      }
    }
    const tmp = prev;
    prev = curr;
    curr = tmp;
    curr.fill(0);
  }

  return prev[n];
}

function lineLcsChangedChars(oldText, newText) {
  const oldLines = oldText.split("\n");
  const newLines = newText.split("\n");
  const m = oldLines.length;
  const n = newLines.length;
  const dp = Array.from({ length: m + 1 }, () => new Uint32Array(n + 1));

  for (let i = 1; i <= m; i += 1) {
    for (let j = 1; j <= n; j += 1) {
      if (oldLines[i - 1] === newLines[j - 1]) {
        dp[i][j] = dp[i - 1][j - 1] + 1;
      } else {
        dp[i][j] = dp[i - 1][j] >= dp[i][j - 1] ? dp[i - 1][j] : dp[i][j - 1];
      }
    }
  }

  let matchedChars = 0;
  let i = m;
  let j = n;
  while (i > 0 && j > 0) {
    if (oldLines[i - 1] === newLines[j - 1]) {
      matchedChars += stripWhitespace(newLines[j - 1]).length;
      i -= 1;
      j -= 1;
    } else if (dp[i - 1][j] >= dp[i][j - 1]) {
      i -= 1;
    } else {
      j -= 1;
    }
  }

  return Math.max(0, stripWhitespace(newText).length - matchedChars);
}

/**
 * Measures meaningful inserted/changed characters between oldText and newText,
 * ignoring whitespace-only formatting edits and classifying small typo or
 * 1-2 word updates.
 */
export function measureTextChange(oldText, newText) {
  const oldStr = trimStr(oldText);
  const newStr = trimStr(newText);

  if (oldStr === newStr) {
    return { charsChanged: 0, points: 0, kind: "none" };
  }
  if (!newStr) {
    return { charsChanged: 0, points: 0, kind: "cleared" };
  }
  if (stripWhitespace(oldStr) === stripWhitespace(newStr)) {
    return { charsChanged: 0, points: 0, kind: "whitespace" };
  }

  if (!oldStr) {
    const charsChanged = stripWhitespace(newStr).length;
    return {
      charsChanged,
      points: scoreCharDelta(charsChanged),
      kind: charsChanged <= 5 ? "typo" : "filled",
    };
  }

  let start = 0;
  const minLen = Math.min(oldStr.length, newStr.length);
  while (start < minLen && oldStr[start] === newStr[start]) {
    start += 1;
  }

  let oldEnd = oldStr.length - 1;
  let newEnd = newStr.length - 1;
  while (oldEnd >= start && newEnd >= start && oldStr[oldEnd] === newStr[newEnd]) {
    oldEnd -= 1;
    newEnd -= 1;
  }

  const oldMid = stripWhitespace(oldStr.slice(start, oldEnd + 1));
  const newMid = stripWhitespace(newStr.slice(start, newEnd + 1));

  let charsChanged;
  if (!newMid) {
    charsChanged = 0;
  } else if (!oldMid) {
    charsChanged = newMid.length;
  } else if (oldMid.length * newMid.length <= 200_000) {
    charsChanged = Math.max(0, newMid.length - lcsLength(oldMid, newMid));
  } else {
    charsChanged = lineLcsChangedChars(
      oldStr.slice(start, oldEnd + 1),
      newStr.slice(start, newEnd + 1),
    );
  }

  const wordDelta = Math.abs(countWords(newStr) - countWords(oldStr));
  const changedWordsApprox = Math.max(
    wordDelta,
    countWords(newStr.slice(start, newEnd + 1)),
  );

  let kind = "major_update";
  if (charsChanged === 0) {
    kind = "deleted_chars";
  } else if (charsChanged <= 5) {
    kind = "typo";
  } else if (charsChanged <= 20 || changedWordsApprox <= 2) {
    kind = "short_word_update";
  } else if (charsChanged <= 50) {
    kind = "moderate_update";
  }

  return {
    charsChanged,
    points: scoreCharDelta(charsChanged),
    kind,
  };
}

export function isBoxPopulated(block) {
  if (!block || typeof block !== "object") return false;
  const expl = block.explanation && typeof block.explanation === "object"
    ? block.explanation
    : {};

  return Boolean(
    trimStr(block.title) ||
      trimStr(block.code) ||
      trimStr(block.language) ||
      trimStr(expl.what) ||
      trimStr(expl.how) ||
      trimStr(expl.example) ||
      trimStr(expl.tip) ||
      trimStr(expl.version) ||
      trimStr(expl.difficulty) ||
      (typeof expl.memoryUsage === "number" && Number.isFinite(expl.memoryUsage)),
  );
}

/**
 * A box is considered completely filled when title, code, what, and how are present.
 */
export function isBoxComplete(block) {
  if (!block || typeof block !== "object") return false;
  const expl = block.explanation && typeof block.explanation === "object"
    ? block.explanation
    : {};

  return Boolean(
    trimStr(block.title) &&
      trimStr(block.code) &&
      trimStr(expl.what) &&
      trimStr(expl.how),
  );
}

export function isColumnPopulated(column) {
  if (!column || typeof column !== "object") return false;
  const blocks = Array.isArray(column.blocks) ? column.blocks : [];
  return Boolean(trimStr(column.title)) || blocks.some(isBoxPopulated);
}

/**
 * A column qualifies for the 50-pt column bonus when it has a title and
 * at least one populated box inside it.
 */
export function isColumnQualified(column) {
  if (!column || typeof column !== "object") return false;
  const blocks = Array.isArray(column.blocks) ? column.blocks : [];
  return Boolean(trimStr(column.title)) && blocks.some(isBoxPopulated);
}

/**
 * Ensures every column and block in a payload carries a persistent string id.
 */
export function ensureDocumentIds(columns) {
  if (!Array.isArray(columns)) return [];

  return columns.map((col, colIndex) => {
    const colObj = col && typeof col === "object" ? col : {};
    const colId = trimStr(colObj.id) || `col-${randomUUID()}`;
    const rawBlocks = Array.isArray(colObj.blocks) ? colObj.blocks : [];

    const blocks = rawBlocks.map((block) => {
      const blockObj = block && typeof block === "object" ? block : {};
      const blockId = trimStr(blockObj.id) || `blk-${randomUUID()}`;
      return {
        ...blockObj,
        id: blockId,
      };
    });

    return {
      ...colObj,
      id: colId,
      number:
        typeof colObj.number === "number" && Number.isFinite(colObj.number)
          ? colObj.number
          : colIndex + 1,
      blocks,
    };
  });
}

function diffTextField(oldVal, newVal, summary) {
  const oldStr = trimStr(oldVal);
  const newStr = trimStr(newVal);

  if (!oldStr && newStr) {
    summary.fieldsFilled += 1;
    summary.points += MERIT_WEIGHTS.FIELD_FILLED;
  }

  const change = measureTextChange(oldStr, newStr);
  if (change.charsChanged > 0) {
    summary.charsAdded += change.charsChanged;
    summary.points += change.points;
    if (change.kind === "typo") summary.typoUpdates += 1;
    if (change.kind === "short_word_update") summary.shortWordUpdates += 1;
  }
}

function diffDiscreteField(oldVal, newVal, isFilledFn, summary) {
  const wasFilled = isFilledFn(oldVal);
  const isFilled = isFilledFn(newVal);
  if (!wasFilled && isFilled) {
    summary.fieldsFilled += 1;
    summary.points += MERIT_WEIGHTS.FIELD_FILLED;
  }
}

function diffBox(oldBox, newBox, summary) {
  const prev = oldBox || {};
  const next = newBox || {};
  const prevExpl = prev.explanation && typeof prev.explanation === "object" ? prev.explanation : {};
  const nextExpl = next.explanation && typeof next.explanation === "object" ? next.explanation : {};

  for (const field of BLOCK_TEXT_FIELDS) {
    diffTextField(prev[field], next[field], summary);
  }
  for (const field of EXPLANATION_TEXT_FIELDS) {
    diffTextField(prevExpl[field], nextExpl[field], summary);
  }

  diffDiscreteField(
    prevExpl.difficulty,
    nextExpl.difficulty,
    (v) => v === "beginner" || v === "intermediate" || v === "advanced",
    summary,
  );
  diffDiscreteField(
    prevExpl.memoryUsage,
    nextExpl.memoryUsage,
    (v) => typeof v === "number" && Number.isFinite(v) && v >= 0,
    summary,
  );

  if (!isBoxComplete(prev) && isBoxComplete(next)) {
    summary.boxesAdded += 1;
    summary.points += MERIT_WEIGHTS.BOX_COMPLETED;
  }
}

function diffLanguageInfo(oldInfo, newInfo, summary) {
  const prev = oldInfo && typeof oldInfo === "object" ? oldInfo : {};
  const next = newInfo && typeof newInfo === "object" ? newInfo : {};

  for (const field of LANGUAGE_INFO_STRING_FIELDS) {
    diffTextField(prev[field], next[field], summary);
  }

  diffDiscreteField(
    prev.yearCreated,
    next.yearCreated,
    (v) => Number.isInteger(v) && v > 0 && v <= 9999,
    summary,
  );

  for (const field of LANGUAGE_INFO_ARRAY_FIELDS) {
    const prevList = Array.isArray(prev[field]) ? prev[field].map(trimStr).filter(Boolean) : [];
    const nextList = Array.isArray(next[field]) ? next[field].map(trimStr).filter(Boolean) : [];
    const prevSet = new Set(prevList);

    for (const item of nextList) {
      if (!prevSet.has(item)) {
        diffTextField("", item, summary);
      }
    }
  }
}

/**
 * Matches old items to new items by persistent id first, with a title/index
 * fallback for legacy documents created before persistent ids existed.
 */
function matchItems(oldItems, newItems) {
  const oldPool = oldItems.map((item, index) => ({
    item,
    index,
    id: trimStr(item?.id),
    title: trimStr(item?.title).toLowerCase(),
    used: false,
  }));

  const pairs = [];
  const oldById = new Map();
  for (const entry of oldPool) {
    if (entry.id) oldById.set(entry.id, entry);
  }

  const unmatchedNew = [];
  for (let i = 0; i < newItems.length; i += 1) {
    const nextItem = newItems[i];
    const nextId = trimStr(nextItem?.id);
    const matchedById = nextId ? oldById.get(nextId) : null;
    if (matchedById && !matchedById.used) {
      matchedById.used = true;
      pairs.push({ oldItem: matchedById.item, newItem: nextItem });
    } else {
      unmatchedNew.push({ item: nextItem, index: i });
    }
  }

  for (const nextEntry of unmatchedNew) {
    const nextTitle = trimStr(nextEntry.item?.title).toLowerCase();
    // Only fall back when the old item lacked a persistent id (legacy doc).
    let legacyMatch =
      nextTitle
        ? oldPool.find((o) => !o.used && !o.id && o.title === nextTitle)
        : null;

    if (!legacyMatch) {
      legacyMatch = oldPool.find(
        (o) => !o.used && !o.id && o.index === nextEntry.index,
      );
    }

    if (legacyMatch) {
      legacyMatch.used = true;
      pairs.push({ oldItem: legacyMatch.item, newItem: nextEntry.item });
    } else {
      pairs.push({ oldItem: null, newItem: nextEntry.item });
    }
  }

  const deletedOld = oldPool.filter((o) => !o.used).map((o) => o.item);
  return { pairs, deletedOld };
}

/**
 * Calculates merit points earned/deducted for a document save without needing
 * full revision history—purely by diffing oldDoc vs newDoc.
 */
export function calculateMeritDelta(oldDoc, newDoc) {
  const summary = {
    points: 0,
    columnsAdded: 0,
    boxesAdded: 0,
    fieldsFilled: 0,
    charsAdded: 0,
    deletions: 0,
    typoUpdates: 0,
    shortWordUpdates: 0,
  };

  const prev = oldDoc || {};
  const next = newDoc || {};

  diffLanguageInfo(prev.languageInfo, next.languageInfo, summary);

  const oldCols = Array.isArray(prev.columns) ? prev.columns : [];
  const newCols = Array.isArray(next.columns) ? next.columns : [];
  const colMatch = matchItems(oldCols, newCols);

  for (const { oldItem: oldCol, newItem: newCol } of colMatch.pairs) {
    diffTextField(oldCol?.title, newCol?.title, summary);

    const oldBlocks = Array.isArray(oldCol?.blocks) ? oldCol.blocks : [];
    const newBlocks = Array.isArray(newCol?.blocks) ? newCol.blocks : [];
    const blockMatch = matchItems(oldBlocks, newBlocks);

    for (const { oldItem: oldBlock, newItem: newBlock } of blockMatch.pairs) {
      diffBox(oldBlock, newBlock, summary);
    }

    for (const deletedBlock of blockMatch.deletedOld) {
      if (isBoxPopulated(deletedBlock)) {
        summary.deletions += 1;
        summary.points -= MERIT_WEIGHTS.DELETION_PENALTY;
      }
    }

    if (!isColumnQualified(oldCol) && isColumnQualified(newCol)) {
      summary.columnsAdded += 1;
      summary.points += MERIT_WEIGHTS.COLUMN_QUALIFIED;
    }
  }

  for (const deletedCol of colMatch.deletedOld) {
    const deletedBlocks = Array.isArray(deletedCol?.blocks) ? deletedCol.blocks : [];
    const populatedBlockCount = deletedBlocks.filter(isBoxPopulated).length;

    if (populatedBlockCount > 0) {
      summary.deletions += populatedBlockCount;
      summary.points -= populatedBlockCount * MERIT_WEIGHTS.DELETION_PENALTY;
    }

    if (isColumnPopulated(deletedCol)) {
      summary.deletions += 1;
      summary.points -= MERIT_WEIGHTS.DELETION_PENALTY;
    }
  }

  return summary;
}
