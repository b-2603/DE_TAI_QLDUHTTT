import mongoose from "../db.js";

const notificationSchema = new mongoose.Schema(
  {
    _id: { type: Number, required: true },
    title: { type: String, required: true, trim: true },
    body: { type: String, default: null },
    target_role: {
      type: String,
      enum: ["student", "instructor", "admin", "training_manager"],
      default: null
    },
    user_id: { type: Number, default: null },
    created_at: { type: Date, default: Date.now }
  },
  { collection: "notifications" }
);

export default mongoose.models.Notification || mongoose.model("Notification", notificationSchema);
