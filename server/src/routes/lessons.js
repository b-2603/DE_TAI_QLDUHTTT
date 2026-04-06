import express from "express";
import Lesson from "../models/Lesson.js";
import LessonProgress from "../models/LessonProgress.js";
import { requireAuth, requireRole } from "../middleware/auth.js";
import { getNextId } from "../utils/ids.js";

const router = express.Router();

router.get("/", requireAuth, async (req, res) => {
  const { course_id, type } = req.query;
  const filter = {};
  if (course_id) filter.course_id = Number(course_id);
  if (type) filter.type = type;

  const rows = await Lesson.find(filter).sort({ created_at: -1, _id: -1 }).lean();
  const data = rows.map((row) => ({
    id: row._id,
    course_id: row.course_id,
    title: row.title,
    type: row.type,
    content_url: row.content_url,
    created_at: row.created_at
  }));
  res.json({ data });
});

router.get("/progress", requireAuth, requireRole(["student"]), async (req, res) => {
  const { course_id } = req.query;
  const match = { student_id: req.user.id };
  if (course_id) match.course_id = Number(course_id);
  const rows = await LessonProgress.find(match).lean();
  res.json({ data: rows.map((r) => ({ lesson_id: r.lesson_id, viewed_at: r.viewed_at })) });
});

router.post("/:id/view", requireAuth, requireRole(["student"]), async (req, res) => {
  const lessonId = Number(req.params.id);
  const lesson = await Lesson.findOne({ _id: lessonId }).lean();
  if (!lesson) return res.status(404).json({ message: "Không tìm thấy bài học" });

  const existing = await LessonProgress.findOne({ lesson_id: lessonId, student_id: req.user.id });
  if (existing) {
    await LessonProgress.updateOne(
      { _id: existing._id },
      { $set: { viewed_at: new Date() } }
    );
    return res.json({ message: "Đã cập nhật" });
  }

  const id = await getNextId("lesson_progress");
  await LessonProgress.create({
    _id: id,
    lesson_id: lessonId,
    course_id: lesson.course_id,
    student_id: req.user.id,
    viewed_at: new Date()
  });
  return res.json({ message: "Đã ghi nhận" });
});

router.get("/:id", requireAuth, async (req, res) => {
  const lesson = await Lesson.findOne({ _id: Number(req.params.id) }).lean();
  if (!lesson) return res.status(404).json({ message: "Không tìm thấy bài học" });
  res.json({
    id: lesson._id,
    course_id: lesson.course_id,
    title: lesson.title,
    type: lesson.type,
    content_url: lesson.content_url,
    created_at: lesson.created_at
  });
});

router.post("/", requireAuth, requireRole(["instructor", "admin"]), async (req, res) => {
  const { course_id, title, type, content_url } = req.body || {};
  if (!course_id || !title || !type) return res.status(400).json({ message: "Thiếu thông tin" });

  const id = await getNextId("lessons");
  await Lesson.create({
    _id: id,
    course_id: Number(course_id),
    title: String(title).trim(),
    type,
    content_url: content_url ? String(content_url).trim() : null
  });

  res.status(201).json({ id });
});

router.put("/:id", requireAuth, requireRole(["instructor", "admin"]), async (req, res) => {
  const id = Number(req.params.id);
  const { course_id, title, type, content_url } = req.body || {};
  const update = {};
  if (course_id) update.course_id = Number(course_id);
  if (title) update.title = String(title).trim();
  if (type) update.type = type;
  if (content_url !== undefined) update.content_url = content_url ? String(content_url).trim() : null;

  await Lesson.updateOne({ _id: id }, { $set: update });
  res.json({ id });
});

router.delete("/:id", requireAuth, requireRole(["instructor", "admin"]), async (req, res) => {
  const id = Number(req.params.id);
  await Lesson.deleteOne({ _id: id });
  res.json({ id });
});

export default router;
