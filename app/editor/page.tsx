"use client";

import EditorPanel from "../components/Editor/EditorPanel";
import styles from "./editor.module.css";

export default function EditorPage() {
  return (
    <div className={styles.page}>
      <EditorPanel />
    </div>
  );
}
