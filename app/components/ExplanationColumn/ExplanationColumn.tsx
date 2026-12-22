"use client";

import { memo, useEffect, useState, type CSSProperties } from "react";
import styles from "./ExplanationColumn.module.css";
import { getOriginMeta, type OriginTag } from "../../lib/origin";
import { contrastInkFor, type BrandColors } from "../../lib/syntax";
import {
  Smiley,
  Sparkle,
  Burst,
  Bolt,
  Spiral,
  Semicolon,
  Braces,
  Pointer,
  Coffee,
  Rocket,
  Goldfish,
  SleepyMoon,
} from "../../../app/ui/HandDrawn";

export interface ExplanationData {
  blockTitle: string;
  what: string;
  how: string;
  example: string;
  tip?: string;
  version?: string;
  difficulty?: "beginner" | "intermediate" | "advanced" | "";
  memoryUsage?: number | null;
  origin?: OriginTag;
}

interface ExplanationColumnProps {
  data: ExplanationData | null;
  brandColor?: BrandColors | null;
  onClose: () => void;
}

const DOODLES = [
  Smiley,
  Sparkle,
  Burst,
  Bolt,
  Spiral,
  Semicolon,
  Braces,
  Pointer,
  Coffee,
  Rocket,
  Goldfish,
  SleepyMoon,
];

const FILLS = [
  "var(--h-butter)",
  "var(--h-pink)",
  "var(--h-cyan)",
  "var(--paper-2)",
];

const titleSeed = (title: string) =>
  Array.from(title).reduce((sum, ch, i) => sum + ch.charCodeAt(0) * (i + 1), 0);

const MEMORY_MAX = 128;
function memoryBarWidth(bytes: number): string {
  return `${Math.min((bytes / MEMORY_MAX) * 100, 100)}%`;
}
function memoryLabel(bytes: number): string {
  if (bytes <= 8) return "Low";
  if (bytes <= 32) return "Medium";
  if (bytes <= 64) return "High";
  return "Very High";
}
function memoryBarColor(bytes: number): string {
  const t = Math.min(bytes, MEMORY_MAX);
  if (t <= 8) return "hsl(120, 80%, 50%)";
  if (t <= 32) {
    const ratio = (t - 8) / (32 - 8);
    const hue = 120 + ratio * (30 - 120);
    return `hsl(${hue}, 80%, 50%)`;
  }
  if (t <= 64) {
    const ratio = (t - 32) / (64 - 32);
    const hue = 30 + ratio * (0 - 30);
    return `hsl(${hue}, 80%, 50%)`;
  }
  return "hsl(0, 80%, 50%)";
}
function difficultyColor(level: string): string {
  switch (level) {
    case "beginner":
      return "#00e676";
    case "intermediate":
      return "#ffb74d";
    case "advanced":
      return "#ef5350";
    default:
      return "#aaa";
  }
}

const at = (n: number) => ({ "--s": n }) as CSSProperties;

function ExplanationColumn({
  data,
  brandColor,
  onClose,
}: ExplanationColumnProps) {
  const [visible, setVisible] = useState(false);
  const [rendered, setRendered] = useState<ExplanationData | null>(null);
  const [session, setSession] = useState(0);

  useEffect(() => {
    if (data) {
      // eslint-disable-next-line react-hooks/set-state-in-effect
      setVisible(true);
      const t = setTimeout(() => {
        setRendered(data);
        setSession((s) => s + 1);
      }, 80);
      return () => clearTimeout(t);
    } else {
      setVisible(false);
    }
  }, [data]);

  const seed = rendered ? titleSeed(rendered.blockTitle) : 0;
  const Doodle = DOODLES[seed % DOODLES.length];
  const originMeta = getOriginMeta(rendered?.origin);
  const tipBg = brandColor?.primary?.trim() || undefined;
  const tipInk = tipBg
    ? brandColor?.text?.trim() || contrastInkFor(tipBg)
    : undefined;
  const tipTape = brandColor?.secondary?.trim() || undefined;
  const tipStyle = {
    ...at(3),
    ...(tipBg ? { "--tip-bg": tipBg } : {}),
    ...(tipInk ? { "--tip-ink": tipInk } : {}),
    ...(tipTape ? { "--tip-tape": tipTape } : {}),
  } as CSSProperties;

  return (
    <div
      className={`${styles.wrapper} ${visible ? styles.open : ""}`}
      aria-hidden={!visible}
    >
      <div className={styles.column}>
        <div className={styles.meta}>
          <div className={styles.title} key={`title-${session}`}>
            {rendered?.blockTitle ?? ""}
          </div>

          {originMeta && (
            <span
              className={styles.originBadge}
              title={originMeta.label}
              aria-label={originMeta.label}
            >
              <i className={originMeta.icon} aria-hidden="true" />
              <span className={styles.originText}>{originMeta.label}</span>
            </span>
          )}

          {rendered && (
            <Doodle
              key={`doodle-${session}`}
              className={styles.doodle}
              style={
                {
                  "--fill": FILLS[seed % FILLS.length],
                  rotate: `${(seed % 17) - 8}deg`,
                } as CSSProperties
              }
            />
          )}

          <button
            className={styles.close}
            onClick={onClose}
            aria-label="Close explanation"
          >
            ✕
          </button>
        </div>

        <div
          className={`${styles.main} ${rendered ? styles.contentVisible : ""}`}
        >
          {rendered && (
            <div key={session}>
              {rendered.what?.trim() && (
                <section className={styles.section} style={at(0)}>
                  <div className={styles.sectionLabel}>what it is</div>
                  <p className={styles.sectionText}>{rendered.what}</p>
                </section>
              )}

              {rendered.how?.trim() && (
                <section className={styles.section} style={at(1)}>
                  <div className={styles.sectionLabel}>how it works</div>
                  <p className={styles.sectionText}>{rendered.how}</p>
                </section>
              )}

              {rendered.example?.trim() && (
                <section className={styles.section} style={at(2)}>
                  <div className={styles.sectionLabel}>example</div>
                  <pre className={styles.codeBlock}>{rendered.example}</pre>
                </section>
              )}

              {rendered.tip?.trim() && (
                <section
                  className={`${styles.section} ${styles.tipSection}`}
                  style={tipStyle}
                >
                  <div className={styles.sectionLabel}>tip</div>
                  <p className={styles.sectionText}>{rendered.tip}</p>
                </section>
              )}

              {(rendered.version?.trim() ||
                rendered.difficulty ||
                rendered.memoryUsage != null) && (
                <div className={styles.metaGroup} style={at(4)}>
                  {rendered.version?.trim() && (
                    <div className={styles.metaRow}>
                      <span className={styles.metaLabel}>Version</span>
                      <span className={styles.metaValue}>
                        {rendered.version}
                      </span>
                    </div>
                  )}

                  {rendered.difficulty && (
                    <div className={styles.metaRow}>
                      <span className={styles.metaLabel}>Difficulty</span>
                      <span
                        className={styles.difficultyBadge}
                        style={{
                          background: difficultyColor(rendered.difficulty),
                        }}
                      >
                        {rendered.difficulty}
                      </span>
                    </div>
                  )}

                  {rendered.memoryUsage != null && (
                    <div className={styles.memorySection}>
                      <div className={styles.metaRow}>
                        <span className={styles.metaLabel}>
                          Memory Footprint
                        </span>
                        <span className={styles.metaValue}>
                          {rendered.memoryUsage} B
                        </span>
                      </div>
                      <div className={styles.memoryBarTrack}>
                        <div
                          className={styles.memoryBarFill}
                          style={{
                            width: memoryBarWidth(rendered.memoryUsage),
                            background: memoryBarColor(rendered.memoryUsage),
                          }}
                        />
                      </div>
                      <div className={styles.memoryQualifier}>
                        {memoryLabel(rendered.memoryUsage)}
                      </div>
                    </div>
                  )}
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

export default memo(ExplanationColumn);
