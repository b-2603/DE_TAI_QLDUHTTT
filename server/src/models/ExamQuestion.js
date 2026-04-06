import mongoose from "../db.js";

const examQuestionSchema = new mongoose.Schema(
  {
    _id: { type: Number, required: true },
    exam_id: { type: Number, required: true },
    text: { type: String, required: true, trim: true },
    options: { type: [String], default: [] },
    correct_index: { type: Number, default: 0 },
    points: { type: Number, default: 1 },
    created_at: { type: Date, default: Date.now }
  },
  { collection: "exam_questions" }
);

export default mongoose.models.ExamQuestion || mongoose.model("ExamQuestion", examQuestionSchema);
