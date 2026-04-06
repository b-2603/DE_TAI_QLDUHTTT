import mongoose from "../db.js";

const lessonProgressSchema = new mongoose.Schema(
  {
    _id: { type: Number, required: true },
    lesson_id: { type: Number, required: true },
    course_id: { type: Number, required: true },
    student_id: { type: Number, required: true },
    viewed_at: { type: Date, default: Date.now }
  },
  { collection: "lesson_progress" }
);

export default mongoose.models.LessonProgress || mongoose.model("LessonProgress", lessonProgressSchema);
