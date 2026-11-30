"use client";

import Link from "next/link";
import { useParams } from "next/navigation";
import { useEffect, useState } from "react";
import SyntaxDocumentViewer from "../SyntaxDocumentViewer";
import {
  getSyntaxDocumentById,
  type SyntaxDocument,
} from "../../lib/syntax";
import styles from "./page.module.css";

type LoadState =
  | { id: string; document: SyntaxDocument }
  | { id: string; error: string };

export default function SyntaxLanguagePage() {
  const { id } = useParams<{ id: string }>();
  const [state, setState] = useState<LoadState | null>(null);

  useEffect(() => {
    let cancelled = false;

    getSyntaxDocumentById(id)
      .then((document) => {
        if (!cancelled) setState({ id, document });
      })
      .catch((error: unknown) => {
        if (cancelled) return;
        setState({
          id,
          error:
            error instanceof Error
              ? error.message
              : "Could not load this syntax document.",
        });
      });

    return () => {
      cancelled = true;
    };
  }, [id]);

  if (state?.id !== id) {
    return (
      <main className={styles.page}>
        <p role="status">Loading syntax guide…</p>
      </main>
    );
  }

  if ("error" in state) {
    return (
      <main className={styles.page}>
        <section className={styles.message} role="alert">
          <span className={styles.eyebrow}>SYNTAX GUIDE</span>
          <h1>Couldn’t open this guide</h1>
          <p>{state.error}</p>
          <Link href="/syntax">Back to all languages</Link>
        </section>
      </main>
    );
  }

  return <SyntaxDocumentViewer key={state.document.id} document={state.document} />;
}
