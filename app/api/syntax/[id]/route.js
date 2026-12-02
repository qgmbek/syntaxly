import { ObjectId } from "mongodb";
import {
  databaseErrorResponse,
  getDatabase,
} from "../../../lib/mongodb.js";
import { hasAdminPermission } from "../../../lib/admin-auth.js";

export const runtime = "nodejs";

function escapeRegex(value) {
  return value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

function isLanguageInfo(value) {
  if (!value || typeof value !== "object" || Array.isArray(value)) return false;

  const stringFields = [
    "name",
    "tagline",
    "description",
    "category",
    "createdBy",
    "latestVersion",
    "license",
    "website",
    "githubStars",
    "weeklyDownloads",
    "history",
    "popularityRank",
    "ecosystem",
  ];

  return (
    stringFields.every((field) => typeof value[field] === "string") &&
    Number.isInteger(value.yearCreated) &&
    value.yearCreated >= 0 &&
    value.yearCreated <= 9999 &&
    ["usedBy", "keyFeatures", "useCases"].every(
      (field) =>
        Array.isArray(value[field]) &&
        value[field].every((item) => typeof item === "string"),
    )
  );
}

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
    const document = await (await getDatabase())
      .collection("syntaxes")
      .findOne({ _id: objectId });

    if (!document) {
      return Response.json({ error: "Syntax document not found" }, { status: 404 });
    }

    const { _id, ...syntax } = document;
    return Response.json({ id: _id.toString(), ...syntax });
  } catch (error) {
    console.error("GET /api/syntax/[id] failed");
    return databaseErrorResponse(error);
  }
}

async function updateSyntaxDocument(request, { params }) {
  if (!hasAdminPermission(request)) {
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
    const syntaxes = (await getDatabase()).collection("syntaxes");
    const current = await syntaxes.findOne({ _id: objectId }, { projection: { _id: 1 } });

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

    const update = {
      name,
      columns: payload.columns,
      updatedAt: new Date(),
      ...(payload.languageInfo ? { languageInfo: payload.languageInfo } : {}),
    };
    const updateDocument = {
      $set: update,
      ...(!payload.languageInfo ? { $unset: { languageInfo: "" } } : {}),
    };
    const result = await syntaxes.updateOne({ _id: objectId }, updateDocument);
    if (!result.matchedCount) {
      return Response.json({ error: "Syntax document not found" }, { status: 404 });
    }

    return Response.json({ message: `"${name}" updated` });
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
  if (!hasAdminPermission(request)) {
    return Response.json({ error: "Admin authentication required" }, { status: 401 });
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
