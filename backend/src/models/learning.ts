import { Schema, model } from "mongoose";

const courseSchema = new Schema({
  slug: { type: String, required: true, unique: true },
  title: { type: String, required: true },
  category: { type: String, required: true },
  level: { type: String, enum: ["beginner", "intermediate", "advanced"], required: true },
  summary: { type: String, required: true },
  image: { type: String, default: "" },
  order: { type: Number, default: 0 },
}, { timestamps: true });
courseSchema.index({ title: "text", summary: "text", category: "text" });
export const Course = model("Course", courseSchema);

const lessonSchema = new Schema({
  course: { type: Schema.Types.ObjectId, ref: "Course", required: true },
  order: { type: Number, required: true },
  title: { type: String, required: true },
  minutes: { type: Number, required: true },
  body: { type: [String], required: true },
  keyIdea: { type: String, required: true },
  source: { label: { type: String, required: true }, url: { type: String, required: true } },
});
lessonSchema.index({ course: 1, order: 1 }, { unique: true });
export const Lesson = model("Lesson", lessonSchema);

const quizSchema = new Schema({
  course: { type: Schema.Types.ObjectId, ref: "Course", required: true, unique: true },
  passMark: { type: Number, default: 70, required: true },
  questions: [{
    text: { type: String, required: true },
    options: { type: [String], required: true },
    answer: { type: Number, required: true },
    explanation: { type: String, required: true },
  }],
});
export const Quiz = model("Quiz", quizSchema);

const attemptSchema = new Schema({
  user: { type: Schema.Types.ObjectId, ref: "User", required: true },
  quiz: { type: Schema.Types.ObjectId, ref: "Quiz", required: true },
  answers: { type: [Number], required: true },
  score: { type: Number, required: true },
  passed: { type: Boolean, required: true },
}, { timestamps: true });
attemptSchema.index({ user: 1, quiz: 1, createdAt: -1 });
export const QuizAttempt = model("QuizAttempt", attemptSchema);

const enrollmentSchema = new Schema({
  user: { type: Schema.Types.ObjectId, ref: "User", required: true },
  course: { type: Schema.Types.ObjectId, ref: "Course", required: true },
  completedLessons: [{ type: Schema.Types.ObjectId, ref: "Lesson" }],
  completedAt: { type: Date, default: null },
  certificateId: { type: String, default: null },
}, { timestamps: true });
enrollmentSchema.index({ user: 1, course: 1 }, { unique: true });
export const Enrollment = model("Enrollment", enrollmentSchema);

/** One row per rewarded action. The unique key stops the same action paying XP twice. */
const activitySchema = new Schema({
  user: { type: Schema.Types.ObjectId, ref: "User", required: true },
  key: { type: String, required: true },
  kind: { type: String, required: true },
  label: { type: String, required: true },
  xp: { type: Number, required: true },
  day: { type: String, required: true },
}, { timestamps: true });
activitySchema.index({ user: 1, key: 1 }, { unique: true });
activitySchema.index({ user: 1, createdAt: -1 });
export const LearningActivity = model("LearningActivity", activitySchema);

const achievementSchema = new Schema({
  key: { type: String, required: true, unique: true },
  name: { type: String, required: true },
  description: { type: String, required: true },
  icon: { type: String, required: true },
  metric: { type: String, required: true },
  target: { type: String, required: true },
  order: { type: Number, default: 0 },
});
export const Achievement = model("Achievement", achievementSchema);

const userAchievementSchema = new Schema({
  user: { type: Schema.Types.ObjectId, ref: "User", required: true },
  achievement: { type: Schema.Types.ObjectId, ref: "Achievement", required: true },
}, { timestamps: true });
userAchievementSchema.index({ user: 1, achievement: 1 }, { unique: true });
export const UserAchievement = model("UserAchievement", userAchievementSchema);
