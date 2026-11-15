"use client";

import { useEffect, useRef, type CSSProperties, type MouseEvent } from "react";
import Link from "next/link";

import styles from "./Resources.module.css";

type Res = {
  name: string;
  desc: string;
  tag: string;
  href: string;
  host?: string;
};

const GROUPS: { title: string; items: Res[] }[] = [
  {
    title: "Official docs",
    items: [
      {
        name: "React",
        desc: "Hooks, components and the reference for every API.",
        tag: "Docs",
        href: "https://react.dev",
        host: "react.dev",
      },
      {
        name: "TypeScript",
        desc: "The handbook and the full language reference.",
        tag: "Docs",
        href: "https://www.typescriptlang.org/docs/",
        host: "typescriptlang.org",
      },
      {
        name: "Next.js",
        desc: "Routing, rendering and data fetching, straight from the team.",
        tag: "Docs",
        href: "https://nextjs.org/docs",
        host: "nextjs.org",
      },
      {
        name: "MDN Web Docs",
        desc: "The reference for JavaScript, HTML, CSS and the web platform.",
        tag: "Docs",
        href: "https://developer.mozilla.org",
        host: "developer.mozilla.org",
      },
    ],
  },
  {
    title: "Specs & references",
    items: [
      {
        name: "ECMAScript specification",
        desc: "What the language actually guarantees, written by the standards committee.",
        tag: "Spec",
        href: "https://tc39.es/ecma262/",
        host: "tc39.es",
      },
      {
        name: "Can I use",
        desc: "Check browser support before trusting a feature.",
        tag: "Tool",
        href: "https://caniuse.com",
        host: "caniuse.com",
      },
      {
        name: "DevDocs",
        desc: "Many docs sets in one fast, searchable place.",
        tag: "Tool",
        href: "https://devdocs.io",
        host: "devdocs.io",
      },
    ],
  },
  {
    title: "Search the code",
    items: [
      {
        name: "GitHub code search",
        desc: "How to search real repositories for the way people write something.",
        tag: "Tool",
        href: "https://docs.github.com/en/search-github/github-code-search",
        host: "docs.github.com",
      },
      {
        name: "Sourcegraph",
        desc: "Search across many open-source repositories at once.",
        tag: "Tool",
        href: "https://sourcegraph.com",
        host: "sourcegraph.com",
      },
    ],
  },
  {
    title: "Practice",
    items: [
      {
        name: "javascript.info",
        desc: "A modern JavaScript tutorial that explains the why.",
        tag: "Learn",
        href: "https://javascript.info",
        host: "javascript.info",
      },
      {
        name: "Exercism",
        desc: "Exercises with mentoring, in many languages.",
        tag: "Learn",
        href: "https://exercism.org",
        host: "exercism.org",
      },
    ],
  },
  {
    title: "On Syntaxly",
    items: [
      {
        name: "How it works",
        desc: "How a block gets from the docs onto the page.",
        tag: "Page",
        href: "/us/how-it-works",
      },
      {
        name: "Download",
        desc: "The apps that are in the making.",
        tag: "Page",
        href: "/us/download",
      },
      {
        name: "Terms of Use",
        desc: "The rules for using Syntaxly.",
        tag: "Legal",
        href: "/us/terms",
      },
      {
        name: "Privacy Policy",
        desc: "What happens to your information.",
        tag: "Legal",
        href: "/us/privacy",
      },
      {
        name: "Brand",
        desc: "The logo, colors, type and voice.",
        tag: "Page",
        href: "/us/brand",
      },
    ],
  },
];

const TITLE_TONES = [
  "#ffd84d",
  "#ff7ab8",
  "#8ab6ff",
  "#ff9a5c",
  "#b5f23d",
  "#ffffff",
  "#ffd84d",
  "#ff7ab8",
  "#8ab6ff",
];

const titleLetters = (text: string, line: number) => {
  let index = 0;

  return text.split(" ").map((word, wordIndex, words) => (
    <span key={wordIndex}>
      <span className={styles.word}>
        {word.split("").map((letter) => {
          const i = index++;

          return (
            <span
              key={i}
              aria-hidden="true"
              className={styles.letter}
              style={
                {
                  "--i": i,
                  "--l": line,
                  "--tone": TITLE_TONES[i % TITLE_TONES.length],
                } as CSSProperties
              }
            >
              {letter}
            </span>
          );
        })}
      </span>
      {wordIndex < words.length - 1 ? " " : ""}
    </span>
  ));
};

const at = (seconds: number) => ({ "--delay": `${seconds}s` }) as CSSProperties;

function Meta({
  n,
  title,
  count,
}: {
  n: number;
  title: string;
  count: number;
}) {
  return (
    <div
      className={`${styles.meta} ${styles.reveal} ${styles.wipe} ${
        n % 2 ? styles.right : styles.left
      }`}
      data-reveal
    >
      <div className={styles.metaInner}>
        <div>
          <div className={styles.metaNum}>{n}</div>
          <h2 className={styles.metaTitle}>{title}</h2>
        </div>
        <span className={styles.metaCount}>
          {count} {count === 1 ? "link" : "links"}
        </span>
      </div>
    </div>
  );
}

export default function Resources() {
  const root = useRef<HTMLElement>(null);

  const trackPointer = (e: MouseEvent<HTMLDivElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    e.currentTarget.style.setProperty("--mx", `${e.clientX - rect.left}px`);
    e.currentTarget.style.setProperty("--my", `${e.clientY - rect.top}px`);
  };

  useEffect(() => {
    const els = root.current?.querySelectorAll("[data-reveal]");

    if (!els) return;

    const io = new IntersectionObserver(
      (entries) =>
        entries.forEach((e) => {
          if (e.isIntersecting) {
            e.target.setAttribute("data-in", "");
            io.unobserve(e.target);
          }
        }),
      { threshold: 0.2 },
    );

    const arm = setTimeout(() => {
      els.forEach((el) => io.observe(el));
    }, 1000);

    return () => {
      clearTimeout(arm);
      io.disconnect();
    };
  }, []);

  return (
    <main className={styles.page} ref={root}>
      <section className={styles.hero}>
        <aside className={styles.rail}>
          <span className={styles.railName}>RESOURCES</span>
        </aside>

        <div className={styles.heroMain} onMouseMove={trackPointer}>
          <div className={styles.orb} />
          <span
            className={`${styles.blob} ${styles.blobPink}`}
            aria-hidden="true"
          />
          <span
            className={`${styles.blob} ${styles.blobBlue}`}
            aria-hidden="true"
          />

          <div className={styles.heroInner}>
            <h1 className={styles.title} aria-label="Read the source.">
              <span className={styles.line}>
                <span style={{ animationDelay: "0.2s" }}>
                  {titleLetters("Read the", 0)}
                </span>
              </span>

              <span className={styles.line}>
                <span style={{ animationDelay: "0.32s" }}>
                  <em className={styles.hl}>{titleLetters("source.", 1)}</em>
                  <span className={styles.sticker} aria-hidden="true">
                    curated links
                  </span>
                </span>
              </span>
            </h1>

            <div className={styles.heroFoot}>
              <p className={styles.lead}>
                The official docs, specs and tools behind every block. Start
                here when a snippet isn&apos;t enough.
              </p>

              <a
                href="#list"
                className={`${styles.btn} ${styles.btnA} ${styles.heroBtn}`}
              >
                Browse
                <i className="ri-arrow-down-line" style={{ fontSize: 18, fontWeight: "bold" }} />
              </a>
            </div>
          </div>
        </div>
      </section>

      <div id="list">
        {GROUPS.map((g, gi) => (
          <section key={g.title}>
            <Meta n={gi + 1} title={g.title} count={g.items.length} />

            <div className={styles.rows}>
              {g.items.map((r, i) => {
                const external = Boolean(r.host);

                return external ? (
                  <a
                    key={r.name}
                    href={r.href}
                    className={styles.row}
                    data-reveal
                    style={{ "--d": i } as CSSProperties}
                    target="_blank"
                    rel="noopener noreferrer"
                  >
                    <span className={styles.mark}>{r.name[0]}</span>

                    <span className={styles.rowBody}>
                      <b className={styles.rowName}>{r.name}</b>
                      <span className={styles.rowDesc}>{r.desc}</span>
                    </span>

                    <span className={styles.tag}>{r.tag}</span>

                    <span className={styles.host}>{r.host ?? "syntaxly"}</span>

                    <i
                      className="ri-arrow-right-up-line"
                      style={{ fontSize: 22, fontWeight: "bold" }}
                      className={styles.arrow}
                      aria-hidden="true"
                    />
                  </a>
                ) : (
                  <Link
                    key={r.name}
                    href={r.href}
                    className={styles.row}
                    data-reveal
                    style={{ "--d": i } as CSSProperties}
                  >
                    <span className={styles.mark}>{r.name[0]}</span>

                    <span className={styles.rowBody}>
                      <b className={styles.rowName}>{r.name}</b>
                      <span className={styles.rowDesc}>{r.desc}</span>
                    </span>

                    <span className={styles.tag}>{r.tag}</span>

                    <span className={styles.host}>{r.host ?? "syntaxly"}</span>

                    <i
                      className="ri-arrow-right-up-line"
                      style={{ fontSize: 22, fontWeight: "bold" }}
                      className={styles.arrow}
                      aria-hidden="true"
                    />
                  </Link>
                );
              })}
            </div>
          </section>
        ))}
      </div>

      <p
        className={`${styles.note} ${styles.reveal} ${styles.fade} ${styles.right}`}
        data-reveal
        style={at(0)}
      >
        Links marked with a domain open other websites. Syntaxly is independent
        and is not affiliated with or endorsed by any of them.
      </p>

      <section className={styles.cta}>
        <h2 className={styles.ctaTitle} data-reveal>
          <span className={styles.mask}>
            <span className={styles.maskIn}>Found a better source?</span>
          </span>
        </h2>

        <div className={styles.ctaBtns}>
          <Link
            href="/contact"
            className={`${styles.btn} ${styles.btnA} ${styles.reveal} ${styles.wipe} ${styles.right}`}
            data-reveal
            style={at(0.4)}
          >
            Tell us
            <i className="ri-arrow-right-up-line" style={{ fontSize: 18, fontWeight: "bold" }} />
          </Link>

          <Link
            href="/syntax"
            className={`${styles.btn} ${styles.btnB} ${styles.reveal} ${styles.wipe} ${styles.right}`}
            data-reveal
            style={at(0.52)}
          >
            Open Syntaxly
          </Link>
        </div>
      </section>
    </main>
  );
}
