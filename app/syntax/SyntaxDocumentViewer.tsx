"use client";

import React, {
  useState,
  useMemo,
  useEffect,
  useCallback,
  useRef,
  useSyncExternalStore,
} from "react";

import Link from "next/link";

import Column from "../components/Column/Column";
import ExplanationColumn, {
  ExplanationData,
} from "../components/ExplanationColumn/ExplanationColumn";
import SearchOverlay from "../components/SearchOverlay/SearchOverlay";
import Minimap from "../components/Minimap/Minimap";
import KeyboardShortcutsModal from "../components/KeyboardShortcutsModal/KeyboardShortcutsModal";
import ThemeSwitcher from "../components/ThemeSwitcher/ThemeSwitcher";
import LanguageInfoColumn, {
  type LanguageInfoData,
} from "../components/LanguageInfoColumn/LanguageInfoColumn";

import styles from "./syntax.module.css";
import type { SyntaxDocument } from "../lib/syntax";
import type { ColumnData } from "./data";
import { Arrow } from "../ui/HandDrawn";


interface Selected {
  columnIndex: number;
  blockIndex: number;
  explanation: ExplanationData;
}

interface SidebarTip {
  text: string;
  y: number;
}

function getLanguageInfo(document: SyntaxDocument): LanguageInfoData {
  return document.languageInfo ?? {
    name: document.name,
    tagline: "",
    description: "Metadata has not been added for this language yet.",
    category: "Language or framework",
    createdBy: "—",
    yearCreated: 0,
    latestVersion: "—",
    license: "—",
    website: "—",
    githubStars: "—",
    weeklyDownloads: "—",
    usedBy: [],
    keyFeatures: [],
    history: "—",
    useCases: [],
    popularityRank: "—",
    ecosystem: "—",
  };
}

function useMediaQuery(query: string) {
  const subscribe = useCallback(
    (onChange: () => void) => {
      const mql = window.matchMedia(query);
      mql.addEventListener("change", onChange);
      return () => mql.removeEventListener("change", onChange);
    },
    [query],
  );

  return useSyncExternalStore(
    subscribe,
    () => window.matchMedia(query).matches,
    () => false,
  );
}

export default function SyntaxDocumentViewer({
  document,
}: {
  document: SyntaxDocument;
}) {
  const [selected, setSelected] = useState<Selected | null>(null);
  const [compact, setCompact] = useState(false);
  const [fontSize, setFontSize] = useState(16);
  const [searchOpen, setSearchOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");
  const [uniqueOnly, setUniqueOnly] = useState(false);
  const [shortcutsOpen, setShortcutsOpen] = useState(false);
  const [focusMode, setFocusMode] = useState(false);
  const [sidebarTip, setSidebarTip] = useState<SidebarTip | null>(null);
  const [dockOpen, setDockOpen] = useState(false);
  const [languageInfoOpen, setLanguageInfoOpen] = useState(false);
  const languageInfo = useMemo(() => getLanguageInfo(document), [document]);

  const isMobile = useMediaQuery("(max-width: 1024px)");

  const columnGroupRefs = useRef<(HTMLDivElement | null)[]>([]);
  const mainbarRef = useRef<HTMLDivElement>(null);
  const prevCompactRef = useRef(compact);

  const COLUMNS: ColumnData[] = useMemo(() => {
    if (!uniqueOnly) return document.columns;
    return document.columns.reduce<ColumnData[]>((acc, col) => {
      const filtered = col.blocks.filter((b) => b.unique === true);
      if (filtered.length > 0) acc.push({ ...col, blocks: filtered });
      return acc;
    }, []);
  }, [document.columns, uniqueOnly]);

  useEffect(() => {
    if (isMobile || selected === null) return;
    const group = columnGroupRefs.current[selected.columnIndex];
    if (!group) return;
    group.scrollIntoView({
      behavior: "smooth",
      block: "nearest",
      inline: "nearest",
    });
  }, [selected, isMobile]);

  useEffect(() => {
  const wasCompact = prevCompactRef.current;
  prevCompactRef.current = compact;

  if (!isMobile || compact || selected === null) return;

  const main = mainbarRef.current;
  const group = columnGroupRefs.current[selected.columnIndex];
  const explanation = group?.lastElementChild as HTMLElement | null;
  if (!main || !explanation) return;

  const reduceMotion = window.matchMedia(
    "(prefers-reduced-motion: reduce)",
  ).matches;
  const minTime = 420 + (wasCompact ? 450 + selected.columnIndex * 20 : 0);
  const maxTime = minTime + 1200;

  let raf = 0;
  let start = -1;
  let last = 0;

  const getTarget = () => {
    const m = main.getBoundingClientRect();
    const r = explanation.getBoundingClientRect();
    const left = r.left - m.left + main.scrollLeft;
    const right = left + r.width;
    const view = main.clientWidth;

    let next = main.scrollLeft;
    if (right > next + view) next = right - view;
    if (left < next) next = left;
    return next;
  };

  const tick = (now: number) => {
    if (start < 0) {
      start = now;
      last = now;
    }

    const elapsed = now - start;
    const dt = Math.max(0, Math.min(now - last, 50));
    last = now;

    const target = getTarget();
    const diff = target - main.scrollLeft;
    const settled = Math.abs(diff) < 1.5;

    if (settled) {
      main.scrollLeft = target;
    } else if (reduceMotion) {
      main.scrollLeft = target;
    } else {
      main.scrollLeft += diff * (1 - Math.pow(0.02, dt / 350));
    }

    if (elapsed < maxTime && (elapsed < minTime || !settled)) {
      raf = requestAnimationFrame(tick);
    }
  };

  const cancel = () => cancelAnimationFrame(raf);

  main.addEventListener("touchstart", cancel, { passive: true });
  main.addEventListener("wheel", cancel, { passive: true });
  main.addEventListener("pointerdown", cancel, { passive: true });

  raf = requestAnimationFrame(tick);

  return () => {
    cancelAnimationFrame(raf);
    main.removeEventListener("touchstart", cancel);
    main.removeEventListener("wheel", cancel);
    main.removeEventListener("pointerdown", cancel);
  };
}, [selected, compact, isMobile]);

  useEffect(() => {
    const mediaQuery = window.matchMedia("(max-width: 1024px)");
    const handleMediaChange = (event: MediaQueryListEvent) => {
      if (!event.matches) setDockOpen(false);
    };

    mediaQuery.addEventListener("change", handleMediaChange);
    return () => mediaQuery.removeEventListener("change", handleMediaChange);
  }, []);

  const openSearch = useCallback(() => {
    setSearchQuery("");
    setSearchOpen(true);
  }, []);

  const closeSearch = useCallback(() => {
    setSearchOpen(false);
  }, []);

  const toggleUniqueOnly = useCallback(() => {
    setUniqueOnly((v) => !v);
    setSelected(null);
  }, []);

  const toggleFocusMode = useCallback(() => {
    setFocusMode((prev) => !prev);
    setSelected(null);
  }, []);

  const scrollLeft = useCallback(() => {
    if (mainbarRef.current) {
      mainbarRef.current.scrollTo({
        left: mainbarRef.current.scrollLeft - 500,
        behavior: "smooth",
      });
    }
  }, []);

  const scrollRight = useCallback(() => {
    if (mainbarRef.current) {
      mainbarRef.current.scrollTo({
        left: mainbarRef.current.scrollLeft + 500,
        behavior: "smooth",
      });
    }
  }, []);

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      const isTyping =
        e.target instanceof HTMLInputElement ||
        e.target instanceof HTMLTextAreaElement;

      if (isTyping) {
        if (e.key === "Escape" && searchOpen) {
          e.preventDefault();
          closeSearch();
        }
        return;
      }

      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        openSearch();
        return;
      }

      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "u") {
        e.preventDefault();
        toggleUniqueOnly();
        return;
      }

      if (
        (e.metaKey || e.ctrlKey) &&
        e.shiftKey &&
        e.key.toLowerCase() === "f"
      ) {
        e.preventDefault();
        toggleFocusMode();
        return;
      }

      if (e.key === "+" || e.key === "=") {
        e.preventDefault();
        setFontSize((s) => Math.min(s + 1, 24));
        return;
      }
      if (e.key === "-") {
        e.preventDefault();
        setFontSize((s) => Math.max(s - 1, 10));
        return;
      }

      if (e.key === "Escape") {
        if (shortcutsOpen) {
          setShortcutsOpen(false);
        } else if (searchOpen) {
          closeSearch();
        } else {
          setSelected(null);
        }
        return;
      }

      if (searchOpen || shortcutsOpen) return;

      if (["ArrowUp", "ArrowDown", "ArrowLeft", "ArrowRight"].includes(e.key)) {
        if (COLUMNS.length === 0) return;
        e.preventDefault();

        setSelected((prev) => {
          let colIdx = prev ? prev.columnIndex : 0;
          let blockIdx = prev ? prev.blockIndex : 0;

          if (!prev) {
            return {
              columnIndex: 0,
              blockIndex: 0,
              explanation: COLUMNS[0].blocks[0]?.explanation,
            };
          }

          if (e.key === "ArrowUp") {
            blockIdx = Math.max(0, blockIdx - 1);
          } else if (e.key === "ArrowDown") {
            blockIdx = Math.min(
              COLUMNS[colIdx].blocks.length - 1,
              blockIdx + 1,
            );
          } else if (e.key === "ArrowLeft") {
            colIdx = Math.max(0, colIdx - 1);
            const maxBlocks = COLUMNS[colIdx].blocks.length;
            blockIdx = maxBlocks > 0 ? Math.min(maxBlocks - 1, blockIdx) : 0;
          } else if (e.key === "ArrowRight") {
            colIdx = Math.min(COLUMNS.length - 1, colIdx + 1);
            const maxBlocks = COLUMNS[colIdx].blocks.length;
            blockIdx = maxBlocks > 0 ? Math.min(maxBlocks - 1, blockIdx) : 0;
          }

          return {
            columnIndex: colIdx,
            blockIndex: blockIdx,
            explanation: COLUMNS[colIdx].blocks[blockIdx]?.explanation,
          };
        });
      }
    };

    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [
    searchOpen,
    shortcutsOpen,
    COLUMNS,
    openSearch,
    closeSearch,
    toggleUniqueOnly,
    toggleFocusMode,
  ]);

  function handleSearchSelect(colIndex: number, blockIndex: number) {
    closeSearch();
    if (isMobile) setDockOpen(false);
    if (compact) setCompact(false);
    setSelected({
      columnIndex: colIndex,
      blockIndex,
      explanation: COLUMNS[colIndex].blocks[blockIndex].explanation,
    });
  }

  const handleBlockSelect = useCallback(
    (columnIndex: number, blockIndex: number) => {
      const block = COLUMNS[columnIndex]?.blocks[blockIndex];
      if (!block) return;

      if (compact) {
        setCompact(false);
        setSelected({
          columnIndex,
          blockIndex: 0,
          explanation: block.explanation,
        });
        return;
      }

      setSelected((prev) => {
        if (
          prev?.columnIndex === columnIndex &&
          prev?.blockIndex === blockIndex
        ) {
          return null;
        }
        return {
          columnIndex,
          blockIndex,
          explanation: block.explanation,
        };
      });
    },
    [COLUMNS, compact],
  );

  const handleMinimapSelect = useCallback(
    (colIndex: number, blockIndex: number) => {
      if (isMobile) setDockOpen(false);
      if (compact) setCompact(false);
      const block = COLUMNS[colIndex]?.blocks[blockIndex];
      if (!block) return;

      setSelected((prev) => {
        if (
          prev?.columnIndex === colIndex &&
          prev?.blockIndex === blockIndex
        ) {
          return null;
        }
        return {
          columnIndex: colIndex,
          blockIndex,
          explanation: block.explanation,
        };
      });
    },
    [COLUMNS, compact, isMobile],
  );

  const closeSelection = useCallback(() => setSelected(null), []);
  const closeLanguageInfo = useCallback(() => setLanguageInfoOpen(false), []);

  const showSidebarTip = (
    e: React.MouseEvent<HTMLButtonElement> | React.FocusEvent<HTMLButtonElement>,
    text: string,
  ) => {
    const r = e.currentTarget.getBoundingClientRect();
    setSidebarTip({
      text,
      y: r.top + r.height / 2,
    });
  };

  return (
    <div className={`${styles.container} ${focusMode ? styles.focus : ""}`}>
      {isMobile && dockOpen && !focusMode && (
        <div
          className={styles.dockBackdrop}
          onClick={() => setDockOpen(false)}
          aria-hidden="true"
        />
      )}

      <div className={`${styles.dock} ${dockOpen ? styles.dockOpen : ""}`}>
        {!focusMode && (
          <div className={styles.sidebar}>
            <Link
              href="/syntax"
              className={`${styles.sidebarButton} ${styles.backToLanguages}`}
              title="All languages"
              aria-label="Back to all languages"
            >
              <i className="ri-arrow-left-line" aria-hidden="true" />
            </Link>

            <button
              type="button"
              className={`${styles.name} ${styles.nameClickable} ${languageInfoOpen ? styles.nameActive : ""}`}
              title={`Show information about ${document.name}`}
              aria-label={`Show information about ${document.name}`}
              aria-expanded={languageInfoOpen}
              style={{
                "--name-font-size": `${Math.max(
                  8,
                  Math.min(
                    22,
                    260 / Math.max(Array.from(document.name).length, 1),
                  ),
                )}px`,
              } as React.CSSProperties}
              onClick={() => setLanguageInfoOpen((open) => !open)}
            >
              {document.name}
            </button>

            <div className={styles.fontControls}>
              <button
                className={styles.fontBtn}
                onClick={() => setFontSize((s) => Math.min(s + 1, 24))}
                onMouseEnter={(e) => showSidebarTip(e, "Increase (+)")}
                onMouseLeave={() => setSidebarTip(null)}
                onFocus={(e) => showSidebarTip(e, "Increase (+)")}
                onBlur={() => setSidebarTip(null)}
                aria-label="Increase font size"
              >
                +
              </button>
              <span className={styles.fontValue}>{fontSize}</span>
              <button
                className={styles.fontBtn}
                onClick={() => setFontSize((s) => Math.max(s - 1, 10))}
                onMouseEnter={(e) => showSidebarTip(e, "Decrease (-)")}
                onMouseLeave={() => setSidebarTip(null)}
                onFocus={(e) => showSidebarTip(e, "Decrease (-)")}
                onBlur={() => setSidebarTip(null)}
                aria-label="Decrease font size"
              >
                −
              </button>
            </div>

            <button
              onClick={openSearch}
              className={`${styles.sidebarButton} ${searchOpen ? styles.sidebarButtonCompact : ""}`}
              aria-label="Search blocks"
              onMouseEnter={(e) => showSidebarTip(e, "Search (Ctrl+K)")}
              onMouseLeave={() => setSidebarTip(null)}
              onFocus={(e) => showSidebarTip(e, "Search (Ctrl+K)")}
              onBlur={() => setSidebarTip(null)}
            >
              <i className="ri-search-line" style={{ fontSize: 22, fontWeight: 300 }} aria-hidden="true" />
            </button>

            <button
              onClick={toggleUniqueOnly}
              aria-pressed={uniqueOnly}
              aria-label="Toggle unique blocks only"
              className={`${styles.sidebarButton} ${uniqueOnly ? styles.sidebarButtonCompact : ""}`}
              onMouseEnter={(e) =>
                showSidebarTip(
                  e,
                  uniqueOnly ? "Show All" : "Unique Only (Ctrl+U)",
                )
              }
              onMouseLeave={() => setSidebarTip(null)}
              onFocus={(e) =>
                showSidebarTip(
                  e,
                  uniqueOnly ? "Show All" : "Unique Only (Ctrl+U)",
                )
              }
              onBlur={() => setSidebarTip(null)}
            >
              <i className={uniqueOnly ? "ri-layout-grid-fill" : "ri-layout-grid-line"} style={{ fontSize: 22, fontWeight: uniqueOnly ? "normal" : 300 }} />
            </button>

            <button
              onClick={() => setCompact((c) => !c)}
              aria-label={compact ? "Expand columns" : "Overview"}
              className={`${styles.sidebarButton} ${compact ? styles.sidebarButtonCompact : ""}`}
              onMouseEnter={(e) =>
                showSidebarTip(e, compact ? "Expand" : "Overview")
              }
              onMouseLeave={() => setSidebarTip(null)}
              onFocus={(e) =>
                showSidebarTip(e, compact ? "Expand" : "Overview")
              }
              onBlur={() => setSidebarTip(null)}
            >
              <i className={compact ? "ri-layout-column-fill" : "ri-layout-column-line"} style={{ fontSize: 22, fontWeight: compact ? "normal" : 300 }} />
            </button>

            <button
              onClick={() => setLanguageInfoOpen((open) => !open)}
              className={`${styles.sidebarButton} ${languageInfoOpen ? styles.sidebarButtonCompact : ""}`}
              aria-label="Language info and contributors"
              aria-expanded={languageInfoOpen}
              onMouseEnter={(e) => showSidebarTip(e, "Info & Contributors")}
              onMouseLeave={() => setSidebarTip(null)}
              onFocus={(e) => showSidebarTip(e, "Info & Contributors")}
              onBlur={() => setSidebarTip(null)}
            >
              <i className="ri-award-line" style={{ fontSize: 19, fontWeight: 300 }} aria-hidden="true" />
            </button>

            <button
              onClick={() => setShortcutsOpen(true)}
              className={`${styles.sidebarButton} ${styles.hideOnPhone}`}
              aria-label="View Keyboard Shortcuts"
              onMouseEnter={(e) => showSidebarTip(e, "Shortcuts")}
              onMouseLeave={() => setSidebarTip(null)}
              onFocus={(e) => showSidebarTip(e, "Shortcuts")}
              onBlur={() => setSidebarTip(null)}
            >
              <i className="ri-keyboard-line" style={{ fontSize: 18, fontWeight: 300 }} />
            </button>

            <ThemeSwitcher
              buttonClassName={styles.sidebarButton}
              activeButtonClassName={styles.sidebarButtonCompact}
              onMouseEnter={(e) => showSidebarTip(e, "Theme")}
              onMouseLeave={() => setSidebarTip(null)}
              onFocus={(e) => showSidebarTip(e, "Theme")}
              onBlur={() => setSidebarTip(null)}
            />

            <button
              type="button"
              className={styles.dockToggle}
              onClick={() => setDockOpen((v) => !v)}
              aria-expanded={dockOpen}
              aria-label={dockOpen ? "Collapse toolbar" : "Expand toolbar"}
            >
              <i className="ri-arrow-down-s-line" style={{ fontSize: 22, fontWeight: "bold" }} aria-hidden="true" />
            </button>
          </div>
        )}

        {isMobile && dockOpen && !focusMode && (
          <div className={styles.dockMinimap}>
            <Minimap
              columns={COLUMNS}
              selectedColumnIndex={selected?.columnIndex ?? null}
              selectedBlockIndex={selected?.blockIndex ?? null}
              onSelect={handleMinimapSelect}
            />
          </div>
        )}
      </div>

      {sidebarTip && !isMobile && (
        <div
          className={styles.sidebarTip}
          style={{ top: sidebarTip.y }}
          role="presentation"
        >
          {sidebarTip.text}
        </div>
      )}

      <div className={styles.mainbar} ref={mainbarRef}>
        {COLUMNS.map((col, colIndex) => (
          <div
            key={col.number}
            className={styles.columnGroup}
            ref={(el) => {
              columnGroupRefs.current[colIndex] = el;
            }}
          >
            <Column
              data={col}
              fontSize={fontSize}
              activeBlockIndex={
                selected?.columnIndex === colIndex ? selected.blockIndex : null
              }
              onBlockSelect={handleBlockSelect}
              compact={compact}
              columnIndex={colIndex}
            />
            {!compact && (
              <ExplanationColumn
                data={
                  selected?.columnIndex === colIndex
                    ? selected.explanation
                    : null
                }
                onClose={closeSelection}
              />
            )}
          </div>
        ))}

        {uniqueOnly && COLUMNS.length === 0 && (
          <div className={styles.emptyFilter}>
            <i className="ri-diamond-line" style={{ fontSize: 32 }} />
            <p>No unique blocks found.</p>
          </div>
        )}
      </div>

      <div
        className={styles.languageInfoWrap}
        data-open={languageInfoOpen}
      >
        <LanguageInfoColumn
          data={languageInfoOpen ? languageInfo : null}
          contributors={document.contributors}
          onClose={closeLanguageInfo}
        />
      </div>

      {!focusMode && (document.contributors?.length ?? 0) > 0 && (
        <button
          type="button"
          className={styles.contributorPill}
          onClick={() => setLanguageInfoOpen(true)}
          title="View document contributors and merit"
        >
          <i className="ri-award-line" aria-hidden="true" />
          <span>
            {document.contributors![0].name}
            {document.contributors!.length > 1
              ? ` +${document.contributors!.length - 1}`
              : ""}
          </span>
          <strong>
            {document.contributors![0].level?.name ?? "Beginner"}
          </strong>
        </button>
      )}

      {!focusMode && !isMobile && (
        <div className={styles.minimapDesktop}>
          <Minimap
            columns={COLUMNS}
            selectedColumnIndex={selected?.columnIndex ?? null}
            selectedBlockIndex={selected?.blockIndex ?? null}
            onSelect={handleMinimapSelect}
          />
        </div>
      )}

      {searchOpen && (
        <SearchOverlay
          query={searchQuery}
          onQueryChange={setSearchQuery}
          columns={COLUMNS}
          onClose={closeSearch}
          onSelect={handleSearchSelect}
        />
      )}

      <KeyboardShortcutsModal
        isOpen={shortcutsOpen}
        onClose={() => setShortcutsOpen(false)}
      />

      <button
        className={`${styles.scrollButton} ${styles.scrollButtonLeft}`}
        onClick={scrollLeft}
        title="Scroll left"
        aria-label="Scroll left"
      >
        <Arrow draw={false} className={styles.scrollArrow} />
      </button>

      <button
        className={`${styles.scrollButton} ${styles.scrollButtonRight}`}
        onClick={scrollRight}
        title="Scroll right"
        aria-label="Scroll right"
      >
        <Arrow
          draw={false}
          className={`${styles.scrollArrow} ${styles.scrollArrowFlip}`}
        />
      </button>
    </div>
  );
}
