"use client";

import Link from "next/link";
import type { CSSProperties } from "react";
import { useEffect, useState } from "react";
import Navbar from "../components/LandingPage/Navbar/Navbar";
import { getSyntaxDocuments, type SyntaxSummary } from "../lib/syntax";
import styles from "./index.module.css";

const TONES = [
  "var(--primary)",
  "#ffd84d",
  "#ff7ab8",
  "#8ab6ff",
  "#ff9a5c",
  "#b5f23d",
];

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

  return (
    <main className={styles.page}>
      <Navbar />

      <section className={styles.head}>
        <span className={styles.kicker}>/syntax</span>
        <h1 className={styles.title}>
          Pick up where <em className={styles.highlight}>syntax starts.</em>
        </h1>
        <p className={styles.lead}>
          Browse a language or framework to explore its syntax guide.
        </p>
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
        <section className={styles.grid} aria-label="Languages">
          {state.documents.map((syntax, index) => (
            <Link
              className={styles.tile}
              href={`/syntax/${encodeURIComponent(syntax.id)}`}
              key={syntax.id}
              style={
                {
                  "--i": index,
                  "--tone": TONES[index % TONES.length],
                  "--r": `${index % 2 ? 0.5 : -0.5}deg`,
                } as CSSProperties
              }
            >
              <span className={styles.fill} />
              <span className={styles.number}>
                {String(index + 1).padStart(2, "0")}
              </span>
              <span className={styles.cardBody}>
                <span className={styles.cardName}>{syntax.name}</span>
                <span className={styles.cardText}>
                  Updated {formatDate(syntax.updatedAt)}
                </span>
              </span>
              <span className={styles.go} aria-hidden="true">
                <i className="ri-arrow-right-up-line" />
              </span>
            </Link>
          ))}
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
