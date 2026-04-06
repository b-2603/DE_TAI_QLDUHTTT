import mongoose from "../db.js";

const submissionSchema = new mongoose.Schema(
  {
    _id: { type: Number, required: true },
    assignment_id: { type: Number, required: true },
    student_id: { type: Number, required: true },
    content_url: { type: String, default: null },
    score: { type: Number, default: null },
    feedback: { type: String, default: null },
    status: { type: String, enum: ["submitted", "graded"], default: "submitted" },
    created_at: { type: Date, default: Date.now }
  },
  { collection: "submissions" }
);

export default mongoose.models.Submission || mongoose.model("Submission", submissionSchema);
