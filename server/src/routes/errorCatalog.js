import express from "express";
import ErrorCatalog from "../models/ErrorCatalog.js";
import { requireAuth, requireRole } from "../middleware/auth.js";
import { getNextId } from "../utils/ids.js";

const router = express.Router();

const allowedSeverities = ["low", "medium", "high", "critical"];
const allowedStatuses = ["active", "inactive"];

function normalizeCode(value) {
  return String(value || "").trim().toUpperCase();
}

function formatDate(value) {
  if (!value) return null;
  const d = new Date(value);
  if (Number.isNaN(d.getTime())) return null;
  return d.toISOString().slice(0, 10);
}

router.get("/", requireAuth, requireRole(["admin"]), async (req, res) => {
  const rows = await ErrorCatalog.find({}).sort({ updated_at: -1, _id: -1 }).lean();
  const data = rows.map((row) => ({
    id: row._id,
    code: row.code,
    title: row.title,
    category: row.category,
    severity: row.severity,
    status: row.status,
    description: row.description,
    updated_at: formatDate(row.updated_at)
  }));
  res.json({ data });
});

router.post("/", requireAuth, requireRole(["admin"]), async (req, res) => {
  const { code, title, category, severity, status, description } = req.body || {};
  if (!title || !category) {
    return res.status(400).json({ message: "Thiếu tiêu đề hoặc nhóm lỗi" });
  }
  if (severity && !allowedSeverities.includes(severity)) {
    return res.status(400).json({ message: "Mức độ không hợp lệ" });
  }
  if (status && !allowedStatuses.includes(status)) {
    return res.status(400).json({ message: "Trạng thái không hợp lệ" });
  }

  const id = await getNextId("error_catalog");
  const normalizedCode = normalizeCode(code) || `E${String(id).padStart(3, "0")}`;
  if (!/^[A-Z0-9_-]+$/.test(normalizedCode)) {
    return res.status(400).json({ message: "Mã lỗi chỉ gồm chữ, số, gạch ngang hoặc gạch dưới" });
  }
  const existed = await ErrorCatalog.findOne({ code: normalizedCode });
  if (existed) {
    return res.status(400).json({ message: "Mã lỗi đã tồn tại" });
  }

  await ErrorCatalog.create({
    _id: id,
    code: normalizedCode,
    title: String(title).trim(),
    category: String(category).trim(),
    severity: severity || "medium",
    status: status || "active",
    description: description ? String(description).trim() : null,
    updated_at: new Date()
  });

  res.status(201).json({ id });
});

router.put("/:id", requireAuth, requireRole(["admin"]), async (req, res) => {
  const { code, title, category, severity, status, description } = req.body || {};
  const update = {};

  const existing = await ErrorCatalog.findOne({ _id: Number(req.params.id) });
  if (!existing) {
    return res.status(404).json({ message: "Mã lỗi không tồn tại" });
  }

  if (code !== undefined) {
    const normalizedCode = normalizeCode(code);
    if (!normalizedCode) {
      return res.status(400).json({ message: "Mã lỗi không hợp lệ" });
    }
    if (!/^[A-Z0-9_-]+$/.test(normalizedCode)) {
      return res.status(400).json({ message: "Mã lỗi chỉ gồm chữ, số, gạch ngang hoặc gạch dưới" });
    }
    if (normalizedCode !== existing.code) {
      return res.status(400).json({ message: "Mã lỗi không thể thay đổi" });
    }
  }

  if (title !== undefined) update.title = String(title).trim();
  if (category !== undefined) update.category = String(category).trim();
  if (severity !== undefined) {
    if (!allowedSeverities.includes(severity)) {
      return res.status(400).json({ message: "Mức độ không hợp lệ" });
    }
    update.severity = severity;
  }
  if (status !== undefined) {
    if (!allowedStatuses.includes(status)) {
      return res.status(400).json({ message: "Trạng thái không hợp lệ" });
    }
    update.status = status;
  }
  if (description !== undefined) update.description = description ? String(description).trim() : null;

  update.updated_at = new Date();

  await ErrorCatalog.updateOne({ _id: Number(req.params.id) }, { $set: update });
  res.json({ message: "Cập nhật thành công" });
});

router.delete("/:id", requireAuth, requireRole(["admin"]), async (req, res) => {
  const existing = await ErrorCatalog.findOne({ _id: Number(req.params.id) });
  if (!existing) {
    return res.status(404).json({ message: "Mã lỗi không tồn tại" });
  }
  await ErrorCatalog.deleteOne({ _id: Number(req.params.id) });
  res.json({ message: "Đã xóa" });
});

export default router;
