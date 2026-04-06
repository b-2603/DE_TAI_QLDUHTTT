import bcrypt from "bcryptjs";
import { connectDb } from "../src/db.js";
import User from "../src/models/User.js";
import Course from "../src/models/Course.js";
import Class from "../src/models/Class.js";
import Enrollment from "../src/models/Enrollment.js";
import Assignment from "../src/models/Assignment.js";
import Lesson from "../src/models/Lesson.js";
import Exam from "../src/models/Exam.js";
import ExamQuestion from "../src/models/ExamQuestion.js";
import ExamAttempt from "../src/models/ExamAttempt.js";
import Discussion from "../src/models/Discussion.js";
import DiscussionReply from "../src/models/DiscussionReply.js";
import Notification from "../src/models/Notification.js";
import ErrorCatalog from "../src/models/ErrorCatalog.js";
import SecuritySettings from "../src/models/SecuritySettings.js";
import TeachingRegistration from "../src/models/TeachingRegistration.js";
import Submission from "../src/models/Submission.js";
import LessonProgress from "../src/models/LessonProgress.js";
import Curriculum from "../src/models/Curriculum.js";
import CurriculumCourse from "../src/models/CurriculumCourse.js";
import { getNextId } from "../src/utils/ids.js";

const instructorsSeed = [
  { full_name: "Trần Quốc Bảo", email: "instructor@gmail.com", code: "GV0001", department: "Kỹ thuật phần mềm" },
  { full_name: "Ngô Thanh Tâm", email: "instructor2@gmail.com", code: "GV0002", department: "Hệ thống thông tin" },
  { full_name: "Vũ Nhật Long", email: "instructor3@gmail.com", code: "GV0003", department: "Công nghệ thông tin" },
  { full_name: "Phạm Thị Mai", email: "instructor4@gmail.com", code: "GV0004", department: "Khoa học máy tính" }
];

const studentSeedCount = 30;

const courseSeeds = [
  { code: "WEB101", title: "Lập trình Web", description: "HTML/CSS/JS và React cơ bản." },
  { code: "DB203", title: "Cơ sở dữ liệu", description: "Thiết kế và quản trị CSDL quan hệ." },
  { code: "IS220", title: "Hệ thống thông tin", description: "Tổng quan hệ thống thông tin quản lý." },
  { code: "SE101", title: "Kỹ nghệ phần mềm", description: "Quy trình phát triển phần mềm." },
  { code: "AI101", title: "Nhập môn AI", description: "Tổng quan trí tuệ nhân tạo." },
  { code: "NET101", title: "Mạng máy tính", description: "Mô hình OSI, TCP/IP." },
  { code: "OS201", title: "Hệ điều hành", description: "Tiến trình, bộ nhớ, đồng bộ." },
  { code: "UX101", title: "Thiết kế UX/UI", description: "Thiết kế trải nghiệm người dùng." }
];

const lessonTemplates = [
  { title: "Giới thiệu môn học", type: "lecture", content_url: "https://example.com/intro" },
  { title: "Tài liệu học tập", type: "document", content_url: "https://example.com/doc.pdf" },
  { title: "Video bài giảng", type: "video", content_url: "https://example.com/video" },
  { title: "Bài đọc mở rộng", type: "document", content_url: "https://example.com/reading.pdf" }
];

const assignmentTemplates = [
  { title: "Bài tập 1", max_score: 10, due_date: new Date("2026-04-15") },
  { title: "Bài tập 2", max_score: 10, due_date: new Date("2026-04-22") }
];

const examQuestions = [
  { text: "Câu hỏi 1?", options: ["A", "B", "C", "D"], correct_index: 0, points: 2 },
  { text: "Câu hỏi 2?", options: ["A", "B", "C", "D"], correct_index: 1, points: 2 },
  { text: "Câu hỏi 3?", options: ["A", "B", "C", "D"], correct_index: 2, points: 2 },
  { text: "Câu hỏi 4?", options: ["A", "B", "C", "D"], correct_index: 3, points: 2 },
  { text: "Câu hỏi 5?", options: ["A", "B", "C", "D"], correct_index: 0, points: 2 }
];

const shifts = [
  { label: "CA1", start: "07:30", end: "10:00" },
  { label: "CA2", start: "10:00", end: "12:30" },
  { label: "CA3", start: "13:30", end: "16:00" },
  { label: "CA4", start: "18:00", end: "20:30" }
];

const campuses = ["Cơ sở 1", "Cơ sở 2"];
const rooms = ["A101", "A203", "B105", "B202", "C301", "C402"];

const pick = (arr, i) => arr[i % arr.length];

async function createUser(seed, role) {
  const hash = await bcrypt.hash("123456", 10);
  const existing = await User.findOne({ email: seed.email });
  if (existing) return existing._id;
  const id = await getNextId("users");
  await User.create({
    _id: id,
    full_name: seed.full_name,
    email: seed.email,
    code: seed.code || null,
    password_hash: hash,
    role,
    status: "active",
    dob: new Date("1990-01-01"),
    gender: "other",
    address: "TP.HCM",
    hometown: "TP.HCM",
    id_number: `079${id.toString().padStart(9, "0")}`,
    id_issue_date: new Date("2015-01-01"),
    id_issue_place: "CA TP HCM",
    ethnicity: "Kinh",
    nationality: "Việt Nam",
    religion: "Không",
    marital_status: "single",
    department: seed.department || "Công nghệ thông tin",
    class_name: seed.class_name || "",
    phone: `09${(10000000 + id).toString().slice(0, 8)}`,
    join_date: new Date("2018-01-01"),
    emergency_contact_name: "Người liên hệ",
    emergency_contact_phone: "0900000000",
    position: role === "student" ? "Sinh viên" : role === "instructor" ? "Giảng viên" : "Nhân sự",
    notes: "Dữ liệu chuẩn"
  });
  return id;
}

async function run() {
  await connectDb();
  await User.db.db.dropDatabase();

  const adminId = await createUser({ full_name: "Phạm Thị Lan", email: "admin@gmail.com", code: null }, "admin");
  const trainingId = await createUser({ full_name: "Lê Thanh Huyền", email: "training@gmail.com", code: "DT0001" }, "training_manager");

  const instructorIds = [];
  for (const seed of instructorsSeed) {
    instructorIds.push(await createUser(seed, "instructor"));
  }

  const studentIds = [];
  for (let i = 1; i <= studentSeedCount; i += 1) {
    const cohort = 19 + (i % 4);
    const studentCode = `${cohort}${String(100000 + i).padStart(6, "0")}`;
    const id = await createUser(
      {
        full_name: `Sinh viên ${i}`,
        email: `student${i}@gmail.com`,
        code: studentCode,
        class_name: `DHTH-${cohort}`
      },
      "student"
    );
    studentIds.push(id);
  }
  await createUser(
    {
      full_name: "Nguyễn Minh Anh",
      email: "student@gmail.com",
      code: "21012345",
      class_name: "DHTH-21"
    },
    "student"
  );

  const courses = [];
  for (let i = 0; i < courseSeeds.length; i += 1) {
    const seed = courseSeeds[i];
    const id = await getNextId("courses");
    const instructor_id = instructorIds[i % instructorIds.length];
    const course = await Course.create({
      _id: id,
      code: seed.code,
      title: seed.title,
      description: seed.description,
      instructor_id
    });
    courses.push(course);
  }

  for (let i = 0; i < courses.length; i += 1) {
    const course = courses[i];
    for (let k = 0; k < 2; k += 1) {
      const id = await getNextId("classes");
      const shift = pick(shifts, k);
      await Class.create({
        _id: id,
        course_id: course._id,
        name: `${course.code} - Lớp ${k + 1}`,
        semester: "HK2",
        year: 2026,
        instructor_id: course.instructor_id,
        day_of_week: (i % 6) + 2,
        start_time: shift.start,
        end_time: shift.end,
        room: pick(rooms, i + k),
        campus: pick(campuses, i + k)
      });
    }
  }

  for (let i = 0; i < studentIds.length; i += 1) {
    const student_id = studentIds[i];
    for (let j = 0; j < 4; j += 1) {
      const course = courses[(i + j) % courses.length];
      const id = await getNextId("enrollments");
      await Enrollment.create({
        _id: id,
        student_id,
        course_id: course._id,
        progress: 50 + ((i + j) % 40)
      });
    }
  }

  for (const course of courses) {
    for (let i = 0; i < lessonTemplates.length; i += 1) {
      const t = lessonTemplates[i];
      const id = await getNextId("lessons");
      await Lesson.create({
        _id: id,
        course_id: course._id,
        title: `${course.code} - ${t.title}`,
        type: t.type,
        content_url: t.content_url
      });
    }

    for (let i = 0; i < assignmentTemplates.length; i += 1) {
      const t = assignmentTemplates[i];
      const id = await getNextId("assignments");
      await Assignment.create({
        _id: id,
        course_id: course._id,
        title: `${course.code} - ${t.title}`,
        due_date: t.due_date,
        max_score: t.max_score
      });
    }

    const examId = await getNextId("exams");
    const exam = await Exam.create({
      _id: examId,
      course_id: course._id,
      title: `${course.code} - Kiểm tra giữa kỳ`,
      exam_date: new Date("2026-04-25T08:00:00Z"),
      duration_min: 45,
      max_score: 10
    });
    for (const q of examQuestions) {
      const qid = await getNextId("exam_questions");
      await ExamQuestion.create({
        _id: qid,
        exam_id: exam._id,
        text: `${course.code} - ${q.text}`,
        options: q.options,
        correct_index: q.correct_index,
        points: q.points
      });
    }
  }

  const assignments = await Assignment.find({}).lean();
  for (const a of assignments) {
    const enrolled = await Enrollment.find({ course_id: a.course_id }).limit(10).lean();
    for (const e of enrolled) {
      const id = await getNextId("submissions");
      const graded = (e.student_id + a._id) % 2 === 0;
      await Submission.create({
        _id: id,
        assignment_id: a._id,
        student_id: e.student_id,
        content_url: "https://example.com/submission.pdf",
        status: graded ? "graded" : "submitted",
        score: graded ? 7 + ((e.student_id + a._id) % 4) : null,
        feedback: graded ? "Đã chấm, cần cải thiện trình bày." : null
      });
    }
  }

  const lessons = await Lesson.find({}).lean();
  const enrollments = await Enrollment.find({}).limit(120).lean();
  for (const e of enrollments) {
    const courseLessons = lessons.filter((l) => l.course_id === e.course_id).slice(0, 2);
    for (const l of courseLessons) {
      const id = await getNextId("lesson_progress");
      await LessonProgress.create({
        _id: id,
        lesson_id: l._id,
        course_id: e.course_id,
        student_id: e.student_id,
        viewed_at: new Date()
      });
    }
  }

  const exams = await Exam.find({}).lean();
  for (const ex of exams) {
    const questions = await ExamQuestion.find({ exam_id: ex._id }).lean();
    const enrolled = await Enrollment.find({ course_id: ex.course_id }).limit(10).lean();
    for (const e of enrolled) {
      const answers = questions.map((q) => ({
        question_id: q._id,
        answer_index: q.correct_index,
        is_correct: true
      }));
      const score = questions.reduce((sum, q) => sum + (q.points || 0), 0);
      const id = await getNextId("exam_attempts");
      await ExamAttempt.create({
        _id: id,
        exam_id: ex._id,
        student_id: e.student_id,
        answers,
        score
      });
    }
  }

  for (const course of courses) {
    for (let i = 0; i < 2; i += 1) {
      const id = await getNextId("discussions");
      const discussion = await Discussion.create({
        _id: id,
        course_id: course._id,
        author_id: studentIds[i],
        content: `${course.code} - Thảo luận ${i + 1}`
      });
      const replyId = await getNextId("discussion_replies");
      await DiscussionReply.create({
        _id: replyId,
        discussion_id: discussion._id,
        author_id: course.instructor_id,
        content: "Giảng viên đã phản hồi."
      });
    }
  }

  const roleTargets = ["student", "instructor", "admin", "training_manager"];
  for (const role of roleTargets) {
    for (let i = 0; i < 5; i += 1) {
      const id = await getNextId("notifications");
      await Notification.create({
        _id: id,
        title: `Thông báo ${role.toUpperCase()} #${i + 1}`,
        body: "Thông báo hệ thống dành cho vai trò tương ứng.",
        target_role: role
      });
    }
  }

  const errors = [
    { code: "AUTH001", title: "Sai mật khẩu", category: "auth", severity: "medium" },
    { code: "DB001", title: "Lỗi kết nối CSDL", category: "database", severity: "high" },
    { code: "SYS001", title: "Lỗi hệ thống", category: "system", severity: "critical" },
    { code: "API002", title: "Sai định dạng request", category: "api", severity: "medium" },
    { code: "SEC001", title: "Truy cập bị từ chối", category: "security", severity: "high" }
  ];
  for (const e of errors) {
    const id = await getNextId("error_catalog");
    await ErrorCatalog.create({ _id: id, ...e, status: "active" });
  }

  const security = await SecuritySettings.findOne({ _id: "default" });
  if (!security) await SecuritySettings.create({ _id: "default" });

  for (let i = 0; i < instructorsSeed.length; i += 1) {
    const id = await getNextId("teaching_registrations");
    await TeachingRegistration.create({
      _id: id,
      instructor_id: instructorIds[i],
      course_id: courses[i % courses.length]._id,
      semester: "HK2",
      year: 2026,
      day_of_week: (i % 6) + 2,
      shift: shifts[i % shifts.length].label,
      start_time: shifts[i % shifts.length].start,
      end_time: shifts[i % shifts.length].end,
      note: "Đăng ký giảng dạy",
      status: i % 2 === 0 ? "approved" : "pending",
      campus: pick(campuses, i),
      room: pick(rooms, i),
      class_name: `${courses[i % courses.length].code} - Lớp 1`,
      approved_by: i % 2 === 0 ? adminId : null,
      approved_at: i % 2 === 0 ? new Date() : null
    });
  }

  const curriculumSeeds = [
    { code: "KTPM2024", title: "Khung chương trình KTPM 2024", year: 2024, total_credits: 130, status: "active" },
    { code: "CNTT2025", title: "Khung chương trình CNTT 2025", year: 2025, total_credits: 135, status: "active" }
  ];
  for (const cur of curriculumSeeds) {
    const id = await getNextId("curriculums");
    await Curriculum.create({ _id: id, ...cur });
    for (let i = 0; i < 6; i += 1) {
      const ccid = await getNextId("curriculum_courses");
      await CurriculumCourse.create({
        _id: ccid,
        curriculum_id: id,
        course_id: courses[i]. _id,
        type: i < 4 ? "required" : "elective",
        semester: `HK${(i % 3) + 1}`,
        credits: 3
      });
    }
  }

  console.log("Seed official OK");
  process.exit(0);
}

run().catch((err) => {
  console.error(err);
  process.exit(1);
});
