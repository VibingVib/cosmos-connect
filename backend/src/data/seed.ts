import { pathToFileURL } from "node:url";
import { connectDatabase, disconnectDatabase } from "../config/db.js";
import { Achievement, Course, Lesson, Quiz } from "../models/learning.js";
import { CelestialObject, Mission } from "../models/space.js";
import { achievements, courses } from "./courses.js";
import { missions, objects } from "./space.js";

/** Adds or updates the built-in content. Accounts, posts and progress are never touched. */
export async function seed() {
  for (const [order, o] of objects.entries()) await CelestialObject.updateOne({ slug: o.slug }, { $set: { ...o, order } }, { upsert: true });
  for (const m of missions) await Mission.updateOne({ slug: m.slug }, { $set: m }, { upsert: true });
  for (const [order, a] of achievements.entries()) await Achievement.updateOne({ key: a.key }, { $set: { ...a, order } }, { upsert: true });
  for (const [order, { lessons, quiz, ...c }] of courses.entries()) {
    const course = await Course.findOneAndUpdate({ slug: c.slug }, { $set: { ...c, order } }, { upsert: true, returnDocument: "after" });
    for (const [i, l] of lessons.entries()) await Lesson.updateOne({ course: course._id, order: i }, { $set: l }, { upsert: true });
    await Quiz.updateOne({ course: course._id }, { $set: { passMark: 70, questions: quiz.map(([text, options, answer, explanation]) => ({ text, options, answer, explanation })) } }, { upsert: true });
  }
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  await connectDatabase();
  await seed();
  await disconnectDatabase();
  console.log(`Saved ${courses.length} courses, ${missions.length} missions and ${objects.length} objects.`);
}
