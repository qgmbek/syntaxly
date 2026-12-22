"use client";

import Link from "next/link";
import type { CSSProperties } from "react";
import { useEffect, useState } from "react";
import Navbar from "../components/LandingPage/Navbar/Navbar";
import { brandImageSource, brandTitleStyle, getSyntaxDocuments, type SyntaxSummary } from "../lib/syntax";
import {
  Bolt,
  Braces,
  Bunny,
  Burst,
  Cactus,
  Cloudy,
  Coffee,
  Cupcake,
  Donut,
  Duck,
  Frog,
  Ghost,
  Loop,
  Mushroom,
  Octopus,
  Owl,
  PeekingCat,
  Penguin,
  Pointer,
  Rocket,
  Semicolon,
  Smiley,
  Sparkle,
  Spiral,
  Sprout,
  Underline,
} from "../ui/HandDrawn";
import styles from "./index.module.css";

const TONES = [
  "var(--primary)",
  "#ffd84d",
  "#ff7ab8",
  "#8ab6ff",
  "#ff9a5c",
  "#b5f23d",
];

const CARD_DOODLES = [
  Braces,
  Sparkle,
  Bolt,
  Coffee,
  Smiley,
  Semicolon,
  Spiral,
  Burst,
  Pointer,
  Octopus,
  Frog,
  Owl,
  Mushroom,
  Ghost,
  Cactus,
  Sprout,
  Donut,
  Cupcake,
  Duck,
  Bunny,
  Cloudy,
  Penguin,
];

const CARD_TILTS = [-1.1, 0.75, -0.55, 1.0, -0.85, 0.6];
const TAPE_TILTS = [-3.5, 2.8, -2.2, 3.6, -4.0, 2.0];

function seedOf(text: string) {
  return Array.from(text).reduce(
    (sum, ch, i) => sum + ch.charCodeAt(0) * (i + 1),
    0,
  );
}

type LoadState =
  | { kind: "success"; documents: SyntaxSummary[] }
  | { kind: "error"; message: string };

function formatDate(value: string) {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "Recently updated";
  return new Intl.DateTimeFormat(undefined, { dateStyle: "medium" }).format(
    date,
  );
}

export default function SyntaxIndexPage() {
  const [state, setState] = useState<LoadState | null>(null);

  useEffect(() => {
    let cancelled = false;

    getSyntaxDocuments()
      .then((documents) => {
        if (!cancelled) setState({ kind: "success", documents });
      })
      .catch((error: unknown) => {
        if (cancelled) return;
        setState({
          kind: "error",
          message:
            error instanceof Error
              ? error.message
              : "Could not load syntax documents.",
        });
      });

    return () => {
      cancelled = true;
    };
  }, []);

  const guideCount = state?.kind === "success" ? state.documents.length : null;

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
          <Braces draw className={`${styles.doodle} ${styles.doodleBraces}`} />
          <Sparkle className={`${styles.doodle} ${styles.doodleSparkle}`} />
          <Rocket className={`${styles.doodle} ${styles.doodleRocket}`} />
          <Coffee className={`${styles.doodle} ${styles.doodleCoffee}`} />
          <Semicolon className={`${styles.doodle} ${styles.doodleSemicolon}`} />
          <Bolt className={`${styles.doodle} ${styles.doodleBolt}`} />
          <Spiral draw className={`${styles.doodle} ${styles.doodleSpiral}`} />
          <Burst draw className={`${styles.doodle} ${styles.doodleBurst}`} />
        </div>

        <div className={styles.head}>
          <div className={styles.kickerRow}>
            <span className={styles.kicker}>
              /syntax
              <Loop draw className={styles.kickerLoop} />
            </span>
            {guideCount !== null && (
              <span className={styles.countNote}>
                {guideCount} {guideCount === 1 ? "guide" : "guides"} ready
              </span>
            )}
          </div>

          <h1 className={styles.title}>
            Pick up where{" "}
            <em className={styles.highlight}>
              syntax starts.
              <Underline draw className={styles.titleUnderline} />
            </em>
          </h1>

          <p className={styles.lead}>
            Browse a language or framework to explore its syntax guide.
          </p>

        </div>

        <PeekingCat className={styles.peekingCat} />
      </section>

      {state === null && (
        <p className={styles.status} role="status">
          Loading languages…
        </p>
      )}

      {state?.kind === "error" && (
        <section className={styles.message} role="alert">
          <i className="ri-cloud-off-line" aria-hidden="true" />
          <h2>Couldn’t load the library</h2>
          <p>{state.message}</p>
          <button
            className={styles.retry}
            onClick={() => window.location.reload()}
            type="button"
          >
            Try again
          </button>
        </section>
      )}

      {state?.kind === "success" && state.documents.length > 0 && (
        <section className={styles.gridWrap} aria-label="Languages">
          <div className={styles.gridHeader} aria-hidden="true">
            <span className={styles.gridNote}>pick a card, any card</span>
            <Sparkle className={styles.gridSparkle} />
          </div>

          <div className={styles.grid}>
            {state.documents.map((syntax, index) => {
              const brand = syntax.brandInfo?.color;
              const logo = brandImageSource(syntax.brandInfo?.logo);
              const info = syntax.languageInfo;
              const seed = seedOf(syntax.name || syntax.id);
              const Doodle = CARD_DOODLES[seed % CARD_DOODLES.length];
              const category = info?.category?.trim();
              const tagline = info?.tagline?.trim();
              const version = info?.latestVersion?.trim();

              const tileStyle = {
                "--i": index,
                "--tone": brand?.primary ?? TONES[index % TONES.length],
                ...(brand?.text ? { "--tone-ink": brand.text } : {}),
                "--r": `${CARD_TILTS[index % CARD_TILTS.length]}deg`,
                "--tape-r": `${TAPE_TILTS[index % TAPE_TILTS.length]}deg`,
                "--doodle-r": `${(seed % 15) - 7}deg`,
              } as CSSProperties;

              return (
                <Link
                  className={styles.tile}
                  href={`/syntax/${encodeURIComponent(syntax.id)}`}
                  key={syntax.id}
                  style={tileStyle}
                >
                  <span className={styles.tape} aria-hidden="true" />
                  <span className={styles.fillClip} aria-hidden="true">
                    <span className={styles.fill} />
                  </span>

                  <span className={styles.cardTop}>
                    <span className={styles.topLeft}>
                      <span className={styles.swatch} aria-hidden="true" />
                      <span className={styles.number}>
                        #{String(index + 1).padStart(2, "0")}
                      </span>
                      {category && (
                        <span className={styles.categoryPill}>{category}</span>
                      )}
                    </span>
                    <span className={styles.go} aria-hidden="true">
                      <i className="ri-arrow-right-up-line" />
                    </span>
                  </span>

                  <span className={styles.cardBody}>
                    <span className={styles.cardName} style={brandTitleStyle(syntax.brandInfo?.typography)}>{syntax.name}</span>
                    {tagline && (
                      <span className={styles.cardTagline}>{tagline}</span>
                    )}
                  </span>

                  <span className={styles.cardFoot}>
                    <span className={styles.cardMeta}>
                      {version ? (
                        <span className={styles.versionTag}>{version}</span>
                      ) : null}
                      <span className={styles.cardText}>
                        Updated {formatDate(syntax.updatedAt)}
                      </span>
                    </span>
                    {logo ? (
                      <img className={styles.cardLogo} src={logo} alt="" loading="lazy" />
                    ) : (
                      <Doodle className={styles.cardDoodle} aria-hidden="true" />
                    )}
                  </span>
                </Link>
              );
            })}
          </div>
        </section>
      )}

      {state?.kind === "success" && state.documents.length === 0 && (
        <section className={styles.message}>
          <i className="ri-book-2-line" aria-hidden="true" />
          <h2>No syntax guides yet</h2>
          <p>New language guides will appear here.</p>
        </section>
      )}
    </main>
  );
}
