import { Schema, model } from "mongoose";

export const SPACES = ["general", "questions", "black-holes", "planetary-explorers", "astrophotography", "mars", "cosmology"] as const;

const postSchema = new Schema({
  author: { type: Schema.Types.ObjectId, ref: "User", required: true, index: true },
  space: { type: String, enum: SPACES, required: true },
  title: { type: String, required: true, maxlength: 140 },
  body: { type: String, required: true, maxlength: 5000 },
  likes: [{ type: Schema.Types.ObjectId, ref: "User" }],
  commentCount: { type: Number, default: 0, required: true },
  hidden: { type: Boolean, default: false, required: true },
}, { timestamps: true });
postSchema.index({ space: 1, createdAt: -1 });
postSchema.index({ title: "text", body: "text" });
export const Post = model("Post", postSchema);

const commentSchema = new Schema({
  post: { type: Schema.Types.ObjectId, ref: "Post", required: true },
  author: { type: Schema.Types.ObjectId, ref: "User", required: true },
  parent: { type: Schema.Types.ObjectId, ref: "Comment", default: null },
  body: { type: String, required: true, maxlength: 2000 },
  hidden: { type: Boolean, default: false, required: true },
}, { timestamps: true });
commentSchema.index({ post: 1, createdAt: 1 });
export const Comment = model("Comment", commentSchema);

const reportSchema = new Schema({
  reporter: { type: Schema.Types.ObjectId, ref: "User", required: true },
  targetType: { type: String, enum: ["post", "comment"], required: true },
  targetId: { type: Schema.Types.ObjectId, required: true },
  reason: { type: String, required: true, maxlength: 500 },
  status: { type: String, enum: ["open", "removed", "dismissed"], default: "open", required: true },
  reviewedBy: { type: Schema.Types.ObjectId, ref: "User", default: null },
}, { timestamps: true });
reportSchema.index({ status: 1, createdAt: -1 });
reportSchema.index({ reporter: 1, targetType: 1, targetId: 1 }, { unique: true });
export const Report = model("Report", reportSchema);
