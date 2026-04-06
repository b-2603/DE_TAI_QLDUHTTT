import express from "express";
import Exam from "../models/Exam.js";
import ExamQuestion from "../models/ExamQuestion.js";
import ExamAttempt from "../models/ExamAttempt.js";
import { requireAuth, requireRole } from "../middleware/auth.js";
import { getNextId } from "../utils/ids.js";

const router = express.Router();

router.get("/", requireAuth, async (req, res) => {
  const { course_id } = req.query;
  const filter = course_id ? { course_id: Number(course_id) } : {};
  const rows = await Exam.find(filter).sort({ exam_date: 1, _id: 1 }).lean();
  const data = rows.map((row) => ({
    id: row._id,
    course_id: row.course_id,
    title: row.title,
    exam_date: row.exam_date,
    duration_min: row.duration_min,
    max_score: row.max_score
  }));
  res.json({ data });
});

router.post("/", requireAuth, requireRole(["instructor", "admin"]), async (req, res) => {
  const { course_id, title, exam_date, duration_min, max_score } = req.body || {};
  if (!course_id || !title) return res.status(400).json({ message: "Thiếu thông tin" });

  const id = await getNextId("exams");
  await Exam.create({
    _id: id,
    course_id: Number(course_id),
    title: String(title).trim(),
    exam_date: exam_date ? new Date(exam_date) : null,
    duration_min: duration_min ? Number(duration_min) : 60,
    max_score: max_score ? Number(max_score) : 10
  });
  res.status(201).json({ id });
});

router.put("/:id", requireAuth, requireRole(["instructor", "admin"]), async (req, res) => {
  const id = Number(req.params.id);
  const { course_id, title, exam_date, duration_min, max_score } = req.body || {};
  const update = {};
  if (course_id) update.course_id = Number(course_id);
  if (title) update.title = String(title).trim();
  if (exam_date !== undefined) update.exam_date = exam_date ? new Date(exam_date) : null;
  if (duration_min !== undefined) update.duration_min = Number(duration_min) || 0;
  if (max_score !== undefined) update.max_score = Number(max_score) || 0;

  await Exam.updateOne({ _id: id }, { $set: update });
  res.json({ id });
});

router.delete("/:id", requireAuth, requireRole(["instructor", "admin"]), async (req, res) => {
  const id = Number(req.params.id);
  await Exam.deleteOne({ _id: id });
  res.json({ id });
});

router.get("/:id/questions", requireAuth, async (req, res) => {
  const examId = Number(req.params.id);
  const rows = await ExamQuestion.find({ exam_id: examId }).sort({ _id: 1 }).lean();
  const data = rows.map((q) => ({
    id: q._id,
    exam_id: q.exam_id,
    text: q.text,
    options: q.options,
    correct_index: req.user?.role === "student" ? undefined : q.correct_index,
    points: q.points
  }));
  res.json({ data });
});

router.post("/:id/questions", requireAuth, requireRole(["instructor", "admin"]), async (req, res) => {
  const examId = Number(req.params.id);
  const { text, options, correct_index, points } = req.body || {};
  if (!text || !Array.isArray(options) || options.length < 2) {
    return res.status(400).json({ message: "Thiếu câu hỏi hoặc đáp án" });
  }

  const cleanedOptions = options.map((o) => String(o).trim()).filter(Boolean);
  const parsedCorrect = Number(correct_index);
  const safeCorrect =
    Number.isFinite(parsedCorrect) && parsedCorrect >= 0 && parsedCorrect < cleanedOptions.length
      ? parsedCorrect
      : 0;

  const id = await getNextId("exam_questions");
  await ExamQuestion.create({
    _id: id,
    exam_id: examId,
    text: String(text).trim(),
    options: cleanedOptions,
    correct_index: safeCorrect,
    points: Number(points) || 1
  });
  res.status(201).json({ id });
});

router.put("/:id/questions/:qid", requireAuth, requireRole(["instructor", "admin"]), async (req, res) => {
  const examId = Number(req.params.id);
  const qid = Number(req.params.qid);
  const { text, options, correct_index, points } = req.body || {};
  const update = {};
  if (text !== undefined) update.text = String(text).trim();
  if (options !== undefined && Array.isArray(options)) {
    update.options = options.map((o) => String(o).trim()).filter(Boolean);
  }
  if (correct_index !== undefined) update.correct_index = Number(correct_index) || 0;
  if (points !== undefined) update.points = Number(points) || 1;

  if (update.options && update.options.length > 0 && update.correct_index !== undefined) {
    if (update.correct_index < 0 || update.correct_index >= update.options.length) {
      update.correct_index = 0;
    }
  }

  await ExamQuestion.updateOne({ _id: qid, exam_id: examId }, { $set: update });
  res.json({ id: qid });
});

router.delete("/:id/questions/:qid", requireAuth, requireRole(["instructor", "admin"]), async (req, res) => {
  const examId = Number(req.params.id);
  const qid = Number(req.params.qid);
  await ExamQuestion.deleteOne({ _id: qid, exam_id: examId });
  res.json({ id: qid });
});

router.get("/attempts/my", requireAuth, requireRole(["student"]), async (req, res) => {
  const { course_id } = req.query;
  let examIds = [];
  let examMap = new Map();
  if (course_id) {
    const exams = await Exam.find({ course_id: Number(course_id) }).lean();
    examIds = exams.map((e) => e._id);
    examMap = new Map(exams.map((e) => [e._id, e]));
  } else {
    const exams = await Exam.find({}).lean();
    examMap = new Map(exams.map((e) => [e._id, e]));
  }

  const filter = { student_id: req.user.id };
  if (examIds.length) filter.exam_id = { $in: examIds };

  const rows = await ExamAttempt.find(filter).sort({ created_at: -1 }).lean();
  const data = rows.map((r) => ({
    id: r._id,
    exam_id: r.exam_id,
    course_id: examMap.get(r.exam_id)?.course_id || null,
    score: r.score,
    created_at: r.created_at
  }));
  res.json({ data });
});

router.post("/:id/attempt", requireAuth, requireRole(["student"]), async (req, res) => {
  const examId = Number(req.params.id);
  const { answers } = req.body || {};
  if (!Array.isArray(answers)) {
    return res.status(400).json({ message: "Thiếu câu trả lời" });
  }

  const exam = await Exam.findOne({ _id: examId }).lean();
  if (!exam) return res.status(404).json({ message: "Không tìm thấy bài kiểm tra" });

  const questions = await ExamQuestion.find({ exam_id: examId }).lean();
  if (questions.length === 0) {
    return res.status(400).json({ message: "Bài kiểm tra chưa có câu hỏi" });
  }

  const answerMap = new Map(answers.map((a) => [Number(a.question_id), Number(a.answer_index)]));
  let totalPoints = 0;
  let earnedPoints = 0;
  const resolvedAnswers = questions.map((q) => {
    const picked = answerMap.get(q._id);
    const isCorrect = picked !== undefined && Number(picked) === Number(q.correct_index);
    totalPoints += q.points || 1;
    if (isCorrect) earnedPoints += q.points || 1;
    return {
      question_id: q._id,
      answer_index: picked ?? null,
      is_correct: isCorrect
    };
  });

  const score = totalPoints > 0 ? Math.round(((earnedPoints / totalPoints) * (exam.max_score || 10)) * 10) / 10 : 0;

  const id = await getNextId("exam_attempts");
  await ExamAttempt.create({
    _id: id,
    exam_id: examId,
    student_id: req.user.id,
    answers: resolvedAnswers,
    score
  });

  res.status(201).json({ id, score });
});

export default router;
