import express from "express";
import Discussion from "../models/Discussion.js";
import DiscussionReply from "../models/DiscussionReply.js";
import User from "../models/User.js";
import { requireAuth } from "../middleware/auth.js";
import { getNextId } from "../utils/ids.js";

const router = express.Router();

router.get("/", requireAuth, async (req, res) => {
  const { course_id } = req.query;
  const match = course_id ? { course_id: Number(course_id) } : {};

  const rows = await Discussion.aggregate([
    { $match: match },
    {
      $lookup: {
        from: "users",
        localField: "author_id",
        foreignField: "_id",
        as: "author"
      }
    },
    { $unwind: { path: "$author", preserveNullAndEmptyArrays: true } },
    { $sort: { created_at: -1 } },
    {
      $project: {
        id: "$_id",
        _id: 0,
        course_id: 1,
        content: 1,
        created_at: 1,
        author: "$author.full_name",
        author_id: "$author._id"
      }
    }
  ]);

  res.json({ data: rows });
});

router.post("/", requireAuth, async (req, res) => {
  const { course_id, content } = req.body || {};
  if (!course_id || !content) return res.status(400).json({ message: "Thiếu nội dung" });

  const id = await getNextId("discussions");
  await Discussion.create({
    _id: id,
    course_id: Number(course_id),
    author_id: req.user.id,
    content
  });
  res.status(201).json({ message: "Đã đăng" });
});

router.put("/:id", requireAuth, async (req, res) => {
  const id = Number(req.params.id);
  const { content } = req.body || {};
  if (!content) return res.status(400).json({ message: "Thiếu nội dung" });

  const discussion = await Discussion.findOne({ _id: id });
  if (!discussion) return res.status(404).json({ message: "Không tìm thấy thảo luận" });
  if (discussion.author_id !== req.user.id && req.user.role !== "admin") {
    return res.status(403).json({ message: "Không có quyền chỉnh sửa" });
  }

  await Discussion.updateOne({ _id: id }, { $set: { content: String(content).trim() } });
  res.json({ message: "Đã cập nhật" });
});

router.delete("/:id", requireAuth, async (req, res) => {
  const id = Number(req.params.id);
  const discussion = await Discussion.findOne({ _id: id });
  if (!discussion) return res.status(404).json({ message: "Không tìm thấy thảo luận" });
  if (discussion.author_id !== req.user.id && req.user.role !== "admin") {
    return res.status(403).json({ message: "Không có quyền xóa" });
  }

  await DiscussionReply.deleteMany({ discussion_id: id });
  await Discussion.deleteOne({ _id: id });
  res.json({ message: "Đã xóa" });
});

router.get("/:id/replies", requireAuth, async (req, res) => {
  const discussionId = Number(req.params.id);
  const rows = await DiscussionReply.find({ discussion_id: discussionId }).sort({ created_at: 1 }).lean();
  const userIds = Array.from(new Set(rows.map((r) => r.author_id)));
  const users = userIds.length ? await User.find({ _id: { $in: userIds } }).lean() : [];
  const userMap = new Map(users.map((u) => [u._id, u.full_name]));

  const data = rows.map((r) => ({
    id: r._id,
    discussion_id: r.discussion_id,
    content: r.content,
    author: userMap.get(r.author_id) || "Ẩn danh",
    author_id: r.author_id,
    created_at: r.created_at
  }));

  res.json({ data });
});

router.post("/:id/replies", requireAuth, async (req, res) => {
  const discussionId = Number(req.params.id);
  const { content } = req.body || {};
  if (!content) return res.status(400).json({ message: "Thiếu nội dung" });

  const exists = await Discussion.findOne({ _id: discussionId });
  if (!exists) return res.status(404).json({ message: "Không tìm thấy thảo luận" });

  const id = await getNextId("discussion_replies");
  await DiscussionReply.create({
    _id: id,
    discussion_id: discussionId,
    author_id: req.user.id,
    content: String(content).trim()
  });
  res.status(201).json({ message: "Đã phản hồi" });
});

router.put("/:id/replies/:rid", requireAuth, async (req, res) => {
  const discussionId = Number(req.params.id);
  const replyId = Number(req.params.rid);
  const { content } = req.body || {};
  if (!content) return res.status(400).json({ message: "Thiếu nội dung" });

  const reply = await DiscussionReply.findOne({ _id: replyId, discussion_id: discussionId });
  if (!reply) return res.status(404).json({ message: "Không tìm thấy phản hồi" });
  if (reply.author_id !== req.user.id && req.user.role !== "admin") {
    return res.status(403).json({ message: "Không có quyền chỉnh sửa" });
  }

  await DiscussionReply.updateOne({ _id: replyId }, { $set: { content: String(content).trim() } });
  res.json({ message: "Đã cập nhật" });
});

router.delete("/:id/replies/:rid", requireAuth, async (req, res) => {
  const discussionId = Number(req.params.id);
  const replyId = Number(req.params.rid);
  const reply = await DiscussionReply.findOne({ _id: replyId, discussion_id: discussionId });
  if (!reply) return res.status(404).json({ message: "Không tìm thấy phản hồi" });
  if (reply.author_id !== req.user.id && req.user.role !== "admin") {
    return res.status(403).json({ message: "Không có quyền xóa" });
  }

  await DiscussionReply.deleteOne({ _id: replyId });
  res.json({ message: "Đã xóa" });
});

export default router;
