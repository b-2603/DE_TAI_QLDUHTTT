import mongoose from "../db.js";

const assignmentSchema = new mongoose.Schema(
  {
    _id: { type: Number, required: true },
    course_id: { type: Number, required: true },
    title: { type: String, required: true, trim: true },
    due_date: { type: Date, default: null },
    max_score: { type: Number, default: 10 },
    created_at: { type: Date, default: Date.now }
  },
  { collection: "assignments" }
);

export default mongoose.models.Assignment || mongoose.model("Assignment", assignmentSchema);
