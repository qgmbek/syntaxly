import { ObjectId } from "mongodb";
import {
  databaseErrorResponse,
  getDatabase,
} from "../../../lib/mongodb.js";
import { getAdminSession } from "../../../lib/admin-auth.js";
import { calculateMeritDelta, ensureDocumentIds } from "../../../lib/merit.js";
import { applyEditorMerit, enrichContributors } from "../../../lib/merit-store.js";
import {
  escapeRegex,
  isBrandInfo,
  isLanguageInfo,
  sanitizeColumnsForStorage,
} from "../../../lib/syntax-validation.js";

export const runtime = "nodejs";

function parseSyntaxId(id) {
  return /^[a-f\d]{24}$/i.test(id) ? new ObjectId(id) : null;
}

export async function GET(_request, { params }) {
  const { id } = await params;
  const objectId = parseSyntaxId(id);
  if (!objectId) {
    return Response.json({ error: "Invalid syntax document ID" }, { status: 400 });
  }

  try {
    const db = await getDatabase();
    const document = await db
      .collection("syntaxes")
      .findOne({ _id: objectId });

    if (!document) {
      return Response.json({ error: "Syntax document not found" }, { status: 404 });
    }

    const { _id, contributors, ...syntax } = document;
    const enrichedContributors = await enrichContributors(db, contributors);
    return Response.json({
      id: _id.toString(),
      ...syntax,
      contributors: enrichedContributors,
    });
  } catch (error) {
    console.error("GET /api/syntax/[id] failed");
    return databaseErrorResponse(error);
  }
}

async function updateSyntaxDocument(request, { params }) {
  const session = getAdminSession(request);
  if (!session) {
    return Response.json({ error: "Admin authentication required" }, { status: 401 });
  }

  const { id } = await params;
  const objectId = parseSyntaxId(id);
  if (!objectId) {
    return Response.json({ error: "Invalid syntax document ID" }, { status: 400 });
  }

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
  if (!isBrandInfo(payload?.brandInfo)) {
    return Response.json({ error: "Invalid brandInfo" }, { status: 400 });
  }
  if (!name || !Array.isArray(payload?.columns)) {
    return Response.json(
      { error: "name and columns are required" },
      { status: 400 },
    );
  }

  if (
    payload.languageInfo !== undefined &&
    (!isLanguageInfo(payload.languageInfo) ||
      payload.languageInfo.name.trim() !== name)
  ) {
    return Response.json(
      { error: "languageInfo must be valid and use the document name" },
      { status: 400 },
    );
  }

  try {
    const db = await getDatabase();
    const syntaxes = db.collection("syntaxes");
    const current = await syntaxes.findOne(
      { _id: objectId },
      { projection: { columns: 1, languageInfo: 1, contributors: 1, brandInfo: 1 } },
    );

    if (!current) {
      return Response.json({ error: "Syntax document not found" }, { status: 404 });
    }

    const conflicting = await syntaxes.findOne({
      _id: { $ne: objectId },
      name: { $regex: new RegExp(`^${escapeRegex(name)}$`, "i") },
    });

    if (conflicting) {
      return Response.json(
        { error: `"${name}" already exists` },
        { status: 409 },
      );
    }

    const nextColumns = ensureDocumentIds(sanitizeColumnsForStorage(payload.columns));
    const delta = calculateMeritDelta(current, {
      columns: nextColumns,
      languageInfo: payload.languageInfo || null,
    });
    const { admin, contributors } = await applyEditorMerit(
      db,
      session,
      delta,
      current.contributors,
    );
    if (!admin) {
      return Response.json(
        { error: "Admin session is no longer valid. Please sign in again." },
        { status: 401 },
      );
    }

    const nextLanguageInfo = payload.languageInfo ?? current.languageInfo ?? null;
    const brandInfo = payload.brandInfo === undefined ? current.brandInfo : payload.brandInfo;

    const update = {
      name,
      columns: nextColumns,
      contributors,
      ...(brandInfo !== undefined ? { brandInfo } : {}),
      updatedAt: new Date(),
      ...(nextLanguageInfo ? { languageInfo: nextLanguageInfo } : {}),
    };
    const updateDocument = {
      $set: update,
      ...(!nextLanguageInfo ? { $unset: { languageInfo: "" } } : {}),
    };
    const result = await syntaxes.updateOne({ _id: objectId }, updateDocument);
    if (!result.matchedCount) {
      return Response.json({ error: "Syntax document not found" }, { status: 404 });
    }

    return Response.json({
      message: `"${name}" updated`,
      columns: nextColumns,
      ...(nextLanguageInfo ? { languageInfo: nextLanguageInfo } : {}),
      merit: delta,
      admin,
    });
  } catch (error) {
    console.error("PUT /api/syntax/[id] failed");
    return databaseErrorResponse(error);
  }
}

export async function PUT(request, context) {
  return updateSyntaxDocument(request, context);
}

export async function PATCH(request, context) {
  return updateSyntaxDocument(request, context);
}

export async function DELETE(request, { params }) {
  const session = getAdminSession(request);
  if (!session) {
    return Response.json({ error: "Admin authentication required" }, { status: 401 });
  }
  if (session.permission !== "ULTIMATE") {
    return Response.json(
      { error: "Only ultimate admins can delete whole syntax documents" },
      { status: 403 },
    );
  }

  const { id } = await params;
  const objectId = parseSyntaxId(id);
  if (!objectId) {
    return Response.json({ error: "Invalid syntax document ID" }, { status: 400 });
  }

  try {
    const result = await (await getDatabase())
      .collection("syntaxes")
      .deleteOne({ _id: objectId });

    if (!result.deletedCount) {
      return Response.json({ error: "Syntax document not found" }, { status: 404 });
    }

    return Response.json({ message: "Syntax document deleted" });
  } catch (error) {
    console.error("DELETE /api/syntax/[id] failed");
    return databaseErrorResponse(error);
  }
}
