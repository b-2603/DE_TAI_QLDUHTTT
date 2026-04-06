import express from "express";
import bcrypt from "bcryptjs";
import User from "../models/User.js";
import { requireAuth, requireRole } from "../middleware/auth.js";
import { getNextId } from "../utils/ids.js";

const router = express.Router();

function requireCodeForRole(role) {
  return ["student", "instructor", "training_manager"].includes(role);
}

function isValidCode(code) {
  return /^\d{8}$/.test(String(code || ""));
}

function allowedStatuses(role) {
  if (role === "student") {
    return ["studying", "inactive", "graduated"];
  }
  if (role === "instructor" || role === "training_manager") {
    return ["active", "transferred", "retired"];
  }
  return ["active", "retired"]; // admin
}

function isValidStatusForRole(role, status) {
  return allowedStatuses(role).includes(status);
}

router.get("/", requireAuth, requireRole(["admin"]), async (req, res) => {
  const users = await User.find({})
    .sort({ _id: 1 })
    .lean();

  const data = users.map((u) => ({
    id: u._id,
    full_name: u.full_name,
    code: u.code || null,
    email: u.email,
    role: u.role,
    status: u.status || "studying",
    dob: u.dob,
    gender: u.gender,
    address: u.address,
    temporary_address: u.temporary_address,
    hometown: u.hometown,
    id_number: u.id_number,
    id_issue_date: u.id_issue_date,
    id_issue_place: u.id_issue_place,
    ethnicity: u.ethnicity,
    nationality: u.nationality,
    religion: u.religion,
    marital_status: u.marital_status,
    department: u.department,
    class_name: u.class_name,
    phone: u.phone,
    join_date: u.join_date,
    emergency_contact_name: u.emergency_contact_name,
    emergency_contact_phone: u.emergency_contact_phone,
    position: u.position,
    notes: u.notes
  }));

  res.json({ data });
});

router.get("/instructors", requireAuth, requireRole(["admin", "training_manager"]), async (req, res) => {
  const users = await User.find({ role: "instructor" })
    .sort({ full_name: 1 })
    .lean();

  const data = users.map((u) => ({
    id: u._id,
    full_name: u.full_name,
    code: u.code || null,
    email: u.email
  }));

  res.json({ data });
});

router.get("/students", requireAuth, requireRole(["admin", "training_manager"]), async (req, res) => {
  const users = await User.find({ role: "student" })
    .sort({ full_name: 1 })
    .lean();

  const data = users.map((u) => ({
    id: u._id,
    full_name: u.full_name,
    code: u.code || null,
    email: u.email
  }));

  res.json({ data });
});

router.get("/:id", requireAuth, requireRole(["admin"]), async (req, res) => {
  const user = await User.findOne({ _id: Number(req.params.id) });
  if (!user) {
    return res.status(404).json({ message: "Người dùng không tồn tại" });
  }
  res.json({
    id: user._id,
    full_name: user.full_name,
    code: user.code,
    email: user.email,
    role: user.role,
    status: user.status,
    dob: user.dob,
    gender: user.gender,
    address: user.address,
    temporary_address: user.temporary_address,
    hometown: user.hometown,
    id_number: user.id_number,
    id_issue_date: user.id_issue_date,
    id_issue_place: user.id_issue_place,
    ethnicity: user.ethnicity,
    nationality: user.nationality,
    religion: user.religion,
    marital_status: user.marital_status,
    department: user.department,
    class_name: user.class_name,
    phone: user.phone,
    join_date: user.join_date,
    emergency_contact_name: user.emergency_contact_name,
    emergency_contact_phone: user.emergency_contact_phone,
    position: user.position,
    notes: user.notes
  });
});

router.post("/", requireAuth, requireRole(["admin"]), async (req, res) => {
  const {
    full_name,
    email,
    role,
    password,
    code,
    status,
    dob,
    gender,
    address,
    temporary_address,
    hometown,
    id_number,
    id_issue_date,
    id_issue_place,
    ethnicity,
    nationality,
    religion,
    marital_status,
    department,
    class_name,
    phone,
    join_date,
    emergency_contact_name,
    emergency_contact_phone,
    position,
    notes
  } = req.body || {};

  if (!full_name || !email || !role || !password) {
    return res.status(400).json({ message: "Thiếu thông tin" });
  }
  if (requireCodeForRole(role) && !code) {
    return res.status(400).json({ message: "Vui lòng nhập mã tài khoản" });
  }
  if (code && !isValidCode(code)) {
    return res.status(400).json({ message: "Mã phải gồm 8 chữ số" });
  }
  if (status && !isValidStatusForRole(role, status)) {
    return res.status(400).json({ message: "Trạng thái không hợp lệ" });
  }
  if (!String(email).toLowerCase().endsWith("@gmail.com")) {
    return res.status(400).json({ message: "Email phải có đuôi @gmail.com" });
  }

  const existing = await User.findOne({ email: String(email).toLowerCase() });
  if (existing) {
    return res.status(400).json({ message: "Email đã tồn tại" });
  }

  const id = await getNextId("users");
  const hash = await bcrypt.hash(password, 10);
  const defaultStatus = allowedStatuses(role)[0];
  await User.create({
    _id: id,
    full_name,
    code: code || null,
    email: String(email).toLowerCase(),
    password_hash: hash,
    role,
    status: status || defaultStatus,
    dob,
    gender,
    address,
    temporary_address,
    hometown,
    id_number,
    id_issue_date,
    id_issue_place,
    ethnicity,
    nationality,
    religion,
    marital_status,
    department,
    class_name,
    phone,
    join_date,
    emergency_contact_name,
    emergency_contact_phone,
    position,
    notes
  });

  res.status(201).json({ id });
});

router.put("/:id", requireAuth, requireRole(["admin"]), async (req, res) => {
  const {
    full_name,
    email,
    role,
    password,
    status,
    code,
    dob,
    gender,
    address,
    temporary_address,
    hometown,
    id_number,
    id_issue_date,
    id_issue_place,
    ethnicity,
    nationality,
    religion,
    marital_status,
    department,
    class_name,
    phone,
    join_date,
    emergency_contact_name,
    emergency_contact_phone,
    position,
    notes
  } = req.body || {};
  const update = {};

  const existingUser = await User.findOne({ _id: Number(req.params.id) });
  if (!existingUser) {
    return res.status(404).json({ message: "Tài khoản không tồn tại" });
  }

  if (code !== undefined && code !== existingUser.code) {
    return res.status(400).json({ message: "Mã số đã cố định và không thể thay đổi" });
  }

  if (full_name !== undefined) update.full_name = full_name;
  if (email !== undefined) {
    if (!String(email).toLowerCase().endsWith("@gmail.com")) {
      return res.status(400).json({ message: "Email phải có đuôi @gmail.com" });
    }
    update.email = String(email).toLowerCase();
  }
  if (role !== undefined) update.role = role;
  if (status !== undefined) update.status = status;
  if (password) {
    update.password_hash = await bcrypt.hash(password, 10);
  }
  if (dob !== undefined) update.dob = dob;
  if (gender !== undefined) update.gender = gender;
  if (address !== undefined) update.address = address;
  if (temporary_address !== undefined) update.temporary_address = temporary_address;
  if (hometown !== undefined) update.hometown = hometown;
  if (id_number !== undefined) update.id_number = id_number;
  if (id_issue_date !== undefined) update.id_issue_date = id_issue_date;
  if (id_issue_place !== undefined) update.id_issue_place = id_issue_place;
  if (ethnicity !== undefined) update.ethnicity = ethnicity;
  if (nationality !== undefined) update.nationality = nationality;
  if (religion !== undefined) update.religion = religion;
  if (marital_status !== undefined) update.marital_status = marital_status;
  if (department !== undefined) update.department = department;
  if (class_name !== undefined) update.class_name = class_name;
  if (phone !== undefined) update.phone = phone;
  if (join_date !== undefined) update.join_date = join_date;
  if (emergency_contact_name !== undefined) update.emergency_contact_name = emergency_contact_name;
  if (emergency_contact_phone !== undefined) update.emergency_contact_phone = emergency_contact_phone;
  if (position !== undefined) update.position = position;
  if (notes !== undefined) update.notes = notes;

  if (role !== undefined) {
    const roleToCheck = role;
    if (requireCodeForRole(roleToCheck) && !existingUser.code) {
      return res.status(400).json({ message: "Tài khoản thiếu mã số" });
    }
  }

  const roleForStatus = role !== undefined ? role : existingUser.role;
  if (roleForStatus) {
    if (status !== undefined) {
      if (!isValidStatusForRole(roleForStatus, status)) {
        update.status = allowedStatuses(roleForStatus)[0];
      }
    } else if (role !== undefined) {
      update.status = allowedStatuses(roleForStatus)[0];
    }
  }

  await User.updateOne({ _id: Number(req.params.id) }, { $set: update });
  res.json({ message: "Cập nhật thành công" });
});

router.delete("/:id", requireAuth, requireRole(["admin"]), async (req, res) => {
  const user = await User.findOne({ _id: Number(req.params.id) });
  const role = user?.role || "student";
  const nextStatus = role === "student" ? "inactive" : "retired";
  await User.updateOne({ _id: Number(req.params.id) }, { $set: { status: nextStatus } });
  res.json({ message: "Đã chuyển trạng thái" });
});

export default router;
