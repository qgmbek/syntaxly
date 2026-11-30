import { ObjectId } from "mongodb";
import {
  databaseErrorResponse,
  getDatabase,
} from "../../../lib/mongodb.js";

export const runtime = "nodejs";

export async function GET(_request, { params }) {
  const { id } = await params;
  if (!/^[a-f\d]{24}$/i.test(id)) {
    return Response.json({ error: "Invalid syntax document ID" }, { status: 400 });
  }

  try {
    const document = await (await getDatabase())
      .collection("syntaxes")
      .findOne({ _id: new ObjectId(id) });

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
