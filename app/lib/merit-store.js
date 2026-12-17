import { ObjectId } from "mongodb";
import { getEditorLevel } from "./merit.js";

const DEFAULT_ADMIN_PROJECTION = {
  name: 1,
  permission: 1,
  meritPoints: 1,
  stats: 1,
};

/**
 * Resolves an admin document from a signed session regardless of whether
 * MongoDB stores `_id` as an ObjectId, string, or number.
 */
export async function findAdminForSession(
  db,
  session,
  projection = DEFAULT_ADMIN_PROJECTION,
) {
  if (!session || typeof session !== "object") return null;

  const admins = db.collection("admins");
  const idStr = typeof session.id === "string" ? session.id.trim() : "";

  if (idStr) {
    if (/^[a-f\d]{24}$/i.test(idStr)) {
      const byObjectId = await admins.findOne(
        { _id: new ObjectId(idStr) },
        { projection },
      );
      if (byObjectId) return byObjectId;
    }

    const byStringId = await admins.findOne({ _id: idStr }, { projection });
    if (byStringId) return byStringId;

    if (/^\d+$/.test(idStr)) {
      const numericId = Number(idStr);
      if (Number.isSafeInteger(numericId)) {
        const byNumericId = await admins.findOne(
          { _id: numericId },
          { projection },
        );
        if (byNumericId) return byNumericId;
      }
    }
  }

  const normalizedName =
    typeof session.name === "string" ? session.name.trim().toUpperCase() : "";
  if (normalizedName) {
    const byName = await admins.findOne(
      { name: normalizedName },
      { projection },
    );
    if (byName) return byName;
  }

  return null;
}

/**
 * Applies a merit delta to an admin/editor record and merges updated
 * contributor totals for a syntax document.
 */
export async function applyEditorMerit(db, session, delta, existingContributors = []) {
  const admin = await findAdminForSession(db, session);
  if (!admin) {
    return { admin: null, contributors: existingContributors };
  }

  const admins = db.collection("admins");
  const adminIdStr = String(admin._id);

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
    { _id: admin._id },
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
    const idx = list.findIndex(
      (c) => c && (c.adminId === adminIdStr || c.name === admin.name),
    );
    const now = new Date();

    if (idx >= 0) {
      const prev = list[idx];
      list[idx] = {
        adminId: adminIdStr,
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
        adminId: adminIdStr,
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
      id: adminIdStr,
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

  const rawIds = contributors
    .map((c) => c?.adminId)
    .filter((id) => typeof id === "string" && id.trim().length > 0);

  const queryIds = [];
  for (const id of rawIds) {
    queryIds.push(id);
    if (/^[a-f\d]{24}$/i.test(id)) {
      queryIds.push(new ObjectId(id));
    }
  }

  const adminMap = new Map();
  if (queryIds.length > 0) {
    const admins = await db
      .collection("admins")
      .find(
        { _id: { $in: queryIds } },
        { projection: { name: 1, permission: 1, meritPoints: 1 } },
      )
      .toArray();

    for (const admin of admins) {
      const totalPoints =
        typeof admin.meritPoints === "number" ? admin.meritPoints : 0;
      adminMap.set(String(admin._id), {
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
