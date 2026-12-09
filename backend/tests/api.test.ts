import { MongoMemoryServer } from "mongodb-memory-server";
import mongoose from "mongoose";
import request from "supertest";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { app } from "../src/app.js";
import { seed } from "../src/data/seed.js";
import { Quiz } from "../src/models/learning.js";
import { User } from "../src/models/user.js";

let db: MongoMemoryServer;
const api = "/api/v1";
type Agent = ReturnType<typeof request.agent>;

async function join(username: string): Promise<Agent> {
  const agent = request.agent(app);
  const res = await agent.post(`${api}/auth/register`).send({ name: `Test ${username}`, username, email: `${username}@example.com`, password: "correct-horse" });
  expect(res.status).toBe(201);
  return agent;
}

beforeAll(async () => {
  db = await MongoMemoryServer.create();
  await mongoose.connect(db.getUri());
  await Promise.all(Object.values(mongoose.models).map((m) => m.init()));
  await seed();
});
afterAll(async () => { await mongoose.disconnect(); await db.stop(); });

describe("accounts", () => {
  it("registers, signs out and signs in without exposing private fields", async () => {
    const a = await join("asha");
    const me = await a.get(`${api}/auth/me`);
    expect(me.body.data.username).toBe("asha");
    expect(JSON.stringify(me.body)).not.toMatch(/passwordHash|example\.com/);
    await a.post(`${api}/auth/logout`);
    expect((await a.get(`${api}/auth/me`)).body.data).toBeNull();
    const login = await a.post(`${api}/auth/login`).send({ email: "asha@example.com", password: "correct-horse" });
    expect(login.status).toBe(200);
    expect(login.headers["set-cookie"]![0]).toMatch(/HttpOnly/);
  });
  it("rejects bad details, duplicates and database operators", async () => {
    const post = (path: string, body: object) => request(app).post(`${api}${path}`).send(body);
    expect((await post("/auth/register", { name: "A", username: "x", email: "no", password: "1" })).status).toBe(400);
    expect((await post("/auth/register", { name: "Again", username: "asha2", email: "asha@example.com", password: "correct-horse" })).status).toBe(409);
    expect((await post("/auth/login", { email: "asha@example.com", password: "wrong" })).status).toBe(401);
    expect((await post("/auth/login", { email: { $ne: null }, password: { $ne: null } })).status).toBe(400);
  });
  it("ignores attempts to set role or XP", async () => {
    const a = await join("sneaky");
    await a.patch(`${api}/users/me`).send({ name: "Sneaky", role: "admin", xp: 99999 });
    const me = (await a.get(`${api}/auth/me`)).body.data;
    expect([me.role, me.xp]).toEqual(["user", 0]);
  });
});

describe("learning", () => {
  it("pays XP once, hides answers and issues a certificate", async () => {
    const a = await join("learner");
    const course = (await a.get(`${api}/courses/solar-system`)).body.data;
    expect(course.lessons).toHaveLength(3);
    expect(course.quiz.questions[0]).not.toHaveProperty("answer");
    const first = await a.post(`${api}/lessons/${course.lessons[0].id}/complete`);
    expect(first.body.data).toEqual({ xp: 20, badges: ["Moon Walker"] });
    expect((await a.post(`${api}/lessons/${course.lessons[0].id}/complete`)).body.data.xp).toBe(0);
    for (const l of course.lessons.slice(1)) await a.post(`${api}/lessons/${l.id}/complete`);

    const answers = (await Quiz.findById(course.quiz.id))!.questions.map((q) => q.answer);
    const fail = await a.post(`${api}/quizzes/${course.quiz.id}/attempts`).send({ answers: answers.map(() => -1) });
    expect(fail.body.data).toMatchObject({ score: 0, passed: false, reward: { xp: 0 } });
    const pass = await a.post(`${api}/quizzes/${course.quiz.id}/attempts`).send({ answers });
    expect(pass.body.data).toMatchObject({ score: 100, passed: true, reward: { xp: 150 } });
    expect(pass.body.data.reward.badges).toEqual(expect.arrayContaining(["Perfect Orbit", "Mars Explorer"]));
    expect((await a.post(`${api}/quizzes/${course.quiz.id}/attempts`).send({ answers })).body.data.reward.xp).toBe(0);

    const done = (await a.get(`${api}/courses/solar-system`)).body.data.enrollment;
    const cert = await request(app).get(`${api}/courses/certificates/${done.certificateId}`);
    expect(cert.body.data).toMatchObject({ name: "Test learner", course: "Solar System" });
    const dash = (await a.get(`${api}/users/me/dashboard`)).body.data;
    expect(dash.user).toMatchObject({ xp: 210, streak: 1 });
    expect((await request(app).get(`${api}/users/leaderboard`)).body.data[0].username).toBe("learner");
  });
  it("allows one daily challenge answer", async () => {
    const a = await join("daily");
    expect((await a.post(`${api}/quizzes/daily`).send({ answer: 0 })).status).toBe(200);
    expect((await a.post(`${api}/quizzes/daily`).send({ answer: 1 })).status).toBe(409);
  });
  it("requires an account to save progress", async () => {
    const course = (await request(app).get(`${api}/courses/cosmology`)).body.data;
    expect((await request(app).post(`${api}/lessons/${course.lessons[0].id}/complete`)).status).toBe(401);
  });
});

describe("community and moderation", () => {
  it("protects posts, notifies authors and lets moderators remove content", async () => {
    const [author, other, mod] = [await join("author"), await join("other"), await join("moddy")];
    const body = { space: "mars", title: "Dust storms", body: "What starts them?" };
    const { id } = (await author.post(`${api}/posts`).send(body)).body.data;
    expect((await other.patch(`${api}/posts/${id}`).send(body)).status).toBe(403);
    expect((await other.delete(`${api}/posts/${id}`)).status).toBe(403);
    expect((await other.post(`${api}/posts/${id}/like`)).body.data).toEqual({ liked: true, likes: 1 });
    const comment = (await other.post(`${api}/comments`).send({ post: id, body: "Solar heating." })).body.data.id;
    expect((await author.post(`${api}/comments`).send({ post: id, parent: comment, body: "Thanks!" })).status).toBe(201);
    expect((await author.get(`${api}/notifications`)).body.meta.unread).toBeGreaterThan(0);
    expect((await request(app).get(`${api}/posts/${id}`)).body.data.thread).toHaveLength(2);

    expect((await other.post(`${api}/reports`).send({ targetType: "post", targetId: id, reason: "Testing reports" })).status).toBe(201);
    expect((await mod.get(`${api}/admin/reports`)).status).toBe(403);
    await User.updateOne({ username: "moddy" }, { role: "moderator" });
    const reports = (await mod.get(`${api}/admin/reports`)).body.data;
    expect(reports).toHaveLength(1);
    expect((await mod.get(`${api}/admin/users`)).status).toBe(403);
    expect((await mod.post(`${api}/admin/reports/${reports[0].id}`).send({ decision: "removed" })).status).toBe(200);
    expect((await request(app).get(`${api}/posts/${id}`)).status).toBe(404);
  });
  it("signs out a suspended account at once", async () => {
    const [boss, target] = [await join("boss"), await join("target")];
    await User.updateOne({ username: "boss" }, { role: "admin" });
    const id = (await target.get(`${api}/auth/me`)).body.data.id;
    expect((await boss.patch(`${api}/admin/users/${id}`).send({ suspended: true })).status).toBe(200);
    expect((await target.get(`${api}/users/me/dashboard`)).status).toBe(401);
  });
  it("follows, saves and collects", async () => {
    const [a, b] = [await join("fan"), await join("star")];
    const id = (await b.get(`${api}/auth/me`)).body.data.id;
    expect((await a.post(`${api}/follows/${id}`)).body.data.following).toBe(true);
    expect((await a.get(`${api}/users/star`)).body.data).toMatchObject({ followers: 1, isFollowing: true });
    const item = { kind: "object", refId: "mars", title: "Mars", url: "/explore?object=mars" };
    expect((await a.post(`${api}/bookmarks`).send(item)).body.data.saved).toBe(true);
    expect((await a.post(`${api}/bookmarks`).send({ ...item, refId: "x", url: "javascript:alert(1)" })).status).toBe(400);
    const saved = (await a.get(`${api}/bookmarks`)).body.data[0]._id;
    const col = (await a.post(`${api}/collections`).send({ name: "Red planet" })).body.data._id;
    expect((await a.post(`${api}/collections/${col}/items`).send({ bookmark: saved })).body.data.added).toBe(true);
    expect((await b.post(`${api}/collections/${col}/items`).send({ bookmark: saved })).status).toBe(404);
  });
});

describe("COSMO AI and sky", () => {
  it("keeps conversations private and reports a missing key without using allowance", async () => {
    const [a, b] = [await join("asker"), await join("nosy")];
    const id = (await a.post(`${api}/cosmo-ai/conversations`).send({ mode: "expert" })).body.data.id;
    expect((await b.get(`${api}/cosmo-ai/conversations/${id}`)).status).toBe(404);
    const res = await a.post(`${api}/cosmo-ai/conversations/${id}/messages`).send({ content: "What is a pulsar?" });
    expect([res.status, res.body.error.code]).toEqual([503, "AI_NOT_SET_UP"]);
    expect((await a.get(`${api}/cosmo-ai/status`)).body.data).toEqual({ ready: false, remaining: 30 });
    expect((await a.get(`${api}/cosmo-ai/conversations/${id}`)).body.data.messages).toHaveLength(0);
  });
  it("calculates known events", async () => {
    const { data } = (await request(app).get(`${api}/space-data/sky?year=2027&month=8&lat=28.6&lon=77.2`)).body;
    expect(data.moon).toHaveLength(31);
    expect(data.events.some((e: { title: string; date: string }) => e.title === "Total solar eclipse" && e.date.startsWith("2027-08-02"))).toBe(true);
    expect(data.tonight.bodies).toHaveLength(6);
  });
});
