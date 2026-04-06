import express from "express";
import os from "os";
import mongoose from "../db.js";
import { requireAuth, requireRole } from "../middleware/auth.js";
import User from "../models/User.js";
import Course from "../models/Course.js";
import Class from "../models/Class.js";
import Submission from "../models/Submission.js";
import Discussion from "../models/Discussion.js";
import Notification from "../models/Notification.js";

const router = express.Router();

function formatEvent(type, title, createdAt, meta = "") {
  return {
    type,
    title,
    meta,
    created_at: createdAt ? new Date(createdAt).toISOString() : null
  };
}

function calculateCpuPercent() {
  const load = os.loadavg()[0] || 0;
  const cores = os.cpus()?.length || 1;
  const percent = Math.min(100, Math.round((load / cores) * 100));
  return Number.isFinite(percent) ? percent : 0;
}

router.get("/", requireAuth, requireRole(["admin"]), async (req, res) => {
  const [
    userCount,
    courseCount,
    classCount,
    submissionCount,
    discussionCount,
    notificationCount
  ] = await Promise.all([
    User.countDocuments(),
    Course.countDocuments(),
    Class.countDocuments(),
    Submission.countDocuments(),
    Discussion.countDocuments(),
    Notification.countDocuments()
  ]);

  const [latestSubmissions, latestDiscussions, latestNotifications, latestClasses] = await Promise.all([
    Submission.find({}).sort({ created_at: -1 }).limit(6).lean(),
    Discussion.find({}).sort({ created_at: -1 }).limit(6).lean(),
    Notification.find({}).sort({ created_at: -1 }).limit(6).lean(),
    Class.find({}).sort({ created_at: -1 }).limit(6).lean()
  ]);

  const events = [
    ...latestSubmissions.map((s) =>
      formatEvent("submission", "Nộp bài mới", s.created_at, `Bài ${s.assignment_id} • SV ${s.student_id}`)
    ),
    ...latestDiscussions.map((d) =>
      formatEvent("discussion", "Thảo luận mới", d.created_at, `Môn ${d.course_id}`)
    ),
    ...latestNotifications.map((n) =>
      formatEvent("notification", n.title, n.created_at, n.target_role ? `Đối tượng: ${n.target_role}` : "Thông báo")
    ),
    ...latestClasses.map((c) =>
      formatEvent("class", `Tạo lớp ${c.name}`, c.created_at, `Môn ${c.course_id}`)
    )
  ]
    .sort((a, b) => new Date(b.created_at || 0).getTime() - new Date(a.created_at || 0).getTime())
    .slice(0, 12);

  const totalMem = os.totalmem();
  const freeMem = os.freemem();
  const memPercent = totalMem ? Math.round(((totalMem - freeMem) / totalMem) * 100) : 0;

  const uptimeSec = Math.floor(process.uptime());

  res.json({
    system: {
      cpu_percent: calculateCpuPercent(),
      memory_percent: memPercent,
      uptime_seconds: uptimeSec,
      db_status: mongoose.connection.readyState === 1 ? "connected" : "disconnected",
      host: os.hostname()
    },
    counts: {
      users: userCount,
      courses: courseCount,
      classes: classCount,
      submissions: submissionCount,
      discussions: discussionCount,
      notifications: notificationCount
    },
    events
  });
});

export default router;
