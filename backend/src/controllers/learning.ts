import { createHash, randomBytes } from "node:crypto";
import type { Request, Response } from "express";
import type { Types } from "mongoose";
import { Achievement, Course, Enrollment, LearningActivity, Lesson, Quiz, QuizAttempt } from "../models/learning.js";
import { reward, XP, type Reward } from "../services/rewards.js";
import { dayKey } from "../utils/day.js";
import { ApiError, notFound, ok } from "../utils/http.js";
import * as v from "../validators/index.js";

export async function listCourses(req: Request, res: Response) {
  const [courses, counts, mine] = await Promise.all([
    Course.find().sort({ order: 1 }).lean(), Lesson.aggregate<{ _id: unknown; n: number; minutes: number }>([{ $group: { _id: "$course", n: { $sum: 1 }, minutes: { $sum: "$minutes" } } }]),
    req.user ? Enrollment.find({ user: req.user._id }).lean() : [],
  ]);
  const count = new Map(counts.map((c) => [String(c._id), c]));
  const progress = new Map(mine.map((e) => [String(e.course), e]));
  ok(res, courses.map((c) => {
    const p = progress.get(String(c._id));
    const n = count.get(String(c._id));
    return { slug: c.slug, title: c.title, category: c.category, level: c.level, summary: c.summary, image: c.image, lessons: n?.n ?? 0, minutes: n?.minutes ?? 0, done: p?.completedLessons.length ?? 0, enrolled: !!p, completed: !!p?.completedAt };
  }));
}

export async function getCourse(req: Request, res: Response) {
  const { slug } = v.slugParam.parse(req.params);
  const course = await Course.findOne({ slug }).lean();
  if (!course) throw notFound("That course was");
  const [lessons, quiz, enrollment] = await Promise.all([
    Lesson.find({ course: course._id }).sort({ order: 1 }).lean(), Quiz.findOne({ course: course._id }).lean(),
    req.user ? Enrollment.findOne({ user: req.user._id, course: course._id }).lean() : null,
  ]);
  const best = req.user && quiz ? await QuizAttempt.findOne({ user: req.user._id, quiz: quiz._id }).sort({ score: -1 }).lean() : null;
  ok(res, {
    slug: course.slug, title: course.title, category: course.category, level: course.level, summary: course.summary, image: course.image,
    lessons: lessons.map((l) => ({ id: l._id, title: l.title, minutes: l.minutes, body: l.body, keyIdea: l.keyIdea, source: l.source })),
    // Correct answers stay on the server until the quiz is submitted.
    quiz: quiz ? { id: quiz._id, passMark: quiz.passMark, questions: quiz.questions.map((q) => ({ text: q.text, options: q.options })) } : null,
    enrollment: enrollment ? { completedLessons: enrollment.completedLessons, completedAt: enrollment.completedAt, certificateId: enrollment.certificateId } : null,
    bestScore: best?.score ?? null,
  });
}

export async function enroll(req: Request, res: Response) {
  const { slug } = v.slugParam.parse(req.params);
  const course = await Course.findOne({ slug });
  if (!course) throw notFound("That course was");
  await Enrollment.updateOne({ user: req.user!._id, course: course._id }, {}, { upsert: true });
  ok(res, { enrolled: true }, undefined, 201);
}

export async function completeLesson(req: Request, res: Response) {
  const { id } = v.idParam.parse(req.params);
  const lesson = await Lesson.findById(id);
  if (!lesson) throw notFound("That lesson was");
  await Enrollment.updateOne({ user: req.user!._id, course: lesson.course }, { $addToSet: { completedLessons: lesson._id } }, { upsert: true });
  const first = await reward(req.user!._id, "lesson", lesson.id, `Finished the lesson "${lesson.title}"`);
  ok(res, merge(first, await finishCourse(req.user!._id, lesson.course)));
}

export async function submitQuiz(req: Request, res: Response) {
  const { id } = v.idParam.parse(req.params);
  const { answers } = v.answersInput.parse(req.body);
  const quiz = await Quiz.findById(id);
  if (!quiz) throw notFound("That quiz was");
  if (answers.length !== quiz.questions.length) throw new ApiError(400, "INVALID_INPUT", "Answer every question first.");
  const results = quiz.questions.map((q, i) => ({ correct: q.answer === answers[i], answer: q.answer, explanation: q.explanation }));
  const score = Math.round((results.filter((r) => r.correct).length / results.length) * 100);
  const passed = score >= quiz.passMark;
  await QuizAttempt.create({ user: req.user!._id, quiz: quiz._id, answers, score, passed });
  let earned: Reward = { xp: 0, badges: [] };
  if (passed) {
    const course = await Course.findById(quiz.course);
    await Enrollment.updateOne({ user: req.user!._id, course: quiz.course }, {}, { upsert: true });
    earned = merge(await reward(req.user!._id, "quiz", quiz.id, `Passed the ${course?.title ?? "course"} quiz`), await finishCourse(req.user!._id, quiz.course));
  }
  ok(res, { score, passed, passMark: quiz.passMark, results, reward: earned });
}

const merge = (a: Reward, b: Reward): Reward => ({ xp: a.xp + b.xp, badges: [...a.badges, ...b.badges] });

/** A course is complete once every lesson is done and the quiz is passed. */
async function finishCourse(userId: Types.ObjectId, courseId: Types.ObjectId): Promise<Reward> {
  const none = { xp: 0, badges: [] };
  const [enrollment, lessons, quiz, course] = await Promise.all([Enrollment.findOne({ user: userId, course: courseId }), Lesson.countDocuments({ course: courseId }), Quiz.findOne({ course: courseId }), Course.findById(courseId)]);
  if (!enrollment || enrollment.completedAt || !course || enrollment.completedLessons.length < lessons) return none;
  if (quiz && !(await QuizAttempt.exists({ user: userId, quiz: quiz._id, passed: true }))) return none;
  const r = await Enrollment.updateOne({ _id: enrollment._id, completedAt: null }, { completedAt: new Date(), certificateId: `CC-${randomBytes(5).toString("hex").toUpperCase()}` });
  return r.modifiedCount ? reward(userId, "course", course.id, `Completed ${course.title}`) : none;
}

export async function certificate(req: Request, res: Response) {
  const certificateId = String(req.params.certificateId);
  const e = await Enrollment.findOne({ certificateId }).populate<{ user: { name: string } | null }>("user", "name").populate<{ course: { title: string; level: string } | null }>("course", "title level").lean();
  if (!e?.user || !e.course) throw notFound("That certificate was");
  ok(res, { id: certificateId, name: e.user.name, course: e.course.title, level: e.course.level, completedAt: e.completedAt });
}

export async function progress(req: Request, res: Response) {
  ok(res, await LearningActivity.find({ user: req.user!._id }).sort({ createdAt: -1 }).limit(100).select("label kind xp day createdAt -_id").lean());
}
export async function achievements(_req: Request, res: Response) {
  ok(res, await Achievement.find().sort({ order: 1 }).select("key name description icon -_id").lean(), { xp: XP });
}

/** Everyone gets the same question on the same day. Advanced questions are left out. */
async function dailyQuestion() {
  const day = dayKey();
  const courses = await Course.find({ level: { $ne: "advanced" } }).select("_id").lean();
  const quizzes = await Quiz.find({ course: { $in: courses.map((c) => c._id) } }).sort({ _id: 1 }).lean();
  const all = quizzes.flatMap((q) => q.questions);
  if (!all.length) throw notFound("Today's challenge was");
  return { day, question: all[createHash("sha256").update(day).digest().readUInt32BE(0) % all.length]! };
}
export async function getDaily(req: Request, res: Response) {
  const { day, question } = await dailyQuestion();
  const done = req.user ? await answeredToday(req.user._id, day) : false;
  ok(res, { day, text: question.text, options: question.options, xp: XP.daily, done });
}
const answeredToday = async (user: Types.ObjectId, day: string) => !!(await LearningActivity.exists({ user, key: { $in: [`daily:${day}`, `daily-missed:${day}`] } }));

export async function answerDaily(req: Request, res: Response) {
  const { answer } = v.dailyInput.parse(req.body);
  const { day, question } = await dailyQuestion();
  if (await answeredToday(req.user!._id, day)) throw new ApiError(409, "ALREADY_DONE", "You've already answered today's challenge.");
  const correct = answer === question.answer;
  let earned: Reward = { xp: 0, badges: [] };
  if (correct) earned = await reward(req.user!._id, "daily", day, "Solved the daily challenge");
  else await LearningActivity.create({ user: req.user!._id, key: `daily-missed:${day}`, kind: "daily-missed", label: "Tried the daily challenge", xp: 0, day });
  ok(res, { correct, answer: question.answer, explanation: question.explanation, reward: earned });
}
