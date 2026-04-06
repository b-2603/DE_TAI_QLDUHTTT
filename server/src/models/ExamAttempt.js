import mongoose from "../db.js";

const examAttemptSchema = new mongoose.Schema(
  {
    _id: { type: Number, required: true },
    exam_id: { type: Number, required: true },
    student_id: { type: Number, required: true },
    answers: {
      type: [
        {
          question_id: Number,
          answer_index: Number,
          is_correct: Boolean
        }
      ],
      default: []
    },
    score: { type: Number, default: 0 },
    created_at: { type: Date, default: Date.now }
  },
  { collection: "exam_attempts" }
);

export default mongoose.models.ExamAttempt || mongoose.model("ExamAttempt", examAttemptSchema);
