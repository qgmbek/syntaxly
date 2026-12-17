import { ObjectId } from "mongodb";
import { getEditorLevel } from "./merit.js";

/**
 * Applies a merit delta to an admin/editor record and merges updated
 * contributor totals for a syntax document.
 */
export async function applyEditorMerit(db, adminId, delta, existingContributors = []) {
  if (!/^[a-f\d]{24}$/i.test(String(adminId))) {
    return { admin: null, contributors: existingContributors };
  }

  const admins = db.collection("admins");
  const objectId = new ObjectId(String(adminId));
  const admin = await admins.findOne(
    { _id: objectId },
    { projection: { name: 1, permission: 1, meritPoints: 1, stats: 1 } },
  );

  if (!admin) {
    return { admin: null, contributors: existingContributors };
  }

  const currentPoints =
    typeof admin.meritPoints === "number" && Number.isFinite(admin.meritPoints)
      ? admin.meritPoints
      : 0;
  const nextPoints = Math.max(0, currentPoints + delta.points);
  const levelInfo = getEditorLevel(nextPoints);

  const prevStats = admin.stats && typeof admin.stats === "object" ? admin.stats : {};
  const nextStats = {
    columnsAdded: (prevStats.columnsAdded || 0) + delta.columnsAdded,
    boxesAdded: (prevStats.boxesAdded || 0) + delta.boxesAdded,
    fieldsFilled: (prevStats.fieldsFilled || 0) + delta.fieldsFilled,
    charsAdded: (prevStats.charsAdded || 0) + delta.charsAdded,
    deletions: (prevStats.deletions || 0) + delta.deletions,
    typoUpdates: (prevStats.typoUpdates || 0) + delta.typoUpdates,
    shortWordUpdates: (prevStats.shortWordUpdates || 0) + delta.shortWordUpdates,
  };

  await admins.updateOne(
    { _id: objectId },
    {
      $set: {
        meritPoints: nextPoints,
        level: levelInfo.name,
        stats: nextStats,
        updatedAt: new Date(),
      },
    },
  );

  const hasActivity =
    delta.points !== 0 ||
    delta.columnsAdded > 0 ||
    delta.boxesAdded > 0 ||
    delta.fieldsFilled > 0 ||
    delta.charsAdded > 0 ||
    delta.deletions > 0;

  const list = Array.isArray(existingContributors) ? [...existingContributors] : [];
  if (hasActivity) {
    const idx = list.findIndex((c) => c && c.adminId === String(adminId));
    const now = new Date();

    if (idx >= 0) {
      const prev = list[idx];
      list[idx] = {
        adminId: String(adminId),
        name: admin.name,
        points: Math.max(0, (prev.points || 0) + delta.points),
        columnsAdded: (prev.columnsAdded || 0) + delta.columnsAdded,
        boxesAdded: (prev.boxesAdded || 0) + delta.boxesAdded,
        fieldsFilled: (prev.fieldsFilled || 0) + delta.fieldsFilled,
        charsAdded: (prev.charsAdded || 0) + delta.charsAdded,
        deletions: (prev.deletions || 0) + delta.deletions,
        updatedAt: now,
      };
    } else {
      list.push({
        adminId: String(adminId),
        name: admin.name,
        points: Math.max(0, delta.points),
        columnsAdded: delta.columnsAdded,
        boxesAdded: delta.boxesAdded,
        fieldsFilled: delta.fieldsFilled,
        charsAdded: delta.charsAdded,
        deletions: delta.deletions,
        updatedAt: now,
      });
    }
  }

  return {
    admin: {
      id: admin._id.toString(),
      name: admin.name,
      permission: admin.permission,
      meritPoints: nextPoints,
      level: levelInfo,
      stats: nextStats,
    },
    contributors: list.sort((a, b) => (b.points || 0) - (a.points || 0)),
  };
}

/**
 * Enriches document contributor entries with live editor level and total merit
 * from the admins collection (never exposing passwords).
 */
export async function enrichContributors(db, contributors) {
  if (!Array.isArray(contributors) || contributors.length === 0) return [];

  const validIds = contributors
    .map((c) => c?.adminId)
    .filter((id) => typeof id === "string" && /^[a-f\d]{24}$/i.test(id))
    .map((id) => new ObjectId(id));

  const adminMap = new Map();
  if (validIds.length > 0) {
    const admins = await db
      .collection("admins")
      .find(
        { _id: { $in: validIds } },
        { projection: { name: 1, permission: 1, meritPoints: 1 } },
      )
      .toArray();

    for (const admin of admins) {
      const totalPoints =
        typeof admin.meritPoints === "number" ? admin.meritPoints : 0;
      adminMap.set(admin._id.toString(), {
        name: admin.name,
        permission: admin.permission,
        totalPoints,
        level: getEditorLevel(totalPoints),
      });
    }
  }

  return contributors
    .filter((c) => c && typeof c === "object")
    .map((c) => {
      const profile = adminMap.get(c.adminId);
      const docPoints = typeof c.points === "number" ? c.points : 0;
      return {
        adminId: c.adminId || "",
        name: profile?.name || c.name || "Contributor",
        permission: profile?.permission || "EDITOR",
        points: docPoints,
        level: profile?.level || getEditorLevel(docPoints),
        columnsAdded: c.columnsAdded || 0,
        boxesAdded: c.boxesAdded || 0,
        fieldsFilled: c.fieldsFilled || 0,
        charsAdded: c.charsAdded || 0,
        updatedAt: c.updatedAt || null,
      };
    })
    .sort((a, b) => b.points - a.points);
}
