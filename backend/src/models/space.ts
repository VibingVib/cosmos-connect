import { Schema, model } from "mongoose";

const objectSchema = new Schema({
  slug: { type: String, required: true, unique: true },
  name: { type: String, required: true },
  kind: { type: String, enum: ["star", "planet", "dwarf planet", "moon", "asteroid", "galaxy", "black hole", "nebula"], required: true },
  summary: { type: String, required: true },
  facts: { type: [String], default: [] },
  texture: { type: String, default: "" },
  color: { type: String, default: "#94A3B8" },
  parent: { type: String, default: "" },
  radiusKm: Number, distanceAu: Number, orbitDays: Number, dayHours: Number,
  gravity: Number, moons: String, tempC: Number, tilt: Number,
  order: { type: Number, default: 0 },
});
objectSchema.index({ name: "text", summary: "text" });
export const CelestialObject = model("CelestialObject", objectSchema);

const missionSchema = new Schema({
  slug: { type: String, required: true, unique: true },
  name: { type: String, required: true },
  agency: { type: String, required: true },
  destination: { type: String, required: true },
  launchDate: { type: Date, required: true },
  status: { type: String, enum: ["completed", "ongoing", "partial", "check"], required: true },
  summary: { type: String, required: true },
  objectives: { type: [String], default: [] },
  spacecraft: { type: String, default: "" },
  timeline: [{ date: String, text: String }],
  image: { type: String, default: "" },
  source: { label: String, url: String },
});
missionSchema.index({ agency: 1, launchDate: -1 });
missionSchema.index({ name: "text", summary: "text", destination: "text" });
export const Mission = model("Mission", missionSchema);

/** Last good copy of each outside data source. */
const cacheSchema = new Schema({
  key: { type: String, required: true, unique: true },
  data: { type: Schema.Types.Mixed, required: true },
  fetchedAt: { type: Date, required: true },
});
export const DataCache = model("DataCache", cacheSchema);
