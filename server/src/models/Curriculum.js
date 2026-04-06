import mongoose from "../db.js";

const curriculumSchema = new mongoose.Schema(
  {
    _id: { type: Number, required: true },
    code: { type: String, required: true, trim: true, uppercase: true },
    title: { type: String, required: true, trim: true },
    year: { type: Number, default: null },
    total_credits: { type: Number, default: 0 },
    status: { type: String, enum: ["active", "inactive"], default: "active" },
    created_at: { type: Date, default: Date.now }
  },
  { collection: "curriculums" }
);

export default mongoose.models.Curriculum || mongoose.model("Curriculum", curriculumSchema);
