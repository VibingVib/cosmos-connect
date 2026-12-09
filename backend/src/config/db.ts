import { mkdirSync } from "node:fs";
import path from "node:path";
import mongoose from "mongoose";
import { env, isProduction } from "./env.js";

let localServer: { stop: () => Promise<unknown> } | null = null;

/** Connects to Atlas when MONGODB_URI is set. In development it otherwise starts a database stored in .local-db. */
export async function connectDatabase(): Promise<"configured" | "local"> {
  if (env.MONGODB_URI) {
    await mongoose.connect(env.MONGODB_URI, { dbName: "cosmos-connect", serverSelectionTimeoutMS: 10_000, maxPoolSize: 10 });
    return "configured";
  }
  if (isProduction) throw new Error("MONGODB_URI is required in production.");

  const { MongoMemoryServer } = await import("mongodb-memory-server");
  const dbPath = path.resolve(process.cwd(), ".local-db");
  mkdirSync(dbPath, { recursive: true });
  // After a restart the previous copy can need a few seconds to let go of the files.
  const open = async (triesLeft = 10): Promise<Awaited<ReturnType<typeof MongoMemoryServer.create>>> => {
    try {
      return await MongoMemoryServer.create({ instance: { dbPath, storageEngine: "wiredTiger" } });
    } catch (error) {
      if (!String(error).includes("DBPathInUse")) throw error;
      if (!triesLeft) throw new Error("The local database is already open. Stop the other backend window first.");
      await new Promise((r) => setTimeout(r, 1_000));
      return open(triesLeft - 1);
    }
  };
  const server = await open();
  localServer = { stop: () => server.stop({ doCleanup: false }) };
  await mongoose.connect(server.getUri(), { dbName: "cosmos-connect" });
  return "local";
}

export async function disconnectDatabase() {
  await mongoose.disconnect();
  await localServer?.stop();
  localServer = null;
}
