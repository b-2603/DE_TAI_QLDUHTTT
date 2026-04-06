import mongoose from "../db.js";

const teachingRegistrationSchema = new mongoose.Schema(
  {
    _id: { type: Number, required: true },
    instructor_id: { type: Number, required: true },
    course_id: { type: Number, required: true },
    semester: { type: String, default: null },
    year: { type: Number, default: null },
    day_of_week: { type: Number, default: null },
    shift: { type: String, default: null },
    start_time: { type: String, default: null },
    end_time: { type: String, default: null },
    note: { type: String, default: null },
    status: { type: String, enum: ["pending", "approved", "rejected"], default: "pending" },
    campus: { type: String, default: null },
    room: { type: String, default: null },
    class_name: { type: String, default: null },
    class_id: { type: Number, default: null },
    approved_by: { type: Number, default: null },
    approved_at: { type: Date, default: null },
    rejected_reason: { type: String, default: null },
    created_at: { type: Date, default: Date.now }
  },
  { collection: "teaching_registrations" }
);

export default mongoose.models.TeachingRegistration || mongoose.model("TeachingRegistration", teachingRegistrationSchema);
