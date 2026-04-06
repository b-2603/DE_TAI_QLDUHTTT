import express from "express";
import Enrollment from "../models/Enrollment.js";
import ClassModel from "../models/Class.js";
import User from "../models/User.js";
import { requireAuth, requireRole } from "../middleware/auth.js";
import { getNextId } from "../utils/ids.js";

const router = express.Router();

router.post("/", requireAuth, requireRole(["admin", "training_manager"]), async (req, res) => {
  const { student_id, course_id } = req.body || {};
  if (!student_id || !course_id) return res.status(400).json({ message: "Thiếu dữ liệu" });

  const id = await getNextId("enrollments");
  await Enrollment.create({
    _id: id,
    student_id: Number(student_id),
    course_id: Number(course_id)
  });
  res.status(201).json({ message: "Đã ghi danh" });
});

router.get("/", requireAuth, requireRole(["admin", "training_manager"]), async (req, res) => {
  const rows = await Enrollment.aggregate([
    {
      $lookup: {
        from: "users",
        localField: "student_id",
        foreignField: "_id",
        as: "student"
      }
    },
    { $unwind: { path: "$student", preserveNullAndEmptyArrays: true } },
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
      $project: {
        id: "$_id",
        _id: 0,
        student_id: 1,
        student: "$student.full_name",
        course_id: 1,
        course_title: "$course.title",
        course_code: "$course.code",
        progress: 1,
        final_grade: 1
      }
    },
    { $sort: { id: -1 } }
  ]);

  res.json({ data: rows });
});

router.get("/my", requireAuth, requireRole(["student"]), async (req, res) => {
  const rows = await Enrollment.aggregate([
    { $match: { student_id: req.user.id } },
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
        localField: "course.instructor_id",
        foreignField: "_id",
        as: "instructor"
      }
    },
    { $unwind: { path: "$instructor", preserveNullAndEmptyArrays: true } },
    {
      $project: {
        id: "$_id",
        _id: 0,
        course_id: "$course._id",
        title: "$course.title",
        code: "$course.code",
        instructor_id: "$course.instructor_id",
        instructor: "$instructor.full_name",
        campus: "$course.campus",
        room: "$course.room",
        shift: "$course.shift",
        start_time: "$course.start_time",
        end_time: "$course.end_time",
        progress: 1,
        final_grade: 1
      }
    }
  ]);

  res.json({ data: rows });
});

router.get("/progress", requireAuth, requireRole(["instructor", "admin"]), async (req, res) => {
  const { course_id } = req.query;
  let courseIds = [];

  if (req.user.role === "admin") {
    if (course_id) {
      courseIds = [Number(course_id)];
    }
  } else {
    const classes = await ClassModel.find({ instructor_id: req.user.id }).lean();
    courseIds = [...new Set(classes.map((c) => c.course_id))];
    if (course_id) {
      courseIds = courseIds.filter((id) => String(id) === String(course_id));
    }
  }

  if (course_id && courseIds.length === 0) {
    return res.json({ data: [] });
  }

  const match = courseIds.length ? { course_id: { $in: courseIds } } : {};
  const rows = await Enrollment.aggregate([
    { $match: match },
    {
      $lookup: {
        from: "users",
        localField: "student_id",
        foreignField: "_id",
        as: "student"
      }
    },
    { $unwind: { path: "$student", preserveNullAndEmptyArrays: true } },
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
      $project: {
        id: "$_id",
        _id: 0,
        student_id: 1,
        student: "$student.full_name",
        course_id: 1,
        course_title: "$course.title",
        course_code: "$course.code",
        progress: 1,
        final_grade: 1
      }
    },
    { $sort: { progress: -1 } }
  ]);

  res.json({ data: rows });
});

router.post("/progress/seed", requireAuth, requireRole(["instructor", "admin"]), async (req, res) => {
  let courseIds = [];

  if (req.user.role === "admin") {
    const classes = await ClassModel.find().lean();
    courseIds = [...new Set(classes.map((c) => c.course_id))];
  } else {
    const classes = await ClassModel.find({ instructor_id: req.user.id }).lean();
    courseIds = [...new Set(classes.map((c) => c.course_id))];
  }

  if (courseIds.length === 0) {
    return res.status(400).json({ message: "Chưa có lớp để tạo dữ liệu" });
  }

  const students = await User.find({ role: "student" }).sort({ _id: 1 }).limit(10).lean();
  if (students.length === 0) {
    return res.status(400).json({ message: "Chưa có sinh viên để tạo dữ liệu" });
  }

  let created = 0;
  for (let i = 0; i < Math.min(courseIds.length, 3); i += 1) {
    const courseId = courseIds[i];
    for (let j = 0; j < Math.min(students.length, 4); j += 1) {
      const student = students[j];
      const exists = await Enrollment.findOne({ student_id: student._id, course_id: courseId });
      if (exists) continue;
      const id = await getNextId("enrollments");
      await Enrollment.create({
        _id: id,
        student_id: student._id,
        course_id: courseId,
        progress: Math.floor(50 + Math.random() * 45)
      });
      created += 1;
    }
  }

  return res.json({ message: "Đã tạo dữ liệu mẫu", created });
});

router.delete("/:id", requireAuth, requireRole(["admin", "training_manager"]), async (req, res) => {
  const id = Number(req.params.id);
  await Enrollment.deleteOne({ _id: id });
  res.json({ message: "Đã xóa ghi danh" });
});

export default router;
