"use client";

import { useEffect, useRef } from "react";

import styles from "./HeroBoxGlow.module.css";

interface HeroBoxGlowProps {
  maskedGrid?: boolean;
}

export default function HeroBoxGlow({ maskedGrid = false }: HeroBoxGlowProps) {
  const rootRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const root = rootRef.current;
    const container = root?.parentElement;
    if (!root || !container) return;

    const reducedMotion = window.matchMedia(
      "(prefers-reduced-motion: reduce)",
    ).matches;

    if (reducedMotion) {
      const onMove = (e: globalThis.MouseEvent) => {
        const rect = container.getBoundingClientRect();
        root.style.setProperty("--mx", `${e.clientX - rect.left}px`);
        root.style.setProperty("--my", `${e.clientY - rect.top}px`);
        root.dataset.hover = "true";
      };

      const onLeave = () => {
        delete root.dataset.hover;
      };

      container.addEventListener("mousemove", onMove, { passive: true });
      container.addEventListener("mouseleave", onLeave);

      return () => {
        container.removeEventListener("mousemove", onMove);
        container.removeEventListener("mouseleave", onLeave);
      };
    }

    let hovering = false;
    let targetX = container.clientWidth * 0.68;
    let targetY = container.clientHeight * 0.42;
    let currentX = targetX;
    let currentY = targetY;
    let glowOpacity = 0.6;
    let frame = 0;
    const start = performance.now();

    const onMove = (e: globalThis.MouseEvent) => {
      const rect = container.getBoundingClientRect();
      targetX = e.clientX - rect.left;
      targetY = e.clientY - rect.top;
      hovering = true;
      root.dataset.hover = "true";
    };

    const onLeave = () => {
      hovering = false;
      delete root.dataset.hover;
    };

    const tick = (now: number) => {
      const t = (now - start) / 1000;
      const w = container.clientWidth || 1;
      const h = container.clientHeight || 1;

      if (!hovering) {
        targetX = w * 0.66 + Math.cos(t * 0.55) * Math.min(180, w * 0.16);
        targetY = h * 0.42 + Math.sin(t * 0.8) * Math.min(110, h * 0.14);
      }

      const ease = hovering ? 0.14 : 0.045;
      currentX += (targetX - currentX) * ease;
      currentY += (targetY - currentY) * ease;
      glowOpacity += ((hovering ? 1 : 0.62) - glowOpacity) * 0.08;

      const driftX = hovering ? Math.sin(t * 1.9) * 8 : 0;
      const driftY = hovering ? Math.cos(t * 1.5) * 8 : 0;
      const radius = 250 + Math.sin(t * 2.1) * 34;

      const cycle = (t % 2.6) / 2.6;
      const waveProgress = 1 - Math.pow(1 - cycle, 3);
      const waveOpacity =
        Math.min(1, cycle * 4.5) * Math.pow(1 - cycle, 1.4) * 0.65;

      root.style.setProperty("--mx", `${(currentX + driftX).toFixed(1)}px`);
      root.style.setProperty("--my", `${(currentY + driftY).toFixed(1)}px`);
      root.style.setProperty("--r", `${radius.toFixed(1)}px`);
      root.style.setProperty("--glow-o", glowOpacity.toFixed(3));
      root.style.setProperty("--wave", `${(waveProgress * 105).toFixed(1)}%`);
      root.style.setProperty("--wave-o", waveOpacity.toFixed(3));

      frame = requestAnimationFrame(tick);
    };

    container.addEventListener("mousemove", onMove, { passive: true });
    container.addEventListener("mouseleave", onLeave);
    frame = requestAnimationFrame(tick);

    return () => {
      container.removeEventListener("mousemove", onMove);
      container.removeEventListener("mouseleave", onLeave);
      cancelAnimationFrame(frame);
    };
  }, []);

  return (
    <div ref={rootRef} className={styles.root} aria-hidden="true">
      <div className={styles.glow} />
      <div className={styles.ping} />
      <div
        className={`${styles.grid} ${maskedGrid ? styles.gridMasked : ""}`}
      />
    </div>
  );
}
