import {
  databaseErrorResponse,
  getDatabase,
} from "../../lib/mongodb.js";
import { getAdminSession } from "../../lib/admin-auth.js";
import { calculateMeritDelta, ensureDocumentIds } from "../../lib/merit.js";
import { applyEditorMerit } from "../../lib/merit-store.js";
import {
  escapeRegex,
  isBrandInfo,
  isLanguageInfo,
  sanitizeColumnsForStorage,
} from "../../lib/syntax-validation.js";

export const runtime = "nodejs";

function logDatabaseError(route, error) {
  const errorSummary = (value) => {
    if (!(value instanceof Error)) return null;
    const code =
      "code" in value &&
      (typeof value.code === "string" || typeof value.code === "number")
        ? `:${value.code}`
        : "";
    return `${value.name}${code}`;
  };

  const failures = [];
  const seen = new Set();
  const collect = (value) => {
    if (!(value instanceof Error) || seen.has(value)) return;
    seen.add(value);
    failures.push(errorSummary(value));

    if ("cause" in value && value.cause instanceof Error) {
      collect(value.cause);
    }

    if (
      "reason" in value &&
      value.reason &&
      typeof value.reason === "object" &&
      "servers" in value.reason &&
      value.reason.servers instanceof Map
    ) {
      for (const server of value.reason.servers.values()) {
        collect(server.error);
      }
    }
  };
  collect(error);

  const details = [...new Set(failures.filter(Boolean))].join(", ");
  console.error(`${route} failed (${details})`);
}

export async function GET() {
  try {
    const syntaxes = (await getDatabase()).collection("syntaxes");
    const documents = await syntaxes
      .find({}, { projection: { columns: 0 } })
      .sort({ name: 1 })
      .toArray();

    return Response.json(
      documents.map((doc) => {
        const languageInfo = doc.languageInfo;

        return {
          id: doc._id.toString(),
          name: doc.name,
          languageInfo,
          brandInfo: doc.brandInfo ?? null,
          createdAt: doc.createdAt,
          updatedAt: doc.updatedAt,
        };
      }),
    );
  } catch (error) {
    logDatabaseError("GET /api/syntax", error);
    return databaseErrorResponse(error);
  }
}

export async function POST(request) {
  const session = getAdminSession(request);
  if (!session) {
    return Response.json({ error: "Admin authentication required" }, { status: 401 });
  }
  if (session.permission !== "ULTIMATE") {
    return Response.json(
      { error: "Only ultimate admins can create new syntax documents" },
      { status: 403 },
    );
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
    const existing = await syntaxes.findOne({
      name: { $regex: new RegExp(`^${escapeRegex(name)}$`, "i") },
    });

    if (existing) {
      return Response.json(
        { error: `"${name}" already exists` },
        { status: 409 },
      );
    }

    const columns = ensureDocumentIds(sanitizeColumnsForStorage(payload.columns));
    const delta = calculateMeritDelta(
      { columns: [], languageInfo: null },
      { columns, languageInfo: payload.languageInfo || null },
    );
    const { admin, contributors } = await applyEditorMerit(
      db,
      session,
      delta,
      [],
    );
    if (!admin) {
      return Response.json(
        { error: "Admin session is no longer valid. Please sign in again." },
        { status: 401 },
      );
    }

    const now = new Date();
    const languageInfo = payload.languageInfo;
    const brandInfo = payload.brandInfo ?? { logo: null, color: null, typography: null };

    const result = await syntaxes.insertOne({
      name,
      columns,
      brandInfo,
      ...(languageInfo ? { languageInfo } : {}),
      contributors,
      createdAt: now,
      updatedAt: now,
    });

    return Response.json(
      {
        message: `"${name}" saved`,
        id: result.insertedId,
        columns,
        brandInfo,
        ...(languageInfo ? { languageInfo } : {}),
        merit: delta,
        admin,
      },
      { status: 201 },
    );
  } catch (error) {
    logDatabaseError("POST /api/syntax", error);
    return databaseErrorResponse(error);
  }
}
