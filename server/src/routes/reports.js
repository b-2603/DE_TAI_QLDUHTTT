import express from "express";
import { requireAuth, requireRole } from "../middleware/auth.js";
import User from "../models/User.js";
import Course from "../models/Course.js";
import Class from "../models/Class.js";
import Enrollment from "../models/Enrollment.js";
import Submission from "../models/Submission.js";
import Discussion from "../models/Discussion.js";
import Assignment from "../models/Assignment.js";

const router = express.Router();

function getRangeFilter(range) {
  if (!range) return {};
  const now = new Date();
  const from = new Date(now);
  if (range === "7d") from.setDate(now.getDate() - 7);
  if (range === "30d") from.setDate(now.getDate() - 30);
  if (range === "90d") from.setDate(now.getDate() - 90);
  if (range === "365d") from.setDate(now.getDate() - 365);
  return { created_at: { $gte: from } };
}

router.get("/summary", requireAuth, requireRole(["admin", "training_manager"]), async (req, res) => {
  const [users, courses, classes, submissions] = await Promise.all([
    User.countDocuments(),
    Course.countDocuments(),
    Class.countDocuments(),
    Submission.countDocuments()
  ]);

  res.json({
    data: {
      users,
      courses,
      classes,
      submissions
    }
  });
});

router.get("/learning", requireAuth, requireRole(["admin", "training_manager"]), async (req, res) => {
  const course = req.query.course ? Number(req.query.course) : null;
  const baseFilter = getRangeFilter(req.query.range);
  const courseFilter = course ? { course_id: course } : {};

  const [courses, classes, enrollments, submissions] = await Promise.all([
    Course.find({}).sort({ title: 1 }).lean(),
    Class.find(course ? { course_id: course } : {}).lean(),
    Enrollment.find({ ...courseFilter, ...baseFilter }).lean(),
    Submission.find(baseFilter).lean()
  ]);

  const enrollmentByCourse = new Map();
  enrollments.forEach((e) => {
    const current = enrollmentByCourse.get(e.course_id) || { count: 0, progress: 0, grades: [] };
    current.count += 1;
    current.progress += e.progress || 0;
    if (e.final_grade !== null && e.final_grade !== undefined) current.grades.push(e.final_grade);
    enrollmentByCourse.set(e.course_id, current);
  });

  const submissionByCourse = new Map();
  submissions.forEach((s) => {
    const courseId = classes.find((c) => c.course_id === course)?.course_id || null;
    if (course && courseId !== course) return;
    const current = submissionByCourse.get(s.assignment_id) || 0;
    submissionByCourse.set(s.assignment_id, current + 1);
  });

  const courseSummary = courses.map((c) => {
    const enroll = enrollmentByCourse.get(c._id) || { count: 0, progress: 0, grades: [] };
    const avgProgress = enroll.count ? Math.round(enroll.progress / enroll.count) : 0;
    const avgGrade = enroll.grades.length
      ? Math.round(enroll.grades.reduce((a, b) => a + b, 0) / enroll.grades.length)
      : null;
    return {
      id: c._id,
      code: c.code,
      title: c.title,
      class_count: classes.filter((cls) => cls.course_id === c._id).length,
      student_count: enroll.count,
      avg_progress: avgProgress,
      avg_grade: avgGrade,
      instructor_id: c.instructor_id
    };
  });

  res.json({
    data: {
      courses: courseSummary
    }
  });
});

router.get("/activity", requireAuth, requireRole(["admin", "training_manager"]), async (req, res) => {
  const baseFilter = getRangeFilter(req.query.range);
  const [
    submissions,
    discussions,
    enrollments,
    users
  ] = await Promise.all([
    Submission.find(baseFilter).sort({ created_at: -1 }).limit(30).lean(),
    Discussion.find(baseFilter).sort({ created_at: -1 }).limit(30).lean(),
    Enrollment.find(baseFilter).sort({ created_at: -1 }).limit(30).lean(),
    User.find({}).select("full_name role").lean()
  ]);

  const userMap = new Map(users.map((u) => [u._id, u]));

  const timeline = [
    ...submissions.map((s) => ({
      type: "submission",
      title: "Nộp bài",
      meta: `SV ${s.student_id} • Bài ${s.assignment_id}`,
      created_at: s.created_at
    })),
    ...discussions.map((d) => ({
      type: "discussion",
      title: "Thảo luận",
      meta: `Môn ${d.course_id} • ${userMap.get(d.author_id)?.full_name || "Ẩn danh"}`,
      created_at: d.created_at
    })),
    ...enrollments.map((e) => ({
      type: "enrollment",
      title: "Tham gia khóa",
      meta: `SV ${e.student_id} • Môn ${e.course_id}`,
      created_at: e.created_at
    }))
  ].sort((a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime());

  const byType = {
    submissions: submissions.length,
    discussions: discussions.length,
    enrollments: enrollments.length
  };

  res.json({ data: { timeline, byType } });
});

router.get("/grades", requireAuth, requireRole(["instructor", "admin"]), async (req, res) => {
  const { course_id, range } = req.query;
  const baseFilter = getRangeFilter(range);
  let courseIds = [];

  if (req.user.role === "admin") {
    if (course_id) courseIds = [Number(course_id)];
  } else {
    const classes = await Class.find({ instructor_id: req.user.id }).lean();
    courseIds = [...new Set(classes.map((c) => c.course_id))];
    if (course_id) {
      courseIds = courseIds.filter((id) => String(id) === String(course_id));
    }
  }

  if (course_id && courseIds.length === 0) {
    return res.json({ data: [] });
  }

  const pipeline = [
    { $match: baseFilter },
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

  if (courseIds.length) {
    pipeline.push({ $match: { "assignment.course_id": { $in: courseIds } } });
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
        student: "$student.full_name",
        student_id: 1,
        assignment: "$assignment.title",
        assignment_id: "$assignment._id",
        max_score: "$assignment.max_score",
        course_id: "$course._id",
        course_title: "$course.title",
        course_code: "$course.code",
        score: 1,
        status: 1,
        created_at: 1
      }
    },
    { $sort: { created_at: -1, id: -1 } }
  );

  const rows = await Submission.aggregate(pipeline);
  res.json({ data: rows });
});

export default router;
