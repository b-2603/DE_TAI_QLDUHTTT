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
import Discussion from "../src/models/Discussion.js";
import DiscussionReply from "../src/models/DiscussionReply.js";
import Notification from "../src/models/Notification.js";
import ErrorCatalog from "../src/models/ErrorCatalog.js";
import SecuritySettings from "../src/models/SecuritySettings.js";
import TeachingRegistration from "../src/models/TeachingRegistration.js";
import Submission from "../src/models/Submission.js";
import ExamAttempt from "../src/models/ExamAttempt.js";
import LessonProgress from "../src/models/LessonProgress.js";
import Curriculum from "../src/models/Curriculum.js";
import CurriculumCourse from "../src/models/CurriculumCourse.js";
import { getNextId } from "../src/utils/ids.js";

const SEED_SCALE = Number(process.env.SEED_SCALE || 2);

const firstNames = ["An", "Bình", "Chi", "Dũng", "Hà", "Hạnh", "Huy", "Khanh", "Lâm", "Linh", "Long", "Mai", "Minh", "Ngân", "Phúc", "Quân", "Quỳnh", "Sơn", "Tâm", "Trang", "Trí", "Tuấn", "Vy"];
const lastNames = ["Nguyễn", "Trần", "Lê", "Phạm", "Huỳnh", "Hoàng", "Võ", "Đặng", "Bùi", "Đỗ"];
const departments = ["Công nghệ thông tin", "Kỹ thuật phần mềm", "Hệ thống thông tin", "Khoa học máy tính"];
const campuses = ["Cơ sở 1", "Cơ sở 2", "Cơ sở 3"];
const rooms = ["A101", "A203", "B105", "B202", "C301", "C402", "D201", "E105"];
const shifts = [
  { label: "CA1", start: "07:30", end: "10:00" },
  { label: "CA2", start: "10:00", end: "12:30" },
  { label: "CA3", start: "13:30", end: "16:00" },
  { label: "CA4", start: "18:00", end: "20:30" }
];

const pick = (arr, i) => arr[i % arr.length];
const randInt = (min, max) => Math.floor(Math.random() * (max - min + 1)) + min;
const makePhone = (i) => `09${(10000000 + i).toString().slice(0, 8)}`;
const makeName = (i) => `${pick(lastNames, i)} ${pick(firstNames, i)} ${pick(firstNames, i + 7)}`;

const users = [
  {
    full_name: "Nguyễn Minh Anh",
    email: "student@gmail.com",
    password: "123456",
    role: "student",
    code: "21012345",
    status: "studying",
    dob: new Date("2003-04-12"),
    gender: "female",
    phone: "0912345678",
    address: "12 Lê Duẩn, Quận 1, TP.HCM",
    temporary_address: "KTX Khu A, Dĩ An, Bình Dương",
    hometown: "Quảng Nam",
    id_number: "079203001234",
    id_issue_date: new Date("2020-09-20"),
    id_issue_place: "Cục CSQLHC về TTXH",
    ethnicity: "Kinh",
    nationality: "Việt Nam",
    religion: "Không",
    marital_status: "single",
    department: "Công nghệ thông tin",
    class_name: "DHTH-21",
    join_date: new Date("2021-09-01"),
    emergency_contact_name: "Nguyễn Văn Hùng",
    emergency_contact_phone: "0987654321",
    position: "Sinh viên",
    notes: "Học bổng kỳ 2"
  },
  {
    full_name: "Trần Quốc Bảo",
    email: "instructor@gmail.com",
    password: "123456",
    role: "instructor",
    code: "12345678",
    status: "active",
    dob: new Date("1988-11-02"),
    gender: "male",
    phone: "0903456789",
    address: "45 Pasteur, Quận 3, TP.HCM",
    hometown: "Hà Nội",
    id_number: "012345678901",
    id_issue_date: new Date("2016-05-10"),
    id_issue_place: "CA TP Hà Nội",
    ethnicity: "Kinh",
    nationality: "Việt Nam",
    religion: "Không",
    marital_status: "married",
    department: "Kỹ thuật phần mềm",
    class_name: "",
    join_date: new Date("2015-08-15"),
    emergency_contact_name: "Trần Mỹ Linh",
    emergency_contact_phone: "0977123456",
    position: "Giảng viên",
    notes: "Chủ nhiệm bộ môn"
  },
  {
    full_name: "Ngô Thanh Tâm",
    email: "instructor2@gmail.com",
    password: "123456",
    role: "instructor",
    code: "22334455",
    status: "active",
    dob: new Date("1985-03-22"),
    gender: "female",
    phone: "0909988776",
    address: "88 Lý Tự Trọng, Quận 1, TP.HCM",
    hometown: "Khánh Hòa",
    id_number: "079185001111",
    id_issue_date: new Date("2015-07-10"),
    id_issue_place: "CA tỉnh Khánh Hòa",
    ethnicity: "Kinh",
    nationality: "Việt Nam",
    religion: "Không",
    marital_status: "married",
    department: "Khoa CNTT",
    class_name: "",
    join_date: new Date("2013-09-01"),
    emergency_contact_name: "Ngô Thanh Bình",
    emergency_contact_phone: "0912444555",
    position: "Giảng viên",
    notes: "Chuyên môn hệ cơ sở dữ liệu"
  },
  {
    full_name: "Vũ Nhật Long",
    email: "instructor3@gmail.com",
    password: "123456",
    role: "instructor",
    code: "33445566",
    status: "active",
    dob: new Date("1982-12-01"),
    gender: "male",
    phone: "0911222333",
    address: "55 Điện Biên Phủ, Quận Bình Thạnh, TP.HCM",
    hometown: "Đà Nẵng",
    id_number: "079182002222",
    id_issue_date: new Date("2014-02-14"),
    id_issue_place: "CA TP Đà Nẵng",
    ethnicity: "Kinh",
    nationality: "Việt Nam",
    religion: "Không",
    marital_status: "single",
    department: "Khoa CNTT",
    class_name: "",
    join_date: new Date("2012-08-15"),
    emergency_contact_name: "Vũ Minh Hải",
    emergency_contact_phone: "0988111222",
    position: "Giảng viên",
    notes: "Chuyên môn phát triển web"
  },
  {
    full_name: "Phạm Thị Lan",
    email: "admin@gmail.com",
    password: "123456",
    role: "admin",
    code: null,
    status: "active",
    dob: new Date("1990-02-18"),
    gender: "female",
    phone: "0933555666",
    address: "99 Trần Hưng Đạo, Quận 5, TP.HCM",
    temporary_address: "12 Nguyễn Trãi, Quận 1, TP.HCM",
    hometown: "Đà Nẵng",
    id_number: "079190002222",
    id_issue_date: new Date("2012-08-15"),
    id_issue_place: "CA TP Đà Nẵng",
    ethnicity: "Kinh",
    nationality: "Việt Nam",
    religion: "Không",
    marital_status: "married",
    department: "Phòng CNTT",
    class_name: "",
    join_date: new Date("2018-03-12"),
    emergency_contact_name: "Phạm Quốc Khánh",
    emergency_contact_phone: "0912333444",
    position: "Quản trị viên",
    notes: "Phụ trách hệ thống LMS"
  },
  {
    full_name: "Lê Thanh Huyền",
    email: "training@gmail.com",
    password: "123456",
    role: "training_manager",
    code: "87654321",
    status: "active",
    dob: new Date("1992-07-05"),
    gender: "female",
    phone: "0968999888",
    address: "6 Nguyễn Huệ, Quận 1, TP.HCM",
    temporary_address: "15 Phan Xích Long, Phú Nhuận, TP.HCM",
    hometown: "Bình Định",
    id_number: "079209009999",
    id_issue_date: new Date("2014-04-22"),
    id_issue_place: "CA tỉnh Bình Định",
    ethnicity: "Kinh",
    nationality: "Việt Nam",
    religion: "Không",
    marital_status: "single",
    department: "Phòng đào tạo",
    class_name: "",
    join_date: new Date("2017-10-01"),
    emergency_contact_name: "Lê Thanh Tùng",
    emergency_contact_phone: "0911122233",
    position: "Chuyên viên đào tạo",
    notes: "Quản lý kế hoạch đào tạo"
  }
];

async function upsertDemoUser(u) {
  const hash = await bcrypt.hash(u.password, 10);
  const existing = await User.findOne({ email: u.email });
  if (existing) {
    await User.updateOne(
      { _id: existing._id },
      {
        $set: {
          full_name: u.full_name,
          role: u.role,
          code: u.code || null,
          status: u.status,
          dob: u.dob || null,
          gender: u.gender || "other",
          address: u.address || null,
          temporary_address: u.temporary_address || null,
          hometown: u.hometown || null,
          id_number: u.id_number || null,
          id_issue_date: u.id_issue_date || null,
          id_issue_place: u.id_issue_place || null,
          ethnicity: u.ethnicity || null,
          nationality: u.nationality || null,
          religion: u.religion || null,
          marital_status: u.marital_status || null,
          department: u.department || null,
          class_name: u.class_name || null,
          phone: u.phone || null,
          join_date: u.join_date || null,
          emergency_contact_name: u.emergency_contact_name || null,
          emergency_contact_phone: u.emergency_contact_phone || null,
          position: u.position || null,
          notes: u.notes || null,
          password_hash: hash
        }
      }
    );
    return existing._id;
  }

  const id = await getNextId("users");
  await User.create({
    _id: id,
    full_name: u.full_name,
    email: u.email,
    code: u.code || null,
    password_hash: hash,
    role: u.role,
    status: u.status,
    dob: u.dob || null,
    gender: u.gender || "other",
    address: u.address || null,
    temporary_address: u.temporary_address || null,
    hometown: u.hometown || null,
    id_number: u.id_number || null,
    id_issue_date: u.id_issue_date || null,
    id_issue_place: u.id_issue_place || null,
    ethnicity: u.ethnicity || null,
    nationality: u.nationality || null,
    religion: u.religion || null,
    marital_status: u.marital_status || null,
    department: u.department || null,
    class_name: u.class_name || null,
    phone: u.phone || null,
    join_date: u.join_date || null,
    emergency_contact_name: u.emergency_contact_name || null,
    emergency_contact_phone: u.emergency_contact_phone || null,
    position: u.position || null,
    notes: u.notes || null
  });
  return id;
}

async function run() {
  await connectDb();

  const userIds = {};
  for (const u of users) {
    const id = await upsertDemoUser(u);
    userIds[u.email] = id;
  }

  const extraStudents = [];
  const extraInstructors = [];
  const studentCount = 20 * SEED_SCALE;
  const instructorCount = 5 * SEED_SCALE;

  for (let i = 1; i <= studentCount; i += 1) {
    const cohort = 19 + (i % 4);
    const studentCode = `${cohort}${String(100000 + i).padStart(6, "0")}`;
    extraStudents.push({
      full_name: makeName(i),
      email: `student${i}@gmail.com`,
      password: "123456",
      role: "student",
      code: studentCode,
      status: "studying",
      dob: new Date(2003, i % 12, (i % 27) + 1),
      gender: i % 2 === 0 ? "female" : "male",
      phone: makePhone(200 + i),
      address: `${10 + i} Nguyễn Văn Cừ, Quận ${((i % 10) + 1)}, TP.HCM`,
      hometown: "TP.HCM",
      id_number: `079${(200000 + i).toString().padStart(6, "0")}`,
      id_issue_date: new Date(2020, 8, (i % 27) + 1),
      id_issue_place: "Cục CSQLHC về TTXH",
      ethnicity: "Kinh",
      nationality: "Việt Nam",
      religion: "Không",
      marital_status: "single",
      department: pick(departments, i),
      class_name: `DHTH-${cohort}`,
      join_date: new Date(2021, 8, 1),
      emergency_contact_name: makeName(i + 100),
      emergency_contact_phone: makePhone(500 + i),
      position: "Sinh viên",
      notes: "Dữ liệu mẫu"
    });
  }

  for (let i = 1; i <= instructorCount; i += 1) {
    extraInstructors.push({
      full_name: makeName(i + 50),
      email: `instructor${i + 3}@gmail.com`,
      password: "123456",
      role: "instructor",
      code: `GV${202000 + i}`,
      status: "active",
      dob: new Date(1980 + (i % 10), i % 12, (i % 27) + 1),
      gender: i % 2 === 0 ? "female" : "male",
      phone: makePhone(800 + i),
      address: `${20 + i} Lê Lợi, Quận ${((i % 10) + 1)}, TP.HCM`,
      hometown: "TP.HCM",
      id_number: `079${(500000 + i).toString().padStart(6, "0")}`,
      id_issue_date: new Date(2015, 5, (i % 27) + 1),
      id_issue_place: "CA TP HCM",
      ethnicity: "Kinh",
      nationality: "Việt Nam",
      religion: "Không",
      marital_status: i % 2 === 0 ? "married" : "single",
      department: pick(departments, i),
      class_name: "",
      join_date: new Date(2012, 8, 1),
      emergency_contact_name: makeName(i + 150),
      emergency_contact_phone: makePhone(900 + i),
      position: "Giảng viên",
      notes: "Dữ liệu mẫu"
    });
  }

  for (const u of [...extraStudents, ...extraInstructors]) {
    const id = await upsertDemoUser(u);
    userIds[u.email] = id;
  }

  let web = await Course.findOne({ code: "WEB101" });
  if (!web) {
    const id = await getNextId("courses");
    web = await Course.create({
      _id: id,
      code: "WEB101",
      title: "Lập trình Web",
      description: "HTML/CSS/JS và React cơ bản.",
      instructor_id: userIds["instructor3@gmail.com"] || null
    });
  }

  let db = await Course.findOne({ code: "DB203" });
  if (!db) {
    const id = await getNextId("courses");
    db = await Course.create({
      _id: id,
      code: "DB203",
      title: "Cơ sở dữ liệu",
      description: "Thiết kế và quản trị CSDL quan hệ.",
      instructor_id: userIds["instructor2@gmail.com"] || null
    });
  }

  let isCourse = await Course.findOne({ code: "IS220" });
  if (!isCourse) {
    const id = await getNextId("courses");
    isCourse = await Course.create({
      _id: id,
      code: "IS220",
      title: "Hệ thống thông tin",
      description: "Tổng quan hệ thống thông tin quản lý.",
      instructor_id: userIds["instructor@gmail.com"] || null
    });
  }

  const extraCourseSeeds = [
    { code: "WEB102", title: "Lập trình Web nâng cao", description: "React nâng cao, API, tối ưu UI." },
    { code: "SE101", title: "Kỹ nghệ phần mềm", description: "Quy trình phát triển phần mềm." },
    { code: "AI101", title: "Nhập môn AI", description: "Tổng quan trí tuệ nhân tạo." },
    { code: "ML201", title: "Machine Learning", description: "Thuật toán học máy cơ bản." },
    { code: "UX101", title: "Thiết kế UX/UI", description: "Thiết kế trải nghiệm người dùng." },
    { code: "NET101", title: "Mạng máy tính", description: "Mô hình OSI, TCP/IP." },
    { code: "OS201", title: "Hệ điều hành", description: "Tiến trình, bộ nhớ, đồng bộ." },
    { code: "DB204", title: "CSDL nâng cao", description: "Tối ưu truy vấn và index." },
    { code: "IS221", title: "Phân tích hệ thống", description: "Phân tích yêu cầu và mô hình hóa." },
    { code: "SEC101", title: "An toàn thông tin", description: "Cơ bản về bảo mật." }
  ];

  const instructors = await User.find({ role: "instructor" }).lean();
  for (let i = 0; i < extraCourseSeeds.length; i += 1) {
    const seed = extraCourseSeeds[i];
    const exists = await Course.findOne({ code: seed.code });
    if (!exists) {
      const id = await getNextId("courses");
      const instructor = instructors[i % instructors.length];
      await Course.create({
        _id: id,
        code: seed.code,
        title: seed.title,
        description: seed.description,
        instructor_id: instructor?._id || null
      });
    }
  }

  const student = await User.findOne({ role: "student" });
  if (student && web) {
    const existingEnroll = await Enrollment.findOne({
      student_id: student._id,
      course_id: web._id
    });
    if (!existingEnroll) {
      const id = await getNextId("enrollments");
      await Enrollment.create({
        _id: id,
        student_id: student._id,
        course_id: web._id,
        progress: 72
      });
    }
  }

  const allCourses = await Course.find({}).lean();
  const allStudents = await User.find({ role: "student" }).lean();

  for (const course of allCourses) {
    const assignmentCount = await Assignment.countDocuments({ course_id: course._id });
    if (assignmentCount < 2) {
      const titles = [
        `${course.code} - Bài tập 1`,
        `${course.code} - Bài tập 2`
      ];
      for (let i = assignmentCount; i < 2; i += 1) {
        const id = await getNextId("assignments");
        await Assignment.create({
          _id: id,
          course_id: course._id,
          title: titles[i],
          due_date: new Date(2026, 3, 10 + i),
          max_score: 10
        });
      }
    }

    const lessonCount = await Lesson.countDocuments({ course_id: course._id });
    if (lessonCount < 3) {
      const lessonSeeds = [
        { title: `${course.code} - Tổng quan`, type: "lecture", content_url: "https://example.com/intro" },
        { title: `${course.code} - Tài liệu`, type: "document", content_url: "https://example.com/doc.pdf" },
        { title: `${course.code} - Video`, type: "video", content_url: "https://example.com/video" }
      ];
      for (let i = lessonCount; i < 3; i += 1) {
        const id = await getNextId("lessons");
        await Lesson.create({
          _id: id,
          course_id: course._id,
          title: lessonSeeds[i].title,
          type: lessonSeeds[i].type,
          content_url: lessonSeeds[i].content_url
        });
      }
    }

    const examCount = await Exam.countDocuments({ course_id: course._id });
    if (examCount < 1) {
      const id = await getNextId("exams");
      const exam = await Exam.create({
        _id: id,
        course_id: course._id,
        title: `${course.code} - Kiểm tra 1`,
        exam_date: new Date("2026-04-20T08:00:00Z"),
        duration_min: 30,
        max_score: 10
      });
      const questions = [
        { text: "Câu hỏi 1?", options: ["A", "B", "C", "D"], correct_index: 0, points: 3 },
        { text: "Câu hỏi 2?", options: ["A", "B", "C", "D"], correct_index: 1, points: 3 },
        { text: "Câu hỏi 3?", options: ["A", "B", "C", "D"], correct_index: 2, points: 4 }
      ];
      for (const q of questions) {
        const qid = await getNextId("exam_questions");
        await ExamQuestion.create({
          _id: qid,
          exam_id: exam._id,
          text: q.text,
          options: q.options,
          correct_index: q.correct_index,
          points: q.points
        });
      }
    }
  }

  const courseList = await Course.find({}).lean();
  const studentList = await User.find({ role: "student" }).lean();

  for (const s of studentList) {
    const picks = [];
    for (let i = 0; i < 3; i += 1) {
      picks.push(courseList[(s._id + i) % courseList.length]);
    }
    for (const c of picks) {
      const exists = await Enrollment.findOne({ student_id: s._id, course_id: c._id });
      if (!exists) {
        const id = await getNextId("enrollments");
        await Enrollment.create({
          _id: id,
          student_id: s._id,
          course_id: c._id,
          progress: randInt(10, 95)
        });
      }
    }
  }

  for (const course of courseList) {
    const classCount = await Class.countDocuments({ course_id: course._id });
    if (classCount < 2) {
      for (let i = classCount; i < 2; i += 1) {
        const id = await getNextId("classes");
        const shift = shifts[i % shifts.length];
        await Class.create({
          _id: id,
          course_id: course._id,
          name: `${course.code} - Lớp ${i + 1}`,
          semester: "HK2",
          year: 2026,
          instructor_id: course.instructor_id || instructors[i % instructors.length]?._id || null,
          day_of_week: (i % 6) + 2,
          start_time: shift.start,
          end_time: shift.end,
          room: pick(rooms, i),
          campus: pick(campuses, i)
        });
      }
    }
  }

  const assignments = await Assignment.find({}).lean();
  for (const a of assignments) {
    const enrolled = await Enrollment.find({ course_id: a.course_id }).limit(3).lean();
    for (const e of enrolled) {
      const exists = await Submission.findOne({ assignment_id: a._id, student_id: e.student_id });
      if (!exists) {
        const id = await getNextId("submissions");
        const scored = Math.random() > 0.5;
        await Submission.create({
          _id: id,
          assignment_id: a._id,
          student_id: e.student_id,
          content_url: "https://example.com/bai-nop.pdf",
          status: scored ? "graded" : "submitted",
          score: scored ? randInt(5, 10) : null,
          feedback: scored ? "Bài làm tốt." : null
        });
      }
    }
  }

  const lessons = await Lesson.find({}).lean();
  for (const e of await Enrollment.find({}).limit(100).lean()) {
    const courseLessons = lessons.filter((l) => l.course_id === e.course_id).slice(0, 2);
    for (const l of courseLessons) {
      const exists = await LessonProgress.findOne({ lesson_id: l._id, student_id: e.student_id });
      if (!exists) {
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
  }

  const exams = await Exam.find({}).lean();
  for (const ex of exams) {
    const questions = await ExamQuestion.find({ exam_id: ex._id }).lean();
    const enrolled = await Enrollment.find({ course_id: ex.course_id }).limit(2).lean();
    for (const e of enrolled) {
      const exists = await ExamAttempt.findOne({ exam_id: ex._id, student_id: e.student_id });
      if (!exists && questions.length) {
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
  }

  for (const course of courseList) {
    const discussionCount = await Discussion.countDocuments({ course_id: course._id });
    if (discussionCount < 2) {
      for (let i = discussionCount; i < 2; i += 1) {
        const id = await getNextId("discussions");
        const author = studentList[i % studentList.length];
        const discussion = await Discussion.create({
          _id: id,
          course_id: course._id,
          author_id: author._id,
          content: `Thảo luận ${course.code} #${i + 1}`
        });
        const replyId = await getNextId("discussion_replies");
        await DiscussionReply.create({
          _id: replyId,
          discussion_id: discussion._id,
          author_id: course.instructor_id || instructors[i % instructors.length]?._id,
          content: "Cảm ơn em đã đặt câu hỏi."
        });
      }
    }
  }

  if (web) {
    const existingAssignment = await Assignment.findOne({ course_id: web._id });
    if (!existingAssignment) {
      const id = await getNextId("assignments");
      await Assignment.create({
        _id: id,
        course_id: web._id,
        title: "Bài tập tuần 1",
        due_date: new Date("2026-03-18"),
        max_score: 10
      });
    }
  }

  if (db) {
    const existingAssignment = await Assignment.findOne({ course_id: db._id });
    if (!existingAssignment) {
      const id = await getNextId("assignments");
      await Assignment.create({
        _id: id,
        course_id: db._id,
        title: "Bài tập CSDL",
        due_date: new Date("2026-03-20"),
        max_score: 10
      });
    }
  }

  if (isCourse) {
    const existingAssignment = await Assignment.findOne({ course_id: isCourse._id });
    if (!existingAssignment) {
      const id = await getNextId("assignments");
      await Assignment.create({
        _id: id,
        course_id: isCourse._id,
        title: "Bài tập hệ thống thông tin",
        due_date: new Date("2026-03-22"),
        max_score: 10
      });
    }
  }

  if (web) {
    const existingLesson = await Lesson.findOne({ course_id: web._id });
    if (!existingLesson) {
      const lessonSeeds = [
        { title: "Giới thiệu khóa học", type: "video", content_url: "https://example.com/video-intro" },
        { title: "HTML/CSS cơ bản", type: "document", content_url: "https://example.com/html-css.pdf" },
        { title: "JavaScript căn bản", type: "lecture", content_url: "https://example.com/js-basic" }
      ];
      for (const l of lessonSeeds) {
        const id = await getNextId("lessons");
        await Lesson.create({
          _id: id,
          course_id: web._id,
          title: l.title,
          type: l.type,
          content_url: l.content_url
        });
      }
    }
  }

  if (db) {
    const existingLesson = await Lesson.findOne({ course_id: db._id });
    if (!existingLesson) {
      const lessonSeeds = [
        { title: "Giới thiệu CSDL", type: "lecture", content_url: "https://example.com/db-intro" },
        { title: "ERD cơ bản", type: "document", content_url: "https://example.com/erd.pdf" }
      ];
      for (const l of lessonSeeds) {
        const id = await getNextId("lessons");
        await Lesson.create({
          _id: id,
          course_id: db._id,
          title: l.title,
          type: l.type,
          content_url: l.content_url
        });
      }
    }
  }

  if (isCourse) {
    const existingLesson = await Lesson.findOne({ course_id: isCourse._id });
    if (!existingLesson) {
      const lessonSeeds = [
        { title: "Tổng quan hệ thống", type: "lecture", content_url: "https://example.com/is-overview" },
        { title: "Mô hình hóa quy trình", type: "video", content_url: "https://example.com/is-video" }
      ];
      for (const l of lessonSeeds) {
        const id = await getNextId("lessons");
        await Lesson.create({
          _id: id,
          course_id: isCourse._id,
          title: l.title,
          type: l.type,
          content_url: l.content_url
        });
      }
    }
  }

  if (web) {
    const existingExam = await Exam.findOne({ course_id: web._id });
    if (!existingExam) {
      const id = await getNextId("exams");
      const exam = await Exam.create({
        _id: id,
        course_id: web._id,
        title: "Kiểm tra giữa kỳ",
        exam_date: new Date("2026-04-10T08:00:00Z"),
        duration_min: 30,
        max_score: 10
      });

      const questions = [
        {
          text: "HTML là viết tắt của?",
          options: ["HyperText Markup Language", "HighText Modern Language", "Hyperlink Mark Language", "Home Tool Markup Language"],
          correct_index: 0,
          points: 2
        },
        {
          text: "Thẻ nào tạo tiêu đề cấp 1?",
          options: ["<h1>", "<head>", "<title>", "<h6>"],
          correct_index: 0,
          points: 2
        },
        {
          text: "CSS dùng để làm gì?",
          options: ["Định dạng giao diện", "Xử lý dữ liệu", "Tạo cơ sở dữ liệu", "Viết backend"],
          correct_index: 0,
          points: 2
        }
      ];

      for (const q of questions) {
        const qid = await getNextId("exam_questions");
        await ExamQuestion.create({
          _id: qid,
          exam_id: exam._id,
          text: q.text,
          options: q.options,
          correct_index: q.correct_index,
          points: q.points
        });
      }
    }
  }

  if (db) {
    const existingExam = await Exam.findOne({ course_id: db._id });
    if (!existingExam) {
      const id = await getNextId("exams");
      const exam = await Exam.create({
        _id: id,
        course_id: db._id,
        title: "Kiểm tra CSDL",
        exam_date: new Date("2026-04-12T08:00:00Z"),
        duration_min: 30,
        max_score: 10
      });
      const questions = [
        {
          text: "Khóa chính dùng để làm gì?",
          options: ["Định danh bản ghi", "Lưu ảnh", "Tăng tốc mạng", "Mã hóa"],
          correct_index: 0,
          points: 2
        }
      ];
      for (const q of questions) {
        const qid = await getNextId("exam_questions");
        await ExamQuestion.create({
          _id: qid,
          exam_id: exam._id,
          text: q.text,
          options: q.options,
          correct_index: q.correct_index,
          points: q.points
        });
      }
    }
  }

  if (isCourse) {
    const existingExam = await Exam.findOne({ course_id: isCourse._id });
    if (!existingExam) {
      const id = await getNextId("exams");
      const exam = await Exam.create({
        _id: id,
        course_id: isCourse._id,
        title: "Kiểm tra hệ thống thông tin",
        exam_date: new Date("2026-04-14T08:00:00Z"),
        duration_min: 30,
        max_score: 10
      });
      const questions = [
        {
          text: "Hệ thống thông tin gồm các thành phần?",
          options: ["Con người, quy trình, công nghệ", "Chỉ phần mềm", "Chỉ phần cứng", "Chỉ dữ liệu"],
          correct_index: 0,
          points: 2
        }
      ];
      for (const q of questions) {
        const qid = await getNextId("exam_questions");
        await ExamQuestion.create({
          _id: qid,
          exam_id: exam._id,
          text: q.text,
          options: q.options,
          correct_index: q.correct_index,
          points: q.points
        });
      }
    }
  }

  if (web) {
    const existingDiscussion = await Discussion.findOne({ course_id: web._id });
    if (!existingDiscussion) {
      const id = await getNextId("discussions");
      const discussion = await Discussion.create({
        _id: id,
        course_id: web._id,
        author_id: userIds["student@gmail.com"] || (await User.findOne({ role: "student" }))._id,
        content: "Thầy ơi cho em hỏi phần HTML semantic có bắt buộc không ạ?"
      });
      const replyId = await getNextId("discussion_replies");
      await DiscussionReply.create({
        _id: replyId,
        discussion_id: discussion._id,
        author_id: userIds["instructor@gmail.com"] || (await User.findOne({ role: "instructor" }))._id,
        content: "Có em nhé, phần này sẽ giúp chuẩn hóa cấu trúc trang."
      });
    }
  }

  if (db) {
    const existingDiscussion = await Discussion.findOne({ course_id: db._id });
    if (!existingDiscussion) {
      const id = await getNextId("discussions");
      await Discussion.create({
        _id: id,
        course_id: db._id,
        author_id: userIds["student@gmail.com"] || (await User.findOne({ role: "student" }))._id,
        content: "Em chưa hiểu chuẩn hóa CSDL 2NF."
      });
    }
  }

  if (web) {
    const existingSubmission = await Submission.findOne({ assignment_id: (await Assignment.findOne({ course_id: web._id }))?._id });
    if (!existingSubmission) {
      const assignment = await Assignment.findOne({ course_id: web._id });
      const student = await User.findOne({ role: "student" });
      if (assignment && student) {
        const id = await getNextId("submissions");
        await Submission.create({
          _id: id,
          assignment_id: assignment._id,
          student_id: student._id,
          content_url: "https://example.com/bai-nop.pdf",
          status: "submitted"
        });
      }
    }
  }

  const notificationCount = await Notification.countDocuments();
  if (notificationCount === 0) {
    const notiSeeds = [
      { title: "Chào mừng đến LMS", body: "Bắt đầu học tập với khóa WEB101", target_role: "student" },
      { title: "Nhắc nhở chấm bài", body: "Có bài nộp mới cần chấm", target_role: "instructor" },
      { title: "Báo cáo hệ thống", body: "Hệ thống hoạt động ổn định", target_role: "admin" }
    ];
    for (const n of notiSeeds) {
      const id = await getNextId("notifications");
      await Notification.create({
        _id: id,
        title: n.title,
        body: n.body,
        target_role: n.target_role
      });
    }
  }

  const roleNotiTargets = ["student", "instructor", "admin", "training_manager"];
  for (const role of roleNotiTargets) {
    const count = await Notification.countDocuments({ target_role: role });
    if (count < 5) {
      for (let i = count; i < 5; i += 1) {
        const id = await getNextId("notifications");
        await Notification.create({
          _id: id,
          title: `Thông báo ${role.toUpperCase()} #${i + 1}`,
          body: "Dữ liệu mẫu để kiểm thử hệ thống.",
          target_role: role
        });
      }
    }
  }

  const errorCount = await ErrorCatalog.countDocuments();
  if (errorCount === 0) {
    const errors = [
      { code: "AUTH001", title: "Sai mật khẩu", category: "auth", severity: "medium" },
      { code: "DB001", title: "Lỗi kết nối CSDL", category: "database", severity: "high" },
      { code: "SYS001", title: "Lỗi hệ thống", category: "system", severity: "critical" }
    ];
    for (const e of errors) {
      const id = await getNextId("error_catalog");
      await ErrorCatalog.create({ _id: id, ...e, status: "active" });
    }
  }

  const security = await SecuritySettings.findOne({ _id: "default" });
  if (!security) {
    await SecuritySettings.create({ _id: "default" });
  }

  const teachingCount = await TeachingRegistration.countDocuments();
  if (teachingCount === 0 && web) {
    const id = await getNextId("teaching_registrations");
    await TeachingRegistration.create({
      _id: id,
      instructor_id: userIds["instructor@gmail.com"] || (await User.findOne({ role: "instructor" }))._id,
      course_id: web._id,
      semester: "HK2",
      year: 2026,
      day_of_week: 2,
      shift: "Sáng",
      start_time: "08:00",
      end_time: "10:30",
      note: "Đăng ký lịch dạy",
      status: "pending",
      campus: "Cơ sở 1",
      room: "A101",
      class_name: "WEB101 - Lớp 1"
    });
  }

  for (let i = 0; i < Math.min(5, instructors.length); i += 1) {
    const instructor = instructors[i];
    const course = courseList[(i + 2) % courseList.length];
    const exists = await TeachingRegistration.findOne({ instructor_id: instructor._id, course_id: course._id });
    if (!exists) {
      const id = await getNextId("teaching_registrations");
      const shift = shifts[i % shifts.length];
      await TeachingRegistration.create({
        _id: id,
        instructor_id: instructor._id,
        course_id: course._id,
        semester: "HK2",
        year: 2026,
        day_of_week: (i % 6) + 2,
        shift: shift.label,
        start_time: shift.start,
        end_time: shift.end,
        note: "Đăng ký lịch dạy mẫu",
        status: i % 3 === 0 ? "approved" : "pending",
        campus: pick(campuses, i),
        room: pick(rooms, i),
        class_name: `${course.code} - Lớp ${i + 1}`
      });
    }
  }

  const curriculumSeeds = [
    { code: "KTPM2024", title: "Khung chương trình KTPM 2024", year: 2024, total_credits: 130, status: "active" },
    { code: "CNTT2025", title: "Khung chương trình CNTT 2025", year: 2025, total_credits: 135, status: "active" }
  ];
  for (const cur of curriculumSeeds) {
    const exists = await Curriculum.findOne({ code: cur.code });
    if (!exists) {
      const id = await getNextId("curriculums");
      await Curriculum.create({ _id: id, ...cur });
    }
  }

  const curriculums = await Curriculum.find({}).lean();
  for (const cur of curriculums) {
    const items = courseList.slice(0, 6);
    for (let i = 0; i < items.length; i += 1) {
      const course = items[i];
      const exists = await CurriculumCourse.findOne({ curriculum_id: cur._id, course_id: course._id });
      if (!exists) {
        const id = await getNextId("curriculum_courses");
        await CurriculumCourse.create({
          _id: id,
          curriculum_id: cur._id,
          course_id: course._id,
          type: i < 4 ? "required" : "elective",
          semester: `HK${(i % 3) + 1}`,
          credits: 3
        });
      }
    }
  }

  const classesToSeed = [
    {
      course: web,
      name: "WEB101 - Lớp 1",
      semester: "HK2",
      year: 2026,
      instructor_id: userIds["instructor3@gmail.com"] || null,
      start_time: "08:00",
      end_time: "10:30",
      room: "A101",
      campus: "Cơ sở 1"
    },
    {
      course: web,
      name: "WEB101 - Lớp 2",
      semester: "HK2",
      year: 2026,
      instructor_id: userIds["instructor3@gmail.com"] || null,
      start_time: "13:30",
      end_time: "16:00",
      room: "A203",
      campus: "Cơ sở 2"
    },
    {
      course: db,
      name: "DB203 - Lớp 1",
      semester: "HK2",
      year: 2026,
      instructor_id: userIds["instructor2@gmail.com"] || null,
      start_time: "09:00",
      end_time: "11:30",
      room: "B105",
      campus: "Cơ sở 1"
    },
    {
      course: db,
      name: "DB203 - Lớp 2",
      semester: "HK2",
      year: 2026,
      instructor_id: userIds["instructor2@gmail.com"] || null,
      start_time: "18:00",
      end_time: "20:30",
      room: "B202",
      campus: "Cơ sở 2"
    },
    {
      course: isCourse,
      name: "IS220 - Lớp 1",
      semester: "HK2",
      year: 2026,
      instructor_id: userIds["instructor@gmail.com"] || null,
      start_time: "07:30",
      end_time: "10:00",
      room: "C301",
      campus: "Cơ sở 1"
    },
    {
      course: isCourse,
      name: "IS220 - Lớp 2",
      semester: "HK2",
      year: 2026,
      instructor_id: userIds["instructor@gmail.com"] || null,
      start_time: "14:00",
      end_time: "16:30",
      room: "C402",
      campus: "Cơ sở 2"
    }
  ];

  for (const item of classesToSeed) {
    if (!item.course) continue;
    const exists = await Class.findOne({ course_id: item.course._id, name: item.name });
    if (!exists) {
      const id = await getNextId("classes");
      await Class.create({
        _id: id,
        course_id: item.course._id,
        name: item.name,
        semester: item.semester,
        year: item.year,
        instructor_id: item.instructor_id || null,
        start_time: item.start_time,
        end_time: item.end_time,
        room: item.room,
        campus: item.campus
      });
    }
  }

  console.log("Seed OK");
  process.exit(0);
}

run().catch((err) => {
  console.error(err);
  process.exit(1);
});
