import express from "express";
import Course from "../models/Course.js";
import Lesson from "../models/Lesson.js";
import Assignment from "../models/Assignment.js";
import Exam from "../models/Exam.js";
import { requireAuth, requireRole } from "../middleware/auth.js";
import { getNextId } from "../utils/ids.js";

const router = express.Router();

const courseCodeByTitle = new Map([
  ["Lập trình Web", "WEB101"],
  ["Cơ sở dữ liệu", "DB203"],
  ["Hệ thống thông tin", "IS220"],
  ["Lập trình hướng đối tượng", "OOP201"],
  ["Cấu trúc dữ liệu & giải thuật", "DSA202"],
  ["Mạng máy tính", "NET210"],
  ["An toàn thông tin", "SEC230"],
  ["Phân tích thiết kế hệ thống", "SAD240"],
  ["Trí tuệ nhân tạo", "AI250"],
  ["Kiểm thử phần mềm", "TEST260"]
]);

router.get("/", requireAuth, async (req, res) => {
  const rows = await Course.aggregate([
    { $sort: { _id: -1 } },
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
        code: 1,
        title: 1,
        description: 1,
        instructor_id: 1,
        instructor: "$instructor.full_name",
        campus: 1,
        room: 1,
        shift: 1,
        start_time: 1,
        end_time: 1
      }
    }
  ]);

  res.json({ data: rows });
});

router.post("/", requireAuth, requireRole(["instructor", "admin", "training_manager"]), async (req, res) => {
  const { code, title, description, instructor_id } = req.body || {};
  if (!title) return res.status(400).json({ message: "Thiếu tên môn" });
  const fixedCode = courseCodeByTitle.get(title);
  if (!fixedCode) return res.status(400).json({ message: "Tên môn không có mã cố định" });

  const instructorId = instructor_id || (req.user.role === "instructor" ? req.user.id : null);
  const id = await getNextId("courses");
  const normalizedCode = fixedCode || String(code || "").trim().toUpperCase();
  const { campus, room, shift, start_time, end_time } = req.body || {};
  await Course.create({
    _id: id,
    code: normalizedCode,
    title,
    description: description || null,
    instructor_id: instructorId,
    campus: campus || null,
    room: room || null,
    shift: shift || null,
    start_time: start_time || null,
    end_time: end_time || null
  });
  res.status(201).json({ id });
});

router.post("/clone", requireAuth, requireRole(["instructor", "admin"]), async (req, res) => {
  const { source_course_id, new_title, new_label, description } = req.body || {};
  if (!source_course_id) return res.status(400).json({ message: "Thiếu khóa học nguồn" });

  const source = await Course.findOne({ _id: Number(source_course_id) }).lean();
  if (!source) return res.status(404).json({ message: "Không tìm thấy khóa học nguồn" });

  const finalTitle = new_title ? String(new_title).trim() : source.title;
  const fixedCode = courseCodeByTitle.get(finalTitle);
  if (!fixedCode) return res.status(400).json({ message: "Tên môn không có mã cố định" });

  const id = await getNextId("courses");
  const instructorId = req.user.role === "instructor" ? req.user.id : source.instructor_id || null;
  const baseDesc = description !== undefined
    ? description
    : source.description || `Sao chép từ ${source.code} - ${source.title}`;
  const finalDesc = new_label ? `${baseDesc} (${new_label})` : baseDesc;

  await Course.create({
    _id: id,
    code: fixedCode,
    title: finalTitle,
    description: finalDesc || null,
    instructor_id: instructorId,
    campus: source.campus || null,
    room: source.room || null,
    shift: source.shift || null,
    start_time: source.start_time || null,
    end_time: source.end_time || null
  });

  const lessons = await Lesson.find({ course_id: source._id }).lean();
  const assignments = await Assignment.find({ course_id: source._id }).lean();
  const exams = await Exam.find({ course_id: source._id }).lean();

  for (const lesson of lessons) {
    const lessonId = await getNextId("lessons");
    await Lesson.create({
      _id: lessonId,
      course_id: id,
      title: lesson.title,
      type: lesson.type,
      content_url: lesson.content_url || null
    });
  }

  for (const assignment of assignments) {
    const assignmentId = await getNextId("assignments");
    await Assignment.create({
      _id: assignmentId,
      course_id: id,
      title: assignment.title,
      due_date: assignment.due_date || null,
      max_score: assignment.max_score || 10
    });
  }

  for (const exam of exams) {
    const examId = await getNextId("exams");
    await Exam.create({
      _id: examId,
      course_id: id,
      title: exam.title,
      exam_date: exam.exam_date || null,
      duration_min: exam.duration_min || 60,
      max_score: exam.max_score || 10
    });
  }

  res.status(201).json({
    id,
    cloned: {
      lessons: lessons.length,
      assignments: assignments.length,
      exams: exams.length
    }
  });
});

router.put("/:id", requireAuth, requireRole(["instructor", "admin", "training_manager"]), async (req, res) => {
  const { title, description, instructor_id, campus, room, shift, start_time, end_time } = req.body || {};
  const update = {};
  if (title !== undefined) {
    const fixedCode = courseCodeByTitle.get(title);
    if (!fixedCode) return res.status(400).json({ message: "Tên môn không có mã cố định" });
    update.title = title;
    update.code = fixedCode;
  }
  if (description !== undefined) update.description = description;
  if (instructor_id !== undefined) update.instructor_id = instructor_id;
  if (campus !== undefined) update.campus = campus || null;
  if (room !== undefined) update.room = room || null;
  if (shift !== undefined) update.shift = shift || null;
  if (start_time !== undefined) update.start_time = start_time || null;
  if (end_time !== undefined) update.end_time = end_time || null;

  await Course.updateOne({ _id: Number(req.params.id) }, { $set: update });
  res.json({ message: "Thành công" });
});

router.delete("/:id", requireAuth, requireRole(["admin"]), async (req, res) => {
  await Course.deleteOne({ _id: Number(req.params.id) });
  res.json({ message: "Đã xóa" });
});

export default router;
