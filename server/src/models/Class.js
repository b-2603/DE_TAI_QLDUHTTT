import mongoose from "../db.js";

const classSchema = new mongoose.Schema(
  {
    _id: { type: Number, required: true },
    course_id: { type: Number, required: true },
    name: { type: String, required: true, trim: true },
    semester: { type: String, default: null },
    year: { type: Number, default: null },
    instructor_id: { type: Number, default: null },
    day_of_week: { type: Number, default: null },
    start_time: { type: String, default: null },
    end_time: { type: String, default: null },
    room: { type: String, default: null },
    campus: { type: String, default: null },
    created_at: { type: Date, default: Date.now }
  },
  { collection: "classes" }
);

export default mongoose.models.Class || mongoose.model("Class", classSchema);
