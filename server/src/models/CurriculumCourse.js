import mongoose from "../db.js";

const curriculumCourseSchema = new mongoose.Schema(
  {
    _id: { type: Number, required: true },
    curriculum_id: { type: Number, required: true },
    course_id: { type: Number, required: true },
    type: { type: String, enum: ["required", "elective"], default: "required" },
    semester: { type: String, default: null },
    credits: { type: Number, default: 3 },
    created_at: { type: Date, default: Date.now }
  },
  { collection: "curriculum_courses" }
);

export default mongoose.models.CurriculumCourse || mongoose.model("CurriculumCourse", curriculumCourseSchema);
