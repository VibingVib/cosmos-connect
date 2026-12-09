import { createServer, type Server } from "node:http";
import type { AddressInfo } from "node:net";
import { MongoMemoryServer } from "mongodb-memory-server";
import mongoose from "mongoose";
import request from "supertest";
import { afterAll, beforeAll, expect, it } from "vitest";
import { env } from "../src/config/env.js";
import { app } from "../src/app.js";

// A local stand-in that speaks the OpenAI format. It checks our side, not the quality of real answers.
let db: MongoMemoryServer, provider: Server;
let reply: { status: number; content: string } = { status: 200, content: "" };
let last: { auth?: string; body?: any } = {};
const api = "/api/v1", agent = request.agent(app);

beforeAll(async () => {
  db = await MongoMemoryServer.create();
  await mongoose.connect(db.getUri());
  provider = createServer((req, res) => {
    let raw = "";
    req.on("data", (c) => (raw += c)).on("end", () => {
      last = { auth: req.headers.authorization, body: JSON.parse(raw) };
      res.writeHead(reply.status, { "Content-Type": "application/json" }).end(JSON.stringify({ choices: [{ message: { content: reply.content } }] }));
    });
  });
  await new Promise<void>((r) => provider.listen(0, "127.0.0.1", r));
  Object.assign(env, { AI_API_KEY: "test-key", AI_BASE_URL: `http://127.0.0.1:${(provider.address() as AddressInfo).port}/v1`, AI_DAILY_LIMIT: 4 });
  await agent.post(`${api}/auth/register`).send({ name: "Ask Er", username: "ask_er", email: "ask@example.com", password: "correct-horse" });
});
afterAll(async () => { provider.close(); await mongoose.disconnect(); await db.stop(); });

it("answers, remembers context, makes quizzes and enforces the daily limit", async () => {
  const id = (await agent.post(`${api}/cosmo-ai/conversations`).send({})).body.data.id;
  const send = (content: string, mode?: string) => agent.post(`${api}/cosmo-ai/conversations/${id}/messages`).send({ content, mode });

  reply = { status: 200, content: "A pulsar is a spinning neutron star." };
  const first = await send("What is a pulsar?", "expert");
  expect(first.status).toBe(201);
  expect(first.body.data).toMatchObject({ title: "What is a pulsar?", remaining: 3 });
  expect(last.auth).toBe("Bearer test-key");
  expect(last.body.messages[0].content).toContain("undergraduate physics");
  expect(JSON.stringify(first.body)).not.toContain("test-key");

  await send("How fast do they spin?");
  expect(last.body.messages.map((m: { role: string }) => m.role)).toEqual(["system", "user", "assistant", "user"]);

  reply = { status: 429, content: "" };
  expect((await send("Busy?")).body.error.code).toBe("AI_BUSY");
  expect((await agent.get(`${api}/cosmo-ai/conversations/${id}`)).body.data.messages).toHaveLength(4);
  expect((await agent.get(`${api}/cosmo-ai/status`)).body.data.remaining).toBe(2);

  reply = { status: 200, content: "not json" };
  expect((await agent.post(`${api}/cosmo-ai/quiz`).send({ topic: "Mars" })).body.error.code).toBe("AI_BAD_QUIZ");
  reply.content = JSON.stringify({ questions: Array.from({ length: 5 }, (_, i) => ({ text: `Question ${i}`, options: ["a", "b", "c", "d"], answer: i % 4, explanation: "Because it is." })) });
  expect((await agent.post(`${api}/cosmo-ai/quiz`).send({ topic: "Mars" })).body.data.questions).toHaveLength(5);

  reply.content = "Fine.";
  expect((await send("One more")).status).toBe(201);
  expect((await send("Over the limit")).body.error.code).toBe("DAILY_LIMIT");
});
