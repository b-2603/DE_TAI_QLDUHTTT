import express from "express";
import Submission from "../models/Submission.js";
import Assignment from "../models/Assignment.js";
import User from "../models/User.js";
import { requireAuth, requireRole } from "../middleware/auth.js";
import { getNextId } from "../utils/ids.js";

const router = express.Router();

router.post("/", requireAuth, requireRole(["student"]), async (req, res) => {
  const { assignment_id, content_url } = req.body || {};
  if (!assignment_id) return res.status(400).json({ message: "Thiếu bài tập" });

  const existing = await Submission.findOne({ assignment_id: Number(assignment_id), student_id: req.user.id });
  if (existing) {
    await Submission.updateOne(
      { _id: existing._id },
      { $set: { content_url: content_url || existing.content_url || null, status: "submitted" } }
    );
    return res.status(200).json({ message: "Đã cập nhật bài nộp" });
  }

  const id = await getNextId("submissions");
  await Submission.create({
    _id: id,
    assignment_id: Number(assignment_id),
    student_id: req.user.id,
    content_url: content_url || null,
    status: "submitted"
  });
  res.status(201).json({ message: "Đã nộp" });
});

router.get("/my", requireAuth, requireRole(["student"]), async (req, res) => {
  const { status, course_id } = req.query;
  const match = { student_id: req.user.id };
  if (status) match.status = status;

  const pipeline = [
    { $match: match },
    {
      $lookup: {
        from: "assignments",
        localField: "assignment_id",
        foreignField: "_id",
        as: "assignment"
      }
    },
    { $unwind: { path: "$assignment", preserveNullAndEmptyArrays: true } }
  ];

  if (course_id) {
    pipeline.push({ $match: { "assignment.course_id": Number(course_id) } });
  }

  pipeline.push(
    {
      $lookup: {
        from: "courses",
        localField: "assignment.course_id",
        foreignField: "_id",
        as: "course"
      }
    },
    { $unwind: { path: "$course", preserveNullAndEmptyArrays: true } },
    {
      $project: {
        id: "$_id",
        _id: 0,
        assignment_id: 1,
        assignment: "$assignment.title",
        due_date: "$assignment.due_date",
        max_score: "$assignment.max_score",
        course_id: "$course._id",
        course_title: "$course.title",
        course_code: "$course.code",
        content_url: 1,
        score: 1,
        feedback: 1,
        status: 1,
        created_at: 1
      }
    },
    { $sort: { created_at: -1, id: -1 } }
  );

  const rows = await Submission.aggregate(pipeline);
  res.json({ data: rows });
});

router.get("/", requireAuth, requireRole(["instructor", "admin"]), async (req, res) => {
  const { status, assignment_id, course_id } = req.query;
  const match = {};
  if (status) match.status = status;
  if (assignment_id) match.assignment_id = Number(assignment_id);

  const pipeline = [
    { $match: match },
    {
      $lookup: {
        from: "assignments",
        localField: "assignment_id",
        foreignField: "_id",
        as: "assignment"
      }
    },
    { $unwind: { path: "$assignment", preserveNullAndEmptyArrays: true } }
  ];

  if (course_id) {
    pipeline.push({ $match: { "assignment.course_id": Number(course_id) } });
  }

  pipeline.push(
    {
      $lookup: {
        from: "courses",
        localField: "assignment.course_id",
        foreignField: "_id",
        as: "course"
      }
    },
    { $unwind: { path: "$course", preserveNullAndEmptyArrays: true } },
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
      $project: {
        id: "$_id",
        _id: 0,
        assignment_id: 1,
        student_id: 1,
        student: "$student.full_name",
        assignment: "$assignment.title",
        course_id: "$course._id",
        course_title: "$course.title",
        course_code: "$course.code",
        content_url: 1,
        score: 1,
        feedback: 1,
        status: 1,
        created_at: 1
      }
    },
    { $sort: { created_at: -1, id: -1 } }
  );

  const rows = await Submission.aggregate(pipeline);
  res.json({ data: rows });
});

router.post("/:id/grade", requireAuth, requireRole(["instructor", "admin"]), async (req, res) => {
  const { score, feedback } = req.body || {};
  await Submission.updateOne(
    { _id: Number(req.params.id) },
    { $set: { score, feedback: feedback || null, status: "graded" } }
  );
  res.json({ message: "Đã chấm" });
});

router.post("/seed", requireAuth, requireRole(["instructor", "admin"]), async (req, res) => {
  const existing = await Submission.countDocuments();
  if (existing > 0) {
    return res.json({ message: "Đã có dữ liệu bài nộp", created: 0 });
  }

  const assignments = await Assignment.find().sort({ _id: 1 }).lean();
  if (assignments.length === 0) {
    return res.status(400).json({ message: "Chưa có bài tập để tạo dữ liệu mẫu" });
  }

  const students = await User.find({ role: "student" }).sort({ _id: 1 }).limit(10).lean();
  if (students.length === 0) {
    return res.status(400).json({ message: "Chưa có sinh viên để tạo dữ liệu mẫu" });
  }

  let created = 0;
  for (let i = 0; i < Math.min(assignments.length, 3); i += 1) {
    const assignment = assignments[i];
    const student = students[i % students.length];
    const id = await getNextId("submissions");
    await Submission.create({
      _id: id,
      assignment_id: assignment._id,
      student_id: student._id,
      content_url: "https://example.com/bai-nop.pdf",
      status: "submitted"
    });
    created += 1;
  }

  return res.json({ message: "Đã tạo dữ liệu mẫu", created });
});

router.get("/pending", requireAuth, requireRole(["instructor", "admin"]), async (req, res) => {
  const rows = await Submission.aggregate([
    { $match: { status: "submitted" } },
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
        from: "assignments",
        localField: "assignment_id",
        foreignField: "_id",
        as: "assignment"
      }
    },
    { $unwind: { path: "$assignment", preserveNullAndEmptyArrays: true } },
    {
      $project: {
        id: "$_id",
        _id: 0,
        student: "$student.full_name",
        assignment: "$assignment.title",
        status: 1
      }
    },
    { $sort: { id: -1 } }
  ]);

  res.json({ data: rows });
});

export default router;
