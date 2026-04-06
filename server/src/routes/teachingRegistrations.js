import express from "express";
import TeachingRegistration from "../models/TeachingRegistration.js";
import Course from "../models/Course.js";
import User from "../models/User.js";
import Class from "../models/Class.js";
import { requireAuth, requireRole } from "../middleware/auth.js";
import { getNextId } from "../utils/ids.js";

const router = express.Router();

function buildQuery(user, scope) {
  if ((user.role === "admin" || user.role === "training_manager") && scope === "all") return {};
  return { instructor_id: user.id };
}

router.get("/", requireAuth, async (req, res) => {
  const scope = req.query.scope || "mine";
  const filter = buildQuery(req.user, scope);

  const rows = await TeachingRegistration.find(filter).sort({ created_at: -1 }).lean();
  const courseIds = Array.from(new Set(rows.map((r) => r.course_id)));
  const instructorIds = Array.from(new Set(rows.map((r) => r.instructor_id)));

  const [courses, instructors] = await Promise.all([
    Course.find({ _id: { $in: courseIds } }).lean(),
    User.find({ _id: { $in: instructorIds } }).lean()
  ]);

  const courseMap = new Map(courses.map((c) => [c._id, c]));
  const instructorMap = new Map(instructors.map((u) => [u._id, u]));

  const data = rows.map((r) => ({
    id: r._id,
    instructor_id: r.instructor_id,
    instructor: instructorMap.get(r.instructor_id)?.full_name || "—",
    course_id: r.course_id,
    course_code: courseMap.get(r.course_id)?.code || "—",
    course_title: courseMap.get(r.course_id)?.title || "—",
    semester: r.semester,
    year: r.year,
    day_of_week: r.day_of_week,
    shift: r.shift,
    start_time: r.start_time,
    end_time: r.end_time,
    note: r.note,
    status: r.status,
    campus: r.campus,
    room: r.room,
    class_name: r.class_name,
    class_id: r.class_id,
    approved_at: r.approved_at,
    rejected_reason: r.rejected_reason,
    created_at: r.created_at
  }));

  res.json({ data });
});

router.post("/", requireAuth, requireRole(["instructor"]), async (req, res) => {
  const { course_id, semester, year, day_of_week, shift, start_time, end_time, note } = req.body || {};
  if (!course_id) return res.status(400).json({ message: "Thiếu môn học" });

  const existing = await TeachingRegistration.findOne({
    instructor_id: req.user.id,
    course_id: Number(course_id),
    shift: shift || null,
    semester: semester || null,
    year: year || null,
    status: { $in: ["pending", "approved"] }
  });
  if (existing) {
    return res.status(400).json({ message: "Đã đăng ký ca dạy này" });
  }

  const id = await getNextId("teaching_registrations");
  await TeachingRegistration.create({
    _id: id,
    instructor_id: req.user.id,
    course_id: Number(course_id),
    semester: semester || null,
    year: year || null,
    day_of_week: day_of_week || null,
    shift: shift || null,
    start_time: start_time || null,
    end_time: end_time || null,
    note: note || null,
    status: "pending"
  });

  res.status(201).json({ id });
});

router.put("/:id/approve", requireAuth, requireRole(["admin", "training_manager"]), async (req, res) => {
  const { campus, room, shift, start_time, end_time, class_name } = req.body || {};
  if (!campus || !room || !start_time || !end_time || !class_name) {
    return res.status(400).json({ message: "Thiếu thông tin duyệt" });
  }

  const reg = await TeachingRegistration.findOne({ _id: Number(req.params.id) });
  if (!reg) return res.status(404).json({ message: "Không tìm thấy đăng ký" });

  const conflict = await Class.findOne({
    room,
    campus,
    start_time,
    end_time
  });
  if (conflict) {
    return res.status(400).json({ message: "Phòng đã có lớp trùng ca học" });
  }

  const classId = await getNextId("classes");
  await Class.create({
    _id: classId,
    course_id: reg.course_id,
    name: class_name,
    semester: reg.semester || null,
    year: reg.year || null,
    instructor_id: reg.instructor_id,
    day_of_week: reg.day_of_week || null,
    start_time,
    end_time,
    room,
    campus
  });

  await TeachingRegistration.updateOne(
    { _id: reg._id },
    {
      $set: {
        status: "approved",
        campus,
        room,
        shift: shift || null,
        start_time,
        end_time,
        class_name,
        class_id: classId,
        approved_by: req.user.id,
        approved_at: new Date(),
        rejected_reason: null
      }
    }
  );

  res.json({ message: "Đã duyệt", class_id: classId });
});

router.put("/:id/reject", requireAuth, requireRole(["admin", "training_manager"]), async (req, res) => {
  const { reason } = req.body || {};
  const reg = await TeachingRegistration.findOne({ _id: Number(req.params.id) });
  if (!reg) return res.status(404).json({ message: "Không tìm thấy đăng ký" });

  await TeachingRegistration.updateOne(
    { _id: reg._id },
    { $set: { status: "rejected", rejected_reason: reason || "" } }
  );

  res.json({ message: "Đã từ chối" });
});

router.put("/:id", requireAuth, requireRole(["instructor"]), async (req, res) => {
  const { course_id, semester, year, day_of_week, shift, start_time, end_time, note } = req.body || {};
  const reg = await TeachingRegistration.findOne({ _id: Number(req.params.id) });
  if (!reg) return res.status(404).json({ message: "Không tìm thấy đăng ký" });
  if (reg.instructor_id !== req.user.id) return res.status(403).json({ message: "Không có quyền" });
  if (reg.status !== "pending") return res.status(400).json({ message: "Chỉ được sửa khi chờ duyệt" });

  const update = {};
  if (course_id !== undefined) update.course_id = Number(course_id);
  if (semester !== undefined) update.semester = semester || null;
  if (year !== undefined) update.year = year || null;
  if (day_of_week !== undefined) update.day_of_week = day_of_week || null;
  if (shift !== undefined) update.shift = shift || null;
  if (start_time !== undefined) update.start_time = start_time || null;
  if (end_time !== undefined) update.end_time = end_time || null;
  if (note !== undefined) update.note = note || null;

  await TeachingRegistration.updateOne({ _id: reg._id }, { $set: update });
  res.json({ message: "Đã cập nhật đăng ký" });
});

router.delete("/:id", requireAuth, requireRole(["instructor", "admin"]), async (req, res) => {
  const reg = await TeachingRegistration.findOne({ _id: Number(req.params.id) });
  if (!reg) return res.status(404).json({ message: "Không tìm thấy đăng ký" });
  if (req.user.role !== "admin" && reg.instructor_id !== req.user.id) {
    return res.status(403).json({ message: "Không có quyền" });
  }
  if (req.user.role !== "admin" && reg.status !== "pending") {
    return res.status(400).json({ message: "Chỉ được hủy khi chờ duyệt" });
  }
  await TeachingRegistration.deleteOne({ _id: reg._id });
  res.json({ message: "Đã hủy đăng ký" });
});

export default router;
