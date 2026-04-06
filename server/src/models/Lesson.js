import mongoose from "../db.js";

const lessonSchema = new mongoose.Schema(
  {
    _id: { type: Number, required: true },
    course_id: { type: Number, required: true },
    title: { type: String, required: true, trim: true },
    type: { type: String, enum: ["lecture", "video", "document"], required: true },
    content_url: { type: String, default: null },
    created_at: { type: Date, default: Date.now }
  },
  { collection: "lessons" }
);

export default mongoose.models.Lesson || mongoose.model("Lesson", lessonSchema);
