import { MongoMemoryServer } from "mongodb-memory-server";
import mongoose from "mongoose";
import { afterAll, beforeAll, expect, it, vi } from "vitest";
import { DataCache } from "../src/models/space.js";
import { exoplanetCount, launches } from "../src/services/spaceData.js";

let db: MongoMemoryServer;
beforeAll(async () => { db = await MongoMemoryServer.create(); await mongoose.connect(db.getUri()); });
afterAll(async () => { vi.unstubAllGlobals(); await mongoose.disconnect(); await db.stop(); });

it("sends the last saved copy marked stale when a source is down, and never makes one up", async () => {
  vi.stubGlobal("fetch", async () => { throw new Error("offline"); });
  const old = new Date("2026-12-01T00:00:00Z");
  await DataCache.create({ key: "exoplanets", data: { count: 6000 }, fetchedAt: old });
  expect(await exoplanetCount()).toMatchObject({ data: { count: 6000 }, stale: true, fetchedAt: old.toISOString() });
  await expect(launches()).rejects.toMatchObject({ status: 503, code: "SOURCE_UNAVAILABLE" });
});
