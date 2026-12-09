import { Router } from "express";
import * as account from "../controllers/account.js";
import * as admin from "../controllers/admin.js";
import * as ai from "../controllers/ai.js";
import * as community from "../controllers/community.js";
import * as learning from "../controllers/learning.js";
import * as space from "../controllers/space.js";
import { requireRole, requireUser } from "../middleware/auth.js";
import { aiLimit, authLimit, writeLimit } from "../middleware/common.js";
import { ok } from "../utils/http.js";

const group = (build: (r: Router) => void) => { const r = Router(); build(r); return r; };
export const api = Router();

api.get("/health", (_req, res) => ok(res, { status: "ok" }));

api.use("/auth", group((r) => {
  r.post("/register", authLimit, account.register);
  r.post("/login", authLimit, account.login);
  r.post("/logout", account.logout);
  r.get("/me", account.me);
}));
api.use("/users", group((r) => {
  r.get("/leaderboard", account.leaderboard);
  r.patch("/me", requireUser, account.updateProfile);
  r.get("/me/dashboard", requireUser, account.dashboard);
  r.get("/:username", account.profile);
}));
api.use("/courses", group((r) => {
  r.get("/", learning.listCourses);
  r.get("/certificates/:certificateId", learning.certificate);
  r.get("/:slug", learning.getCourse);
  r.post("/:slug/enroll", requireUser, learning.enroll);
}));
api.use("/lessons", group((r) => { r.post("/:id/complete", requireUser, learning.completeLesson); }));
api.use("/quizzes", group((r) => {
  r.get("/daily", learning.getDaily);
  r.post("/daily", requireUser, learning.answerDaily);
  r.post("/:id/attempts", requireUser, learning.submitQuiz);
}));
api.use("/progress", group((r) => { r.get("/", requireUser, learning.progress); }));
api.use("/achievements", group((r) => { r.get("/", learning.achievements); }));
api.use("/cosmo-ai", requireUser, group((r) => {
  r.get("/status", ai.status);
  r.post("/quiz", aiLimit, ai.quiz);
  r.get("/conversations", ai.list);
  r.post("/conversations", writeLimit, ai.create);
  r.get("/conversations/:id", ai.open);
  r.delete("/conversations/:id", ai.remove);
  r.post("/conversations/:id/messages", aiLimit, ai.send);
}));
api.use("/space-data", group((r) => {
  r.get("/apod", space.apod);
  r.get("/near-earth-objects", space.neo);
  r.get("/iss", space.iss);
  r.get("/weather", space.weather);
  r.get("/exoplanets", space.exoplanets);
  r.get("/launches", space.launches);
  r.get("/news", space.news);
  r.get("/sky", space.sky);
}));
api.use("/celestial-objects", group((r) => { r.get("/", space.objects); }));
api.use("/missions", group((r) => { r.get("/", space.missions); r.get("/:slug", space.mission); }));
api.get("/search", space.search);
api.use("/posts", group((r) => {
  r.get("/", community.listPosts);
  r.post("/", requireUser, writeLimit, community.createPost);
  r.get("/:id", community.getPost);
  r.patch("/:id", requireUser, writeLimit, community.editPost);
  r.delete("/:id", requireUser, community.deletePost);
  r.post("/:id/like", requireUser, community.toggleLike);
}));
api.use("/comments", requireUser, group((r) => { r.post("/", writeLimit, community.createComment); r.delete("/:id", community.deleteComment); }));
api.post("/reports", requireUser, writeLimit, community.report);
api.post("/follows/:id", requireUser, account.toggleFollow);
api.use("/bookmarks", requireUser, group((r) => { r.get("/", account.listBookmarks); r.post("/", account.toggleBookmark); }));
api.use("/collections", requireUser, group((r) => {
  r.get("/", account.listCollections);
  r.post("/", writeLimit, account.createCollection);
  r.post("/:id/items", account.toggleCollectionItem);
  r.delete("/:id", account.deleteCollection);
}));
api.use("/notifications", requireUser, group((r) => { r.get("/", account.notifications); r.post("/read", account.readNotifications); }));
api.use("/admin", requireRole("moderator", "admin"), group((r) => {
  r.get("/stats", admin.stats);
  r.get("/reports", admin.reports);
  r.post("/reports/:id", admin.decide);
  r.get("/users", requireRole("admin"), admin.users);
  r.patch("/users/:id", requireRole("admin"), admin.updateUser);
}));
