import { timingSafeEqual } from "node:crypto";
import {
  adminSessionCookie,
  clearedAdminSessionCookie,
  createAdminSession,
} from "../../../lib/admin-auth.js";
import {
  databaseErrorResponse,
  getDatabase,
} from "../../../lib/mongodb.js";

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
      { projection: { name: 1, password: 1, permission: 1 } },
    );
    const validCredentials =
      admin &&
      typeof admin.name === "string" &&
      normalizeName(name) === normalizeName(admin.name) &&
      typeof admin.password === "string" &&
      matchesPassword(password, admin.password) &&
      admin.permission === "ULTIMATE";

    if (!validCredentials) {
      return Response.json({ error: "Invalid name or password" }, { status: 401 });
    }

    const session = createAdminSession(admin._id);
    if (!session) {
      return Response.json({ error: "Admin session signing is not configured" }, { status: 500 });
    }

    return Response.json(
      { name: admin.name, permission: admin.permission },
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
