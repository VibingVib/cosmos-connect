import type { Request, Response } from "express";
import type { Types } from "mongoose";
import { Comment, Post, Report } from "../models/community.js";
import { Follow, Notification, type UserDoc } from "../models/user.js";
import { reward } from "../services/rewards.js";
import { ApiError, forbidden, notFound, ok } from "../utils/http.js";
import * as v from "../validators/index.js";

type Author = { _id: Types.ObjectId; name: string; username: string } | null;
const AUTHOR = "name username";
const author = (a: Author) => (a ? { id: a._id, name: a.name, username: a.username } : { id: null, name: "Former member", username: null });
const isStaff = (u?: UserDoc) => u?.role === "admin" || u?.role === "moderator";
const PAGE = 15;

const view = (p: any, user?: UserDoc) => ({
  id: p._id, space: p.space, title: p.title, body: p.body, author: author(p.author), createdAt: p.createdAt, edited: p.updatedAt.getTime() - p.createdAt.getTime() > 1000,
  likes: p.likes.length, liked: !!user && p.likes.some((l: Types.ObjectId) => l.equals(user._id)), comments: p.commentCount, mine: !!user && !!p.author?._id.equals(user._id),
});

export async function listPosts(req: Request, res: Response) {
  const { page, space, q, feed } = v.postQuery.parse(req.query);
  const filter: Record<string, unknown> = { hidden: false };
  if (space) filter.space = space;
  if (q) filter.$text = { $search: q };
  if (feed === "following") {
    if (!req.user) throw new ApiError(401, "SIGN_IN_REQUIRED", "Sign in to see people you follow.");
    filter.author = { $in: (await Follow.find({ follower: req.user._id }).lean()).map((f) => f.following) };
  }
  const [posts, total] = await Promise.all([Post.find(filter).sort({ createdAt: -1 }).skip((page - 1) * PAGE).limit(PAGE).populate("author", AUTHOR).lean(), Post.countDocuments(filter)]);
  ok(res, posts.map((p) => view(p, req.user)), { page, pages: Math.max(1, Math.ceil(total / PAGE)), total });
}

export async function getPost(req: Request, res: Response) {
  const { id } = v.idParam.parse(req.params);
  const post = await Post.findOne({ _id: id, hidden: false }).populate("author", AUTHOR).lean();
  if (!post) throw notFound("That post was");
  const comments = await Comment.find({ post: post._id }).sort({ createdAt: 1 }).limit(500).populate<{ author: Author }>("author", AUTHOR).lean();
  ok(res, {
    ...view(post, req.user),
    thread: comments.map((c) => ({ id: c._id, parent: c.parent, body: c.hidden ? null : c.body, author: c.hidden ? null : author(c.author), createdAt: c.createdAt, mine: !!req.user && !!c.author?._id.equals(req.user._id) })),
  });
}

export async function createPost(req: Request, res: Response) {
  const post = await Post.create({ ...v.postInput.parse(req.body), author: req.user!._id });
  // Only the first post each day earns XP, so posting repeatedly gains nothing.
  const earned = await reward(req.user!._id, "post", post.createdAt.toISOString().slice(0, 10), "Started a discussion");
  ok(res, { id: post.id, reward: earned }, undefined, 201);
}
export async function editPost(req: Request, res: Response) {
  const { id } = v.idParam.parse(req.params);
  const post = await Post.findOne({ _id: id, hidden: false });
  if (!post) throw notFound("That post was");
  if (!post.author.equals(req.user!._id)) throw forbidden("You can only edit your own posts.");
  post.set(v.postInput.parse(req.body));
  await post.save();
  ok(res, { id: post.id });
}
export async function deletePost(req: Request, res: Response) {
  const { id } = v.idParam.parse(req.params);
  const post = await Post.findById(id);
  if (!post) throw notFound("That post was");
  if (!post.author.equals(req.user!._id) && !isStaff(req.user)) throw forbidden("You can only delete your own posts.");
  await Promise.all([post.deleteOne(), Comment.deleteMany({ post: post._id })]);
  ok(res, null);
}
export async function toggleLike(req: Request, res: Response) {
  const { id } = v.idParam.parse(req.params);
  const me = req.user!._id;
  const post = await Post.findOne({ _id: id, hidden: false });
  if (!post) throw notFound("That post was");
  const liked = post.likes.some((l) => l.equals(me));
  const next = await Post.findByIdAndUpdate(id, liked ? { $pull: { likes: me } } : { $addToSet: { likes: me } }, { returnDocument: "after", timestamps: false });
  ok(res, { liked: !liked, likes: next?.likes.length ?? 0 });
}

export async function createComment(req: Request, res: Response) {
  const input = v.commentInput.parse(req.body);
  const post = await Post.findOne({ _id: input.post, hidden: false });
  if (!post) throw notFound("That post was");
  const parent = input.parent ? await Comment.findOne({ _id: input.parent, post: post._id, hidden: false }) : null;
  if (input.parent && !parent) throw notFound("The comment you're replying to was");
  // Replies stay one level deep.
  const comment = await Comment.create({ post: post._id, author: req.user!._id, parent: parent ? parent.parent ?? parent._id : null, body: input.body });
  await Post.updateOne({ _id: post._id }, { $inc: { commentCount: 1 } }, { timestamps: false });
  const notify = new Map<string, string>();
  notify.set(String(post.author), `${req.user!.name} commented on "${post.title}".`);
  if (parent) notify.set(String(parent.author), `${req.user!.name} replied to your comment.`);
  notify.delete(req.user!.id);
  await Notification.insertMany([...notify].map(([user, text]) => ({ user, text, url: `/community/${post.id}` })));
  ok(res, { id: comment.id }, undefined, 201);
}
export async function deleteComment(req: Request, res: Response) {
  const { id } = v.idParam.parse(req.params);
  const comment = await Comment.findById(id);
  if (!comment) throw notFound("That comment was");
  if (!comment.author.equals(req.user!._id) && !isStaff(req.user)) throw forbidden("You can only delete your own comments.");
  const r = await Comment.deleteMany({ $or: [{ _id: comment._id }, { parent: comment._id }] });
  await Post.updateOne({ _id: comment.post }, { $inc: { commentCount: -r.deletedCount } }, { timestamps: false });
  ok(res, null);
}

export async function report(req: Request, res: Response) {
  const input = v.reportInput.parse(req.body);
  const exists = input.targetType === "post" ? await Post.exists({ _id: input.targetId }) : await Comment.exists({ _id: input.targetId });
  if (!exists) throw notFound("That content was");
  await Report.updateOne({ reporter: req.user!._id, targetType: input.targetType, targetId: input.targetId }, { $set: { reason: input.reason }, $setOnInsert: { status: "open" } }, { upsert: true });
  ok(res, { reported: true }, undefined, 201);
}
