import express from "express";
import Notification from "../models/Notification.js";
import User from "../models/User.js";
import { requireAuth, requireRole } from "../middleware/auth.js";
import { getNextId } from "../utils/ids.js";

const router = express.Router();

router.get("/", requireAuth, async (req, res) => {
  const scope = req.query.scope;
  let rows = [];
  if (scope === "all" && req.user.role === "admin") {
    rows = await Notification.find({})
      .sort({ created_at: -1 })
      .lean();
  } else {
    rows = await Notification.find({
      $or: [
        { user_id: req.user.id },
        { target_role: req.user.role },
        { user_id: null, target_role: null }
      ]
    })
      .sort({ created_at: -1 })
      .lean();
  }

  const userIds = Array.from(new Set(rows.map((r) => r.user_id).filter(Boolean)));
  const users = userIds.length ? await User.find({ _id: { $in: userIds } }).lean() : [];
  const userMap = new Map(users.map((u) => [u._id, u.full_name]));

  const data = rows.map((row) => ({
    id: row._id,
    title: row.title,
    body: row.body,
    created_at: row.created_at,
    target_role: row.target_role,
    user_id: row.user_id,
    user_name: row.user_id ? userMap.get(row.user_id) || null : null
  }));

  res.json({ data });
});

router.post("/", requireAuth, requireRole(["admin"]), async (req, res) => {
  const { title, body, target_role, user_id } = req.body || {};
  if (!title) return res.status(400).json({ message: "Thiếu tiêu đề" });

  const id = await getNextId("notifications");
  await Notification.create({
    _id: id,
    title,
    body: body || null,
    target_role: target_role || null,
    user_id: user_id || null
  });
  res.status(201).json({ message: "Đã gửi" });
});

router.delete("/:id", requireAuth, requireRole(["admin"]), async (req, res) => {
  await Notification.deleteOne({ _id: Number(req.params.id) });
  res.json({ message: "Đã xóa" });
});

export default router;
