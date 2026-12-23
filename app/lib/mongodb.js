import { MongoClient } from "mongodb";

const globalForMongo = globalThis;
const mongoConnectionErrorCodes = new Set([
  "ETIMEDOUT",
  "ETIMEOUT",
  "ECONNRESET",
  "ECONNREFUSED",
  "ENOTFOUND",
  "EAI_AGAIN",
  "ERR_SSL_TLSV1_ALERT_INTERNAL_ERROR",
]);

function isMongoConnectionError(error) {
  if (!(error instanceof Error)) return false;
  if (
    error.name === "MongoServerSelectionError" ||
    error.name === "MongoNetworkError" ||
    mongoConnectionErrorCodes.has(error.code) ||
    mongoConnectionErrorCodes.has(error.cause?.code)
  ) {
    return true;
  }

  const serverErrors = error.reason?.servers;
  return (
    serverErrors instanceof Map &&
    [...serverErrors.values()].some((server) =>
      isMongoConnectionError(server.error),
    )
  );
}

export function databaseErrorResponse(error) {
  if (isMongoConnectionError(error)) {
    return Response.json(
      {
        error:
          "Could not reach MongoDB Atlas. Check its IP access list, TLS/network path, and outbound TCP port 27017.",
      },
      { status: 503 },
    );
  }

  return Response.json({ error: "Internal server error" }, { status: 500 });
}

export async function getDatabase() {
  const uri = process.env.MONGODB_URI;
  if (!uri) {
    throw new Error("MONGODB_URI is not configured");
  }

  if (!globalForMongo.syntaxlyMongoClientPromise) {
    const client = new MongoClient(uri, { serverSelectionTimeoutMS: 10_000 });
    globalForMongo.syntaxlyMongoClientPromise = client
      .connect()
      .catch((error) => {
        globalForMongo.syntaxlyMongoClientPromise = undefined;
        throw error;
      });
  }

  const client = await globalForMongo.syntaxlyMongoClientPromise;
  return client.db("syntaxly");
}
