"use client";

import Link from "next/link";
import { useEffect, useMemo, useState, type CSSProperties } from "react";
import Navbar from "../components/LandingPage/Navbar/Navbar";
import { brandImageSource, type BrandColors } from "../lib/syntax";
import {
  Arrow,
  Bolt,
  Braces,
  Bunny,
  Burst,
  Coffee,
  Duck,
  Frog,
  Goldfish,
  Loop,
  Octopus,
  Owl,
  PeekingCat,
  Penguin,
  Rocket,
  SleepyMoon,
  Smiley,
  Sparkle,
  Spiral,
  Sprout,
  Underline,
} from "../ui/HandDrawn";
import styles from "./contributors.module.css";

interface LevelInfo {
  name: string;
  minPoints: number;
  nextPoints: number | null;
  progress: number;
}

interface ContributorGuide {
  id: string;
  name: string;
  points: number;
  columnsAdded: number;
  boxesAdded: number;
  fieldsFilled: number;
  charsAdded: number;
  brandColor: BrandColors | null;
  logo: string | null;
}

interface ContributorStats {
  columnsAdded: number;
  boxesAdded: number;
  fieldsFilled: number;
  charsAdded: number;
  deletions: number;
  typoUpdates: number;
  shortWordUpdates: number;
}

interface ContributorProfile {
  id: string;
  name: string;
  permission: "ULTIMATE" | "EDITOR";
  meritPoints: number;
  level: LevelInfo;
  stats: ContributorStats;
  languages: ContributorGuide[];
}

interface ContributorsSummary {
  totalContributors: number;
  totalGuides: number;
  totalPoints: number;
  totalColumns: number;
  totalBoxes: number;
  totalFields: number;
  totalChars: number;
  totalTypos: number;
}

interface LevelTier {
  name: string;
  minPoints: number;
  nextPoints: number | null;
}

interface MeritWeights {
  FIELD_FILLED: number;
  BOX_COMPLETED: number;
  COLUMN_QUALIFIED: number;
  DELETION_PENALTY: number;
}

interface ContributorsResponse {
  contributors: ContributorProfile[];
  summary: ContributorsSummary;
  levels: LevelTier[];
  weights: MeritWeights;
}

type LoadState =
  | { kind: "success"; data: ContributorsResponse }
  | { kind: "error"; message: string };

type TierFilter = "all" | "Grandmaster" | "Wizard" | "Architect" | "Apprentice" | "Beginner";
type SortMode = "merit" | "guides" | "boxes";

const MASCOTS = [
  Owl,
  Rocket,
  Octopus,
  Duck,
  Frog,
  Penguin,
  Bunny,
  Coffee,
  Smiley,
  Goldfish,
];

const CARD_TONES = [
  "#ffd84d",
  "var(--primary)",
  "#ff7ab8",
  "#8ab6ff",
  "#ff9a5c",
  "#b5f23d",
];

const PODIUM_NOTES = [
  { label: "First light", tone: "#ffd84d", tilt: "-1.2deg", tapeTilt: "-3deg" },
  { label: "Steady hands", tone: "var(--primary)", tilt: "0.9deg", tapeTilt: "2.5deg" },
  { label: "Sharp eye", tone: "#ff7ab8", tilt: "-0.7deg", tapeTilt: "-2deg" },
];

const PHILOSOPHY = [
  {
    title: "Humans first, never hidden",
    note: "01 · honesty",
    tone: "#ffd84d",
    tilt: "-1.1deg",
    icon: Smiley,
    body: "Every block carries an authorship tag so readers know when a person distilled a hard-won lesson, when AI sketched a draft, or when both shaped it together.",
  },
  {
    title: "Tiny fixes are real craft",
    note: "02 · care",
    tone: "var(--primary)",
    tilt: "0.8deg",
    icon: Sprout,
    body: "Catching a confusing phrase, smoothing two awkward words, or fixing a missing semicolon leaves the page kinder for the next reader. Small care adds up.",
  },
  {
    title: "Quiet progress, zero hustle",
    note: "03 · rhythm",
    tone: "#ff7ab8",
    tilt: "-0.6deg",
    icon: Coffee,
    body: "No streaks, no expiring badges, no noise. Whether you write a whole language guide in a weekend or refine one tip over coffee, your work stays part of the house.",
  },
  {
    title: "Written for 11pm debugging",
    note: "04 · empathy",
    tone: "#8ab6ff",
    tilt: "1deg",
    icon: SleepyMoon,
    body: "We write for the tired developer who already knows the concept and just needs the exact shape of it in two seconds instead of twenty minutes of docs.",
  },
];

const TIER_NOTES: Record<string, string> = {
  Beginner: "First pencil marks on the margin.",
  Apprentice: "Finding the rhythm of crisp, short blocks.",
  Architect: "Shaping whole columns that read at a glance.",
  Wizard: "Turning tricky syntax into effortless recall.",
  Grandmaster: "Keeper of clarity across the entire shelf.",
};

function seedOf(text: string): number {
  return Array.from(text).reduce(
    (sum, ch, i) => sum + ch.charCodeAt(0) * (i + 1),
    0,
  );
}

function formatName(name: string): string {
  const trimmed = name.trim();
  if (!trimmed) return "Maker";
  if (trimmed === trimmed.toUpperCase()) {
    return trimmed
      .toLowerCase()
      .split(/\s+/)
      .map((part) => (part ? `${part[0].toUpperCase()}${part.slice(1)}` : ""))
      .join(" ");
  }
  return trimmed;
}

function roleLabel(permission: "ULTIMATE" | "EDITOR"): string {
  return permission === "ULTIMATE" ? "Steward" : "Contributor";
}

function tierTone(levelName: string): string {
  switch (levelName) {
    case "Grandmaster":
      return "#ff7ab8";
    case "Wizard":
      return "#8ab6ff";
    case "Architect":
      return "#ffd84d";
    case "Apprentice":
      return "var(--primary)";
    default:
      return "#b5f23d";
  }
}

function craftVignette(person: ContributorProfile): string {
  const { boxesAdded, columnsAdded, typoUpdates, shortWordUpdates, fieldsFilled } =
    person.stats;
  if (columnsAdded >= 5 && boxesAdded >= 20) {
    return `Shaped ${columnsAdded} columns and completed ${boxesAdded} blocks across ${person.languages.length || 1} guide${person.languages.length === 1 ? "" : "s"}.`;
  }
  if (boxesAdded > 0) {
    return `Completed ${boxesAdded} syntax block${boxesAdded === 1 ? "" : "s"} and polished ${fieldsFilled} explanation fields.`;
  }
  if (typoUpdates + shortWordUpdates > 0) {
    return `Made ${typoUpdates + shortWordUpdates} careful word & typo refinements to keep guides sharp.`;
  }
  return "Ready at the workbench with fresh ink and paper.";
}

export default function ContributorsPage() {
  const [state, setState] = useState<LoadState | null>(null);
  const [tierFilter, setTierFilter] = useState<TierFilter>("all");
  const [sortMode, setSortMode] = useState<SortMode>("merit");
  const [query, setQuery] = useState("");
  const [expandedId, setExpandedId] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;

    fetch("/api/contributors", { cache: "no-store" })
      .then(async (response) => {
        const payload = await response.json().catch(() => null);
        if (!response.ok) {
          throw new Error(
            payload && typeof payload.error === "string"
              ? payload.error
              : `Could not load contributors (${response.status})`,
          );
        }
        return payload as ContributorsResponse;
      })
      .then((data) => {
        if (!cancelled) {
          setState({ kind: "success", data });
          if (data.contributors[0]?.id) {
            setExpandedId(data.contributors[0].id);
          }
        }
      })
      .catch((error: unknown) => {
        if (cancelled) return;
        setState({
          kind: "error",
          message:
            error instanceof Error
              ? error.message
              : "Could not load contributors right now.",
        });
      });

    return () => {
      cancelled = true;
    };
  }, []);

  const contributors = state?.kind === "success" ? state.data.contributors : [];
  const summary = state?.kind === "success" ? state.data.summary : null;
  const levels = state?.kind === "success" ? state.data.levels : [];
  const weights = state?.kind === "success" ? state.data.weights : null;

  const podium = useMemo(() => contributors.slice(0, 3), [contributors]);

  const filteredRoster = useMemo(() => {
    const normalizedQuery = query.trim().toLowerCase();
    const list = contributors.filter((person) => {
      if (tierFilter !== "all" && person.level.name !== tierFilter) {
        return false;
      }
      if (!normalizedQuery) return true;
      const inName = person.name.toLowerCase().includes(normalizedQuery);
      const inLanguages = person.languages.some((lang) =>
        lang.name.toLowerCase().includes(normalizedQuery),
      );
      return inName || inLanguages;
    });

    return [...list].sort((a, b) => {
      if (sortMode === "guides") {
        return (
          b.languages.length - a.languages.length ||
          b.meritPoints - a.meritPoints
        );
      }
      if (sortMode === "boxes") {
        return (
          b.stats.boxesAdded - a.stats.boxesAdded ||
          b.meritPoints - a.meritPoints
        );
      }
      return b.meritPoints - a.meritPoints || a.name.localeCompare(b.name);
    });
  }, [contributors, query, sortMode, tierFilter]);

  return (
    <main className={styles.page} data-in="">
      <div className={styles.backdrop} aria-hidden="true">
        <div className={styles.gridLines} />
        <div className={`${styles.orb} ${styles.orbOne}`} />
        <div className={`${styles.orb} ${styles.orbTwo}`} />
        <div className={`${styles.orb} ${styles.orbThree}`} />
      </div>

      <Navbar />

      <section className={styles.hero}>
        <div className={styles.heroDecor} aria-hidden="true">
          <Smiley className={`${styles.doodle} ${styles.doodleSmiley}`} />
          <Coffee className={`${styles.doodle} ${styles.doodleCoffee}`} />
          <Sparkle className={`${styles.doodle} ${styles.doodleSparkle}`} />
          <Braces draw className={`${styles.doodle} ${styles.doodleBraces}`} />
          <Sprout className={`${styles.doodle} ${styles.doodleSprout}`} />
          <Spiral draw className={`${styles.doodle} ${styles.doodleSpiral}`} />
          <Burst draw className={`${styles.doodle} ${styles.doodleBurst}`} />
        </div>

        <div className={styles.heroInner}>
          <div className={styles.kickerRow}>
            <span className={styles.kicker}>
              /contributors
              <Loop draw className={styles.kickerLoop} />
            </span>
            <span className={styles.humanBadge}>
              <i className="ri-heart-3-line" aria-hidden="true" />
              human-made cheatsheets
            </span>
          </div>

          <h1 className={styles.title}>
            Built by{" "}
            <em className={styles.highlight}>
              real humans,
              <Underline draw className={styles.titleUnderline} />
            </em>{" "}
            one clear line at a time.
          </h1>

          <p className={styles.lead}>
            Syntaxly is shaped by developers who care about the two seconds
            before you hit run. Meet the people tending the guides, the craft
            behind every block, and why we keep it warm.
          </p>

          {summary && (
            <div className={styles.pulseGrid} aria-label="Community totals">
              <div className={styles.pulseCard} style={{ "--tilt": "-1deg" } as CSSProperties}>
                <span className={styles.pulseValue}>
                  {summary.totalContributors}
                </span>
                <span className={styles.pulseLabel}>humans at the bench</span>
              </div>
              <div className={styles.pulseCard} style={{ "--tilt": "0.8deg" } as CSSProperties}>
                <span className={styles.pulseValue}>{summary.totalGuides}</span>
                <span className={styles.pulseLabel}>living guides</span>
              </div>
              <div className={styles.pulseCard} style={{ "--tilt": "-0.6deg" } as CSSProperties}>
                <span className={styles.pulseValue}>
                  {summary.totalBoxes.toLocaleString()}
                </span>
                <span className={styles.pulseLabel}>blocks completed</span>
              </div>
              <div className={styles.pulseCard} style={{ "--tilt": "1.1deg" } as CSSProperties}>
                <span className={styles.pulseValue}>
                  {summary.totalColumns.toLocaleString()}
                </span>
                <span className={styles.pulseLabel}>columns shaped</span>
              </div>
            </div>
          )}

          <div className={styles.heroActions}>
            <a href="#leaderboard" className={styles.primaryCta}>
              Meet the makers
              <i className="ri-arrow-down-line" aria-hidden="true" />
            </a>
            <a href="#philosophy" className={styles.secondaryCta}>
              Read our philosophy
            </a>
          </div>
        </div>

        <PeekingCat className={styles.peekingCat} />
      </section>

      <section id="leaderboard" className={styles.section}>
        <div className={styles.sectionHead}>
          <span className={styles.sectionKicker}>
            the studio wall
            <Arrow draw className={styles.kickerArrow} />
          </span>
          <h2 className={styles.sectionTitle}>
            A gratitude wall for contributors.
          </h2>
          <p className={styles.sectionSub}>
            Ranked gently by merit earned from thoughtful explanations, complete
            syntax blocks, and tiny clarity fixes.
          </p>
        </div>

        {state === null && (
          <div className={styles.loadingBox} role="status">
            <Coffee className={styles.loadingDoodle} />
            <p>Gathering notes from the studio wall…</p>
          </div>
        )}

        {state?.kind === "error" && (
          <div className={styles.messageBox} role="alert">
            <i className="ri-cloud-off-line" aria-hidden="true" />
            <h3>Couldn’t reach the studio wall</h3>
            <p>{state.message}</p>
            <button
              type="button"
              className={styles.retryBtn}
              onClick={() => window.location.reload()}
            >
              Try again
            </button>
          </div>
        )}

        {state?.kind === "success" && contributors.length === 0 && (
          <div className={styles.messageBox}>
            <i className="ri-quill-pen-line" aria-hidden="true" />
            <h3>No contributors listed yet</h3>
            <p>As editors save guides, their names and guides appear here.</p>
          </div>
        )}

        {state?.kind === "success" && podium.length > 0 && (
          <div className={styles.podiumGrid}>
            {podium.map((person, index) => {
              const meta = PODIUM_NOTES[index] ?? PODIUM_NOTES[0];
              const seed = seedOf(person.name);
              const Mascot = MASCOTS[seed % MASCOTS.length];
              const progress = person.level.progress;

              return (
                <article
                  key={person.id}
                  className={styles.podiumCard}
                  style={
                    {
                      "--tone": meta.tone,
                      "--tilt": meta.tilt,
                      "--tape-r": meta.tapeTilt,
                      "--i": index,
                    } as CSSProperties
                  }
                >
                  <span className={styles.tape} aria-hidden="true" />
                  <span className={styles.podiumFill} aria-hidden="true" />

                  <div className={styles.podiumTop}>
                    <span className={styles.rankTag}>
                      #{String(index + 1).padStart(2, "0")} · {meta.label}
                    </span>
                    <span
                      className={styles.levelBadge}
                      style={{ "--badge-tone": tierTone(person.level.name) } as CSSProperties}
                    >
                      {person.level.name}
                    </span>
                  </div>

                  <div className={styles.podiumIdentity}>
                    <div className={styles.avatarSketch} aria-hidden="true">
                      <Mascot className={styles.mascotSvg} />
                    </div>
                    <div>
                      <h3 className={styles.makerName}>
                        {formatName(person.name)}
                      </h3>
                      <span className={styles.makerRole}>
                        {roleLabel(person.permission)} ·{" "}
                        {person.meritPoints.toLocaleString()} pts
                      </span>
                    </div>
                  </div>

                  <p className={styles.makerVignette}>{craftVignette(person)}</p>

                  <div className={styles.progressBlock}>
                    <div className={styles.progressMeta}>
                      <span>
                        {person.level.nextPoints === null
                          ? "Top craft tier reached"
                          : `${progress}% to next rank`}
                      </span>
                      {person.level.nextPoints !== null && (
                        <span>
                          {person.level.nextPoints.toLocaleString()} pts
                        </span>
                      )}
                    </div>
                    <div className={styles.progressTrack}>
                      <div
                        className={styles.progressFill}
                        style={{ width: `${progress}%` }}
                      />
                    </div>
                  </div>

                  <div className={styles.miniStats}>
                    <span>
                      <strong>{person.stats.columnsAdded}</strong> cols
                    </span>
                    <span>
                      <strong>{person.stats.boxesAdded}</strong> boxes
                    </span>
                    <span>
                      <strong>{person.stats.fieldsFilled}</strong> fields
                    </span>
                    <span>
                      <strong>
                        {person.stats.typoUpdates +
                          person.stats.shortWordUpdates}
                      </strong>{" "}
                      polishes
                    </span>
                  </div>

                  {person.languages.length > 0 && (
                    <div className={styles.guideChips}>
                      {person.languages.slice(0, 4).map((guide) => {
                        const logoSrc = brandImageSource(guide.logo);
                        return (
                          <Link
                            key={guide.id}
                            href={`/syntax/${encodeURIComponent(guide.id)}`}
                            className={styles.guideChip}
                            style={
                              guide.brandColor?.primary
                                ? ({
                                    "--chip-tone": guide.brandColor.primary,
                                  } as CSSProperties)
                                : undefined
                            }
                          >
                            {logoSrc ? (
                              <img
                                src={logoSrc}
                                alt=""
                                className={styles.chipLogo}
                              />
                            ) : (
                              <span
                                className={styles.chipDot}
                                aria-hidden="true"
                              />
                            )}
                            <span>{guide.name}</span>
                          </Link>
                        );
                      })}
                      {person.languages.length > 4 && (
                        <span className={styles.moreChip}>
                          +{person.languages.length - 4} more
                        </span>
                      )}
                    </div>
                  )}
                </article>
              );
            })}
          </div>
        )}

        {state?.kind === "success" && contributors.length > 0 && (
          <div className={styles.rosterWrap}>
            <div className={styles.toolbar}>
              <label className={styles.searchField}>
                <i className="ri-search-line" aria-hidden="true" />
                <input
                  type="search"
                  value={query}
                  onChange={(event) => setQuery(event.target.value)}
                  placeholder="Find a human or language…"
                  aria-label="Find a contributor or language"
                />
              </label>

              <div className={styles.filterGroup} role="group" aria-label="Filter by rank">
                {(
                  [
                    "all",
                    "Grandmaster",
                    "Wizard",
                    "Architect",
                    "Apprentice",
                    "Beginner",
                  ] as TierFilter[]
                ).map((tier) => (
                  <button
                    key={tier}
                    type="button"
                    className={`${styles.filterPill} ${
                      tierFilter === tier ? styles.filterPillActive : ""
                    }`}
                    onClick={() => setTierFilter(tier)}
                    aria-pressed={tierFilter === tier}
                  >
                    {tier === "all" ? "Everyone" : tier}
                  </button>
                ))}
              </div>

              <div className={styles.sortGroup} role="group" aria-label="Sort contributors">
                {(
                  [
                    { key: "merit", label: "Merit" },
                    { key: "guides", label: "Guides" },
                    { key: "boxes", label: "Blocks" },
                  ] as { key: SortMode; label: string }[]
                ).map((option) => (
                  <button
                    key={option.key}
                    type="button"
                    className={`${styles.sortBtn} ${
                      sortMode === option.key ? styles.sortBtnActive : ""
                    }`}
                    onClick={() => setSortMode(option.key)}
                  >
                    {option.label}
                  </button>
                ))}
              </div>
            </div>

            {filteredRoster.length === 0 ? (
              <div className={styles.emptySearch}>
                <Bolt className={styles.emptyDoodle} />
                <p>No one matched “{query}” in that filter.</p>
                <button
                  type="button"
                  className={styles.clearBtn}
                  onClick={() => {
                    setQuery("");
                    setTierFilter("all");
                  }}
                >
                  Show everyone
                </button>
              </div>
            ) : (
              <div className={styles.rosterList}>
                {filteredRoster.map((person, index) => {
                  const seed = seedOf(person.name);
                  const Mascot = MASCOTS[seed % MASCOTS.length];
                  const isOpen = expandedId === person.id;
                  const tone = CARD_TONES[index % CARD_TONES.length];

                  return (
                    <div
                      key={person.id}
                      className={`${styles.rosterCard} ${
                        isOpen ? styles.rosterCardOpen : ""
                      }`}
                      style={{ "--tone": tone } as CSSProperties}
                    >
                      <button
                        type="button"
                        className={styles.rosterRow}
                        onClick={() =>
                          setExpandedId((curr) =>
                            curr === person.id ? null : person.id,
                          )
                        }
                        aria-expanded={isOpen}
                      >
                        <span className={styles.rosterRank}>
                          {String(index + 1).padStart(2, "0")}
                        </span>

                        <span className={styles.rosterAvatar} aria-hidden="true">
                          <Mascot className={styles.rosterMascot} />
                        </span>

                        <span className={styles.rosterIdentity}>
                          <span className={styles.rosterName}>
                            {formatName(person.name)}
                          </span>
                          <span className={styles.rosterRole}>
                            {roleLabel(person.permission)} ·{" "}
                            {person.languages.length} guide
                            {person.languages.length === 1 ? "" : "s"}
                          </span>
                        </span>

                        <span
                          className={styles.levelBadge}
                          style={
                            {
                              "--badge-tone": tierTone(person.level.name),
                            } as CSSProperties
                          }
                        >
                          {person.level.name}
                        </span>

                        <span className={styles.rosterPoints}>
                          <strong>{person.meritPoints.toLocaleString()}</strong>{" "}
                          <span>pts</span>
                        </span>

                        <span
                          className={`${styles.rosterChevron} ${
                            isOpen ? styles.rosterChevronOpen : ""
                          }`}
                          aria-hidden="true"
                        >
                          <i className="ri-arrow-down-s-line" />
                        </span>
                      </button>

                      {isOpen && (
                        <div className={styles.rosterDetail}>
                          <p className={styles.rosterVignette}>
                            {craftVignette(person)}
                          </p>

                          <div className={styles.detailStats}>
                            <div className={styles.detailStat}>
                              <strong>{person.stats.columnsAdded}</strong>
                              <span>Columns added</span>
                            </div>
                            <div className={styles.detailStat}>
                              <strong>{person.stats.boxesAdded}</strong>
                              <span>Blocks completed</span>
                            </div>
                            <div className={styles.detailStat}>
                              <strong>{person.stats.fieldsFilled}</strong>
                              <span>Fields filled</span>
                            </div>
                            <div className={styles.detailStat}>
                              <strong>
                                {person.stats.charsAdded.toLocaleString()}
                              </strong>
                              <span>Meaningful chars</span>
                            </div>
                            <div className={styles.detailStat}>
                              <strong>
                                {person.stats.typoUpdates +
                                  person.stats.shortWordUpdates}
                              </strong>
                              <span>Word & typo fixes</span>
                            </div>
                          </div>

                          {person.languages.length > 0 ? (
                            <div className={styles.detailGuides}>
                              <span className={styles.detailLabel}>
                                guides touched
                              </span>
                              <div className={styles.guideChips}>
                                {person.languages.map((guide) => {
                                  const logoSrc = brandImageSource(guide.logo);
                                  return (
                                    <Link
                                      key={guide.id}
                                      href={`/syntax/${encodeURIComponent(guide.id)}`}
                                      className={styles.guideChip}
                                      style={
                                        guide.brandColor?.primary
                                          ? ({
                                              "--chip-tone":
                                                guide.brandColor.primary,
                                            } as CSSProperties)
                                          : undefined
                                      }
                                    >
                                      {logoSrc ? (
                                        <img
                                          src={logoSrc}
                                          alt=""
                                          className={styles.chipLogo}
                                        />
                                      ) : (
                                        <span
                                          className={styles.chipDot}
                                          aria-hidden="true"
                                        />
                                      )}
                                      <span>{guide.name}</span>
                                      <em>
                                        +{guide.points.toLocaleString()} pts
                                      </em>
                                    </Link>
                                  );
                                })}
                              </div>
                            </div>
                          ) : (
                            <p className={styles.noGuidesNote}>
                              No published guide edits recorded yet.
                            </p>
                          )}
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        )}
      </section>

      <section id="philosophy" className={styles.section}>
        <div className={styles.sectionHead}>
          <span className={styles.sectionKicker}>
            our philosophy
            <Sparkle className={styles.kickerSparkle} />
          </span>
          <h2 className={styles.sectionTitle}>
            Why we build cheatsheets like handwritten notes.
          </h2>
          <p className={styles.sectionSub}>
            Software docs are often written to prove how smart the author is.
            Syntaxly is written to make the reader feel unblocked.
          </p>
        </div>

        <div className={styles.philosophyGrid}>
          {PHILOSOPHY.map((item, idx) => {
            const Icon = item.icon;
            return (
              <article
                key={item.title}
                className={styles.philosophyCard}
                style={
                  {
                    "--tone": item.tone,
                    "--tilt": item.tilt,
                    "--i": idx,
                  } as CSSProperties
                }
              >
                <span className={styles.tape} aria-hidden="true" />
                <div className={styles.philosophyTop}>
                  <span className={styles.philosophyNote}>{item.note}</span>
                  <Icon className={styles.philosophyIcon} />
                </div>
                <h3 className={styles.philosophyTitle}>{item.title}</h3>
                <p className={styles.philosophyBody}>{item.body}</p>
              </article>
            );
          })}
        </div>
      </section>

      <section className={styles.section}>
        <div className={styles.sectionHead}>
          <span className={styles.sectionKicker}>how merit grows</span>
          <h2 className={styles.sectionTitle}>
            A gentle craft ladder, never a grind.
          </h2>
          <p className={styles.sectionSub}>
            Every save tracks what changed, rewarding
            completed thoughts, clean columns, and small thoughtful edits alike.
          </p>
        </div>

        <div className={styles.ladderGrid}>
          {(levels.length
            ? levels
            : [
                { name: "Beginner", minPoints: 0, nextPoints: 1000 },
                { name: "Apprentice", minPoints: 1000, nextPoints: 5000 },
                { name: "Architect", minPoints: 5000, nextPoints: 10000 },
                { name: "Wizard", minPoints: 10000, nextPoints: 100000 },
                { name: "Grandmaster", minPoints: 100000, nextPoints: null },
              ]
          ).map((tier, index) => (
            <div
              key={tier.name}
              className={styles.ladderStep}
              style={
                {
                  "--badge-tone": tierTone(tier.name),
                  "--tilt": `${index % 2 === 0 ? -0.8 : 0.8}deg`,
                } as CSSProperties
              }
            >
              <span className={styles.stepNum}>
                {String(index + 1).padStart(2, "0")}
              </span>
              <span className={styles.stepBadge}>{tier.name}</span>
              <strong className={styles.stepPoints}>
                {tier.minPoints.toLocaleString()}+ pts
              </strong>
              <p className={styles.stepNote}>
                {TIER_NOTES[tier.name] ?? "Steady craft."}
              </p>
            </div>
          ))}
        </div>

        <div className={styles.weightsBar}>
          <div className={styles.weightChip}>
            <strong>+{weights?.FIELD_FILLED ?? 10} pts</strong>
            <span>new field filled</span>
          </div>
          <div className={styles.weightChip}>
            <strong>+{weights?.BOX_COMPLETED ?? 20} pts</strong>
            <span>complete block (title, code, what & how)</span>
          </div>
          <div className={styles.weightChip}>
            <strong>+{weights?.COLUMN_QUALIFIED ?? 50} pts</strong>
            <span>qualified column shaped</span>
          </div>
          <div className={styles.weightChip}>
            <strong>+1 to +5 pts</strong>
            <span>per meaningful edit (whitespace ignored)</span>
          </div>
        </div>
      </section>

      <section className={styles.closing}>
        <div className={styles.closingCard}>
          <Rocket className={styles.closingRocket} />
          <span className={styles.closingKicker}>open notebook</span>
          <h2 className={styles.closingTitle}>
            Come explore the guides or help shape the next one.
          </h2>
          <p className={styles.closingCopy}>
            Every language in Syntaxly started as a blank column and someone
            willing to explain a tricky corner kindly.
          </p>
          <div className={styles.closingActions}>
            <Link href="/syntax" className={styles.primaryCta}>
              Browse syntax guides
              <i className="ri-arrow-right-up-line" aria-hidden="true" />
            </Link>
            <Link href="/editor" className={styles.secondaryCta}>
              Open editor studio
            </Link>
          </div>
        </div>
      </section>

    </main>
  );
}
