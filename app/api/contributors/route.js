import {
  EDITOR_LEVELS,
  MERIT_WEIGHTS,
  getEditorLevel,
} from "../../lib/merit.js";
import { databaseErrorResponse, getDatabase } from "../../lib/mongodb.js";

export const runtime = "nodejs";

function normalizeName(value) {
  return typeof value === "string" ? value.trim().toUpperCase() : "";
}

function safeNumber(value) {
  return typeof value === "number" && Number.isFinite(value) ? value : 0;
}

export async function GET() {
  try {
    const db = await getDatabase();
    const [admins, syntaxes] = await Promise.all([
      db
        .collection("admins")
        .find(
          {},
          { projection: { name: 1, permission: 1, meritPoints: 1, stats: 1 } },
        )
        .sort({ meritPoints: -1, name: 1 })
        .toArray(),
      db
        .collection("syntaxes")
        .find(
          {},
          { projection: { name: 1, brandInfo: 1, contributors: 1, updatedAt: 1 } },
        )
        .sort({ name: 1 })
        .toArray(),
    ]);

    const guidesByAdminId = new Map();
    const guidesByName = new Map();

    for (const syntax of syntaxes) {
      const list = Array.isArray(syntax.contributors) ? syntax.contributors : [];
      const brandColor = syntax.brandInfo?.color ?? null;
      const logo =
        typeof syntax.brandInfo?.logo === "string" &&
        syntax.brandInfo.logo.trimStart().startsWith("<svg")
          ? syntax.brandInfo.logo
          : null;

      for (const entry of list) {
        if (!entry || typeof entry !== "object") continue;
        const guideSummary = {
          id: syntax._id.toString(),
          name: syntax.name,
          points: safeNumber(entry.points),
          columnsAdded: safeNumber(entry.columnsAdded),
          boxesAdded: safeNumber(entry.boxesAdded),
          fieldsFilled: safeNumber(entry.fieldsFilled),
          charsAdded: safeNumber(entry.charsAdded),
          brandColor,
          logo,
        };

        const adminId =
          typeof entry.adminId === "string" ? entry.adminId.trim() : "";
        if (adminId) {
          const existing = guidesByAdminId.get(adminId) ?? [];
          existing.push(guideSummary);
          guidesByAdminId.set(adminId, existing);
        }

        const keyName = normalizeName(entry.name);
        if (keyName) {
          const existing = guidesByName.get(keyName) ?? [];
          existing.push(guideSummary);
          guidesByName.set(keyName, existing);
        }
      }
    }

    const contributors = admins.map((admin) => {
      const id = admin._id.toString();
      const nameKey = normalizeName(admin.name);
      const points = Math.max(0, safeNumber(admin.meritPoints));
      const rawStats =
        admin.stats && typeof admin.stats === "object" ? admin.stats : {};

      const matchedById = guidesByAdminId.get(id) ?? [];
      const matchedByName = guidesByName.get(nameKey) ?? [];
      const seenGuides = new Set();
      const languages = [...matchedById, ...matchedByName]
        .filter((item) => {
          if (seenGuides.has(item.id)) return false;
          seenGuides.add(item.id);
          return true;
        })
        .sort((a, b) => b.points - a.points || a.name.localeCompare(b.name));

      return {
        id,
        name: admin.name || "Contributor",
        permission: admin.permission === "ULTIMATE" ? "ULTIMATE" : "EDITOR",
        meritPoints: points,
        level: getEditorLevel(points),
        stats: {
          columnsAdded: safeNumber(rawStats.columnsAdded),
          boxesAdded: safeNumber(rawStats.boxesAdded),
          fieldsFilled: safeNumber(rawStats.fieldsFilled),
          charsAdded: safeNumber(rawStats.charsAdded),
          deletions: safeNumber(rawStats.deletions),
          typoUpdates: safeNumber(rawStats.typoUpdates),
          shortWordUpdates: safeNumber(rawStats.shortWordUpdates),
        },
        languages,
      };
    });

    const summary = contributors.reduce(
      (acc, person) => {
        acc.totalPoints += person.meritPoints;
        acc.totalColumns += person.stats.columnsAdded;
        acc.totalBoxes += person.stats.boxesAdded;
        acc.totalFields += person.stats.fieldsFilled;
        acc.totalChars += person.stats.charsAdded;
        acc.totalTypos += person.stats.typoUpdates;
        return acc;
      },
      {
        totalContributors: contributors.length,
        totalGuides: syntaxes.length,
        totalPoints: 0,
        totalColumns: 0,
        totalBoxes: 0,
        totalFields: 0,
        totalChars: 0,
        totalTypos: 0,
      },
    );

    return Response.json(
      {
        contributors,
        summary,
        levels: EDITOR_LEVELS,
        weights: MERIT_WEIGHTS,
      },
      { headers: { "Cache-Control": "no-store" } },
    );
  } catch (error) {
    console.error("GET /api/contributors failed");
    return databaseErrorResponse(error);
  }
}
