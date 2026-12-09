import type { Request, Response } from "express";
import { Conversation, Message } from "../models/ai.js";
import * as ai from "../services/ai.js";
import { notFound, ok } from "../utils/http.js";
import * as v from "../validators/index.js";

const own = async (req: Request) => {
  const c = await Conversation.findOne({ _id: v.idParam.parse(req.params).id, user: req.user!._id });
  if (!c) throw notFound("That conversation was");
  return c;
};

export const status = async (req: Request, res: Response) => ok(res, { ready: ai.aiReady(), remaining: await ai.remaining(req.user!._id) });
export const list = async (req: Request, res: Response) => {
  const items = await Conversation.find({ user: req.user!._id }).sort({ updatedAt: -1 }).limit(50).lean();
  ok(res, items.map((c) => ({ id: c._id, title: c.title, mode: c.mode, updatedAt: c.updatedAt })));
};
export async function create(req: Request, res: Response) {
  const { mode } = v.conversationInput.parse(req.body ?? {});
  const c = await Conversation.create({ user: req.user!._id, title: "New conversation", mode });
  ok(res, { id: c.id, title: c.title, mode: c.mode, updatedAt: c.updatedAt }, undefined, 201);
}
export async function open(req: Request, res: Response) {
  const c = await own(req);
  const messages = await Message.find({ conversation: c._id }).sort({ createdAt: 1, _id: 1 }).limit(400).lean();
  ok(res, { id: c.id, title: c.title, mode: c.mode, messages: messages.map((m) => ({ id: m._id, role: m.role, content: m.content, createdAt: m.createdAt })) });
}
export async function remove(req: Request, res: Response) {
  const c = await own(req);
  await Promise.all([Message.deleteMany({ conversation: c._id }), c.deleteOne()]);
  ok(res, null);
}

export async function send(req: Request, res: Response) {
  const c = await own(req);
  const { content, mode } = v.messageInput.parse(req.body);
  const history = (await Message.find({ conversation: c._id }).sort({ createdAt: -1, _id: -1 }).limit(10).lean()).reverse();
  const remaining = await ai.useAllowance(req.user!._id);
  let reply: string;
  try {
    reply = await ai.answer(mode ?? c.mode, [...history.map((m) => ({ role: m.role, content: m.content })), { role: "user", content }]);
  } catch (error) {
    await ai.refundAllowance(req.user!._id);
    throw error;
  }
  // Both sides are saved together, so a failed answer never leaves half an exchange.
  // A question and its answer can share a timestamp, so lists are ordered by ID as well.
  const asked = await Message.create({ conversation: c._id, role: "user", content });
  const answered = await Message.create({ conversation: c._id, role: "assistant", content: reply });
  if (!history.length) c.title = content.length > 60 ? `${content.slice(0, 57)}...` : content;
  if (mode) c.mode = mode;
  c.set("updatedAt", new Date());
  await c.save();
  ok(res, { title: c.title, remaining, messages: [asked, answered].map((m) => ({ id: m.id, role: m.role, content: m.content, createdAt: m.createdAt })) }, undefined, 201);
}

export async function quiz(req: Request, res: Response) {
  const { topic, level } = v.aiQuizInput.parse(req.body);
  const remaining = await ai.useAllowance(req.user!._id);
  try {
    ok(res, { topic, questions: await ai.practiceQuiz(topic, level) }, { remaining });
  } catch (error) {
    await ai.refundAllowance(req.user!._id);
    throw error;
  }
}
