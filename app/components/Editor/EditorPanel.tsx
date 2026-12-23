"use client";

import React, { useState, useCallback, useMemo, useEffect } from "react";
import { Reorder, motion, useDragControls, useReducedMotion } from "framer-motion";
import styles from "./EditorPanel.module.css";
import type { LanguageInfoData } from "../LanguageInfoColumn/LanguageInfoColumn";
import type { BrandInfo, BrandTypography } from "../../lib/syntax";
import {
  ORIGIN_OPTIONS,
  normalizeOrigin,
  type OriginTag,
} from "../../lib/origin";

interface ExplanationData {
  blockTitle: string;
  what: string;
  how: string;
  example: string;
  tip: string;
  version: string;
  difficulty: "beginner" | "intermediate" | "advanced" | "";
  memoryUsage: number | null;
  origin: OriginTag;
}

interface Block {
  id: string;
  title: string;
  code: string;
  language: string;
  unique: boolean;
  origin: OriginTag;
  explanation: ExplanationData;
}

interface Column {
  id: string;
  number: number;
  title: string;
  origin: OriginTag;
  blocks: Block[];
}

interface EditorLevelInfo {
  name: string;
  minPoints: number;
  nextPoints: number | null;
  progress: number;
}

interface AdminStats {
  columnsAdded?: number;
  boxesAdded?: number;
  fieldsFilled?: number;
  charsAdded?: number;
  deletions?: number;
  typoUpdates?: number;
  shortWordUpdates?: number;
}

interface AdminProfile {
  id: string;
  name: string;
  permission: "ULTIMATE" | "EDITOR";
  meritPoints: number;
  level: EditorLevelInfo;
  stats: AdminStats;
}

interface MeritDelta {
  points: number;
  columnsAdded: number;
  boxesAdded: number;
  fieldsFilled: number;
  charsAdded: number;
  deletions: number;
  typoUpdates: number;
  shortWordUpdates: number;
}

function formatMeritFeedback(baseMessage: string, merit?: MeritDelta | null): string {
  if (!merit) return baseMessage;

  const parts: string[] = [];
  if (merit.columnsAdded > 0) parts.push(`${merit.columnsAdded} col`);
  if (merit.boxesAdded > 0) parts.push(`${merit.boxesAdded} box`);
  if (merit.fieldsFilled > 0) parts.push(`${merit.fieldsFilled} field${merit.fieldsFilled === 1 ? "" : "s"}`);
  if (merit.charsAdded > 0) parts.push(`${merit.charsAdded} chars`);
  if (merit.deletions > 0) parts.push(`${merit.deletions} del`);

  const sign = merit.points > 0 ? "+" : "";
  const detail = parts.length ? ` (${parts.join(", ")})` : "";
  return `${baseMessage} ${sign}${merit.points} merit pts${detail}`;
}

interface SyntaxDocument {
  id?: string;
  name: string;
  columns: Column[];
  languageInfo: LanguageInfoData;
  brandInfo?: BrandInfo | null;
}

const emptyLanguageInfo = (name: string): LanguageInfoData => ({
  name,
  tagline: "",
  description: "",
  category: "",
  createdBy: "",
  yearCreated: null,
  latestVersion: "",
  license: "",
  website: "",
  githubStars: "",
  weeklyDownloads: "",
  usedBy: [],
  keyFeatures: [],
  history: "",
  useCases: [],
  popularityRank: "",
  ecosystem: "",
});

let nextId = 1;
const uid = (prefix = "id") =>
  typeof crypto !== "undefined" && typeof crypto.randomUUID === "function"
    ? `${prefix}-${crypto.randomUUID()}`
    : `${prefix}-${nextId++}-${Date.now()}`;

const emptyExplanation = (blockTitle: string): ExplanationData => ({
  blockTitle,
  what: "",
  how: "",
  example: "",
  tip: "",
  version: "",
  difficulty: "",
  memoryUsage: null,
  origin: "",
});

const emptyBlock = (): Block => {
  const id = uid("blk");
  return {
    id,
    title: "",
    code: "",
    language: "",
    unique: false,
    origin: "",
    explanation: emptyExplanation(""),
  };
};

const emptyColumn = (number: number): Column => ({
  id: uid("col"),
  number,
  title: "",
  origin: "",
  blocks: [emptyBlock()],
});

type Screen =
  | "actions"
  | "create-name"
  | "update-name"
  | "delete-name"
  | "delete-confirm"
  | "delete-success"
  | "editor";

type PendingDelete =
  | { kind: "column"; colId: string; label: string }
  | { kind: "block"; colId: string; blockId: string; label: string };

interface SyntaxListItem {
  id: string;
  name: string;
}

function normalizeSyntaxDocument(value: Record<string, unknown>): SyntaxDocument {
  const name = typeof value.name === "string" ? value.name : "Untitled";
  const rawInfo =
    value.languageInfo &&
    typeof value.languageInfo === "object" &&
    !Array.isArray(value.languageInfo)
      ? (value.languageInfo as Partial<LanguageInfoData>)
      : {};
  const languageInfo = {
    ...emptyLanguageInfo(name),
    ...rawInfo,
    name,
    usedBy: Array.isArray(rawInfo.usedBy) ? rawInfo.usedBy : [],
    keyFeatures: Array.isArray(rawInfo.keyFeatures) ? rawInfo.keyFeatures : [],
    useCases: Array.isArray(rawInfo.useCases) ? rawInfo.useCases : [],
  } as LanguageInfoData;
  const rawColumns = Array.isArray(value.columns) ? value.columns : [];
  const columns = rawColumns.map((rawColumn, index): Column => {
    const column = rawColumn as Record<string, unknown>;
    const title = typeof column.title === "string" ? column.title : "";
    const rawBlocks = Array.isArray(column.blocks) ? column.blocks : [];
    const blocks = rawBlocks.map((rawBlock): Block => {
      const block = rawBlock as Record<string, unknown>;
      const blockTitle = typeof block.title === "string" ? block.title : "";
      const rawExplanation =
        block.explanation &&
        typeof block.explanation === "object" &&
        !Array.isArray(block.explanation)
          ? (block.explanation as Partial<ExplanationData>)
          : {};
      const difficulty = rawExplanation.difficulty;

      const blockId =
        typeof block.id === "string" && block.id.trim()
          ? block.id.trim()
          : uid("blk");

      return {
        id: blockId,
        title: blockTitle,
        code: typeof block.code === "string" ? block.code : "",
        language: typeof block.language === "string" ? block.language : "",
        unique: block.unique === true,
        origin: normalizeOrigin(block.origin),
        explanation: {
          ...emptyExplanation(blockTitle),
          ...rawExplanation,
          blockTitle,
          origin: normalizeOrigin(rawExplanation.origin),
          difficulty:
            difficulty === "beginner" ||
            difficulty === "intermediate" ||
            difficulty === "advanced"
              ? difficulty
              : "",
          memoryUsage:
            typeof rawExplanation.memoryUsage === "number" &&
            Number.isFinite(rawExplanation.memoryUsage)
              ? rawExplanation.memoryUsage
              : null,
        } as ExplanationData,
      };
    });

    const columnId =
      typeof column.id === "string" && column.id.trim()
        ? column.id.trim()
        : uid("col");

    return {
      id: columnId,
      number:
        typeof column.number === "number" && Number.isFinite(column.number)
          ? column.number
          : index + 1,
      title,
      origin: normalizeOrigin(column.origin),
      blocks: blocks.length ? blocks : [emptyBlock()],
    };
  });

  return {
    id: typeof value.id === "string" ? value.id : undefined,
    name,
    languageInfo,
    brandInfo: (value.brandInfo as BrandInfo | null | undefined) ?? null,
    columns: columns.length ? columns : [emptyColumn(1)],
  };
}

async function readResponseData(response: Response) {
  return response.json().catch(() => ({}));
}

async function findSyntaxByName(name: string): Promise<SyntaxListItem> {
  const response = await fetch("/api/syntax");
  const data = await readResponseData(response);

  if (!response.ok) {
    throw new Error(data.error || "Could not load syntax documents.");
  }

  if (!Array.isArray(data)) {
    throw new Error("The syntax list response was invalid.");
  }

  const syntax = data.find(
    (item: SyntaxListItem) =>
      typeof item.name === "string" &&
      item.name.trim().toLowerCase() === name.trim().toLowerCase(),
  );

  if (!syntax?.id) {
    throw new Error(`No syntax document named "${name}" was found.`);
  }

  return syntax;
}

function OriginPicker({
  value,
  onChange,
  surface = "dark",
  label = "Tag",
}: {
  value: OriginTag;
  onChange: (next: OriginTag) => void;
  surface?: "dark" | "light";
  label?: string;
}) {
  return (
    <div
      className={`${styles.originPicker} ${
        surface === "light" ? styles.originPickerLight : styles.originPickerDark
      }`}
      role="group"
      aria-label={label}
    >
      {ORIGIN_OPTIONS.map((option) => {
        const active = value === option.value;
        return (
          <button
            key={option.value}
            type="button"
            className={`${styles.originChip} ${
              active ? styles.originChipActive : ""
            }`}
            aria-pressed={active}
            onClick={() => onChange(active ? "" : option.value)}
            title={active ? `Clear "${option.label}" tag` : option.label}
          >
            <i className={option.icon} aria-hidden="true" />
            <span>{option.label}</span>
          </button>
        );
      })}
    </div>
  );
}

function ColumnReorderItem({
  column,
  active,
  canRemove,
  onSelect,
  onRemove,
}: {
  column: Column;
  active: boolean;
  canRemove: boolean;
  onSelect: () => void;
  onRemove: () => void;
}) {
  const dragControls = useDragControls();

  return (
    <Reorder.Item
      as="div"
      value={column.id}
      dragListener={false}
      dragControls={dragControls}
      className={`${styles.colTab} ${active ? styles.colTabActive : ""}`}
      onClick={onSelect}
      role="button"
      tabIndex={0}
      style={{ position: "relative" }}
      onKeyDown={(event) => event.key === "Enter" && onSelect()}
    >
      <button
        type="button"
        className={styles.dragHandle}
        onPointerDown={(event) => dragControls.start(event)}
        onClick={(event) => event.stopPropagation()}
        aria-label={`Reorder column ${column.number}`}
        title="Drag to reorder"
      >
        <i className="ri-draggable" />
      </button>
      <span className={styles.colNum}>{column.number}</span>
      <span className={styles.colName}>{column.title || "Untitled"}</span>
      <span className={styles.colCount}>{column.blocks.length}</span>
      {canRemove && (
        <button
          type="button"
          className={styles.colRemove}
          onClick={(event) => {
            event.stopPropagation();
            onRemove();
          }}
          title="Remove column"
        >
          <i className="ri-close-line" />
        </button>
      )}
    </Reorder.Item>
  );
}

function BlockEditor({
  block,
  index,
  onChange,
  onRemove,
}: {
  block: Block;
  index: number;
  onChange: (updated: Block) => void;
  onRemove: () => void;
}) {
  const [expanded, setExpanded] = useState(true);
  const dragControls = useDragControls();
  const shouldReduceMotion = useReducedMotion();

  const set = useCallback(
    <K extends keyof Block>(key: K, value: Block[K]) => {
      onChange({ ...block, [key]: value });
    },
    [block, onChange],
  );

  const setExpl = useCallback(
    <K extends keyof ExplanationData>(key: K, value: ExplanationData[K]) => {
      onChange({
        ...block,
        explanation: { ...block.explanation, [key]: value },
      });
    },
    [block, onChange],
  );

  const handleTitleChange = useCallback(
    (v: string) => {
      onChange({
        ...block,
        title: v,
        explanation: { ...block.explanation, blockTitle: v },
      });
    },
    [block, onChange],
  );

  const incomplete =
    !block.title.trim() ||
    !block.code.trim() ||
    !block.explanation.what.trim() ||
    !block.explanation.how.trim();

  return (
    <Reorder.Item
      as="div"
      value={block.id}
      dragListener={false}
      dragControls={dragControls}
      layout="position"
      className={`${styles.blockEditor} ${incomplete ? styles.incomplete : ""}`}
      style={{ position: "relative" }}
    >
      <div className={styles.blockHeader}>
        <button
          type="button"
          className={styles.dragHandle}
          onPointerDown={(event) => dragControls.start(event)}
          aria-label={`Reorder block ${index + 1}`}
          title="Drag to reorder"
        >
          <i className="ri-draggable" />
        </button>
        <button
          type="button"
          className={`${styles.expandBtn} ${expanded ? styles.expandBtnOpen : ""}`}
          onClick={() => setExpanded((e) => !e)}
          aria-label={expanded ? "Collapse" : "Expand"}
          aria-expanded={expanded}
        >
          <i className="ri-arrow-down-s-line" />
        </button>

        <span className={styles.blockIndex}>#{index + 1}</span>

        <input
          className={styles.inlineTitle}
          placeholder="Block title…"
          value={block.title}
          onChange={(e) => handleTitleChange(e.target.value)}
        />

        <div className={styles.blockActions}>
          <button
            type="button"
            className={`${styles.iconBtn} ${styles.removeBtn}`}
            onClick={onRemove}
            title="Remove block"
          >
            <i className="ri-delete-bin-line" />
          </button>
        </div>
      </div>

      <motion.div
        initial={false}
        animate={{ height: expanded ? "auto" : 0 }}
        transition={
          shouldReduceMotion
            ? { duration: 0 }
            : { duration: 0.36, ease: [0.4, 0, 0.2, 1] }
        }
        style={{ overflow: "hidden" }}
        aria-hidden={!expanded}
        inert={!expanded ? true : undefined}
      >
        <div className={styles.blockBody}>
          <div className={styles.codeRow}>
            <div className={styles.fieldGroup} style={{ flex: 1 }}>
              <label className={styles.label}>Code snippet</label>
              <textarea
                className={styles.codeArea}
                rows={4}
                placeholder="const x = 42;"
                value={block.code}
                onChange={(e) => set("code", e.target.value)}
                spellCheck={false}
              />
            </div>

            <div className={styles.fieldGroup} style={{ width: 140 }}>
              <label className={styles.label}>Language</label>
              <input
                className={styles.input}
                placeholder="e.g. js"
                value={block.language}
                onChange={(e) => set("language", e.target.value)}
              />

              <label className={styles.checkLabel}>
                <input
                  type="checkbox"
                  checked={block.unique}
                  onChange={(e) => set("unique", e.target.checked)}
                />
                Unique
              </label>
            </div>
          </div>

          <div className={styles.blockOriginRow}>
            <span className={styles.label}>Authorship</span>
            <OriginPicker
              value={block.origin}
              onChange={(next) => set("origin", next)}
              surface="light"
              label="Block authorship"
            />
          </div>

          <div className={styles.explSection}>
            <div className={styles.explHeader}>
              <div className={styles.explTitle}>
                <i className="ri-book-open-line" />
                Explanation
              </div>
              <OriginPicker
                value={block.explanation.origin}
                onChange={(next) => setExpl("origin", next)}
                surface="dark"
                label="Explanation authorship"
              />
            </div>

            <div className={styles.fieldGroup}>
              <label className={styles.label}>What it is</label>
              <textarea
                className={styles.textarea}
                rows={2}
                value={block.explanation.what}
                onChange={(e) => setExpl("what", e.target.value)}
                placeholder="A variable is a named container for a value…"
              />
            </div>

            <div className={styles.fieldGroup}>
              <label className={styles.label}>How it works</label>
              <textarea
                className={styles.textarea}
                rows={2}
                value={block.explanation.how}
                onChange={(e) => setExpl("how", e.target.value)}
                placeholder="`let` creates a block-scoped variable…"
              />
            </div>

            <div className={styles.fieldGroup}>
              <label className={styles.label}>Example code</label>
              <textarea
                className={styles.codeArea}
                rows={4}
                value={block.explanation.example}
                onChange={(e) => setExpl("example", e.target.value)}
                placeholder="let count = 0;\ncount += 1;"
                spellCheck={false}
              />
            </div>

            <div className={styles.fieldGroup}>
              <label className={styles.label}>Tip</label>
              <textarea
                className={styles.textarea}
                rows={2}
                value={block.explanation.tip}
                onChange={(e) => setExpl("tip", e.target.value)}
                placeholder="Prefer const by default…"
              />
            </div>

            <div className={styles.metaRow}>
              <div className={styles.fieldGroup}>
                <label className={styles.label}>Version</label>
                <input
                  className={styles.input}
                  value={block.explanation.version}
                  onChange={(e) => setExpl("version", e.target.value)}
                  placeholder="ES6"
                />
              </div>

              <div className={styles.fieldGroup}>
                <label className={styles.label}>Difficulty</label>
                <select
                  className={styles.select}
                  value={block.explanation.difficulty}
                  onChange={(e) =>
                    setExpl(
                      "difficulty",
                      e.target.value as ExplanationData["difficulty"],
                    )
                  }
                >
                  <option value="">Select difficulty…</option>
                  <option value="beginner">Beginner</option>
                  <option value="intermediate">Intermediate</option>
                  <option value="advanced">Advanced</option>
                </select>
              </div>

              <div className={styles.fieldGroup}>
                <label className={styles.label}>Memory (bytes)</label>
                <input
                  className={styles.input}
                  type="number"
                  min={0}
                  placeholder="e.g. 8"
                  value={block.explanation.memoryUsage ?? ""}
                  onChange={(e) =>
                    setExpl(
                      "memoryUsage",
                      e.target.value === "" ? null : Number(e.target.value),
                    )
                  }
                />
              </div>
            </div>
          </div>
        </div>
      </motion.div>
    </Reorder.Item>
  );
}

function ActionsScreen({
  admin,
  leaderboard,
  onSelect,
  onLogout,
}: {
  admin: AdminProfile | null;
  leaderboard: AdminProfile[];
  onSelect: (action: "create" | "update" | "delete") => void;
  onLogout: () => void;
}) {
  const isUltimate = admin?.permission === "ULTIMATE";
  const level = admin?.level;
  const stats = admin?.stats || {};

  return (
    <div className={styles.actionsScreen}>
      <div className={styles.actionsHeader}>
        <i className="ri-code-s-slash-line" style={{ fontSize: 36 }} />
        <h1 className={styles.actionsTitle}>Syntaxly Editor</h1>
        <p className={styles.actionsSubtitle}>
          Manage your syntax documents
        </p>
        {admin && (
          <div className={styles.profileBar}>
            <span className={styles.profileName}>{admin.name}</span>
            <span
              className={`${styles.roleBadge} ${
                isUltimate ? styles.roleUltimate : styles.roleEditor
              }`}
            >
              {isUltimate ? "Supreme" : admin.permission}
            </span>
            <span className={styles.levelBadge}>
              <i className="ri-award-line" />
              {level?.name ?? "Beginner"} · {admin.meritPoints.toLocaleString()} pts
            </span>
          </div>
        )}
        <button
          type="button"
          className={`${styles.btn} ${styles.btnGhost}`}
          onClick={onLogout}
        >
          <i className="ri-logout-box-r-line" />
          Sign out
        </button>
      </div>

      <div className={styles.actionsGrid}>
        {isUltimate && (
          <button
            type="button"
            className={styles.actionCard}
            onClick={() => onSelect("create")}
          >
            <div className={styles.actionIcon}>
              <i className="ri-add-circle-line" />
            </div>
            <div className={styles.actionLabel}>Create</div>
            <div className={styles.actionDesc}>
              New language or framework syntax
            </div>
          </button>
        )}

        <button
          type="button"
          className={styles.actionCard}
          onClick={() => onSelect("update")}
        >
          <div className={styles.actionIcon}>
            <i className="ri-edit-line" />
          </div>
          <div className={styles.actionLabel}>Update</div>
          <div className={styles.actionDesc}>
            {isUltimate
              ? "Edit an existing syntax document"
              : "Edit docs, columns & boxes"}
          </div>
        </button>

        {isUltimate && (
          <button
            type="button"
            className={styles.actionCard}
            onClick={() => onSelect("delete")}
          >
            <div className={styles.actionIcon}>
              <i className="ri-delete-bin-line" />
            </div>
            <div className={styles.actionLabel}>Delete</div>
            <div className={styles.actionDesc}>
              Remove a syntax document
            </div>
          </button>
        )}
      </div>

      {admin && (
        <section className={styles.meritPanel} aria-label="Editor merit overview">
          <div className={styles.meritSummaryCard}>
            <div className={styles.meritSummaryHead}>
              <div>
                <div className={styles.meritEyebrow}>YOUR MERIT</div>
                <div className={styles.meritPointsBig}>
                  {admin.meritPoints.toLocaleString()} <span>pts</span>
                </div>
              </div>
              <div className={styles.meritLevelPill}>{level?.name ?? "Beginner"}</div>
            </div>

            {level && level.nextPoints !== null && (
              <div className={styles.meritProgressWrap}>
                <div className={styles.meritProgressTrack}>
                  <div
                    className={styles.meritProgressFill}
                    style={{ width: `${level.progress}%` }}
                  />
                </div>
                <div className={styles.meritProgressMeta}>
                  <span>{level.progress}% to next rank</span>
                  <span>{level.nextPoints.toLocaleString()} pts</span>
                </div>
              </div>
            )}

            <div className={styles.meritStatsGrid}>
              <div className={styles.meritStat}>
                <strong>{stats.columnsAdded ?? 0}</strong>
                <span>Columns</span>
              </div>
              <div className={styles.meritStat}>
                <strong>{stats.boxesAdded ?? 0}</strong>
                <span>Boxes</span>
              </div>
              <div className={styles.meritStat}>
                <strong>{stats.fieldsFilled ?? 0}</strong>
                <span>Fields</span>
              </div>
              <div className={styles.meritStat}>
                <strong>{stats.charsAdded ?? 0}</strong>
                <span>Chars</span>
              </div>
              <div className={styles.meritStat}>
                <strong>{stats.deletions ?? 0}</strong>
                <span>Deletions</span>
              </div>
            </div>
          </div>

          {leaderboard.length > 0 && (
            <div className={styles.meritLeaderboardCard}>
              <div className={styles.meritEyebrow}>EDITOR LEADERBOARD</div>
              <div className={styles.leaderboardList}>
                {leaderboard.map((entry, idx) => (
                  <div
                    key={entry.id}
                    className={`${styles.leaderboardRow} ${
                      entry.id === admin.id ? styles.leaderboardRowSelf : ""
                    }`}
                  >
                    <span className={styles.leaderboardRank}>#{idx + 1}</span>
                    <span className={styles.leaderboardName}>{entry.name}</span>
                    <span className={styles.leaderboardLevel}>
                      {entry.level?.name ?? "Beginner"}
                    </span>
                    <span className={styles.leaderboardPoints}>
                      {entry.meritPoints.toLocaleString()} pts
                    </span>
                  </div>
                ))}
              </div>
            </div>
          )}
        </section>
      )}
    </div>
  );
}

function AdminLoginScreen({
  error,
  loading,
  onSubmit,
}: {
  error: string | null;
  loading: boolean;
  onSubmit: (name: string, password: string) => void;
}) {
  const [name, setName] = useState("");
  const [password, setPassword] = useState("");

  const handleSubmit = (event: React.FormEvent) => {
    event.preventDefault();
    if (!loading && name.trim() && password) {
      onSubmit(name.trim().toUpperCase(), password);
    }
  };

  return (
    <div className={styles.nameScreen}>
      <form className={styles.nameForm} onSubmit={handleSubmit}>
        <div className={styles.nameIcon}>
          <i className="ri-shield-keyhole-line" />
        </div>
        <h1 className={styles.nameHeading}>Admin login</h1>
        <p className={styles.nameHint}>Sign in to edit syntax documents</p>

        <div className={styles.loginField}>
          <label className={styles.loginLabel} htmlFor="admin-name">
            Name
          </label>
          <input
            id="admin-name"
            className={styles.nameInput}
            value={name}
            onChange={(event) => setName(event.target.value.toUpperCase())}
            placeholder="Enter name"
            autoComplete="username"
            autoCapitalize="characters"
            autoFocus
            required
          />
        </div>

        <div className={styles.loginField}>
          <label className={styles.loginLabel} htmlFor="admin-password">
            Password
          </label>
          <input
            id="admin-password"
            className={`${styles.nameInput} ${styles.passwordInput}`}
            type="password"
            value={password}
            onChange={(event) => setPassword(event.target.value)}
            placeholder="Enter password"
            autoComplete="current-password"
            required
          />
        </div>

        {error && <p className={styles.formError} role="alert">{error}</p>}

        <button
          type="submit"
          className={`${styles.btn} ${styles.btnPrimary} ${styles.nameSubmit}`}
          disabled={!name.trim() || !password || loading}
        >
          <i className={loading ? "ri-loader-4-line" : "ri-lock-unlock-line"} />
          {loading ? "Signing in…" : "Unlock editor"}
        </button>
      </form>
    </div>
  );
}

function CreateNameScreen({
  error,
  loading,
  onBack,
  onContinue,
}: {
  error: string | null;
  loading: boolean;
  onBack: () => void;
  onContinue: (name: string) => void;
}) {
  const [name, setName] = useState("");

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = name.trim();
    if (trimmed && !loading) onContinue(trimmed);
  };

  return (
    <div className={styles.nameScreen}>
      <button
        type="button"
        className={styles.backBtn}
        onClick={onBack}
        disabled={loading}
      >
        <i className="ri-arrow-left-line" />
        Back
      </button>

      <form className={styles.nameForm} onSubmit={handleSubmit}>
        <div className={styles.nameIcon}>
          <i className="ri-terminal-box-line" />
        </div>
        <h2 className={styles.nameHeading}>
          What language or framework?
        </h2>
        <p className={styles.nameHint}>
          e.g. React, Python, Rust, Go, TypeScript…
        </p>

        <input
          className={styles.nameInput}
          value={name}
          onChange={(e) => setName(e.target.value)}
          placeholder="Enter name…"
          autoFocus
          aria-label="Language or framework name"
          aria-invalid={Boolean(error)}
          aria-describedby={error ? "create-name-error" : undefined}
        />

        {error && (
          <p id="create-name-error" className={styles.formError} role="alert">
            {error}
          </p>
        )}

        <button
          type="submit"
          className={`${styles.btn} ${styles.btnPrimary} ${styles.nameSubmit}`}
          disabled={!name.trim() || loading}
        >
          <i className={loading ? "ri-loader-4-line" : "ri-arrow-right-line"} />
          {loading ? "Checking…" : "Start Building"}
        </button>
      </form>
    </div>
  );
}

function LookupNameScreen({
  action,
  error,
  loading,
  onBack,
  onSubmit,
}: {
  action: "update" | "delete";
  error: string | null;
  loading: boolean;
  onBack: () => void;
  onSubmit: (name: string) => void;
}) {
  const [name, setName] = useState("");
  const isUpdate = action === "update";

  const handleSubmit = (event: React.FormEvent) => {
    event.preventDefault();
    const trimmed = name.trim();
    if (trimmed && !loading) onSubmit(trimmed);
  };

  return (
    <div className={styles.nameScreen}>
      <button
        type="button"
        className={styles.backBtn}
        onClick={onBack}
        disabled={loading}
      >
        <i className="ri-arrow-left-line" />
        Back
      </button>

      <form className={styles.nameForm} onSubmit={handleSubmit}>
        <div className={styles.nameIcon}>
          <i className={isUpdate ? "ri-edit-box-line" : "ri-delete-bin-line"} />
        </div>
        <h2 className={styles.nameHeading}>
          {isUpdate ? "What should we update?" : "What should we delete?"}
        </h2>
        <p className={styles.nameHint}>
          Enter the language or framework name
        </p>

        <input
          className={styles.nameInput}
          value={name}
          onChange={(event) => setName(event.target.value)}
          placeholder="Enter name…"
          autoFocus
          aria-label="Language or framework name"
          aria-invalid={Boolean(error)}
          aria-describedby={error ? "lookup-name-error" : undefined}
        />

        {error && (
          <p id="lookup-name-error" className={styles.formError} role="alert">
            {error}
          </p>
        )}

        <button
          type="submit"
          className={`${styles.btn} ${styles.btnPrimary} ${styles.nameSubmit}`}
          disabled={!name.trim() || loading}
        >
          <i className={loading ? "ri-loader-4-line" : "ri-search-line"} />
          {loading ? "Looking up…" : "Find document"}
        </button>
      </form>
    </div>
  );
}

function DeleteConfirmScreen({
  name,
  error,
  saving,
  onBack,
  onCancel,
  onConfirm,
}: {
  name: string;
  error: string | null;
  saving: boolean;
  onBack: () => void;
  onCancel: () => void;
  onConfirm: () => void;
}) {
  return (
    <div className={styles.nameScreen}>
      <button
        type="button"
        className={styles.backBtn}
        onClick={onBack}
        disabled={saving}
      >
        <i className="ri-arrow-left-line" />
        Back
      </button>

      <div className={styles.nameForm}>
        <div className={styles.nameIcon}>
          <i className="ri-error-warning-line" />
        </div>
        <h2 className={styles.nameHeading}>Confirm deletion</h2>
        <p className={styles.confirmCopy}>
          Delete <strong>{name}</strong>? This will permanently remove its
          syntax document.
        </p>
        {error && (
          <p className={styles.formError} role="alert">
            {error}
          </p>
        )}
        <div className={styles.confirmActions}>
          <button
            type="button"
            className={`${styles.btn} ${styles.btnGhost}`}
            onClick={onCancel}
            disabled={saving}
          >
            Cancel
          </button>
          <button
            type="button"
            className={`${styles.btn} ${styles.btnDanger}`}
            onClick={onConfirm}
            disabled={saving}
          >
            <i className={saving ? "ri-loader-4-line" : "ri-delete-bin-line"} />
            {saving ? "Deleting…" : "Delete document"}
          </button>
        </div>
      </div>
    </div>
  );
}

function DeleteSuccessScreen({
  message,
  onDone,
}: {
  message: string;
  onDone: () => void;
}) {
  return (
    <div className={styles.nameScreen}>
      <div className={styles.nameForm}>
        <div className={`${styles.nameIcon} ${styles.successIcon}`}>
          <i className="ri-checkbox-circle-line" />
        </div>
        <h2 className={styles.nameHeading}>Document deleted</h2>
        <p className={styles.confirmCopy}>{message}</p>
        <button
          type="button"
          className={`${styles.btn} ${styles.btnPrimary} ${styles.nameSubmit}`}
          onClick={onDone}
        >
          Back to actions
        </button>
      </div>
    </div>
  );
}

export default function EditorPanel() {
  const [screen, setScreen] = useState<Screen>("actions");
  const [sessionChecking, setSessionChecking] = useState(true);
  const [isAuthenticated, setIsAuthenticated] = useState(false);
  const [adminProfile, setAdminProfile] = useState<AdminProfile | null>(null);
  const [leaderboard, setLeaderboard] = useState<AdminProfile[]>([]);
  const [loginLoading, setLoginLoading] = useState(false);
  const [loginError, setLoginError] = useState<string | null>(null);
  const [doc, setDoc] = useState<SyntaxDocument | null>(null);
  const [activeCol, setActiveCol] = useState<string>("");
  const [jsonPreview, setJsonPreview] = useState(false);
  const [languageInfoOpen, setLanguageInfoOpen] = useState(false);
  const [brandInfoOpen, setBrandInfoOpen] = useState(false);
  const [pendingDelete, setPendingDelete] = useState<PendingDelete | null>(null);
  const [saving, setSaving] = useState(false);
  const [lookupLoading, setLookupLoading] = useState(false);
  const [lookupError, setLookupError] = useState<string | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<SyntaxListItem | null>(null);
  const [deleteSaving, setDeleteSaving] = useState(false);
  const [deleteError, setDeleteError] = useState<string | null>(null);
  const [deleteSuccessMessage, setDeleteSuccessMessage] = useState("");
  const [saveStatus, setSaveStatus] = useState<{
    type: "success" | "error";
    message: string;
  } | null>(null);
  const [saved, setSaved] = useState("");

  const loadLeaderboard = useCallback(async () => {
    try {
      const res = await fetch("/api/merit", { cache: "no-store" });
      if (!res.ok) return;
      const data = await readResponseData(res);
      if (Array.isArray(data.leaderboard)) {
        setLeaderboard(data.leaderboard as AdminProfile[]);
      }
    } catch {
      // Non-critical panel data
    }
  }, []);

  useEffect(() => {
    let cancelled = false;
    fetch("/api/admin/login", { cache: "no-store" })
      .then(async (res) => {
        if (!res.ok) return null;
        return (await readResponseData(res)) as AdminProfile;
      })
      .then((profile) => {
        if (cancelled) return;
        if (profile?.id) {
          setIsAuthenticated(true);
          setAdminProfile(profile);
          void loadLeaderboard();
        }
      })
      .catch(() => undefined)
      .finally(() => {
        if (!cancelled) setSessionChecking(false);
      });

    return () => {
      cancelled = true;
    };
  }, [loadLeaderboard]);

  const handleAdminLogin = useCallback(
    async (name: string, password: string) => {
      setLoginLoading(true);
      setLoginError(null);

      try {
        const response = await fetch("/api/admin/login", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ name, password }),
        });
        const data = await readResponseData(response);

        if (!response.ok) {
          throw new Error(data.error || "Could not sign in.");
        }

        setAdminProfile(data as AdminProfile);
        setIsAuthenticated(true);
        setScreen("actions");
        void loadLeaderboard();
      } catch (error) {
        setLoginError(
          error instanceof Error ? error.message : "Could not sign in.",
        );
      } finally {
        setLoginLoading(false);
      }
    },
    [loadLeaderboard],
  );

  const handleAdminLogout = useCallback(async () => {
    await fetch("/api/admin/login", { method: "DELETE" }).catch(() => undefined);
    setIsAuthenticated(false);
    setAdminProfile(null);
    setLeaderboard([]);
    setScreen("actions");
    setDoc(null);
    setSaved("");
    setLoginError(null);
  }, []);

  const columns = doc?.columns ?? [];
  const snapshot = useMemo(
    () =>
      doc
        ? JSON.stringify({
            name: doc.name,
            languageInfo: doc.languageInfo,
            brandInfo: doc.brandInfo ?? null,
            columns: doc.columns.map((c) => ({
              number: c.number,
              title: c.title,
              origin: c.origin,
              blocks: c.blocks.map(
                ({ title, code, language, unique, origin, explanation }) => ({
                  title,
                  code,
                  language,
                  unique,
                  origin,
                  explanation,
                }),
              ),
            })),
          })
        : "",
    [doc],
  );

  useEffect(() => {
    if (screen === "editor" && saved === "") setSaved(snapshot);
  }, [screen, snapshot, saved]);

  const dirty = screen === "editor" && saved !== "" && snapshot !== saved;

  const missing = columns.reduce(
    (n, c) =>
      n +
      c.blocks.filter(
        (b) =>
          !b.title.trim() ||
          !b.code.trim() ||
          !b.explanation.what.trim() ||
          !b.explanation.how.trim(),
      ).length,
    0,
  );

  const handleActionSelect = useCallback(
    (action: "create" | "update" | "delete") => {
      if (
        (action === "create" || action === "delete") &&
        adminProfile?.permission !== "ULTIMATE"
      ) {
        return;
      }
      setLookupError(null);
      setLookupLoading(false);
      if (action === "create") {
        setScreen("create-name");
      } else {
        setDeleteError(null);
        setDeleteTarget(null);
        setScreen(action === "update" ? "update-name" : "delete-name");
      }
    },
    [adminProfile?.permission],
  );

  const handleNameContinue = useCallback(async (name: string) => {
    setLookupLoading(true);
    setLookupError(null);

    try {
      const response = await fetch("/api/syntax");
      const data = await readResponseData(response);

      if (!response.ok) {
        throw new Error(data.error || "Could not check existing syntax documents.");
      }

      if (!Array.isArray(data)) {
        throw new Error("The syntax list response was invalid.");
      }

      const existing = data.find(
        (item: SyntaxListItem) =>
          typeof item.name === "string" &&
          item.name.trim().toLowerCase() === name.trim().toLowerCase(),
      );

      if (existing) {
        setLookupError(`"${existing.name}" already exists.`);
        return;
      }

      const firstCol = emptyColumn(1);
      setSaved("");
      setDoc({
        name,
        columns: [firstCol],
        languageInfo: emptyLanguageInfo(name),
      });
      setActiveCol(firstCol.id);
      setJsonPreview(false);
      setSaveStatus(null);
      setScreen("editor");
    } catch (error) {
      setLookupError(
        error instanceof Error
          ? error.message
          : "Could not check existing syntax documents.",
      );
    } finally {
      setLookupLoading(false);
    }
  }, []);

  const handleBackToActions = useCallback(() => {
    setSaved("");
    setScreen("actions");
    setDoc(null);
    setActiveCol("");
    setJsonPreview(false);
    setSaveStatus(null);
    setLanguageInfoOpen(false);
    setBrandInfoOpen(false);
    setPendingDelete(null);
    setLookupError(null);
    setLookupLoading(false);
    setDeleteTarget(null);
    setDeleteError(null);
    setDeleteSuccessMessage("");
  }, []);

  const handleUpdateLookup = useCallback(async (name: string) => {
    setLookupLoading(true);
    setLookupError(null);

    try {
      const syntax = await findSyntaxByName(name);
      const response = await fetch(`/api/syntax/${encodeURIComponent(syntax.id)}`);
      const data = await readResponseData(response);

      if (!response.ok) {
        throw new Error(data.error || "Could not load that syntax document.");
      }

      const loaded = normalizeSyntaxDocument(data as Record<string, unknown>);
      loaded.id = syntax.id;
      setSaved("");
      setDoc(loaded);
      setActiveCol(loaded.columns[0]?.id ?? "");
      setJsonPreview(false);
      setLanguageInfoOpen(false);
      setBrandInfoOpen(false);
      setSaveStatus(null);
      setScreen("editor");
    } catch (error) {
      setLookupError(
        error instanceof Error ? error.message : "Could not load that document.",
      );
    } finally {
      setLookupLoading(false);
    }
  }, []);

  const handleDeleteLookup = useCallback(async (name: string) => {
    setLookupLoading(true);
    setLookupError(null);

    try {
      const syntax = await findSyntaxByName(name);
      setDeleteTarget(syntax);
      setDeleteError(null);
      setScreen("delete-confirm");
    } catch (error) {
      setLookupError(
        error instanceof Error ? error.message : "Could not find that document.",
      );
    } finally {
      setLookupLoading(false);
    }
  }, []);

  const handleConfirmDelete = useCallback(async () => {
    if (!deleteTarget) return;

    setDeleteSaving(true);
    setDeleteError(null);

    try {
      const response = await fetch(
        `/api/syntax/${encodeURIComponent(deleteTarget.id)}`,
        { method: "DELETE" },
      );
      const data = await readResponseData(response);

      if (response.status === 401) {
        setLoginError("Your session expired. Please sign in again.");
        setIsAuthenticated(false);
      }

      if (!response.ok) {
        throw new Error(data.error || "Could not delete that document.");
      }

      setDeleteSuccessMessage(`"${deleteTarget.name}" was deleted successfully.`);
      setScreen("delete-success");
    } catch (error) {
      setDeleteError(
        error instanceof Error ? error.message : "Could not delete that document.",
      );
    } finally {
      setDeleteSaving(false);
    }
  }, [deleteTarget]);

  const updateLanguageInfo = useCallback(
    (
      key: keyof LanguageInfoData,
      value: string | number | null | string[],
    ) => {
      setDoc((prev) => {
        if (!prev) return prev;
        const languageInfo = {
          ...prev.languageInfo,
          [key]: value,
        } as LanguageInfoData;
        return {
          ...prev,
          ...(key === "name" ? { name: String(value) } : {}),
          languageInfo,
        };
      });
    },
    [],
  );

  const handleSave = useCallback(async () => {
    if (!doc) return;

    const payload = {
      name: doc.name,
      languageInfo: doc.languageInfo,
      brandInfo: doc.brandInfo ?? null,
      columns: doc.columns.map((c) => ({
        id: c.id,
        number: c.number,
        title: c.title,
        ...(c.origin ? { origin: c.origin } : {}),
        blocks: c.blocks.map(
          ({ id, title, code, language, unique, origin, explanation }) => ({
            id,
            title,
            code,
            language,
            ...(unique ? { unique: true } : {}),
            ...(origin ? { origin } : {}),
            explanation,
          }),
        ),
      })),
    };

    setSaving(true);
    setSaveStatus(null);

    try {
      const res = await fetch(
        doc.id ? `/api/syntax/${encodeURIComponent(doc.id)}` : "/api/syntax",
        {
          method: doc.id ? "PUT" : "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(payload),
        },
      );

      const data = await readResponseData(res);

      if (res.status === 401) {
        setLoginError("Your session expired. Please sign in again.");
        setIsAuthenticated(false);
      }

      if (!res.ok) {
        setSaveStatus({
          type: "error",
          message: data.error || (doc.id ? "Update failed" : "Save failed"),
        });
      } else {
        if (!doc.id && typeof data.id === "string") {
          setDoc((d) => d && { ...d, id: data.id });
        }
        if (data.admin) {
          setAdminProfile(data.admin as AdminProfile);
          void loadLeaderboard();
        }
        setSaved(snapshot);
        setSaveStatus({
          type: "success",
          message: formatMeritFeedback(
            data.message || (doc.id ? "Document updated." : "Document saved."),
            data.merit as MeritDelta | undefined,
          ),
        });
      }
    } catch {
      setSaveStatus({
        type: "error",
        message: "Cannot reach API. Is the server running?",
      });
    } finally {
      setSaving(false);
    }
  }, [doc, snapshot, loadLeaderboard]);

  useEffect(() => {
    if (screen !== "editor") return;

    const onKey = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "s") {
        e.preventDefault();
        handleSave();
      }
    };

    window.addEventListener("keydown", onKey);

    return () => window.removeEventListener("keydown", onKey);
  }, [screen, handleSave]);

  useEffect(() => {
    if (!dirty) return;

    const warn = (e: BeforeUnloadEvent) => {
      e.preventDefault();
      e.returnValue = "";
    };

    window.addEventListener("beforeunload", warn);

    return () => window.removeEventListener("beforeunload", warn);
  }, [dirty]);

  const addColumn = useCallback(() => {
    const col = emptyColumn(columns.length + 1);
    setDoc((prev) => prev && { ...prev, columns: [...prev.columns, col] });
    setActiveCol(col.id);
  }, [columns.length]);

  const removeColumn = useCallback(
    (id: string) => {
      if (!doc) return;

      const rest = doc.columns.filter((c) => c.id !== id);
      const next = rest.length
        ? rest.map((c, i) => ({ ...c, number: i + 1 }))
        : [emptyColumn(1)];

      setDoc({ ...doc, columns: next });

      if (activeCol === id || !rest.length) setActiveCol(next[0].id);
    },
    [doc, activeCol],
  );

  const reorderColumns = useCallback((orderedIds: string[]) => {
    setDoc((prev) => {
      if (!prev) return prev;

      const columnsById = new Map(
        prev.columns.map((column) => [column.id, column] as const),
      );
      return {
        ...prev,
        columns: orderedIds.flatMap((id, index) => {
          const column = columnsById.get(id);
          return column ? [{ ...column, number: index + 1 }] : [];
        }),
      };
    });
  }, []);

  const updateColumn = useCallback(
    (id: string, patch: Partial<Omit<Column, "id">>) => {
      setDoc((prev) => {
        if (!prev) return prev;
        return {
          ...prev,
          columns: prev.columns.map((c) =>
            c.id === id ? { ...c, ...patch } : c,
          ),
        };
      });
    },
    [],
  );

  const addBlock = useCallback((colId: string) => {
    setDoc((prev) => {
      if (!prev) return prev;
      return {
        ...prev,
        columns: prev.columns.map((c) =>
          c.id === colId ? { ...c, blocks: [...c.blocks, emptyBlock()] } : c,
        ),
      };
    });
  }, []);

  const removeBlock = useCallback((colId: string, blockId: string) => {
    setDoc((prev) => {
      if (!prev) return prev;
      return {
        ...prev,
        columns: prev.columns.map((c) => {
          if (c.id !== colId) return c;
          const next = c.blocks.filter((b) => b.id !== blockId);
          return { ...c, blocks: next.length ? next : [emptyBlock()] };
        }),
      };
    });
  }, []);

  const updateBlock = useCallback(
    (colId: string, blockId: string, updated: Block) => {
      setDoc((prev) => {
        if (!prev) return prev;
        return {
          ...prev,
          columns: prev.columns.map((c) =>
            c.id === colId
              ? {
                  ...c,
                  blocks: c.blocks.map((b) =>
                    b.id === blockId ? updated : b,
                  ),
                }
              : c,
          ),
        };
      });
    },
    [],
  );

  const reorderBlocks = useCallback((colId: string, orderedIds: string[]) => {
    setDoc((prev) => {
      if (!prev) return prev;

      return {
        ...prev,
        columns: prev.columns.map((column) => {
          if (column.id !== colId) return column;

          const blocksById = new Map(
            column.blocks.map((block) => [block.id, block] as const),
          );
          return {
            ...column,
            blocks: orderedIds.flatMap((id) => {
              const block = blocksById.get(id);
              return block ? [block] : [];
            }),
          };
        }),
      };
    });
  }, []);

  if (sessionChecking) {
    return (
      <div className={styles.panel}>
        <div className={styles.actionsScreen}>
          <p className={styles.actionsSubtitle}>Checking session…</p>
        </div>
      </div>
    );
  }

  if (!isAuthenticated) {
    return (
      <div className={styles.panel}>
        <AdminLoginScreen
          error={loginError}
          loading={loginLoading}
          onSubmit={handleAdminLogin}
        />
      </div>
    );
  }

  if (screen === "actions") {
    return (
      <div className={styles.panel}>
        <ActionsScreen
          admin={adminProfile}
          leaderboard={leaderboard}
          onSelect={handleActionSelect}
          onLogout={handleAdminLogout}
        />
      </div>
    );
  }

  if (screen === "create-name") {
    return (
      <div className={styles.panel}>
        <CreateNameScreen
          error={lookupError}
          loading={lookupLoading}
          onBack={handleBackToActions}
          onContinue={handleNameContinue}
        />
      </div>
    );
  }

  if (screen === "update-name" || screen === "delete-name") {
    return (
      <div className={styles.panel}>
        <LookupNameScreen
          action={screen === "update-name" ? "update" : "delete"}
          error={lookupError}
          loading={lookupLoading}
          onBack={handleBackToActions}
          onSubmit={screen === "update-name" ? handleUpdateLookup : handleDeleteLookup}
        />
      </div>
    );
  }

  if (screen === "delete-confirm" && deleteTarget) {
    return (
      <div className={styles.panel}>
        <DeleteConfirmScreen
          name={deleteTarget.name}
          error={deleteError}
          saving={deleteSaving}
          onBack={() => {
            setDeleteError(null);
            setScreen("delete-name");
          }}
          onCancel={handleBackToActions}
          onConfirm={handleConfirmDelete}
        />
      </div>
    );
  }

  if (screen === "delete-success") {
    return (
      <div className={styles.panel}>
        <DeleteSuccessScreen
          message={deleteSuccessMessage}
          onDone={handleBackToActions}
        />
      </div>
    );
  }

  const activeColumn =
    columns.find((c) => c.id === activeCol) ?? columns[0];

  const updateBrand = (update: (brand: BrandInfo) => BrandInfo) => {
    setDoc((current) => current && {
      ...current,
      brandInfo: update(current.brandInfo ?? { logo: null, color: null, typography: null }),
    });
  };
  const brand = doc!.brandInfo;
  const updateTypography = <K extends keyof BrandTypography>(key: K, value: BrandTypography[K]) => {
    updateBrand((current) => ({
      ...current,
      typography: { ...current.typography, [key]: value },
    }));
  };

  const exportData = {
    name: doc!.name,
    languageInfo: doc!.languageInfo,
    brandInfo: doc!.brandInfo ?? null,
    columns: columns.map((c) => ({
      number: c.number,
      title: c.title,
      ...(c.origin ? { origin: c.origin } : {}),
      blocks: c.blocks.map(
        ({ title, code, language, unique, origin, explanation }) => ({
          title,
          code,
          language,
          ...(unique ? { unique: true } : {}),
          ...(origin ? { origin } : {}),
          explanation,
        }),
      ),
    })),
  };

  return (
    <div className={styles.panel}>
      <header className={styles.topbar}>
        <div className={styles.topbarLeft}>
          <button
            type="button"
            className={styles.topBackBtn}
            onClick={handleBackToActions}
          >
            <i className="ri-arrow-left-line" />
          </button>
          <div className={styles.logo}>
            <span className={styles.logoLabel}>
              {doc!.id ? "Editing" : "Creating"}
            </span>
            <span className={styles.logoName}>{doc!.name}</span>
            {dirty && <span className={styles.dirty} title="Unsaved changes" />}
            {missing > 0 && (
              <span className={styles.missing}>
                {missing} block{missing === 1 ? "" : "s"} need love
              </span>
            )}
          </div>
        </div>

        <div className={styles.topActions}>
          {adminProfile && (
            <div className={styles.topbarMerit} title={`Role: ${adminProfile.permission === "ULTIMATE" ? "Supreme" : adminProfile.permission}`}>
              <i className="ri-award-line" />
              <span>{adminProfile.level?.name ?? "Beginner"}</span>
              <strong>{adminProfile.meritPoints.toLocaleString()} pts</strong>
            </div>
          )}
          <button
            type="button"
            className={`${styles.btn} ${styles.btnGhost}`}
            onClick={() => setBrandInfoOpen(true)}
            aria-expanded={brandInfoOpen}
          >
            <i className="ri-palette-line" />
            Brand info
          </button>
          <button
            type="button"
            className={`${styles.btn} ${styles.btnGhost}`}
            onClick={() => setLanguageInfoOpen(true)}
            aria-expanded={languageInfoOpen}
          >
            <i className="ri-information-line" />
            Language info
          </button>
          <button
            type="button"
            className={`${styles.btn} ${styles.btnGhost}`}
            onClick={() => setJsonPreview((v) => !v)}
          >
            <i className="ri-code-box-line" />
            {jsonPreview ? "Editor" : "Preview JSON"}
          </button>
          <button
            type="button"
            className={`${styles.btn} ${styles.btnPrimary}`}
            onClick={handleSave}
            disabled={saving}
          >
            <i className={saving ? "ri-loader-4-line" : "ri-save-line"} />
            {saving
              ? doc!.id
                ? "Updating…"
                : "Saving…"
              : doc!.id
                ? "Update"
                : "Save"}
          </button>
        </div>
      </header>

      {saveStatus && (
        <div
          className={`${styles.toast} ${
            saveStatus.type === "success" ? styles.toastSuccess : styles.toastError
          }`}
        >
          <i
            className={
              saveStatus.type === "success"
                ? "ri-check-line"
                : "ri-error-warning-line"
            }
          />
          {saveStatus.message}
          <button
            type="button"
            className={styles.toastClose}
            onClick={() => setSaveStatus(null)}
          >
            <i className="ri-close-line" />
          </button>
        </div>
      )}

      {brandInfoOpen && (
        <div className={styles.infoEditorBackdrop}>
          <section className={styles.infoEditorModal} role="dialog" aria-modal="true" aria-labelledby="brand-info-title">
            <header className={styles.infoEditorHeader}>
              <div>
                <h2 id="brand-info-title">Brand info</h2>
                <p>Set the logo, colors and typography for this guide.</p>
              </div>
              <button type="button" className={styles.infoEditorClose} onClick={() => setBrandInfoOpen(false)} aria-label="Close brand info editor">
                <i className="ri-close-line" />
              </button>
            </header>
            <div className={styles.infoEditorGrid}>
              <label className={`${styles.fieldGroup} ${styles.infoWide}`}>
                <span className={styles.label}>Logo SVG</span>
                <textarea className={styles.input} rows={4} value={brand?.logo ?? ""} placeholder="<svg ...>" onChange={(event) => updateBrand((current) => ({ ...current, logo: event.target.value || null }))} />
              </label>
              {(["primary", "secondary", "text"] as const).map((key) => (
                <label key={key} className={styles.fieldGroup}>
                  <span className={styles.label}>{key === "primary" ? "Primary color" : key === "secondary" ? "Secondary color" : "Text color"}</span>
                  <input className={styles.input} value={brand?.color?.[key] ?? ""} placeholder={key === "secondary" ? "Optional hex color" : "Hex color"} onChange={(event) => {
                    const value = event.target.value;
                    updateBrand((current) => ({ ...current, color: { primary: "#00ffd0", text: "#171717", ...current.color, [key]: key === "secondary" && !value ? undefined : value } }));
                  }} />
                </label>
              ))}
              {(["fontFamily", "letterSpacing", "description", "source"] as const).map((key) => (
                <label key={key} className={styles.fieldGroup}>
                  <span className={styles.label}>{{ fontFamily: "Font family", letterSpacing: "Letter spacing", description: "Typography description", source: "Font source" }[key]}</span>
                  <input className={styles.input} value={brand?.typography?.[key] ?? ""} onChange={(event) => updateTypography(key, event.target.value)} />
                </label>
              ))}
              <label className={styles.fieldGroup}>
                <span className={styles.label}>Font weight</span>
                <input className={styles.input} type="number" min={1} max={1000} value={brand?.typography?.fontWeight ?? ""} onChange={(event) => updateTypography("fontWeight", event.target.value === "" ? undefined : Number(event.target.value))} />
              </label>
              <label className={styles.fieldGroup}>
                <span className={styles.label}>Font style</span>
                <select className={styles.input} value={brand?.typography?.fontStyle ?? "normal"} onChange={(event) => updateTypography("fontStyle", event.target.value as "normal" | "italic")}>
                  <option value="normal">Normal</option>
                  <option value="italic">Italic</option>
                </select>
              </label>
            </div>
            <button type="button" className={`${styles.btn} ${styles.btnGhost}`} onClick={() => setDoc((current) => current && { ...current, brandInfo: null })}>Clear brand info</button>
          </section>
        </div>
      )}

      {languageInfoOpen && (
        <div className={styles.infoEditorBackdrop}>
          <section
            className={styles.infoEditorModal}
            role="dialog"
            aria-modal="true"
            aria-labelledby="language-info-title"
          >
            <header className={styles.infoEditorHeader}>
              <div>
                <h2 id="language-info-title">Language info</h2>
                <p>These details appear when a reader clicks the language name.</p>
              </div>
              <button
                type="button"
                className={styles.infoEditorClose}
                onClick={() => setLanguageInfoOpen(false)}
                aria-label="Close language info editor"
              >
                <i className="ri-close-line" />
              </button>
            </header>

            <div className={styles.infoEditorGrid}>
              <label className={`${styles.fieldGroup} ${styles.infoWide}`}>
                <span className={styles.label}>Name</span>
                <input
                  className={styles.input}
                  value={doc!.languageInfo.name}
                  onChange={(event) => updateLanguageInfo("name", event.target.value)}
                />
              </label>
              <label className={styles.fieldGroup}>
                <span className={styles.label}>Tagline</span>
                <input
                  className={styles.input}
                  value={doc!.languageInfo.tagline}
                  onChange={(event) => updateLanguageInfo("tagline", event.target.value)}
                />
              </label>
              <label className={styles.fieldGroup}>
                <span className={styles.label}>Category</span>
                <input
                  className={styles.input}
                  value={doc!.languageInfo.category}
                  onChange={(event) => updateLanguageInfo("category", event.target.value)}
                />
              </label>
              <label className={`${styles.fieldGroup} ${styles.infoWide}`}>
                <span className={styles.label}>Description</span>
                <textarea
                  className={styles.textarea}
                  rows={3}
                  value={doc!.languageInfo.description}
                  onChange={(event) => updateLanguageInfo("description", event.target.value)}
                />
              </label>
              <label className={styles.fieldGroup}>
                <span className={styles.label}>Created by</span>
                <input
                  className={styles.input}
                  value={doc!.languageInfo.createdBy}
                  onChange={(event) => updateLanguageInfo("createdBy", event.target.value)}
                />
              </label>
              <label className={styles.fieldGroup}>
                <span className={styles.label}>Year created</span>
                <input
                  className={styles.input}
                  type="number"
                  min="0"
                  max="9999"
                  value={doc!.languageInfo.yearCreated ?? ""}
                  onChange={(event) =>
                    updateLanguageInfo(
                      "yearCreated",
                      event.target.value === "" ? null : Number(event.target.value),
                    )
                  }
                />
              </label>
              <label className={styles.fieldGroup}>
                <span className={styles.label}>Latest version</span>
                <input
                  className={styles.input}
                  value={doc!.languageInfo.latestVersion}
                  onChange={(event) => updateLanguageInfo("latestVersion", event.target.value)}
                />
              </label>
              <label className={styles.fieldGroup}>
                <span className={styles.label}>License</span>
                <input
                  className={styles.input}
                  value={doc!.languageInfo.license}
                  onChange={(event) => updateLanguageInfo("license", event.target.value)}
                />
              </label>
              <label className={styles.fieldGroup}>
                <span className={styles.label}>Website</span>
                <input
                  className={styles.input}
                  value={doc!.languageInfo.website}
                  onChange={(event) => updateLanguageInfo("website", event.target.value)}
                />
              </label>
              <label className={styles.fieldGroup}>
                <span className={styles.label}>GitHub stars</span>
                <input
                  className={styles.input}
                  value={doc!.languageInfo.githubStars}
                  onChange={(event) => updateLanguageInfo("githubStars", event.target.value)}
                />
              </label>
              <label className={styles.fieldGroup}>
                <span className={styles.label}>Weekly downloads</span>
                <input
                  className={styles.input}
                  value={doc!.languageInfo.weeklyDownloads}
                  onChange={(event) => updateLanguageInfo("weeklyDownloads", event.target.value)}
                />
              </label>
              <label className={styles.fieldGroup}>
                <span className={styles.label}>Popularity</span>
                <input
                  className={styles.input}
                  value={doc!.languageInfo.popularityRank}
                  onChange={(event) => updateLanguageInfo("popularityRank", event.target.value)}
                />
              </label>
              <label className={`${styles.fieldGroup} ${styles.infoWide}`}>
                <span className={styles.label}>History</span>
                <textarea
                  className={styles.textarea}
                  rows={3}
                  value={doc!.languageInfo.history}
                  onChange={(event) => updateLanguageInfo("history", event.target.value)}
                />
              </label>
              <label className={`${styles.fieldGroup} ${styles.infoWide}`}>
                <span className={styles.label}>Use cases (one per line)</span>
                <textarea
                  className={styles.textarea}
                  rows={3}
                  value={doc!.languageInfo.useCases.join("\n")}
                  onChange={(event) => updateLanguageInfo("useCases", event.target.value.split("\n").map((item) => item.trim()).filter(Boolean))}
                />
              </label>
              <label className={`${styles.fieldGroup} ${styles.infoWide}`}>
                <span className={styles.label}>Key features (one per line)</span>
                <textarea
                  className={styles.textarea}
                  rows={3}
                  value={doc!.languageInfo.keyFeatures.join("\n")}
                  onChange={(event) => updateLanguageInfo("keyFeatures", event.target.value.split("\n").map((item) => item.trim()).filter(Boolean))}
                />
              </label>
              <label className={`${styles.fieldGroup} ${styles.infoWide}`}>
                <span className={styles.label}>Used by (one per line)</span>
                <textarea
                  className={styles.textarea}
                  rows={3}
                  value={doc!.languageInfo.usedBy.join("\n")}
                  onChange={(event) => updateLanguageInfo("usedBy", event.target.value.split("\n").map((item) => item.trim()).filter(Boolean))}
                />
              </label>
              <label className={`${styles.fieldGroup} ${styles.infoWide}`}>
                <span className={styles.label}>Ecosystem</span>
                <textarea
                  className={styles.textarea}
                  rows={3}
                  value={doc!.languageInfo.ecosystem}
                  onChange={(event) => updateLanguageInfo("ecosystem", event.target.value)}
                />
              </label>
            </div>
            <footer className={styles.infoEditorFooter}>
              <span>Save the document to store these details.</span>
              <button
                type="button"
                className={`${styles.btn} ${styles.btnPrimary}`}
                onClick={() => setLanguageInfoOpen(false)}
              >
                Done
              </button>
            </footer>
          </section>
        </div>
      )}

      {pendingDelete && (
        <div
          className={styles.infoEditorBackdrop}
          onClick={() => setPendingDelete(null)}
          onKeyDown={(event) => {
            if (event.key === "Escape") setPendingDelete(null);
          }}
        >
          <section
            className={styles.confirmModal}
            role="dialog"
            aria-modal="true"
            aria-labelledby="confirm-delete-title"
            onClick={(event) => event.stopPropagation()}
          >
            <header className={styles.infoEditorHeader}>
              <div>
                <h2 id="confirm-delete-title">
                  Delete {pendingDelete.kind === "column" ? "column" : "box"}?
                </h2>
                <p>
                  {pendingDelete.kind === "column"
                    ? "This removes the column and all boxes inside it."
                    : "This removes the box and its explanation from this column."}
                </p>
              </div>
              <button
                type="button"
                className={styles.infoEditorClose}
                onClick={() => setPendingDelete(null)}
                aria-label="Close"
              >
                <i className="ri-close-line" />
              </button>
            </header>

            <div className={styles.confirmModalBody}>
              Are you sure you want to delete{" "}
              <strong>{pendingDelete.label}</strong>?
            </div>

            <footer className={styles.confirmModalFooter}>
              <button
                type="button"
                className={`${styles.btn} ${styles.btnGhost}`}
                onClick={() => setPendingDelete(null)}
              >
                Cancel
              </button>
              <button
                type="button"
                className={`${styles.btn} ${styles.btnDanger}`}
                onClick={() => {
                  if (pendingDelete.kind === "column") {
                    removeColumn(pendingDelete.colId);
                  } else {
                    removeBlock(pendingDelete.colId, pendingDelete.blockId);
                  }
                  setPendingDelete(null);
                }}
              >
                <i className="ri-delete-bin-line" />
                Delete
              </button>
            </footer>
          </section>
        </div>
      )}

      <div className={styles.body}>
        <aside className={styles.sidebar}>
          <div className={styles.sideHead}>
            <span>Columns</span>
            <button
              type="button"
              className={styles.addColBtn}
              onClick={addColumn}
              title="Add column"
            >
              <i className="ri-add-line" />
            </button>
          </div>

          <Reorder.Group
            as="div"
            className={styles.colList}
            values={columns.map((column) => column.id)}
            onReorder={reorderColumns}
          >
            {columns.map((column) => (
              <ColumnReorderItem
                key={column.id}
                column={column}
                active={activeCol === column.id}
                canRemove={columns.length > 1}
                onSelect={() => setActiveCol(column.id)}
                onRemove={() =>
                  setPendingDelete({
                    kind: "column",
                    colId: column.id,
                    label: column.title.trim() || `Column #${column.number}`,
                  })
                }
              />
            ))}
          </Reorder.Group>
        </aside>

        <main className={styles.main}>
          {jsonPreview ? (
            <div className={styles.jsonPreview}>
              <pre>{JSON.stringify(exportData, null, 2)}</pre>
            </div>
          ) : (
            <>
              <div className={styles.colHeader}>
                <div className={styles.colHeaderLeft}>
                  <span className={styles.colHeaderNum}>
                    #{activeColumn.number}
                  </span>
                  <input
                    className={styles.colTitleInput}
                    value={activeColumn.title}
                    onChange={(e) =>
                      updateColumn(activeCol, { title: e.target.value })
                    }
                    placeholder="Column title (e.g. Fundamentals)"
                  />
                </div>
                <div className={styles.colHeaderActions}>
                  <div className={styles.colOriginField}>
                    <span className={styles.colOriginLabel}>Authorship</span>
                    <OriginPicker
                      value={activeColumn.origin}
                      onChange={(next) =>
                        updateColumn(activeCol, { origin: next })
                      }
                      surface="dark"
                      label="Column authorship"
                    />
                  </div>
                  <button
                    type="button"
                    className={`${styles.btn} ${styles.btnPrimary}`}
                    onClick={() => addBlock(activeCol)}
                  >
                    <i className="ri-add-line" />
                    Add Block
                  </button>
                </div>
              </div>

              <Reorder.Group
                as="div"
                axis="y"
                className={styles.blockList}
                values={activeColumn.blocks.map((block) => block.id)}
                onReorder={(orderedBlocks) =>
                  reorderBlocks(activeCol, orderedBlocks)
                }
              >
                {activeColumn.blocks.map((block, i) => (
                  <BlockEditor
                    key={block.id}
                    block={block}
                    index={i}
                    onChange={(updated) =>
                      updateBlock(activeCol, block.id, updated)
                    }
                    onRemove={() =>
                      setPendingDelete({
                        kind: "block",
                        colId: activeCol,
                        blockId: block.id,
                        label: block.title.trim() || `Block #${i + 1}`,
                      })
                    }
                  />
                ))}
              </Reorder.Group>
            </>
          )}
        </main>
      </div>
    </div>
  );
}
