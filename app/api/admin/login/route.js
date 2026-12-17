import { timingSafeEqual } from "node:crypto";
import { ObjectId } from "mongodb";
import {
  ADMIN_PERMISSIONS,
  adminSessionCookie,
  clearedAdminSessionCookie,
  createAdminSession,
  getAdminSession,
} from "../../../lib/admin-auth.js";
import {
  databaseErrorResponse,
  getDatabase,
} from "../../../lib/mongodb.js";
import { getEditorLevel } from "../../../lib/merit.js";

export const runtime = "nodejs";

function normalizeName(value) {
  return value.trim().toUpperCase();
}

function matchesPassword(candidate, expected) {
  const candidateBytes = Buffer.from(candidate);
  const expectedBytes = Buffer.from(expected);

  return (
    candidateBytes.length === expectedBytes.length &&
    timingSafeEqual(candidateBytes, expectedBytes)
  );
}

function formatAdminProfile(admin) {
  const meritPoints = typeof admin.meritPoints === "number" ? admin.meritPoints : 0;
  return {
    id: admin._id.toString(),
    name: admin.name,
    permission: admin.permission,
    meritPoints,
    level: getEditorLevel(meritPoints),
    stats: admin.stats && typeof admin.stats === "object" ? admin.stats : {},
  };
}

export async function GET(request) {
  const session = getAdminSession(request);
  if (!session) {
    return Response.json(
      { error: "Not authenticated" },
      { status: 401, headers: { "Cache-Control": "no-store" } },
    );
  }

  if (!/^[a-f\d]{24}$/i.test(session.id)) {
    return Response.json(
      { error: "Invalid session" },
      { status: 401, headers: { "Cache-Control": "no-store" } },
    );
  }

  try {
    const admins = (await getDatabase()).collection("admins");
    const admin = await admins.findOne(
      { _id: new ObjectId(session.id) },
      { projection: { name: 1, permission: 1, meritPoints: 1, stats: 1 } },
    );

    if (!admin || !ADMIN_PERMISSIONS.has(admin.permission)) {
      return Response.json(
        { error: "Not authenticated" },
        { status: 401, headers: { "Cache-Control": "no-store" } },
      );
    }

    return Response.json(formatAdminProfile(admin), {
      headers: { "Cache-Control": "no-store" },
    });
  } catch (error) {
    console.error("GET /api/admin/login failed");
    return databaseErrorResponse(error);
  }
}

export async function POST(request) {
  let payload;
  try {
    payload = await request.json();
  } catch {
    return Response.json({ error: "Request body must be valid JSON" }, { status: 400 });
  }

  const name = typeof payload?.name === "string" ? payload.name.trim() : "";
  const password = typeof payload?.password === "string" ? payload.password : "";
  if (!name || !password || name.length > 128 || password.length > 1024) {
    return Response.json({ error: "Name and password are required" }, { status: 400 });
  }

  try {
    const admins = (await getDatabase()).collection("admins");
    const admin = await admins.findOne(
      { name: normalizeName(name) },
      { projection: { name: 1, password: 1, permission: 1, meritPoints: 1, stats: 1 } },
    );
    const validCredentials =
      admin &&
      typeof admin.name === "string" &&
      normalizeName(name) === normalizeName(admin.name) &&
      typeof admin.password === "string" &&
      matchesPassword(password, admin.password) &&
      ADMIN_PERMISSIONS.has(admin.permission);

    if (!validCredentials) {
      return Response.json({ error: "Invalid name or password" }, { status: 401 });
    }

    const session = createAdminSession(admin._id, admin.permission);
    if (!session) {
      return Response.json({ error: "Admin session signing is not configured" }, { status: 500 });
    }

    return Response.json(
      formatAdminProfile(admin),
      {
        headers: {
          "Cache-Control": "no-store",
          "Set-Cookie": adminSessionCookie(session),
        },
      },
    );
  } catch (error) {
    console.error("POST /api/admin/login failed");
    return databaseErrorResponse(error);
  }
}

export async function DELETE() {
  return new Response(null, {
    status: 204,
    headers: {
      "Cache-Control": "no-store",
      "Set-Cookie": clearedAdminSessionCookie(),
    },
  });
}
