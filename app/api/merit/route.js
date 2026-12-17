import { hasAdminPermission } from "../../lib/admin-auth.js";
import { getEditorLevel } from "../../lib/merit.js";
import { databaseErrorResponse, getDatabase } from "../../lib/mongodb.js";

export const runtime = "nodejs";

export async function GET(request) {
  if (!hasAdminPermission(request)) {
    return Response.json({ error: "Admin authentication required" }, { status: 401 });
  }

  try {
    const admins = await (await getDatabase())
      .collection("admins")
      .find(
        {},
        { projection: { name: 1, permission: 1, meritPoints: 1, stats: 1 } },
      )
      .sort({ meritPoints: -1, name: 1 })
      .toArray();

    const leaderboard = admins.map((admin) => {
      const points =
        typeof admin.meritPoints === "number" && Number.isFinite(admin.meritPoints)
          ? admin.meritPoints
          : 0;

      return {
        id: admin._id.toString(),
        name: admin.name,
        permission: admin.permission,
        meritPoints: points,
        level: getEditorLevel(points),
        stats: admin.stats && typeof admin.stats === "object" ? admin.stats : {},
      };
    });

    return Response.json(
      { leaderboard },
      { headers: { "Cache-Control": "no-store" } },
    );
  } catch (error) {
    console.error("GET /api/merit failed");
    return databaseErrorResponse(error);
  }
}
