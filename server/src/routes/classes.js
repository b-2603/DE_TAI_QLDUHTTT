import express from "express";
import Class from "../models/Class.js";
import ClassOverride from "../models/ClassOverride.js";
import { requireAuth, requireRole } from "../middleware/auth.js";
import { getNextId } from "../utils/ids.js";

const router = express.Router();

function normalizeWeekStart(value) {
  if (!value) return null;
  const d = new Date(value);
  if (Number.isNaN(d.getTime())) return null;
  const day = d.getDay();
  const diff = day === 0 ? -6 : 1 - day;
  d.setDate(d.getDate() + diff);
  d.setHours(0, 0, 0, 0);
  return d;
}

function buildConflictFilter({
  day_of_week,
  start_time,
  end_time,
  room,
  campus,
  instructor_id,
  semester,
  year,
  excludeId
}) {
  if (!day_of_week || !start_time || !end_time) return null;
  const or = [];
  if (room) {
    const roomFilter = { room };
    if (campus) roomFilter.campus = campus;
    or.push(roomFilter);
  }
  if (instructor_id) {
    or.push({ instructor_id });
  }
  if (or.length === 0) return null;
  const filter = {
    day_of_week: Number(day_of_week),
    start_time: { $lt: end_time },
    end_time: { $gt: start_time },
    $or: or
  };
  if (semester) filter.semester = semester;
  if (year) filter.year = year;
  if (excludeId) filter._id = { $ne: excludeId };
  return filter;
}

router.get("/", requireAuth, async (req, res) => {
  const rows = await Class.aggregate([
    { $sort: { _id: -1 } },
    {
      $lookup: {
        from: "courses",
        localField: "course_id",
        foreignField: "_id",
        as: "course"
      }
    },
    { $unwind: { path: "$course", preserveNullAndEmptyArrays: true } },
    {
      $lookup: {
        from: "users",
        localField: "instructor_id",
        foreignField: "_id",
        as: "instructor"
      }
    },
    { $unwind: { path: "$instructor", preserveNullAndEmptyArrays: true } },
    {
      $project: {
        id: "$_id",
        _id: 0,
        name: 1,
        semester: 1,
        year: 1,
        course_id: 1,
        course: "$course.title",
        instructor_id: 1,
        instructor: "$instructor.full_name",
        day_of_week: 1,
        start_time: 1,
        end_time: 1,
        room: 1,
        campus: 1
      }
    }
  ]);

  res.json({ data: rows });
});

router.get("/overrides", requireAuth, requireRole(["admin", "training_manager", "student", "instructor"]), async (req, res) => {
  const weekStart = normalizeWeekStart(req.query.week_start);
  if (!weekStart) return res.status(400).json({ message: "Thiếu week_start" });
  const rows = await ClassOverride.find({ week_start: weekStart }).lean();
  const data = rows.map((r) => ({
    id: r._id,
    class_id: r.class_id,
    week_start: r.week_start,
    date: r.date,
    day_of_week: r.day_of_week,
    start_time: r.start_time,
    end_time: r.end_time,
    room: r.room,
    campus: r.campus
  }));
  res.json({ data });
});

router.post("/:id/override", requireAuth, requireRole(["admin", "training_manager"]), async (req, res) => {
  const classId = Number(req.params.id);
  const { week_start, date, day_of_week, start_time, end_time, room, campus } = req.body || {};
  const normalizedWeek = normalizeWeekStart(week_start);
  if (!normalizedWeek || !date) return res.status(400).json({ message: "Thiếu thông tin tuần/Ngày" });

  const update = {
    week_start: normalizedWeek,
    date: new Date(date),
    day_of_week: day_of_week ? Number(day_of_week) : null,
    start_time: start_time || null,
    end_time: end_time || null,
    room: room || null,
    campus: campus || null,
    updated_at: new Date()
  };

  const existing = await ClassOverride.findOne({ class_id: classId, week_start: normalizedWeek });
  if (existing) {
    await ClassOverride.updateOne({ _id: existing._id }, { $set: update });
    return res.json({ id: existing._id });
  }

  const id = await getNextId("class_overrides");
  await ClassOverride.create({
    _id: id,
    class_id: classId,
    ...update,
    created_at: new Date()
  });
  res.status(201).json({ id });
});

router.post("/", requireAuth, requireRole(["instructor", "admin", "training_manager"]), async (req, res) => {
  const { course_id, name, semester, year, instructor_id, day_of_week, start_time, end_time, room, campus } = req.body || {};
  if (!course_id || !name) return res.status(400).json({ message: "Thiếu môn học hoặc tên lớp" });

  const instructorId = instructor_id || (req.user.role === "instructor" ? req.user.id : null);
  if (start_time && end_time && start_time >= end_time) {
    return res.status(400).json({ message: "Giờ bắt đầu phải trước giờ kết thúc" });
  }

  const conflictFilter = buildConflictFilter({
    day_of_week,
    start_time,
    end_time,
    room,
    campus,
    instructor_id: instructorId,
    semester,
    year
  });
  if (conflictFilter) {
    const conflict = await Class.findOne(conflictFilter);
    if (conflict) {
      return res.status(409).json({ message: `Trùng lịch phòng hoặc giảng viên với lớp ${conflict.name}` });
    }
  }

  const id = await getNextId("classes");
  await Class.create({
    _id: id,
    course_id: Number(course_id),
    name,
    semester: semester || null,
    year: year || null,
    instructor_id: instructorId,
    day_of_week: day_of_week || null,
    start_time: start_time || null,
    end_time: end_time || null,
    room: room || null,
    campus: campus || null
  });
  res.status(201).json({ id });
});

router.put("/:id", requireAuth, requireRole(["instructor", "admin", "training_manager"]), async (req, res) => {
  const { course_id, name, semester, year, instructor_id, day_of_week, start_time, end_time, room, campus } = req.body || {};
  const existing = await Class.findOne({ _id: Number(req.params.id) });
  if (!existing) return res.status(404).json({ message: "Không tìm thấy lớp học" });

  const update = {};
  if (course_id !== undefined) update.course_id = Number(course_id);
  if (name !== undefined) update.name = name;
  if (semester !== undefined) update.semester = semester || null;
  if (year !== undefined) update.year = year || null;
  if (instructor_id !== undefined) update.instructor_id = instructor_id ? Number(instructor_id) : null;
  if (day_of_week !== undefined) update.day_of_week = day_of_week || null;
  if (start_time !== undefined) update.start_time = start_time || null;
  if (end_time !== undefined) update.end_time = end_time || null;
  if (room !== undefined) update.room = room || null;
  if (campus !== undefined) update.campus = campus || null;

  const nextDay = update.day_of_week ?? existing.day_of_week;
  const nextStart = update.start_time ?? existing.start_time;
  const nextEnd = update.end_time ?? existing.end_time;
  if (nextStart && nextEnd && nextStart >= nextEnd) {
    return res.status(400).json({ message: "Giờ bắt đầu phải trước giờ kết thúc" });
  }

  const conflictFilter = buildConflictFilter({
    day_of_week: nextDay,
    start_time: nextStart,
    end_time: nextEnd,
    room: update.room ?? existing.room,
    campus: update.campus ?? existing.campus,
    instructor_id: update.instructor_id ?? existing.instructor_id,
    semester: update.semester ?? existing.semester,
    year: update.year ?? existing.year,
    excludeId: Number(req.params.id)
  });
  if (conflictFilter) {
    const conflict = await Class.findOne(conflictFilter);
    if (conflict) {
      return res.status(409).json({ message: `Trùng lịch phòng hoặc giảng viên với lớp ${conflict.name}` });
    }
  }

  await Class.updateOne({ _id: Number(req.params.id) }, { $set: update });
  res.json({ message: "Cập nhật thành công" });
});

router.delete("/:id", requireAuth, requireRole(["admin", "training_manager"]), async (req, res) => {
  await Class.deleteOne({ _id: Number(req.params.id) });
  res.json({ message: "Đã xóa" });
});

export default router;
