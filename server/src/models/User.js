import mongoose from "../db.js";

const userSchema = new mongoose.Schema(
  {
    _id: { type: Number, required: true },
    full_name: { type: String, required: true, trim: true },
    code: { type: String, default: null, trim: true },
    email: { type: String, required: true, unique: true, lowercase: true, trim: true },
    password_hash: { type: String, required: true },
    role: {
      type: String,
      enum: ["student", "instructor", "admin", "training_manager"],
      required: true
    },
    status: {
      type: String,
      enum: ["studying", "inactive", "graduated", "active", "transferred", "retired"],
      default: "studying"
    },
    dob: { type: Date, default: null },
    gender: { type: String, enum: ["male", "female", "other"], default: "other" },
    address: { type: String, default: null },
    temporary_address: { type: String, default: null },
    hometown: { type: String, default: null },
    id_number: { type: String, default: null },
    id_issue_date: { type: Date, default: null },
    id_issue_place: { type: String, default: null },
    ethnicity: { type: String, default: null },
    nationality: { type: String, default: null },
    religion: { type: String, default: null },
    marital_status: { type: String, default: null },
    department: { type: String, default: null },
    class_name: { type: String, default: null },
    phone: { type: String, default: null },
    join_date: { type: Date, default: null },
    emergency_contact_name: { type: String, default: null },
    emergency_contact_phone: { type: String, default: null },
    position: { type: String, default: null },
    notes: { type: String, default: null },
    created_at: { type: Date, default: Date.now }
  },
  { collection: "users" }
);

export default mongoose.models.User || mongoose.model("User", userSchema);
