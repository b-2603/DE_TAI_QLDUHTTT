import mongoose from "../db.js";

const courseSchema = new mongoose.Schema(
  {
    _id: { type: Number, required: true },
    code: { type: String, required: true, trim: true },
    title: { type: String, required: true, trim: true },
    description: { type: String, default: null },
    instructor_id: { type: Number, default: null },
    campus: { type: String, default: null },
    room: { type: String, default: null },
    shift: { type: String, default: null },
    start_time: { type: String, default: null },
    end_time: { type: String, default: null },
    created_at: { type: Date, default: Date.now }
  },
  { collection: "courses" }
);

export default mongoose.models.Course || mongoose.model("Course", courseSchema);
