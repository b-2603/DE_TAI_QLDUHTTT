import mysql from "mysql2/promise";
import "dotenv/config";
import { connectDb } from "../src/db.js";
import Counter from "../src/models/Counter.js";
import User from "../src/models/User.js";
import Course from "../src/models/Course.js";
import Enrollment from "../src/models/Enrollment.js";
import ClassModel from "../src/models/Class.js";
import Lesson from "../src/models/Lesson.js";
import Assignment from "../src/models/Assignment.js";
import Submission from "../src/models/Submission.js";
import Discussion from "../src/models/Discussion.js";
import Notification from "../src/models/Notification.js";

const mysqlConfig = {
  host: process.env.DB_HOST || "localhost",
  user: process.env.DB_USER || "root",
  password: process.env.DB_PASSWORD || "",
  database: process.env.DB_NAME || "lms",
  port: Number(process.env.DB_PORT || 3306)
};

async function upsertMany(Model, rows, mapRow, counterName) {
  if (!rows.length) return;
  const ops = rows.map((row) => ({
    updateOne: {
      filter: { _id: row.id },
      update: { $setOnInsert: mapRow(row) },
      upsert: true
    }
  }));

  await Model.bulkWrite(ops, { ordered: false });

  const maxId = rows[rows.length - 1]?.id || 0;
  await Counter.updateOne(
    { _id: counterName },
    { $set: { seq: maxId } },
    { upsert: true }
  );
}

async function run() {
  const mysqlConn = await mysql.createConnection(mysqlConfig);
  await connectDb();

  const [users] = await mysqlConn.execute("SELECT * FROM users ORDER BY id ASC");
  await upsertMany(
    User,
    users,
    (row) => ({
      _id: row.id,
      full_name: row.full_name,
      email: String(row.email).toLowerCase(),
      password_hash: row.password_hash,
      role: row.role,
      is_active: row.is_active === 1,
      created_at: row.created_at
    }),
    "users"
  );

  const [courses] = await mysqlConn.execute("SELECT * FROM courses ORDER BY id ASC");
  await upsertMany(
    Course,
    courses,
    (row) => ({
      _id: row.id,
      code: row.code,
      title: row.title,
      description: row.description,
      instructor_id: row.instructor_id,
      created_at: row.created_at
    }),
    "courses"
  );

  const [enrollments] = await mysqlConn.execute("SELECT * FROM enrollments ORDER BY id ASC");
  await upsertMany(
    Enrollment,
    enrollments,
    (row) => ({
      _id: row.id,
      student_id: row.student_id,
      course_id: row.course_id,
      progress: Number(row.progress || 0),
      final_grade: row.final_grade !== null ? Number(row.final_grade) : null,
      created_at: row.created_at
    }),
    "enrollments"
  );

  const [classes] = await mysqlConn.execute("SELECT * FROM classes ORDER BY id ASC");
  await upsertMany(
    ClassModel,
    classes,
    (row) => ({
      _id: row.id,
      course_id: row.course_id,
      name: row.name,
      semester: row.semester,
      year: row.year,
      instructor_id: row.instructor_id,
      created_at: row.created_at
    }),
    "classes"
  );

  const [lessons] = await mysqlConn.execute("SELECT * FROM lessons ORDER BY id ASC");
  await upsertMany(
    Lesson,
    lessons,
    (row) => ({
      _id: row.id,
      course_id: row.course_id,
      title: row.title,
      type: row.type,
      content_url: row.content_url,
      created_at: row.created_at
    }),
    "lessons"
  );

  const [assignments] = await mysqlConn.execute("SELECT * FROM assignments ORDER BY id ASC");
  await upsertMany(
    Assignment,
    assignments,
    (row) => ({
      _id: row.id,
      course_id: row.course_id,
      title: row.title,
      due_date: row.due_date,
      max_score: Number(row.max_score || 10),
      created_at: row.created_at
    }),
    "assignments"
  );

  const [submissions] = await mysqlConn.execute("SELECT * FROM submissions ORDER BY id ASC");
  await upsertMany(
    Submission,
    submissions,
    (row) => ({
      _id: row.id,
      assignment_id: row.assignment_id,
      student_id: row.student_id,
      content_url: row.content_url,
      score: row.score !== null ? Number(row.score) : null,
      status: row.status,
      created_at: row.created_at
    }),
    "submissions"
  );

  const [discussions] = await mysqlConn.execute("SELECT * FROM discussions ORDER BY id ASC");
  await upsertMany(
    Discussion,
    discussions,
    (row) => ({
      _id: row.id,
      course_id: row.course_id,
      author_id: row.author_id,
      content: row.content,
      created_at: row.created_at
    }),
    "discussions"
  );

  const [notifications] = await mysqlConn.execute("SELECT * FROM notifications ORDER BY id ASC");
  await upsertMany(
    Notification,
    notifications,
    (row) => ({
      _id: row.id,
      title: row.title,
      body: row.body,
      target_role: row.target_role,
      user_id: row.user_id,
      created_at: row.created_at
    }),
    "notifications"
  );

  await mysqlConn.end();
  console.log("Migration OK");
  process.exit(0);
}

run().catch((err) => {
  console.error(err);
  process.exit(1);
});
