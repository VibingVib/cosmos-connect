import bcrypt from "bcryptjs";
import type { Request, Response } from "express";
import { endSession, startSession } from "../middleware/auth.js";
import { Post } from "../models/community.js";
import { Achievement, Course, Enrollment, LearningActivity, Lesson, UserAchievement } from "../models/learning.js";
import { Bookmark, CosmicCollection, Follow, Notification, User, type UserDoc } from "../models/user.js";
import { currentStreak } from "../services/rewards.js";
import { ApiError, notFound, ok } from "../utils/http.js";
import * as v from "../validators/index.js";

const publicUser = (u: UserDoc) => ({ id: u.id, name: u.name, username: u.username, role: u.role, bio: u.bio, interests: u.interests, level: u.level, xp: u.xp, streak: currentStreak(u), longestStreak: u.longestStreak, joinedAt: u.createdAt });
const DUMMY_HASH = bcrypt.hashSync("not-a-real-password", 12);

export async function register(req: Request, res: Response) {
  const input = v.registerInput.parse(req.body);
  if (await User.exists({ email: input.email })) throw new ApiError(409, "EMAIL_TAKEN", "An account with that email already exists.");
  if (await User.exists({ username: input.username })) throw new ApiError(409, "USERNAME_TAKEN", "That username is taken.");
  try {
    const user = await User.create({ name: input.name, username: input.username, email: input.email, passwordHash: await bcrypt.hash(input.password, 12) });
    startSession(res, user.id);
    ok(res, publicUser(user), undefined, 201);
  } catch (error) {
    if ((error as { code?: number }).code === 11000) throw new ApiError(409, "ACCOUNT_EXISTS", "That email or username is taken.");
    throw error;
  }
}

export async function login(req: Request, res: Response) {
  const input = v.loginInput.parse(req.body);
  const user = await User.findOne({ email: input.email }).select("+passwordHash");
  // Always compare, so response time doesn't reveal which emails have accounts.
  const match = await bcrypt.compare(input.password, user?.passwordHash ?? DUMMY_HASH);
  if (!user || !match) throw new ApiError(401, "WRONG_LOGIN", "That email and password don't match.");
  if (user.suspended) throw new ApiError(403, "SUSPENDED", "This account is suspended.");
  startSession(res, user.id);
  ok(res, publicUser(user));
}
export function logout(_req: Request, res: Response) { endSession(res); ok(res, null); }
export function me(req: Request, res: Response) { ok(res, req.user ? publicUser(req.user) : null); }

export async function updateProfile(req: Request, res: Response) {
  const user = req.user!;
  user.set(v.profileInput.parse(req.body));
  await user.save();
  ok(res, publicUser(user));
}

export async function dashboard(req: Request, res: Response) {
  const user = req.user!;
  const [enrollments, courses, activity, bookmarks, badges, earned, lessonCounts] = await Promise.all([
    Enrollment.find({ user: user._id }).sort({ updatedAt: -1 }).lean(), Course.find().sort({ order: 1 }).lean(),
    LearningActivity.find({ user: user._id }).sort({ createdAt: -1 }).limit(200).lean(),
    Bookmark.find({ user: user._id }).sort({ createdAt: -1 }).limit(8).lean(),
    Achievement.find().sort({ order: 1 }).lean(), UserAchievement.find({ user: user._id }).lean(),
    Lesson.aggregate<{ _id: unknown; n: number }>([{ $group: { _id: "$course", n: { $sum: 1 } } }]),
  ]);
  const total = new Map(lessonCounts.map((l) => [String(l._id), l.n]));
  const byId = new Map(courses.map((c) => [String(c._id), c]));
  const started = new Set(enrollments.map((e) => String(e.course)));
  const owned = new Map(earned.map((e) => [String(e.achievement), e.createdAt]));
  const score = (c: (typeof courses)[number]) => (c.level === user.level ? 2 : 0) + (matches(c.slug, user.interests) ? 3 : 0);
  ok(res, {
    user: publicUser(user),
    courses: enrollments.flatMap((e) => {
      const c = byId.get(String(e.course));
      return c ? [{ slug: c.slug, title: c.title, done: e.completedLessons.length, total: total.get(String(c._id)) ?? 0, completedAt: e.completedAt }] : [];
    }),
    recommended: courses.filter((c) => !started.has(String(c._id))).sort((a, b) => score(b) - score(a) || a.order - b.order).slice(0, 3)
      .map((c) => ({ slug: c.slug, title: c.title, level: c.level, summary: c.summary, reason: matches(c.slug, user.interests) ? "Matches your interests" : c.level === user.level ? "Matches your level" : "A good next step" })),
    recent: activity.slice(0, 6).map((a) => ({ label: a.label, xp: a.xp, at: a.createdAt })),
    xpByDay: Object.entries(activity.reduce<Record<string, number>>((m, a) => ({ ...m, [a.day]: (m[a.day] ?? 0) + a.xp }), {})).map(([day, xp]) => ({ day, xp })),
    bookmarks: bookmarks.map((b) => ({ id: b._id, kind: b.kind, title: b.title, url: b.url })),
    badges: badges.map((b) => ({ key: b.key, name: b.name, description: b.description, icon: b.icon, earnedAt: owned.get(String(b._id)) ?? null })),
  });
}
const TOPICS: Record<string, string[]> = {
  planets: ["solar-system"], stars: ["stars-and-galaxies", "astrophysics"], galaxies: ["stars-and-galaxies", "dark-matter-and-dark-energy"], "black-holes": ["black-holes"],
  cosmology: ["cosmology", "dark-matter-and-dark-energy"], missions: ["space-exploration"], exoplanets: ["exoplanets"], astrophotography: ["introduction-to-astronomy"],
};
const matches = (slug: string, interests: string[]) => interests.some((i) => TOPICS[i]?.includes(slug));

export async function profile(req: Request, res: Response) {
  const username = String(req.params.username).toLowerCase();
  const user = await User.findOne({ username, suspended: false });
  if (!user) throw notFound("That person was");
  const [followers, following, isFollowing, earned, posts] = await Promise.all([
    Follow.countDocuments({ following: user._id }), Follow.countDocuments({ follower: user._id }),
    req.user ? Follow.exists({ follower: req.user._id, following: user._id }) : null,
    UserAchievement.find({ user: user._id }).populate<{ achievement: { name: string; icon: string; description: string } | null }>("achievement").lean(),
    Post.find({ author: user._id, hidden: false }).sort({ createdAt: -1 }).limit(20).lean(),
  ]);
  ok(res, {
    ...publicUser(user), followers, following, isFollowing: !!isFollowing,
    badges: earned.flatMap((e) => (e.achievement ? [{ name: e.achievement.name, icon: e.achievement.icon, description: e.achievement.description }] : [])),
    posts: posts.map((p) => ({ id: p._id, title: p.title, space: p.space, createdAt: p.createdAt, likes: p.likes.length, comments: p.commentCount })),
  });
}

export async function leaderboard(_req: Request, res: Response) {
  const users = await User.find({ suspended: false, xp: { $gt: 0 } }).sort({ xp: -1, createdAt: 1 }).limit(50);
  ok(res, users.map((u, i) => ({ rank: i + 1, name: u.name, username: u.username, xp: u.xp, streak: currentStreak(u) })));
}

export async function toggleFollow(req: Request, res: Response) {
  const { id } = v.idParam.parse(req.params);
  if (id === req.user!.id) throw new ApiError(400, "INVALID_INPUT", "You can't follow yourself.");
  const target = await User.findById(id);
  if (!target) throw notFound("That person was");
  const removed = await Follow.deleteOne({ follower: req.user!._id, following: target._id });
  if (!removed.deletedCount) {
    const r = await Follow.updateOne({ follower: req.user!._id, following: target._id }, {}, { upsert: true });
    if (r.upsertedCount) await Notification.create({ user: target._id, text: `${req.user!.name} started following you.`, url: `/u/${req.user!.username}` });
  }
  ok(res, { following: !removed.deletedCount });
}

export async function listBookmarks(req: Request, res: Response) {
  ok(res, await Bookmark.find({ user: req.user!._id }).sort({ createdAt: -1 }).limit(200).lean());
}
export async function toggleBookmark(req: Request, res: Response) {
  const input = v.bookmarkInput.parse(req.body);
  const key = { user: req.user!._id, kind: input.kind, refId: input.refId };
  const removed = await Bookmark.findOneAndDelete(key);
  if (removed) await CosmicCollection.updateMany({ user: req.user!._id }, { $pull: { bookmarks: removed._id } });
  else await Bookmark.updateOne(key, { title: input.title, url: input.url }, { upsert: true });
  ok(res, { saved: !removed });
}

export async function listCollections(req: Request, res: Response) {
  ok(res, await CosmicCollection.find({ user: req.user!._id }).sort({ createdAt: -1 }).populate("bookmarks", "kind title url").lean());
}
export async function createCollection(req: Request, res: Response) {
  if ((await CosmicCollection.countDocuments({ user: req.user!._id })) >= 50) throw new ApiError(400, "LIMIT", "You can have up to 50 collections.");
  ok(res, await CosmicCollection.create({ user: req.user!._id, ...v.collectionInput.parse(req.body) }), undefined, 201);
}
export async function toggleCollectionItem(req: Request, res: Response) {
  const { id } = v.idParam.parse(req.params);
  const { bookmark } = v.collectionItem.parse(req.body);
  const [collection, item] = await Promise.all([CosmicCollection.findOne({ _id: id, user: req.user!._id }), Bookmark.findOne({ _id: bookmark, user: req.user!._id })]);
  if (!collection || !item) throw notFound("That collection or saved item was");
  const has = collection.bookmarks.some((b) => b.equals(item._id));
  await CosmicCollection.updateOne({ _id: collection._id }, has ? { $pull: { bookmarks: item._id } } : { $addToSet: { bookmarks: item._id } });
  ok(res, { added: !has });
}
export async function deleteCollection(req: Request, res: Response) {
  const { id } = v.idParam.parse(req.params);
  const r = await CosmicCollection.deleteOne({ _id: id, user: req.user!._id });
  if (!r.deletedCount) throw notFound("That collection was");
  ok(res, null);
}

export async function notifications(req: Request, res: Response) {
  const [items, unread] = await Promise.all([Notification.find({ user: req.user!._id }).sort({ createdAt: -1 }).limit(30).lean(), Notification.countDocuments({ user: req.user!._id, read: false })]);
  ok(res, items.map((n) => ({ id: n._id, text: n.text, url: n.url, read: n.read, createdAt: n.createdAt })), { unread });
}
export async function readNotifications(req: Request, res: Response) {
  await Notification.updateMany({ user: req.user!._id, read: false }, { read: true });
  ok(res, null);
}
