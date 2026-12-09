import { Schema, model, type InferSchemaType, type HydratedDocument } from "mongoose";

export const ROLES = ["user", "moderator", "admin"] as const;
export type Role = (typeof ROLES)[number];

const userSchema = new Schema({
  name: { type: String, required: true, trim: true, maxlength: 60 },
  username: { type: String, required: true, unique: true, lowercase: true, trim: true },
  email: { type: String, required: true, unique: true, lowercase: true, trim: true, select: false },
  passwordHash: { type: String, required: true, select: false },
  role: { type: String, enum: ROLES, default: "user", required: true },
  suspended: { type: Boolean, default: false, required: true },
  bio: { type: String, default: "", maxlength: 280 },
  interests: { type: [String], default: [] },
  level: { type: String, enum: ["beginner", "intermediate", "advanced"], default: "beginner", required: true },
  xp: { type: Number, default: 0, required: true },
  streak: { type: Number, default: 0, required: true },
  longestStreak: { type: Number, default: 0, required: true },
  lastActiveDay: { type: String, default: "" },
}, { timestamps: true });
userSchema.index({ xp: -1 });
userSchema.index({ name: "text", username: "text" });

export type UserDoc = HydratedDocument<InferSchemaType<typeof userSchema>>;
export const User = model("User", userSchema);

const followSchema = new Schema({
  follower: { type: Schema.Types.ObjectId, ref: "User", required: true },
  following: { type: Schema.Types.ObjectId, ref: "User", required: true },
}, { timestamps: true });
followSchema.index({ follower: 1, following: 1 }, { unique: true });
followSchema.index({ following: 1 });
export const Follow = model("Follow", followSchema);

export const BOOKMARK_TYPES = ["article", "object", "mission", "post", "course"] as const;
const bookmarkSchema = new Schema({
  user: { type: Schema.Types.ObjectId, ref: "User", required: true },
  kind: { type: String, enum: BOOKMARK_TYPES, required: true },
  refId: { type: String, required: true },
  title: { type: String, required: true, maxlength: 300 },
  url: { type: String, required: true, maxlength: 1000 },
}, { timestamps: true });
bookmarkSchema.index({ user: 1, kind: 1, refId: 1 }, { unique: true });
export const Bookmark = model("Bookmark", bookmarkSchema);

const collectionSchema = new Schema({
  user: { type: Schema.Types.ObjectId, ref: "User", required: true, index: true },
  name: { type: String, required: true, maxlength: 80 },
  bookmarks: [{ type: Schema.Types.ObjectId, ref: "Bookmark" }],
}, { timestamps: true });
export const CosmicCollection = model("CosmicCollection", collectionSchema);

const notificationSchema = new Schema({
  user: { type: Schema.Types.ObjectId, ref: "User", required: true },
  text: { type: String, required: true },
  url: { type: String, default: "" },
  read: { type: Boolean, default: false, required: true },
}, { timestamps: true });
notificationSchema.index({ user: 1, createdAt: -1 });
export const Notification = model("Notification", notificationSchema);
