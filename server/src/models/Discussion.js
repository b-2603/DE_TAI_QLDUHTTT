import mongoose from "../db.js";

const discussionSchema = new mongoose.Schema(
  {
    _id: { type: Number, required: true },
    course_id: { type: Number, required: true },
    author_id: { type: Number, required: true },
    content: { type: String, required: true },
    created_at: { type: Date, default: Date.now }
  },
  { collection: "discussions" }
);

export default mongoose.models.Discussion || mongoose.model("Discussion", discussionSchema);
