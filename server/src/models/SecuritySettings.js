import mongoose from "../db.js";

const securitySettingsSchema = new mongoose.Schema(
  {
    _id: { type: String, default: "default" },
    password_min_length: { type: Number, default: 8 },
    password_require_upper: { type: Boolean, default: true },
    password_require_lower: { type: Boolean, default: true },
    password_require_number: { type: Boolean, default: true },
    password_require_symbol: { type: Boolean, default: false },
    password_expiry_days: { type: Number, default: 0 },
    max_login_attempts: { type: Number, default: 5 },
    lockout_minutes: { type: Number, default: 15 },
    mfa_required: { type: Boolean, default: false },
    backup_enabled: { type: Boolean, default: true },
    backup_frequency: { type: String, enum: ["daily", "weekly", "monthly"], default: "daily" },
    backup_time: { type: String, default: "02:00" },
    backup_day_of_week: { type: Number, default: 1 },
    backup_day_of_month: { type: Number, default: 1 },
    backup_retention_days: { type: Number, default: 30 },
    backup_location: { type: String, default: "server" },
    last_backup_at: { type: Date, default: null },
    last_backup_status: { type: String, default: null },
    updated_at: { type: Date, default: Date.now }
  },
  { collection: "security_settings" }
);

export default mongoose.models.SecuritySettings || mongoose.model("SecuritySettings", securitySettingsSchema);
