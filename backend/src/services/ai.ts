import type { Types } from "mongoose";
import { z } from "zod";
import { env } from "../config/env.js";
import { AiUsage, type Mode } from "../models/ai.js";
import { dayKey } from "../utils/day.js";
import { ApiError } from "../utils/http.js";

export const aiReady = () => env.AI_API_KEY.length > 0;

const STYLE: Record<Mode, string> = {
  beginner: "The reader is new to astronomy. Use everyday words, one helpful comparison and no equations.",
  student: "The reader is a high-school or early university student. Define technical terms and include key figures or a simple equation when useful.",
  expert: "The reader knows undergraduate physics. Be precise, use equations and units, and mention assumptions and open problems.",
};

const systemPrompt = (mode: Mode) => `You are COSMO, the astronomy assistant on Cosmos Connect.
${STYLE[mode]}
Rules:
- Only help with astronomy, space science, space missions and learning about them. For other topics, say briefly what you can help with.
- Never invent facts, figures, dates, mission statuses or references. If you are unsure, say so.
- Say clearly when something is a hypothesis or still debated, not established.
- You have no live data. For current positions, launches or space weather, point to the Live, Missions or Sky pages.
- When you know a reliable source, name the organisation, such as NASA, ESA, ISRO or IAU. Do not make up links.
- Suggest a Cosmos Connect academy course when it fits: Introduction to Astronomy, Solar System, Stars and Galaxies, Black Holes, Cosmology, Astrophysics, Space Exploration, Exoplanets, Dark Matter and Dark Energy.
- Keep answers under 250 words unless asked for more. Use short paragraphs or simple lists, not tables. Write equations in plain text.`;

/** Counts a request against today's allowance before it is sent. */
export async function useAllowance(userId: Types.ObjectId): Promise<number> {
  const filter = { user: userId, day: dayKey() };
  const usage = await AiUsage.findOneAndUpdate(filter, { $inc: { count: 1 } }, { upsert: true, returnDocument: "after" });
  if (usage.count > env.AI_DAILY_LIMIT) {
    await refundAllowance(userId);
    throw new ApiError(429, "DAILY_LIMIT", `You've used today's ${env.AI_DAILY_LIMIT} questions. They reset at midnight.`);
  }
  return env.AI_DAILY_LIMIT - usage.count;
}
export const refundAllowance = (userId: Types.ObjectId) => AiUsage.updateOne({ user: userId, day: dayKey() }, { $inc: { count: -1 } });
export async function remaining(userId: Types.ObjectId) {
  const usage = await AiUsage.findOne({ user: userId, day: dayKey() });
  return Math.max(0, env.AI_DAILY_LIMIT - (usage?.count ?? 0));
}

type ChatMessage = { role: "system" | "user" | "assistant"; content: string };

async function complete(messages: ChatMessage[], json = false): Promise<string> {
  if (!aiReady()) throw new ApiError(503, "AI_NOT_SET_UP", "COSMO isn't connected yet. Add AI_API_KEY to backend/.env and restart the backend.");
  let res: Response;
  try {
    res = await fetch(`${env.AI_BASE_URL.replace(/\/$/, "")}/chat/completions`, {
      method: "POST", signal: AbortSignal.timeout(45_000),
      headers: { "Content-Type": "application/json", Authorization: `Bearer ${env.AI_API_KEY}` },
      body: JSON.stringify({ model: env.AI_MODEL, messages, max_completion_tokens: 2500, ...(json ? { response_format: { type: "json_object" } } : {}) }),
    });
  } catch {
    throw new ApiError(503, "AI_UNAVAILABLE", "COSMO couldn't be reached. Please try again.");
  }
  if (!res.ok) {
    console.warn(`[ai] provider answered ${res.status}: ${(await res.text()).slice(0, 300)}`);
    if (res.status === 429) throw new ApiError(429, "AI_BUSY", "COSMO has reached its free limit for now. Please try again in a minute.");
    if (res.status === 401) throw new ApiError(503, "AI_KEY_REJECTED", "The AI provider rejected the key in backend/.env.");
    throw new ApiError(502, "AI_UNAVAILABLE", "COSMO couldn't answer that. Please try again.");
  }
  const body = (await res.json()) as { choices?: { message?: { content?: string } }[] };
  const text = body.choices?.[0]?.message?.content?.trim();
  if (!text) throw new ApiError(502, "AI_UNAVAILABLE", "COSMO sent an empty answer. Please try again.");
  return text;
}

export const answer = (mode: Mode, history: { role: "user" | "assistant"; content: string }[]) =>
  complete([{ role: "system", content: systemPrompt(mode) }, ...history]);

const quizShape = z.object({
  questions: z.array(z.object({
    text: z.string().min(5), options: z.array(z.string().min(1)).length(4),
    answer: z.number().int().min(0).max(3), explanation: z.string().min(5),
  })).min(3).max(5),
});

export async function practiceQuiz(topic: string, level: Mode) {
  const text = await complete([
    { role: "system", content: `${systemPrompt(level)}\nReturn only JSON shaped as {"questions":[{"text":"","options":["","","",""],"answer":0,"explanation":""}]}. Write exactly 5 questions about well-established facts. "answer" is the index of the one correct option. Vary its position.` },
    { role: "user", content: `Make an astronomy practice quiz on this topic: ${topic}` },
  ], true);
  try {
    return quizShape.parse(JSON.parse(text)).questions;
  } catch {
    throw new ApiError(502, "AI_BAD_QUIZ", "COSMO's quiz didn't come out right. Please try again.");
  }
}
