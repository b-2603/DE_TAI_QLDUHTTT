import express from "express";
import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";
import User from "../models/User.js";

const router = express.Router();

router.post("/login", async (req, res) => {
  const { email, password } = req.body || {};
  if (!email || !password) {
    return res.status(400).json({ message: "Vui lòng nhập email và mật khẩu" });
  }
  if (!String(email).toLowerCase().endsWith("@gmail.com")) {
    return res.status(400).json({ message: "Email phải có đuôi @gmail.com" });
  }

  if (process.env.DEMO_MODE === "true") {
    const demoUsers = {
      "student@gmail.com": { id: 1, role: "student", name: "Nguyễn Minh Anh" },
      "instructor@gmail.com": { id: 2, role: "instructor", name: "Trần Quốc Bảo" },
      "admin@gmail.com": { id: 3, role: "admin", name: "Phạm Thị Lan" }
    };
    const demoUser = demoUsers[email];
    if (!demoUser || password !== "123456") {
      return res.status(401).json({ message: "Sai tài khoản hoặc mật khẩu" });
    }
    const token = jwt.sign(
      { id: demoUser.id, role: demoUser.role, name: demoUser.name, email },
      process.env.JWT_SECRET || "dev_secret",
      { expiresIn: "7d" }
    );
    return res.json({
      token,
      user: {
        id: demoUser.id,
        role: demoUser.role,
        name: demoUser.name,
        email
      }
    });
  }

  const user = await User.findOne({ email: email.toLowerCase(), is_active: true });
  if (!user) return res.status(401).json({ message: "Tài khoản không tồn tại" });

  const ok = await bcrypt.compare(password, user.password_hash);
  if (!ok) return res.status(401).json({ message: "Sai mật khẩu" });

  const token = jwt.sign(
    { id: user._id, role: user.role, name: user.full_name, email: user.email },
    process.env.JWT_SECRET || "dev_secret",
    { expiresIn: "7d" }
  );

  return res.json({
    token,
    user: {
      id: user._id,
      role: user.role,
      name: user.full_name,
      email: user.email
    }
  });
});

export default router;
