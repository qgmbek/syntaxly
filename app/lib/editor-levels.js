export const EDITOR_LEVELS = [
  { name: "Beginner", minPoints: 0, nextPoints: 1000 },
  { name: "Apprentice", minPoints: 1000, nextPoints: 5000 },
  { name: "Architect", minPoints: 5000, nextPoints: 10000 },
  { name: "Wizard", minPoints: 10000, nextPoints: 100000 },
  { name: "Grandmaster", minPoints: 100000, nextPoints: null },
];

export function getEditorLevel(points = 0) {
  const safePoints = Math.max(0, Number.isFinite(points) ? Math.floor(points) : 0);
  const current = EDITOR_LEVELS.reduce(
    (level, tier) => safePoints >= tier.minPoints ? tier : level,
    EDITOR_LEVELS[0],
  );
  const progress = current.nextPoints === null ? 100 : Math.min(
    100,
    Math.max(0, Math.round(
      ((safePoints - current.minPoints) / (current.nextPoints - current.minPoints)) * 100,
    )),
  );
  return { ...current, progress };
}
