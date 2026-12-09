import { Schema, model } from "mongoose";

export const MODES = ["beginner", "student", "expert"] as const;
export type Mode = (typeof MODES)[number];

const conversationSchema = new Schema({
  user: { type: Schema.Types.ObjectId, ref: "User", required: true },
  title: { type: String, required: true, maxlength: 80 },
  mode: { type: String, enum: MODES, default: "beginner", required: true },
}, { timestamps: true });
conversationSchema.index({ user: 1, updatedAt: -1 });
export const Conversation = model("Conversation", conversationSchema);

const messageSchema = new Schema({
  conversation: { type: Schema.Types.ObjectId, ref: "Conversation", required: true },
  role: { type: String, enum: ["user", "assistant"], required: true },
  content: { type: String, required: true },
}, { timestamps: true });
messageSchema.index({ conversation: 1, createdAt: 1 });
export const Message = model("Message", messageSchema);

const usageSchema = new Schema({
  user: { type: Schema.Types.ObjectId, ref: "User", required: true },
  day: { type: String, required: true },
  count: { type: Number, default: 0, required: true },
});
usageSchema.index({ user: 1, day: 1 }, { unique: true });
export const AiUsage = model("AiUsage", usageSchema);
