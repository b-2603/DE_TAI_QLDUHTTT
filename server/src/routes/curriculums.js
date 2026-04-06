import express from "express";
import Curriculum from "../models/Curriculum.js";
import CurriculumCourse from "../models/CurriculumCourse.js";
import Course from "../models/Course.js";
import { requireAuth, requireRole } from "../middleware/auth.js";
import { getNextId } from "../utils/ids.js";

const router = express.Router();

router.get("/", requireAuth, requireRole(["admin", "training_manager"]), async (req, res) => {
  const rows = await Curriculum.find({}).sort({ created_at: -1 }).lean();
  const data = rows.map((c) => ({
    id: c._id,
    code: c.code,
    title: c.title,
    year: c.year,
    total_credits: c.total_credits,
    status: c.status
  }));
  res.json({ data });
});

router.post("/", requireAuth, requireRole(["admin", "training_manager"]), async (req, res) => {
  const { code, title, year, total_credits, status } = req.body || {};
  if (!code || !title) return res.status(400).json({ message: "Thiếu mã hoặc tên chương trình" });
  const id = await getNextId("curriculums");
  await Curriculum.create({
    _id: id,
    code: String(code).trim().toUpperCase(),
    title: String(title).trim(),
    year: year ? Number(year) : null,
    total_credits: total_credits ? Number(total_credits) : 0,
    status: status || "active"
  });
  res.status(201).json({ id });
});

router.put("/:id", requireAuth, requireRole(["admin", "training_manager"]), async (req, res) => {
  const id = Number(req.params.id);
  const { code, title, year, total_credits, status } = req.body || {};
  const update = {};
  if (code !== undefined) update.code = String(code).trim().toUpperCase();
  if (title !== undefined) update.title = String(title).trim();
  if (year !== undefined) update.year = year ? Number(year) : null;
  if (total_credits !== undefined) update.total_credits = Number(total_credits) || 0;
  if (status !== undefined) update.status = status;

  await Curriculum.updateOne({ _id: id }, { $set: update });
  res.json({ message: "Đã cập nhật" });
});

router.delete("/:id", requireAuth, requireRole(["admin", "training_manager"]), async (req, res) => {
  const id = Number(req.params.id);
  await CurriculumCourse.deleteMany({ curriculum_id: id });
  await Curriculum.deleteOne({ _id: id });
  res.json({ message: "Đã xóa" });
});

router.get("/:id/courses", requireAuth, requireRole(["admin", "training_manager"]), async (req, res) => {
  const id = Number(req.params.id);
  const rows = await CurriculumCourse.find({ curriculum_id: id }).lean();
  const courseIds = rows.map((r) => r.course_id);
  const courses = await Course.find({ _id: { $in: courseIds } }).lean();
  const courseMap = new Map(courses.map((c) => [c._id, c]));

  const data = rows.map((r) => {
    const c = courseMap.get(r.course_id);
    return {
      id: r._id,
      curriculum_id: r.curriculum_id,
      course_id: r.course_id,
      course_code: c?.code || "—",
      course_title: c?.title || "—",
      type: r.type,
      semester: r.semester,
      credits: r.credits
    };
  });

  res.json({ data });
});

router.post("/:id/courses", requireAuth, requireRole(["admin", "training_manager"]), async (req, res) => {
  const curriculumId = Number(req.params.id);
  const { course_id, type, semester, credits } = req.body || {};
  if (!course_id) return res.status(400).json({ message: "Thiếu môn học" });

  const exists = await CurriculumCourse.findOne({ curriculum_id: curriculumId, course_id: Number(course_id) });
  if (exists) return res.status(400).json({ message: "Môn học đã có trong chương trình" });

  const id = await getNextId("curriculum_courses");
  await CurriculumCourse.create({
    _id: id,
    curriculum_id: curriculumId,
    course_id: Number(course_id),
    type: type || "required",
    semester: semester || null,
    credits: credits ? Number(credits) : 3
  });

  res.status(201).json({ id });
});

router.put("/:id/courses/:cid", requireAuth, requireRole(["admin", "training_manager"]), async (req, res) => {
  const curriculumId = Number(req.params.id);
  const cid = Number(req.params.cid);
  const { type, semester, credits } = req.body || {};
  const update = {};
  if (type !== undefined) update.type = type;
  if (semester !== undefined) update.semester = semester || null;
  if (credits !== undefined) update.credits = Number(credits) || 0;

  await CurriculumCourse.updateOne({ _id: cid, curriculum_id: curriculumId }, { $set: update });
  res.json({ message: "Đã cập nhật" });
});

router.delete("/:id/courses/:cid", requireAuth, requireRole(["admin", "training_manager"]), async (req, res) => {
  const curriculumId = Number(req.params.id);
  const cid = Number(req.params.cid);
  await CurriculumCourse.deleteOne({ _id: cid, curriculum_id: curriculumId });
  res.json({ message: "Đã xóa" });
});

export default router;
