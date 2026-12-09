"use client";

import {
  useEffect,
  useMemo,
  useRef,
  useState,
  type CSSProperties,
  type MouseEvent,
} from "react";
import Link from "next/link";
import styles from "./Faq.module.css";
import HeroBoxGlow from "../HeroBoxGlow";
import { Underline } from "../../ui/HandDrawn";

type Item = {
  cat: string;
  q: string;
  a: string;
  keys?: string[][];
  link?: [string, string];
};

const CATS = [
  "All",
  "General",
  "Using it",
  "Keyboard",
  "Content",
  "Apps & privacy",
];

const ITEMS: Item[] = [
  {
    cat: "General",
    q: "What is Syntaxly?",
    a: "A syntax cheatsheet for programming. Topics sit in columns, syntaxes sit in blocks, and every block opens a short breakdown: what it is, how it's used, an example and a tip.",
  },
  {
    cat: "General",
    q: "Who is it for?",
    a: "Anyone who understands the concepts but blanks on the exact spelling, usually after a few months away from a language or framework.",
  },
  {
    cat: "General",
    q: "Is it free?",
    a: "Yes. Syntaxly has no accounts, no sign-up and no paywall right now.",
  },
  {
    cat: "General",
    q: "Do I need an account?",
    a: "No. Open it and start looking things up. Your theme and font size can stay in your browser.",
  },
  {
    cat: "Using it",
    q: "How do I find a syntax fast?",
    a: "Open search. It scans every column and matches both titles and code, so you can look up `useRef` or `=>` equally well.",
    keys: [["Ctrl", "K"]],
  },
  {
    cat: "Using it",
    q: "What does the unique filter do?",
    a: "It hides the syntax every language shares and keeps only the pieces unique to this one, so you see what is actually worth relearning.",
    keys: [["Ctrl", "U"]],
  },
  {
    cat: "Using it",
    q: "What is Overview mode?",
    a: "It collapses every column into a narrow strip so you can see the whole language at once. Click a column to expand it again.",
  },
  {
    cat: "Using it",
    q: "Can I copy the code?",
    a: "Yes. Every block has a copy button, and you may use the snippets in your own projects.",
    link: ["/us/terms", "Read the Terms of Use"],
  },
  {
    cat: "Keyboard",
    q: "Which shortcuts are there?",
    a: "Search, the unique filter, focus mode, font size, moving between blocks and columns, and Esc to close or deselect.",
    keys: [
      ["Ctrl", "K"],
      ["Ctrl", "U"],
      ["Ctrl", "Shift", "F"],
      ["+"],
      ["-"],
      ["←", "→", "↑", "↓"],
      ["Esc"],
    ],
  },
  {
    cat: "Keyboard",
    q: "Can I use it without a mouse?",
    a: "Yes. The arrow keys move between blocks and columns, and the page follows your selection.",
  },
  {
    cat: "Content",
    q: "Where does the content come from?",
    a: "Official documentation first, then real code from open-source projects, distilled into the shortest correct form.",
    link: ["/us/how-it-works", "See how we write it"],
  },
  {
    cat: "Content",
    q: "A snippet looks wrong. What now?",
    a: "Tell us through the contact page with the block name and what you expected. Syntax changes between versions, so also check the official docs for the one you use.",
    link: ["/us/contact", "Get in touch"],
  },
  {
    cat: "Content",
    q: "Which languages are covered?",
    a: "JavaScript and React for now, with TypeScript-specific syntax marked. More languages and libraries are planned, starting with the familiar ones.",
  },
  {
    cat: "Apps & privacy",
    q: "Is there an app?",
    a: "Not yet. Windows, iOS and Android versions are in the making. The web version works today on any screen.",
    link: ["/us/download", "See the download page"],
  },
  {
    cat: "Apps & privacy",
    q: "What do you store about me?",
    a: "Nothing personal by default. Preferences like theme and font size can stay in your browser.",
    link: ["/us/privacy", "Read the Privacy Policy"],
  },
];

const LEAD =
  "The short version of everything people ask about Syntaxly. Search, or pick a column.";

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
  "#ff9a5c",
];

const ROW_TONES = ["#ffd84d", "#ff7ab8", "#8ab6ff"];

const at = (seconds: number) => ({ "--delay": `${seconds}s` }) as CSSProperties;

const trackPointer = (e: MouseEvent<HTMLElement>) => {
  const rect = e.currentTarget.getBoundingClientRect();
  e.currentTarget.style.setProperty("--mx", `${e.clientX - rect.left}px`);
  e.currentTarget.style.setProperty("--my", `${e.clientY - rect.top}px`);
};

const letters = (text: string, line: number) => {
  let n = 0;

  return text.split(" ").map((word, w, all) => (
    <span key={w}>
      <span className={styles.word}>
        {word.split("").map((letter) => {
          const i = n++;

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
      {w < all.length - 1 ? " " : ""}
    </span>
  ));
};

function Hl({ text, q }: { text: string; q: string }) {
  const i = q ? text.toLowerCase().indexOf(q) : -1;

  if (i === -1) return <>{text}</>;

  return (
    <>
      {text.slice(0, i)}
      <mark className={styles.mark}>{text.slice(i, i + q.length)}</mark>
      {text.slice(i + q.length)}
    </>
  );
}

function Rich({ text }: { text: string }) {
  return (
    <>
      {text.split(/(`[^`]+`)/g).map((p, i) =>
        p.startsWith("`") ? (
          <code key={i} className={styles.code}>
            {p.slice(1, -1)}
          </code>
        ) : (
          <span key={i}>{p}</span>
        ),
      )}
    </>
  );
}

export default function Faq() {
  const [query, setQuery] = useState("");
  const [cat, setCat] = useState("All");
  const [open, setOpen] = useState<number | null>(null);
  const input = useRef<HTMLInputElement>(null);
  const rootRef = useRef<HTMLElement>(null);
  const ioRef = useRef<IntersectionObserver | null>(null);
  const chipsRef = useRef<HTMLDivElement>(null);
  const chipRefs = useRef<(HTMLButtonElement | null)[]>([]);

  const q = query.trim().toLowerCase();

  const list = useMemo(
    () =>
      ITEMS.map((it, id) => ({ ...it, id })).filter(
        (it) =>
          (cat === "All" || it.cat === cat) &&
          (!q ||
            it.q.toLowerCase().includes(q) ||
            it.a.toLowerCase().includes(q)),
      ),
    [cat, q],
  );

  const counts = useMemo(() => {
    const m: Record<string, number> = { All: ITEMS.length };

    ITEMS.forEach((i) => {
      m[i.cat] = (m[i.cat] ?? 0) + 1;
    });

    return m;
  }, []);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const typing =
        e.target instanceof HTMLInputElement ||
        e.target instanceof HTMLTextAreaElement;

      if (e.key === "/" && !typing) {
        e.preventDefault();
        input.current?.focus();
      }
    };

    window.addEventListener("keydown", onKey);

    return () => window.removeEventListener("keydown", onKey);
  }, []);

  useEffect(() => {
    const root = rootRef.current;

    if (!root) return;

    const io = new IntersectionObserver(
      (entries) =>
        entries.forEach((e) => {
          if (e.isIntersecting) {
            e.target.setAttribute("data-in", "");
            io.unobserve(e.target);
          }
        }),
      { threshold: 0.15 },
    );

    const arm = setTimeout(() => {
      ioRef.current = io;
      root.querySelectorAll("[data-reveal]").forEach((el) => io.observe(el));
    }, 1000);

    const openFirst = setTimeout(
      () => setOpen((current) => current ?? 0),
      1900,
    );

    return () => {
      clearTimeout(arm);
      clearTimeout(openFirst);
      io.disconnect();
      ioRef.current = null;
    };
  }, []);

  useEffect(() => {
    const el = rootRef.current;
    if (!el) return;

    let frame = 0;

    const update = () => {
      frame = 0;
      const y = window.scrollY;
      const vh = window.innerHeight;
      const max = Math.max(1, el.offsetHeight - vh);

      el.style.setProperty("--hp", Math.min(1, y / vh).toFixed(4));
      el.style.setProperty("--pp", Math.min(1, y / max).toFixed(4));
    };

    const onScroll = () => {
      if (!frame) frame = requestAnimationFrame(update);
    };

    update();
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onScroll);

    return () => {
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", onScroll);
      if (frame) cancelAnimationFrame(frame);
    };
  }, []);

  useEffect(() => {
    const wrap = chipsRef.current;
    const el = chipRefs.current[CATS.indexOf(cat)];
    if (!wrap || !el) return;

    const place = (snap: boolean) => {
      if (snap) wrap.style.setProperty("--pt", "0s");

      wrap.style.setProperty("--tx", `${el.offsetLeft}px`);
      wrap.style.setProperty("--ty", `${el.offsetTop}px`);
      wrap.style.setProperty("--tw", `${el.offsetWidth}px`);
      wrap.style.setProperty("--th", `${el.offsetHeight}px`);
      wrap.style.setProperty("--to", "1");

      if (snap) {
        requestAnimationFrame(() =>
          requestAnimationFrame(() => wrap.style.removeProperty("--pt")),
        );
      }
    };

    place(wrap.style.getPropertyValue("--to") !== "1");

    const onResize = () => place(true);
    window.addEventListener("resize", onResize);
    document.fonts?.ready.then(onResize);

    return () => window.removeEventListener("resize", onResize);
  }, [cat]);

  const watch = (el: HTMLElement | null) => {
    if (el && ioRef.current && !el.hasAttribute("data-in")) {
      ioRef.current.observe(el);
    }
  };

  return (
    <main className={styles.page} ref={rootRef}>
      <span className={`${styles.decor} ${styles.d1}`} aria-hidden="true" />
      <span className={`${styles.decor} ${styles.d2}`} aria-hidden="true" />
      <span className={`${styles.decor} ${styles.d3}`} aria-hidden="true" />

      <header className={styles.hero}>
        <div className={styles.orb} />
        <HeroBoxGlow maskedGrid />

        <div className={styles.heroInner}>
          <h1 className={styles.title} aria-label="Questions, answered.">
            <span className={styles.line}>{letters("Questions,", 0)}</span>

            <span className={styles.line}>
              <em className={styles.hl}>{letters("answered.", 1)}</em>
              <span className={styles.sticker} aria-hidden="true">
                ask away
              </span>
            </span>
          </h1>

          <p className={styles.lead}>
            {LEAD.split(" ").map((word, i) => (
              <span key={i}>
                <span
                  className={styles.leadWord}
                  style={{ "--i": i } as CSSProperties}
                >
                  {word}
                </span>{" "}
              </span>
            ))}
          </p>
        </div>
      </header>

      <div className={styles.searchBar}>
        <div className={styles.searchInner}>
          <i className="ri-search-line" style={{ fontSize: 22 }} />

          <input
            ref={input}
            className={styles.input}
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Escape") {
                setQuery("");
                e.currentTarget.blur();
              }
            }}
            placeholder="SEARCH QUESTIONS..."
            spellCheck={false}
            aria-label="Search the FAQ"
          />

          {query ? (
            <button
              className={styles.clear}
              onClick={() => setQuery("")}
              aria-label="Clear search"
            >
              <i className="ri-close-line" style={{ fontSize: 16, fontWeight: "bold" }} />
            </button>
          ) : (
            <kbd className={styles.slash}>/</kbd>
          )}

          <span className={styles.count}>
            {list.length} of {ITEMS.length}
          </span>
        </div>
      </div>

      <div className={styles.chips} role="group" aria-label="Filter by topic">
        <div ref={chipsRef} className={styles.chipsInner}>
          <span className={styles.chipPill} aria-hidden="true" />

          {CATS.map((c, ci) => (
            <button
              key={c}
              ref={(node) => {
                chipRefs.current[ci] = node;
              }}
              className={`${styles.chip} ${cat === c ? styles.chipOn : ""}`}
              style={{ "--c": ci } as CSSProperties}
              onClick={() => setCat(c)}
              aria-pressed={cat === c}
            >
              {c}
              <span>{counts[c]}</span>
            </button>
          ))}
        </div>
      </div>

      <section className={styles.list}>
        {list.length === 0 && (
          <div className={styles.empty}>
            <span className={styles.emptyCode}>NO QUESTIONS MATCH</span>
            <span className={styles.emptyQ}>{query}</span>

            <Link href="/contact" className={styles.emptyLink}>
              Ask it yourself
              <i className="ri-arrow-right-up-line" style={{ fontSize: 16, fontWeight: "bold" }} />
            </Link>
          </div>
        )}

        {list.map((it, n) => {
          const isOpen = open === it.id || list.length === 1;

          return (
            <div
              key={it.id}
              ref={watch}
              data-reveal
              className={`${styles.item} ${isOpen ? styles.itemOpen : ""}`}
              style={
                {
                  "--i": Math.min(n, 8),
                  "--tone": ROW_TONES[n % ROW_TONES.length],
                } as CSSProperties
              }
              onMouseMove={trackPointer}
            >
              <h3 className={styles.h3}>
                <button
                  className={styles.q}
                  onClick={() =>
                    setOpen(isOpen && list.length > 1 ? null : it.id)
                  }
                  aria-expanded={isOpen}
                  aria-controls={`faq-${it.id}`}
                  id={`faq-btn-${it.id}`}
                >
                  <span className={styles.num}>
                    {String(n + 1).padStart(2, "0")}
                  </span>

                  <span className={styles.qText}>
                    <Hl text={it.q} q={q} />
                  </span>

                  <span className={styles.plus}>
                    <i className="ri-add-line" style={{ fontSize: 22, fontWeight: "bold" }} />
                  </span>
                </button>
              </h3>

              <div
                id={`faq-${it.id}`}
                role="region"
                aria-labelledby={`faq-btn-${it.id}`}
                className={styles.panel}
              >
                <div className={styles.panelClip}>
                  <div className={styles.ans}>
                    <span className={styles.tab}>{it.cat}</span>

                    <p className={styles.a}>
                      <Rich text={it.a} />
                    </p>

                    {it.keys && (
                      <div className={styles.keys}>
                        {it.keys.map((g, gi) => (
                          <span key={g.join("")} className={styles.group}>
                            {g.map((k, ki) => (
                              <kbd
                                key={k}
                                className={styles.kbd}
                                style={{ "--k": gi * 3 + ki } as CSSProperties}
                              >
                                {k}
                              </kbd>
                            ))}
                          </span>
                        ))}
                      </div>
                    )}

                    {it.link && (
                      <Link href={it.link[0]} className={styles.link}>
                        {it.link[1]}
                        <i className="ri-arrow-right-up-line" style={{ fontSize: 16, fontWeight: "bold" }} />
                      </Link>
                    )}
                  </div>
                </div>
              </div>
            </div>
          );
        })}
      </section>

      <section className={styles.cta}>
        <svg
          className={`${styles.spark} ${styles.s1}`}
          viewBox="0 0 24 24"
          aria-hidden="true"
        >
          <path d="M12 0C13 8 16 11 24 12C16 13 13 16 12 24C11 16 8 13 0 12C8 11 11 8 12 0Z" />
        </svg>
        <svg
          className={`${styles.spark} ${styles.sp2}`}
          viewBox="0 0 24 24"
          aria-hidden="true"
        >
          <path d="M12 0C13 8 16 11 24 12C16 13 13 16 12 24C11 16 8 13 0 12C8 11 11 8 12 0Z" />
        </svg>

        <h2 className={styles.ctaTitle} data-reveal>
          <span className={styles.mask}>
            <span className={styles.maskIn}>Still stuck?</span>
          </span>
        </h2>

        <div className={styles.ctaBtns}>
          <Link
            href="/contact"
            className={`${styles.btn} ${styles.btnA} ${styles.reveal} ${styles.wipe} ${styles.right}`}
            data-reveal
            style={at(0.4)}
          >
            Ask us
            <i className="ri-arrow-right-up-line" style={{ fontSize: 18, fontWeight: "bold" }} />
          </Link>

          <Link
            href="/syntax"
            className={`${styles.btn} ${styles.btnB} ${styles.reveal} ${styles.wipe} ${styles.right}`}
            data-reveal
            style={at(0.52)}
          >
            Open Syntaxly
            <Underline sweep hover />
          </Link>
        </div>
      </section>
    </main>
  );
}