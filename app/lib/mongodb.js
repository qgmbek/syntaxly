import { MongoClient } from "mongodb";

const globalForMongo = globalThis;

export async function getDatabase() {
  const uri = process.env.MONGODB_URI;
  if (!uri) {
    throw new Error("MONGODB_URI is not configured");
  }

  if (!globalForMongo.syntaxlyMongoClientPromise) {
    const client = new MongoClient(uri);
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
