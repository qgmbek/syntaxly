"use client";

import React, { useState, useCallback } from "react";
import styles from "./EditorPanel.module.css";
import type { LanguageInfoData } from "../LanguageInfoColumn/LanguageInfoColumn";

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

interface SyntaxDocument {
  name: string;
  columns: Column[];
  languageInfo: LanguageInfoData;
}

const emptyLanguageInfo = (name: string): LanguageInfoData => ({
  name,
  tagline: "",
  description: "",
  category: "",
  createdBy: "",
  yearCreated: 0,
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

type Screen = "actions" | "create-name" | "editor";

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

      {expanded && (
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

function ActionsScreen({
  onSelect,
}: {
  onSelect: (action: "create" | "update" | "delete") => void;
}) {
  return (
    <div className={styles.actionsScreen}>
      <div className={styles.actionsHeader}>
        <i className="ri-code-s-slash-line" style={{ fontSize: 36 }} />
        <h1 className={styles.actionsTitle}>Syntaxly Editor</h1>
        <p className={styles.actionsSubtitle}>
          Manage your syntax documents
        </p>
      </div>

      <div className={styles.actionsGrid}>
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

        <button
          type="button"
          className={`${styles.actionCard} ${styles.actionCardDisabled}`}
          disabled
        >
          <div className={styles.actionIcon}>
            <i className="ri-edit-line" />
          </div>
          <div className={styles.actionLabel}>Update</div>
          <div className={styles.actionDesc}>
            Edit an existing syntax document
          </div>
          <span className={styles.actionBadge}>Needs DB</span>
        </button>

        <button
          type="button"
          className={`${styles.actionCard} ${styles.actionCardDisabled}`}
          disabled
        >
          <div className={styles.actionIcon}>
            <i className="ri-delete-bin-line" />
          </div>
          <div className={styles.actionLabel}>Delete</div>
          <div className={styles.actionDesc}>
            Remove a syntax document
          </div>
          <span className={styles.actionBadge}>Needs DB</span>
        </button>
      </div>
    </div>
  );
}

function CreateNameScreen({
  onBack,
  onContinue,
}: {
  onBack: () => void;
  onContinue: (name: string) => void;
}) {
  const [name, setName] = useState("");

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = name.trim();
    if (trimmed) onContinue(trimmed);
  };

  return (
    <div className={styles.nameScreen}>
      <button
        type="button"
        className={styles.backBtn}
        onClick={onBack}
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
        />

        <button
          type="submit"
          className={`${styles.btn} ${styles.btnPrimary} ${styles.nameSubmit}`}
          disabled={!name.trim()}
        >
          <i className="ri-arrow-right-line" />
          Start Building
        </button>
      </form>
    </div>
  );
}

export default function EditorPanel() {
  const [screen, setScreen] = useState<Screen>("actions");
  const [doc, setDoc] = useState<SyntaxDocument | null>(null);
  const [activeCol, setActiveCol] = useState<string>("");
  const [jsonPreview, setJsonPreview] = useState(false);
  const [languageInfoOpen, setLanguageInfoOpen] = useState(false);
  const [saving, setSaving] = useState(false);
  const [saveStatus, setSaveStatus] = useState<{
    type: "success" | "error";
    message: string;
  } | null>(null);

  const handleActionSelect = useCallback(
    (action: "create" | "update" | "delete") => {
      if (action === "create") {
        setScreen("create-name");
      }
    },
    [],
  );

  const handleNameContinue = useCallback((name: string) => {
    const firstCol = emptyColumn(1);
    setDoc({
      name,
      columns: [firstCol],
      languageInfo: emptyLanguageInfo(name),
    });
    setActiveCol(firstCol.id);
    setScreen("editor");
  }, []);

  const handleBackToActions = useCallback(() => {
    setScreen("actions");
    setDoc(null);
    setActiveCol("");
    setJsonPreview(false);
    setSaveStatus(null);
    setLanguageInfoOpen(false);
  }, []);

  const updateLanguageInfo = useCallback(
    (key: keyof LanguageInfoData, value: string | number | string[]) => {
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
      columns: doc.columns.map((c) => ({
        number: c.number,
        title: c.title,
        blocks: c.blocks.map(
          ({ title, code, language, unique, explanation }) => ({
            title,
            code,
            language,
            ...(unique ? { unique: true } : {}),
            explanation,
          }),
        ),
      })),
    };

    setSaving(true);
    setSaveStatus(null);

    try {
      const res = await fetch("/api/syntax", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });

      const data = await res.json();

      if (!res.ok) {
        setSaveStatus({ type: "error", message: data.error || "Save failed" });
      } else {
        setSaveStatus({ type: "success", message: data.message });
      }
    } catch {
      setSaveStatus({
        type: "error",
        message: "Cannot reach API. Is the server running?",
      });
    } finally {
      setSaving(false);
    }
  }, [doc]);

  const columns = doc?.columns ?? [];

  const addColumn = useCallback(() => {
    setDoc((prev) => {
      if (!prev) return prev;
      const col = emptyColumn(prev.columns.length + 1);
      setActiveCol(col.id);
      return { ...prev, columns: [...prev.columns, col] };
    });
  }, []);

  const removeColumn = useCallback(
    (id: string) => {
      setDoc((prev) => {
        if (!prev) return prev;
        const next = prev.columns.filter((c) => c.id !== id);
        if (next.length === 0) {
          const fresh = emptyColumn(1);
          setActiveCol(fresh.id);
          return { ...prev, columns: [fresh] };
        }
        if (activeCol === id) setActiveCol(next[0].id);
        return {
          ...prev,
          columns: next.map((c, i) => ({ ...c, number: i + 1 })),
        };
      });
    },
    [activeCol],
  );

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

  const moveBlock = useCallback(
    (colId: string, fromIdx: number, toIdx: number) => {
      setDoc((prev) => {
        if (!prev) return prev;
        return {
          ...prev,
          columns: prev.columns.map((c) => {
            if (c.id !== colId) return c;
            const blocks = [...c.blocks];
            const [moved] = blocks.splice(fromIdx, 1);
            blocks.splice(toIdx, 0, moved);
            return { ...c, blocks };
          }),
        };
      });
    },
    [],
  );

  if (screen === "actions") {
    return (
      <div className={styles.panel}>
        <ActionsScreen onSelect={handleActionSelect} />
      </div>
    );
  }

  if (screen === "create-name") {
    return (
      <div className={styles.panel}>
        <CreateNameScreen
          onBack={handleBackToActions}
          onContinue={handleNameContinue}
        />
      </div>
    );
  }

  const activeColumn =
    columns.find((c) => c.id === activeCol) ?? columns[0];

  const exportData = {
    name: doc!.name,
    languageInfo: doc!.languageInfo,
    columns: columns.map((c) => ({
      number: c.number,
      title: c.title,
      blocks: c.blocks.map(
        ({ title, code, language, unique, explanation }) => ({
          title,
          code,
          language,
          ...(unique ? { unique: true } : {}),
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
            <span className={styles.logoLabel}>Creating</span>
            <span className={styles.logoName}>{doc!.name}</span>
          </div>
        </div>

        <div className={styles.topActions}>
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
            {saving ? "Saving…" : "Save"}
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
                  value={doc!.languageInfo.yearCreated || ""}
                  onChange={(event) => updateLanguageInfo("yearCreated", Number(event.target.value) || 0)}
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
                <button
                  type="button"
                  className={`${styles.btn} ${styles.btnPrimary}`}
                  onClick={() => addBlock(activeCol)}
                >
                  <i className="ri-add-line" />
                  Add Block
                </button>
              </div>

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
