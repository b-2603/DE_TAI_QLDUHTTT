import mongoose from "../db.js";

const enrollmentSchema = new mongoose.Schema(
  {
    _id: { type: Number, required: true },
    student_id: { type: Number, required: true },
    course_id: { type: Number, required: true },
    progress: { type: Number, default: 0 },
    final_grade: { type: Number, default: null },
    created_at: { type: Date, default: Date.now }
  },
  { collection: "enrollments" }
);

export default mongoose.models.Enrollment || mongoose.model("Enrollment", enrollmentSchema);
