import express from "express";
import Assignment from "../models/Assignment.js";
import { requireAuth, requireRole } from "../middleware/auth.js";
import { getNextId } from "../utils/ids.js";

const router = express.Router();

router.get("/", requireAuth, async (req, res) => {
  const { course_id } = req.query;
  const filter = course_id ? { course_id: Number(course_id) } : {};
  const rows = await Assignment.find(filter).sort({ due_date: 1, _id: 1 }).lean();
  const data = rows.map((row) => ({
    id: row._id,
    course_id: row.course_id,
    title: row.title,
    due_date: row.due_date,
    max_score: row.max_score
  }));
  res.json({ data });
});

router.post("/", requireAuth, requireRole(["instructor", "admin"]), async (req, res) => {
  const { course_id, title, due_date, max_score } = req.body || {};
  if (!course_id || !title) return res.status(400).json({ message: "Thiếu thông tin" });

  const id = await getNextId("assignments");
  await Assignment.create({
    _id: id,
    course_id: Number(course_id),
    title,
    due_date: due_date || null,
    max_score: max_score || 10
  });
  res.status(201).json({ id });
});

router.put("/:id", requireAuth, requireRole(["instructor", "admin"]), async (req, res) => {
  const id = Number(req.params.id);
  const { course_id, title, due_date, max_score } = req.body || {};
  const update = {};
  if (course_id) update.course_id = Number(course_id);
  if (title) update.title = String(title).trim();
  if (due_date !== undefined) update.due_date = due_date ? new Date(due_date) : null;
  if (max_score !== undefined) update.max_score = Number(max_score) || 0;

  await Assignment.updateOne({ _id: id }, { $set: update });
  res.json({ id });
});

router.delete("/:id", requireAuth, requireRole(["instructor", "admin"]), async (req, res) => {
  const id = Number(req.params.id);
  await Assignment.deleteOne({ _id: id });
  res.json({ id });
});

export default router;
