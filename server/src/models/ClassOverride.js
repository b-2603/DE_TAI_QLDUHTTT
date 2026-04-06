import mongoose from "../db.js";

const classOverrideSchema = new mongoose.Schema(
  {
    _id: { type: Number, required: true },
    class_id: { type: Number, required: true },
    week_start: { type: Date, required: true },
    date: { type: Date, required: true },
    day_of_week: { type: Number, default: null },
    start_time: { type: String, default: null },
    end_time: { type: String, default: null },
    room: { type: String, default: null },
    campus: { type: String, default: null },
    updated_at: { type: Date, default: Date.now },
    created_at: { type: Date, default: Date.now }
  },
  { collection: "class_overrides" }
);

classOverrideSchema.index({ class_id: 1, week_start: 1 }, { unique: true });

export default mongoose.models.ClassOverride || mongoose.model("ClassOverride", classOverrideSchema);
