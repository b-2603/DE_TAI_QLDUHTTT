import mongoose from "../db.js";

const examSchema = new mongoose.Schema(
  {
    _id: { type: Number, required: true },
    course_id: { type: Number, required: true },
    title: { type: String, required: true, trim: true },
    exam_date: { type: Date, default: null },
    duration_min: { type: Number, default: 60 },
    max_score: { type: Number, default: 10 },
    created_at: { type: Date, default: Date.now }
  },
  { collection: "exams" }
);

export default mongoose.models.Exam || mongoose.model("Exam", examSchema);
