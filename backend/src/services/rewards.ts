import type { Types } from "mongoose";
import { Post } from "../models/community.js";
import { Achievement, Course, Enrollment, LearningActivity, QuizAttempt, UserAchievement } from "../models/learning.js";
import { Notification, User } from "../models/user.js";
import { dayKey, previousDay } from "../utils/day.js";

export const XP = { lesson: 20, quiz: 50, course: 100, daily: 15, post: 5 } as const;
type Kind = keyof typeof XP;
export interface Reward { xp: number; badges: string[] }

/** Pays XP for an action once. Repeating the same key returns zero. */
export async function reward(userId: Types.ObjectId, kind: Kind, ref: string, label: string): Promise<Reward> {
  const today = dayKey();
  try {
    await LearningActivity.create({ user: userId, key: `${kind}:${ref}`, kind, label, xp: XP[kind], day: today });
  } catch (error) {
    if ((error as { code?: number }).code === 11000) return { xp: 0, badges: [] };
    throw error;
  }
  const user = await User.findByIdAndUpdate(userId, { $inc: { xp: XP[kind] } }, { returnDocument: "after" });
  if (user && user.lastActiveDay !== today) {
    const streak = user.lastActiveDay === previousDay(today) ? user.streak + 1 : 1;
    await User.updateOne({ _id: userId }, { streak, longestStreak: Math.max(streak, user.longestStreak), lastActiveDay: today });
  }
  return { xp: XP[kind], badges: await grantBadges(userId) };
}

async function grantBadges(userId: Types.ObjectId): Promise<string[]> {
  const [user, all, owned] = await Promise.all([User.findById(userId), Achievement.find(), UserAchievement.find({ user: userId })]);
  if (!user) return [];
  const have = new Set(owned.map((o) => String(o.achievement)));
  const earned: string[] = [];
  for (const badge of all) {
    if (have.has(badge.id)) continue;
    const n = Number(badge.target);
    let met = false;
    if (badge.metric === "xp") met = user.xp >= n;
    else if (badge.metric === "streak") met = user.streak >= n;
    else if (badge.metric === "lessons") met = (await LearningActivity.countDocuments({ user: userId, kind: "lesson" })) >= n;
    else if (badge.metric === "posts") met = (await Post.countDocuments({ author: userId })) >= n;
    else if (badge.metric === "perfect") met = (await QuizAttempt.countDocuments({ user: userId, score: 100 })) >= n;
    else if (badge.metric === "course") {
      const course = await Course.findOne({ slug: badge.target });
      met = !!course && !!(await Enrollment.exists({ user: userId, course: course._id, completedAt: { $ne: null } }));
    }
    if (!met) continue;
    const result = await UserAchievement.updateOne({ user: userId, achievement: badge._id }, {}, { upsert: true });
    if (result.upsertedCount) {
      earned.push(badge.name);
      await Notification.create({ user: userId, text: `You earned the ${badge.name} badge.`, url: "/dashboard" });
    }
  }
  return earned;
}

/** A missed day ends the streak, even before the next activity is recorded. */
export function currentStreak(user: { streak: number; lastActiveDay?: string | null }): number {
  const today = dayKey();
  return user.lastActiveDay === today || user.lastActiveDay === previousDay(today) ? user.streak : 0;
}
