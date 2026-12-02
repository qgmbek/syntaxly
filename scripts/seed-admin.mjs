import { MongoClient } from "mongodb";

const uri = process.env.MONGODB_URI;
const name = process.env.ADMIN_NAME?.trim();
const password = process.env.ADMIN_PASSWORD;
const permission = process.env.ADMIN_PERMISSION?.trim() || "ULTIMATE";

if (!uri || !name || !password) {
  throw new Error(
    "Set MONGODB_URI, ADMIN_NAME, and ADMIN_PASSWORD in .env before seeding.",
  );
}

const client = new MongoClient(uri, { serverSelectionTimeoutMS: 10_000 });

try {
  await client.connect();
  const admins = client.db("syntaxly").collection("admins");
  const existing = await admins.find({}).limit(2).toArray();

  if (existing.length > 0) {
    const matchesRequestedAdmin =
      existing.length === 1 &&
      existing[0].name === name &&
      existing[0].password === password &&
      existing[0].permission === permission;

    if (matchesRequestedAdmin) {
      console.log("The matching admin document already exists.");
    } else {
      throw new Error(
        'The "admins" collection is not empty; refusing to add or replace documents.',
      );
    }
  } else {
    await admins.insertOne({ name, password, permission });
    console.log('Created the single document in the "admins" collection.');
  }
} finally {
  await client.close();
}
