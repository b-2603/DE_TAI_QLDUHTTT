import mongoose from "../db.js";

const discussionReplySchema = new mongoose.Schema(
  {
    _id: { type: Number, required: true },
    discussion_id: { type: Number, required: true },
    author_id: { type: Number, required: true },
    content: { type: String, required: true, trim: true },
    created_at: { type: Date, default: Date.now }
  },
  { collection: "discussion_replies" }
);

export default mongoose.models.DiscussionReply || mongoose.model("DiscussionReply", discussionReplySchema);
