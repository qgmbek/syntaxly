"use client";

import React, { useState, useCallback } from "react";
import styles from "./EditorPanel.module.css";

/* ───────── types ───────── */

interface ExplanationData {
  blockTitle: string;
  what: string;
  how: string;
  example: string;
  tip: string;
  version: string;
  difficulty: "beginner" | "intermediate" | "advanced";
  memoryUsage: number;
}

interface Block {
  id: string;
  title: string;
  code: string;
  language: string;
  unique: boolean;
  explanation: ExplanationData;
}

interface Column {
  id: string;
  number: number;
  title: string;
  blocks: Block[];
}

/* ───────── helpers ───────── */

let nextId = 1;
const uid = () => `id-${nextId++}-${Date.now()}`;

const emptyExplanation = (blockTitle: string): ExplanationData => ({
  blockTitle,
  what: "",
  how: "",
  example: "",
  tip: "",
  version: "",
  difficulty: "beginner",
  memoryUsage: 0,
});

const emptyBlock = (): Block => {
  const id = uid();
  return {
    id,
    title: "",
    code: "",
    language: "js",
    unique: false,
    explanation: emptyExplanation(""),
  };
};

const emptyColumn = (number: number): Column => ({
  id: uid(),
  number,
  title: "",
  blocks: [emptyBlock()],
});

/* ───────── sub-components ───────── */

function BlockEditor({
  block,
  index,
  onChange,
  onRemove,
  onMoveUp,
  onMoveDown,
  isFirst,
  isLast,
}: {
  block: Block;
  index: number;
  onChange: (updated: Block) => void;
  onRemove: () => void;
  onMoveUp: () => void;
  onMoveDown: () => void;
  isFirst: boolean;
  isLast: boolean;
}) {
  const [expanded, setExpanded] = useState(true);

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

  /* keep explanation.blockTitle in sync with block title */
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

  return (
    <div className={styles.blockEditor}>
      {/* ── block header ── */}
      <div className={styles.blockHeader}>
        <button
          type="button"
          className={styles.expandBtn}
          onClick={() => setExpanded((e) => !e)}
          aria-label={expanded ? "Collapse" : "Expand"}
        >
          <i
            className={
              expanded ? "ri-arrow-down-s-line" : "ri-arrow-right-s-line"
            }
          />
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
            className={styles.iconBtn}
            disabled={isFirst}
            onClick={onMoveUp}
            title="Move up"
          >
            <i className="ri-arrow-up-s-line" />
          </button>
          <button
            type="button"
            className={styles.iconBtn}
            disabled={isLast}
            onClick={onMoveDown}
            title="Move down"
          >
            <i className="ri-arrow-down-s-line" />
          </button>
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

      {/* ── block body ── */}
      {expanded && (
        <div className={styles.blockBody}>
          {/* row: code + language */}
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

            <div className={styles.fieldGroup} style={{ width: 130 }}>
              <label className={styles.label}>Language</label>
              <input
                className={styles.input}
                placeholder="js"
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

          {/* explanation fields */}
          <div className={styles.explSection}>
            <div className={styles.explTitle}>
              <i className="ri-book-open-line" />
              Explanation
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

            {/* meta row */}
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
                  value={block.explanation.memoryUsage}
                  onChange={(e) =>
                    setExpl("memoryUsage", Number(e.target.value))
                  }
                />
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

/* ───────── main panel ───────── */

export default function EditorPanel() {
  const [columns, setColumns] = useState<Column[]>([emptyColumn(1)]);
  const [activeCol, setActiveCol] = useState<string>(columns[0].id);
  const [jsonPreview, setJsonPreview] = useState(false);

  /* ── column ops ── */
  const addColumn = useCallback(() => {
    setColumns((prev) => {
      const col = emptyColumn(prev.length + 1);
      setActiveCol(col.id);
      return [...prev, col];
    });
  }, []);

  const removeColumn = useCallback(
    (id: string) => {
      setColumns((prev) => {
        const next = prev.filter((c) => c.id !== id);
        if (next.length === 0) {
          const fresh = emptyColumn(1);
          setActiveCol(fresh.id);
          return [fresh];
        }
        if (activeCol === id) setActiveCol(next[0].id);
        return next.map((c, i) => ({ ...c, number: i + 1 }));
      });
    },
    [activeCol],
  );

  const updateColumn = useCallback(
    (id: string, patch: Partial<Omit<Column, "id">>) => {
      setColumns((prev) =>
        prev.map((c) => (c.id === id ? { ...c, ...patch } : c)),
      );
    },
    [],
  );

  /* ── block ops (scoped to a column) ── */
  const addBlock = useCallback((colId: string) => {
    setColumns((prev) =>
      prev.map((c) =>
        c.id === colId ? { ...c, blocks: [...c.blocks, emptyBlock()] } : c,
      ),
    );
  }, []);

  const removeBlock = useCallback((colId: string, blockId: string) => {
    setColumns((prev) =>
      prev.map((c) => {
        if (c.id !== colId) return c;
        const next = c.blocks.filter((b) => b.id !== blockId);
        return { ...c, blocks: next.length ? next : [emptyBlock()] };
      }),
    );
  }, []);

  const updateBlock = useCallback(
    (colId: string, blockId: string, updated: Block) => {
      setColumns((prev) =>
        prev.map((c) =>
          c.id === colId
            ? {
                ...c,
                blocks: c.blocks.map((b) => (b.id === blockId ? updated : b)),
              }
            : c,
        ),
      );
    },
    [],
  );

  const moveBlock = useCallback(
    (colId: string, fromIdx: number, toIdx: number) => {
      setColumns((prev) =>
        prev.map((c) => {
          if (c.id !== colId) return c;
          const blocks = [...c.blocks];
          const [moved] = blocks.splice(fromIdx, 1);
          blocks.splice(toIdx, 0, moved);
          return { ...c, blocks };
        }),
      );
    },
    [],
  );

  const activeColumn = columns.find((c) => c.id === activeCol) ?? columns[0];

  /* ── build export JSON (matches data.ts shape) ── */
  const exportData = columns.map((c) => ({
    number: c.number,
    title: c.title,
    blocks: c.blocks.map(({ title, code, language, unique, explanation }) => ({
      title,
      code,
      language,
      ...(unique ? { unique: true } : {}),
      explanation,
    })),
  }));

  return (
    <div className={styles.panel}>
      {/* ══════ top bar ══════ */}
      <header className={styles.topbar}>
        <div className={styles.logo}>
          <i className="ri-code-s-slash-line" style={{ fontSize: 22 }} />
          <span>Syntaxly Editor</span>
        </div>

        <div className={styles.topActions}>
          <button
            type="button"
            className={`${styles.btn} ${styles.btnGhost}`}
            onClick={() => setJsonPreview((v) => !v)}
          >
            <i className="ri-code-box-line" />
            {jsonPreview ? "Editor" : "Preview JSON"}
          </button>
        </div>
      </header>

      <div className={styles.body}>
        {/* ══════ sidebar: column tabs ══════ */}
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

          <div className={styles.colList}>
            {columns.map((col) => (
              <div
                key={col.id}
                className={`${styles.colTab} ${
                  activeCol === col.id ? styles.colTabActive : ""
                }`}
                onClick={() => setActiveCol(col.id)}
                role="button"
                tabIndex={0}
                onKeyDown={(e) =>
                  e.key === "Enter" && setActiveCol(col.id)
                }
              >
                <span className={styles.colNum}>{col.number}</span>
                <span className={styles.colName}>
                  {col.title || "Untitled"}
                </span>
                <span className={styles.colCount}>
                  {col.blocks.length}
                </span>
                {columns.length > 1 && (
                  <button
                    type="button"
                    className={styles.colRemove}
                    onClick={(e) => {
                      e.stopPropagation();
                      removeColumn(col.id);
                    }}
                    title="Remove column"
                  >
                    <i className="ri-close-line" />
                  </button>
                )}
              </div>
            ))}
          </div>
        </aside>

        {/* ══════ main content ══════ */}
        <main className={styles.main}>
          {jsonPreview ? (
            <div className={styles.jsonPreview}>
              <pre>{JSON.stringify(exportData, null, 2)}</pre>
            </div>
          ) : (
            <>
              {/* column title */}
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
                <button
                  type="button"
                  className={`${styles.btn} ${styles.btnPrimary}`}
                  onClick={() => addBlock(activeCol)}
                >
                  <i className="ri-add-line" />
                  Add Block
                </button>
              </div>

              {/* blocks */}
              <div className={styles.blockList}>
                {activeColumn.blocks.map((block, i) => (
                  <BlockEditor
                    key={block.id}
                    block={block}
                    index={i}
                    isFirst={i === 0}
                    isLast={i === activeColumn.blocks.length - 1}
                    onChange={(updated) =>
                      updateBlock(activeCol, block.id, updated)
                    }
                    onRemove={() => removeBlock(activeCol, block.id)}
                    onMoveUp={() => moveBlock(activeCol, i, i - 1)}
                    onMoveDown={() => moveBlock(activeCol, i, i + 1)}
                  />
                ))}
              </div>
            </>
          )}
        </main>
      </div>
    </div>
  );
}
