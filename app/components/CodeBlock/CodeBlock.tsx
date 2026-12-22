"use client";

import { memo, useEffect, useState } from "react";
import { useDragScroll } from "@/app/utils/useDragScroll";
import styles from "./CodeBlock.module.css";

interface CodeBlockProps {
  code: string;
  language?: string;
  /** number (px) or any CSS length, e.g. "calc(16px * var(--fs-scale, 1))" */
  fontSize?: number | string;
}

const MAX_CACHE = 1500;
const highlightCache = new Map<string, string>();
const pendingQueue = new Map<
  string,
  { code: string; language: string; callbacks: Array<(html: string) => void> }
>();
let flushScheduled = false;

function setCached(key: string, html: string) {
  if (highlightCache.size >= MAX_CACHE) {
    const oldest = highlightCache.keys().next().value;
    if (oldest !== undefined) highlightCache.delete(oldest);
  }
  highlightCache.set(key, html);
}

function flushHighlights() {
  flushScheduled = false;
  if (pendingQueue.size === 0) return;

  const batch = Array.from(pendingQueue.entries());
  pendingQueue.clear();

  fetch("/api/highlight", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      items: batch.map(([key, item]) => ({
        key,
        code: item.code,
        language: item.language,
      })),
    }),
  })
    .then((res) => (res.ok ? res.json() : null))
    .then((data) => {
      if (!data?.results) return;
      const byKey = new Map<string, string>();
      for (const r of data.results as { key: string; html: string }[]) {
        byKey.set(r.key, r.html);
        setCached(r.key, r.html);
      }
      for (const [key, item] of batch) {
        const html = byKey.get(key);
        if (html) {
          for (const cb of item.callbacks) cb(html);
        }
      }
    })
    .catch(() => {});
}

function requestHighlight(
  code: string,
  language: string,
  cb: (html: string) => void,
) {
  const key = `${language}\0${code}`;
  const cached = highlightCache.get(key);
  if (cached !== undefined) {
    cb(cached);
    return () => {};
  }

  let entry = pendingQueue.get(key);
  if (!entry) {
    entry = { code, language, callbacks: [] };
    pendingQueue.set(key, entry);
  }
  entry.callbacks.push(cb);

  if (!flushScheduled) {
    flushScheduled = true;
    queueMicrotask(flushHighlights);
  }

  return () => {
    const current = pendingQueue.get(key);
    if (!current) return;
    current.callbacks = current.callbacks.filter((fn) => fn !== cb);
    if (current.callbacks.length === 0) {
      pendingQueue.delete(key);
    }
  };
}

function CodeBlock({
  code,
  language = "tsx",
  fontSize = 16,
}: CodeBlockProps) {
  const cacheKey = `${language}\0${code}`;
  const [state, setState] = useState<{ key: string; html: string }>(() => ({
    key: cacheKey,
    html: highlightCache.get(cacheKey) ?? "",
  }));
  const { ref, onMouseDown, onMouseMove, onMouseUp, onMouseLeave } =
    useDragScroll();

  useEffect(() => {
    const cached = highlightCache.get(cacheKey);
    if (cached !== undefined) {
      return;
    }

    return requestHighlight(code, language, (nextHtml) => {
      setState({ key: cacheKey, html: nextHtml });
    });
  }, [cacheKey, code, language]);

  const html =
    state.key === cacheKey
      ? state.html
      : (highlightCache.get(cacheKey) ?? "");

  return (
    <div
      ref={ref}
      className={styles.code}
      style={{ fontSize, cursor: "grab" }}
      onMouseDown={onMouseDown}
      onMouseMove={onMouseMove}
      onMouseUp={onMouseUp}
      onMouseLeave={onMouseLeave}
      dangerouslySetInnerHTML={{ __html: html || `<pre>${code}</pre>` }}
    />
  );
}

export default memo(CodeBlock);
