import { getDatabase } from "../../lib/mongodb.js";

export const runtime = "nodejs";

function escapeRegex(value) {
  return value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

export async function POST(request) {
  let payload;
  try {
    payload = await request.json();
  } catch {
    return Response.json(
      { error: "Request body must be valid JSON" },
      { status: 400 },
    );
  }

  const name = typeof payload?.name === "string" ? payload.name.trim() : "";
  if (!name || !Array.isArray(payload?.columns)) {
    return Response.json(
      { error: "name and columns are required" },
      { status: 400 },
    );
  }

  try {
    const syntaxes = (await getDatabase()).collection("syntaxes");
    const existing = await syntaxes.findOne({
      name: { $regex: new RegExp(`^${escapeRegex(name)}$`, "i") },
    });

    if (existing) {
      return Response.json(
        { error: `"${name}" already exists` },
        { status: 409 },
      );
    }

    const now = new Date();
    const result = await syntaxes.insertOne({
      name,
      columns: payload.columns,
      createdAt: now,
      updatedAt: now,
    });

    return Response.json(
      { message: `"${name}" saved`, id: result.insertedId },
      { status: 201 },
    );
  } catch {
    console.error("POST /api/syntax failed");
    return Response.json({ error: "Internal server error" }, { status: 500 });
  }
}
