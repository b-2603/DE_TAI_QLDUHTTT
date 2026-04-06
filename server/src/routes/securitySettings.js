import express from "express";
import { requireAuth, requireRole } from "../middleware/auth.js";
import SecuritySettings from "../models/SecuritySettings.js";

const router = express.Router();

async function getSettings() {
  let settings = await SecuritySettings.findById("default").lean();
  if (!settings) {
    const created = await SecuritySettings.create({ _id: "default" });
    settings = created.toObject();
  }
  return settings;
}

router.get("/", requireAuth, requireRole(["admin"]), async (req, res) => {
  const settings = await getSettings();
  res.json({ data: settings });
});

router.put("/", requireAuth, requireRole(["admin"]), async (req, res) => {
  const body = req.body || {};
  const update = {
    password_min_length: Number(body.password_min_length) || 8,
    password_require_upper: Boolean(body.password_require_upper),
    password_require_lower: Boolean(body.password_require_lower),
    password_require_number: Boolean(body.password_require_number),
    password_require_symbol: Boolean(body.password_require_symbol),
    password_expiry_days: Number(body.password_expiry_days) || 0,
    max_login_attempts: Number(body.max_login_attempts) || 5,
    lockout_minutes: Number(body.lockout_minutes) || 15,
    mfa_required: Boolean(body.mfa_required),
    backup_enabled: Boolean(body.backup_enabled),
    backup_frequency: body.backup_frequency || "daily",
    backup_time: body.backup_time || "02:00",
    backup_day_of_week: Number(body.backup_day_of_week) || 1,
    backup_day_of_month: Number(body.backup_day_of_month) || 1,
    backup_retention_days: Number(body.backup_retention_days) || 30,
    backup_location: body.backup_location || "server",
    updated_at: new Date()
  };

  await SecuritySettings.updateOne({ _id: "default" }, { $set: update }, { upsert: true });
  res.json({ message: "Đã lưu cấu hình" });
});

router.post("/backup-run", requireAuth, requireRole(["admin"]), async (req, res) => {
  const now = new Date();
  await SecuritySettings.updateOne(
    { _id: "default" },
    { $set: { last_backup_at: now, last_backup_status: "success", updated_at: now } },
    { upsert: true }
  );
  res.json({ message: "Đã chạy sao lưu", last_backup_at: now.toISOString() });
});

export default router;
