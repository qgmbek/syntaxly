"use client";

import { memo, useEffect, useState, type CSSProperties } from "react";
import styles from "./LanguageInfoColumn.module.css";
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

import {
  brandDarkSurfaceAccent,
  brandFontFamily,
  brandImageSource,
  brandTitleStyle,
  contrastInkFor,
  type BrandInfo,
  type DocumentContributor,
} from "../../lib/syntax";

export interface LanguageInfoData {
  name: string;
  tagline: string;
  description: string;
  category: string;
  createdBy: string;
  yearCreated?: number | null;
  latestVersion: string;
  license: string;
  website: string;
  githubStars: string;
  weeklyDownloads: string;
  usedBy: string[];
  keyFeatures: string[];
  history: string;
  useCases: string[];
  popularityRank: string;
  ecosystem: string;
}

interface LanguageInfoColumnProps {
  data: LanguageInfoData | null;
  brandInfo?: BrandInfo | null;
  contributors?: DocumentContributor[];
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

const seedOf = (text: string) =>
  Array.from(text).reduce((sum, ch, i) => sum + ch.charCodeAt(0) * (i + 1), 0);

const group = (s: number) => ({ "--s": s }) as CSSProperties;
const item = (k: number) => ({ "--k": k }) as CSSProperties;

function LanguageInfoColumn({
  data,
  brandInfo,
  contributors = [],
  onClose,
}: LanguageInfoColumnProps) {
  const [visible, setVisible] = useState(false);
  const [rendered, setRendered] = useState<LanguageInfoData | null>(null);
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

  const seed = rendered ? seedOf(rendered.name) : 0;
  const Doodle = DOODLES[seed % DOODLES.length];
  const brandColor = brandInfo?.color;
  const accentPair = brandDarkSurfaceAccent(brandColor);
  const headerInk = brandColor?.primary
    ? brandColor.text || contrastInkFor(brandColor.primary)
    : undefined;
  const brandFont = brandFontFamily(brandInfo?.typography);
  const brandVars =
    brandColor?.primary || brandFont
      ? ({
          ...(brandColor?.primary ? { "--brand-primary": brandColor.primary } : {}),
          ...(brandColor?.secondary ? { "--brand-secondary": brandColor.secondary } : {}),
          ...(headerInk ? { "--brand-header-ink": headerInk } : {}),
          ...(accentPair ? { "--brand-accent": accentPair.accent, "--brand-accent-ink": accentPair.accentInk } : {}),
          ...(brandColor?.primary
            ? { "--brand-surface": `color-mix(in srgb, ${brandColor.primary} 15%, #0d0d14)` }
            : {}),
          ...(brandFont ? { "--brand-font": brandFont } : {}),
        } as CSSProperties)
      : undefined;
  const logoSrc = brandImageSource(brandInfo?.logo);

  const stats = rendered
    ? [
        rendered.githubStars?.trim()
          ? { value: rendered.githubStars, label: "GitHub Stars" }
          : null,
        rendered.weeklyDownloads?.trim()
          ? { value: rendered.weeklyDownloads, label: "Weekly Downloads" }
          : null,
        rendered.popularityRank?.trim()
          ? { value: rendered.popularityRank, label: "Popularity" }
          : null,
        rendered.yearCreated && rendered.yearCreated > 0
          ? { value: String(rendered.yearCreated), label: "Created" }
          : null,
      ].filter((s): s is { value: string; label: string } => Boolean(s))
    : [];

  const infoRows = rendered
    ? [
        rendered.createdBy?.trim()
          ? { label: "Created by", value: rendered.createdBy }
          : null,
        rendered.latestVersion?.trim()
          ? { label: "Latest Version", value: rendered.latestVersion }
          : null,
        rendered.license?.trim()
          ? { label: "License", value: rendered.license }
          : null,
        rendered.website?.trim()
          ? { label: "Website", value: rendered.website }
          : null,
      ].filter((r): r is { label: string; value: string } => Boolean(r))
    : [];

  const useCases = rendered?.useCases?.filter((item) => item.trim()) ?? [];
  const keyFeatures = rendered?.keyFeatures?.filter((item) => item.trim()) ?? [];
  const usedBy = rendered?.usedBy?.filter((item) => item.trim()) ?? [];

  return (
    <div
      className={`${styles.wrapper} ${visible ? styles.open : ""}`}
      aria-hidden={!visible}
      style={brandVars}
    >
      <div className={styles.column}>
        <div className={styles.header}>
          <div className={styles.headerContent} key={`header-${session}`}>
            {rendered?.category?.trim() && (
              <div className={styles.categoryBadge}>{rendered.category}</div>
            )}
            <div className={styles.headerName} style={brandTitleStyle(brandInfo?.typography)}>{rendered?.name ?? ""}</div>
            {rendered?.tagline?.trim() && (
              <div className={styles.tagline}>{rendered.tagline}</div>
            )}
          </div>

          {logoSrc ? (
            <div className={styles.headerLogoFrame}>
              <img
                src={logoSrc}
                alt=""
                className={styles.headerLogo}
              />
            </div>
          ) : rendered && (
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
            aria-label="Close language info"
          >
            ✕
          </button>
        </div>

        <div
          className={`${styles.main} ${rendered ? styles.contentVisible : ""}`}
        >
          {rendered && (
            <div key={session}>
              {rendered.description?.trim() && (
                <section className={styles.section} style={group(0)}>
                  <div className={styles.sectionLabel}>what it is</div>
                  <p className={styles.sectionText}>{rendered.description}</p>
                </section>
              )}

              {rendered.history?.trim() && (
                <section className={styles.section} style={group(1)}>
                  <div className={styles.sectionLabel}>history</div>
                  <p className={styles.sectionText}>{rendered.history}</p>
                </section>
              )}

              {stats.length > 0 && (
                <div className={styles.statsGrid} style={group(2)}>
                  {stats.map((stat, i) => (
                    <div
                      key={stat.label}
                      className={styles.statCard}
                      style={item(i)}
                    >
                      <div className={styles.statValue}>{stat.value}</div>
                      <div className={styles.statLabel}>{stat.label}</div>
                    </div>
                  ))}
                </div>
              )}

              {infoRows.length > 0 && (
                <div className={styles.infoGrid} style={group(3)}>
                  {infoRows.map((row, i) => (
                    <div
                      key={row.label}
                      className={styles.infoRow}
                      style={item(i)}
                    >
                      <span className={styles.infoLabel}>{row.label}</span>
                      <span className={styles.infoValue}>{row.value}</span>
                    </div>
                  ))}
                </div>
              )}

              {useCases.length > 0 && (
                <section className={styles.section} style={group(4)}>
                  <div className={styles.sectionLabel}>when to use it</div>
                  <ul className={styles.list}>
                    {useCases.map((useCase, i) => (
                      <li key={i} className={styles.listItem} style={item(i)}>
                        {useCase}
                      </li>
                    ))}
                  </ul>
                </section>
              )}

              {keyFeatures.length > 0 && (
                <section className={styles.section} style={group(5)}>
                  <div className={styles.sectionLabel}>key features</div>
                  <div className={styles.tagList}>
                    {keyFeatures.map((feature, i) => (
                      <span
                        key={i}
                        className={styles.featureTag}
                        style={item(i)}
                      >
                        {feature}
                      </span>
                    ))}
                  </div>
                </section>
              )}

              {usedBy.length > 0 && (
                <section className={styles.section} style={group(6)}>
                  <div className={styles.sectionLabel}>used by</div>
                  <div className={styles.tagList}>
                    {usedBy.map((company, i) => (
                      <span
                        key={i}
                        className={styles.companyTag}
                        style={item(i)}
                      >
                        {company}
                      </span>
                    ))}
                  </div>
                </section>
              )}

              {rendered.ecosystem?.trim() && (
                <section className={styles.section} style={group(7)}>
                  <div className={styles.sectionLabel}>ecosystem</div>
                  <p className={styles.sectionText}>{rendered.ecosystem}</p>
                </section>
              )}

              {brandInfo?.typography && (
                <section className={styles.section} style={group(8)}>
                  <div className={styles.sectionLabel}>brand typography</div>
                  <div className={styles.typographyCard}>
                    {brandInfo.typography.fontFamily && (
                      <div
                        className={styles.typographySpecimen}
                        style={brandTitleStyle(brandInfo.typography)}
                      >
                        {brandInfo.typography.fontFamily}
                      </div>
                    )}
                    {brandInfo.typography.description && (
                      <p className={styles.sectionText}>
                        {brandInfo.typography.description}
                      </p>
                    )}
                    {brandInfo.typography.source && (
                      <span className={styles.typographySource}>
                        {brandInfo.typography.source}
                      </span>
                    )}
                  </div>
                </section>
              )}

              {contributors.length > 0 && (
                <section className={styles.section} style={group(9)}>
                  <div className={styles.sectionLabel}>contributors</div>
                  <div className={styles.contributorList}>
                    {contributors.map((contributor, i) => (
                      <div
                        key={contributor.adminId || `${contributor.name}-${i}`}
                        className={styles.contributorCard}
                        style={item(i)}
                      >
                        <div className={styles.contributorTop}>
                          <span className={styles.contributorName}>
                            {contributor.name}
                          </span>
                          <span className={styles.contributorLevel}>
                            {contributor.level?.name ?? "Beginner"}
                          </span>
                        </div>
                        <div className={styles.contributorMeta}>
                          <span>+{contributor.points.toLocaleString()} pts here</span>
                          <span>
                            {contributor.columnsAdded ?? 0} cols ·{" "}
                            {contributor.boxesAdded ?? 0} boxes ·{" "}
                            {contributor.fieldsFilled ?? 0} fields
                          </span>
                        </div>
                      </div>
                    ))}
                  </div>
                </section>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

export default memo(LanguageInfoColumn);
