import { z } from "zod";
import { BOOKMARK_TYPES, ROLES } from "../models/user.js";
import { SPACES } from "../models/community.js";
import { MODES } from "../models/ai.js";

export const objectId = z.string().regex(/^[a-f\d]{24}$/i, "That link or ID isn't valid.");
export const idParam = z.object({ id: objectId });
export const slugParam = z.object({ slug: z.string().regex(/^[a-z0-9-]{1,80}$/) });
export const INTERESTS = ["planets", "stars", "galaxies", "black-holes", "cosmology", "missions", "exoplanets", "astrophotography"] as const;

const name = z.string().trim().min(2, "Your name needs at least 2 characters.").max(60);
export const registerInput = z.object({
  name,
  username: z.string().trim().toLowerCase().regex(/^[a-z0-9_]{3,20}$/, "Usernames use 3 to 20 letters, numbers or underscores."),
  email: z.string().trim().toLowerCase().pipe(z.email("Enter a valid email address.")),
  password: z.string().min(8, "Your password needs at least 8 characters.").refine((v) => Buffer.byteLength(v) <= 72, "That password is too long."),
});
export const loginInput = z.object({ email: z.string().trim().toLowerCase().pipe(z.email("Enter a valid email address.")), password: z.string().min(1, "Enter your password.").max(200) });
export const profileInput = z.object({
  name, bio: z.string().trim().max(280, "Keep your bio under 280 characters."),
  interests: z.array(z.enum(INTERESTS)).max(8), level: z.enum(["beginner", "intermediate", "advanced"]),
}).partial();

export const answersInput = z.object({ answers: z.array(z.number().int().min(-1).max(9)).min(1).max(30) });
export const dailyInput = z.object({ answer: z.number().int().min(0).max(9) });

export const pageQuery = z.object({ page: z.coerce.number().int().min(1).max(500).default(1) });
export const searchQuery = z.object({ q: z.string().trim().min(2, "Type at least 2 characters.").max(80) });
export const postQuery = pageQuery.extend({ space: z.enum(SPACES).optional(), q: z.string().trim().max(80).optional(), feed: z.enum(["all", "following"]).default("all") });
export const postInput = z.object({ space: z.enum(SPACES), title: z.string().trim().min(4, "Add a title of at least 4 characters.").max(140), body: z.string().trim().min(4, "Write a little more.").max(5000) });
export const commentInput = z.object({ post: objectId, parent: objectId.nullish(), body: z.string().trim().min(1, "Write a comment first.").max(2000) });
export const reportInput = z.object({ targetType: z.enum(["post", "comment"]), targetId: objectId, reason: z.string().trim().min(4, "Tell us what's wrong.").max(500) });

export const bookmarkInput = z.object({
  kind: z.enum(BOOKMARK_TYPES), refId: z.string().min(1).max(200), title: z.string().trim().min(1).max(300),
  url: z.string().max(1000).regex(/^(https?:\/\/|\/(?!\/))/, "That link isn't valid."),
});
export const collectionInput = z.object({ name: z.string().trim().min(1, "Name your collection.").max(80) });
export const collectionItem = z.object({ bookmark: objectId });

export const conversationInput = z.object({ mode: z.enum(MODES).default("beginner") });
export const messageInput = z.object({ content: z.string().trim().min(1, "Type a question first.").max(2000, "Keep questions under 2,000 characters."), mode: z.enum(MODES).optional() });
export const aiQuizInput = z.object({ topic: z.string().trim().min(2, "Choose a topic.").max(100), level: z.enum(MODES).default("beginner") });

export const newsQuery = pageQuery.extend({ q: z.string().trim().max(80).optional() });
export const skyQuery = z.object({
  year: z.coerce.number().int().min(2000).max(2100).optional(), month: z.coerce.number().int().min(1).max(12).optional(),
  lat: z.coerce.number().min(-90).max(90).optional(), lon: z.coerce.number().min(-180).max(180).optional(),
});
export const userAdminInput = z.object({ role: z.enum(ROLES), suspended: z.boolean() }).partial();
export const reportDecision = z.object({ decision: z.enum(["removed", "dismissed"]) });
