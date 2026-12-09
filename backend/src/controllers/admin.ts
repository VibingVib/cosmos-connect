import type { Request, Response } from "express";
import { Message } from "../models/ai.js";
import { Comment, Post, Report } from "../models/community.js";
import { Enrollment, LearningActivity } from "../models/learning.js";
import { User } from "../models/user.js";
import { ApiError, notFound, ok } from "../utils/http.js";
import * as v from "../validators/index.js";

export async function stats(_req: Request, res: Response) {
  const since = new Date(Date.now() - 13 * 86_400_000);
  const [users, posts, comments, enrollments, completed, questions, openReports, activity] = await Promise.all([
    User.countDocuments(), Post.countDocuments(), Comment.countDocuments(), Enrollment.countDocuments(), Enrollment.countDocuments({ completedAt: { $ne: null } }),
    Message.countDocuments({ role: "user" }), Report.countDocuments({ status: "open" }),
    LearningActivity.aggregate<{ _id: string; actions: number }>([{ $match: { createdAt: { $gte: since } } }, { $group: { _id: "$day", actions: { $sum: 1 } } }, { $sort: { _id: 1 } }]),
  ]);
  ok(res, { users, posts, comments, enrollments, completed, questions, openReports, activity: activity.map((a) => ({ day: a._id, actions: a.actions })) });
}

export async function users(req: Request, res: Response) {
  const { page } = v.pageQuery.parse(req.query);
  const [items, total] = await Promise.all([User.find().select("+email").sort({ createdAt: -1 }).skip((page - 1) * 25).limit(25).lean(), User.countDocuments()]);
  ok(res, items.map((u) => ({ id: u._id, name: u.name, username: u.username, email: u.email, role: u.role, suspended: u.suspended, xp: u.xp, joinedAt: u.createdAt })), { page, pages: Math.max(1, Math.ceil(total / 25)), total });
}

export async function updateUser(req: Request, res: Response) {
  const { id } = v.idParam.parse(req.params);
  if (id === req.user!.id) throw new ApiError(400, "INVALID_INPUT", "You can't change your own role or suspend yourself.");
  const user = await User.findByIdAndUpdate(id, v.userAdminInput.parse(req.body), { returnDocument: "after" });
  if (!user) throw notFound("That user was");
  ok(res, { id: user.id, role: user.role, suspended: user.suspended });
}

export async function reports(_req: Request, res: Response) {
  const items = await Report.find({ status: "open" }).sort({ createdAt: 1 }).limit(100).populate<{ reporter: { name: string; username: string } | null }>("reporter", "name username").lean();
  ok(res, await Promise.all(items.map(async (r) => {
    const target = r.targetType === "post"
      ? await Post.findById(r.targetId).populate<{ author: { username: string } | null }>("author", "username").lean()
      : await Comment.findById(r.targetId).populate<{ author: { username: string } | null }>("author", "username").lean();
    return {
      id: r._id, targetType: r.targetType, reason: r.reason, createdAt: r.createdAt, reporter: r.reporter?.username ?? "former member",
      content: target ? { text: "title" in target ? `${target.title}: ${target.body}` : target.body, author: target.author?.username ?? "former member" } : null,
    };
  })));
}

export async function decide(req: Request, res: Response) {
  const { id } = v.idParam.parse(req.params);
  const { decision } = v.reportDecision.parse(req.body);
  const report = await Report.findOne({ _id: id, status: "open" });
  if (!report) throw notFound("That open report was");
  if (decision === "removed") {
    if (report.targetType === "post") await Post.updateOne({ _id: report.targetId }, { hidden: true });
    else await Comment.updateOne({ _id: report.targetId }, { hidden: true });
  }
  await Report.updateMany({ targetType: report.targetType, targetId: report.targetId, status: "open" }, { status: decision, reviewedBy: req.user!._id });
  ok(res, { decision });
}
