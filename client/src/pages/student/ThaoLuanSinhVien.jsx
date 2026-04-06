import React, { useEffect, useState } from "react";
import { api, getUser } from "../../api.js";

export default function StudentDiscussions() {
  const user = getUser();
  const [courses, setCourses] = useState([]);
  const [selectedCourse, setSelectedCourse] = useState("");
  const [discussions, setDiscussions] = useState([]);
  const [selectedDiscussion, setSelectedDiscussion] = useState(null);
  const [replies, setReplies] = useState([]);
  const [content, setContent] = useState("");
  const [replyContent, setReplyContent] = useState("");
  const [editingDiscussion, setEditingDiscussion] = useState(null);
  const [editingReply, setEditingReply] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");

  useEffect(() => {
    let alive = true;
    async function loadCourses() {
      try {
        setLoading(true);
        const res = await api("/api/enrollments/my");
        if (!alive) return;
        const data = res.data || [];
        setCourses(data);
        if (data.length > 0) {
          setSelectedCourse(String(data[0].course_id));
        }
      } catch (err) {
        if (!alive) return;
        setError(err.message || "Không tải được danh sách môn học");
      } finally {
        if (alive) setLoading(false);
      }
    }
    loadCourses();
    return () => {
      alive = false;
    };
  }, []);

  const loadDiscussions = async (courseId) => {
    if (!courseId) return;
    const res = await api(`/api/discussions?course_id=${courseId}`);
    setDiscussions(res.data || []);
  };

  useEffect(() => {
    let alive = true;
    async function load() {
      if (!selectedCourse) return;
      try {
        await loadDiscussions(selectedCourse);
      } catch (err) {
        if (!alive) return;
        setError(err.message || "Không tải được thảo luận");
      }
    }
    load();
    return () => {
      alive = false;
    };
  }, [selectedCourse]);

  const openThread = async (discussion) => {
    try {
      setSelectedDiscussion(discussion);
      const res = await api(`/api/discussions/${discussion.id}/replies`);
      setReplies(res.data || []);
    } catch (err) {
      setError(err.message || "Không tải được phản hồi");
    }
  };

  const onPost = async () => {
    try {
      setMessage("");
      if (!content.trim()) {
        setError("Vui lòng nhập nội dung thảo luận");
        return;
      }
      await api("/api/discussions", {
        method: "POST",
        body: JSON.stringify({
          course_id: Number(selectedCourse),
          content: content.trim()
        })
      });
      setContent("");
      setMessage("Đã đăng thảo luận");
      await loadDiscussions(selectedCourse);
    } catch (err) {
      setError(err.message || "Đăng thảo luận thất bại");
    }
  };

  const onReply = async () => {
    try {
      if (!selectedDiscussion) return;
      if (!replyContent.trim()) {
        setError("Vui lòng nhập nội dung phản hồi");
        return;
      }
      await api(`/api/discussions/${selectedDiscussion.id}/replies`, {
        method: "POST",
        body: JSON.stringify({ content: replyContent.trim() })
      });
      setReplyContent("");
      const res = await api(`/api/discussions/${selectedDiscussion.id}/replies`);
      setReplies(res.data || []);
    } catch (err) {
      setError(err.message || "Gửi phản hồi thất bại");
    }
  };

  const onEditDiscussion = async () => {
    try {
      await api(`/api/discussions/${editingDiscussion.id}`, {
        method: "PUT",
        body: JSON.stringify({ content: editingDiscussion.content })
      });
      setEditingDiscussion(null);
      await loadDiscussions(selectedCourse);
    } catch (err) {
      setError(err.message || "Không thể cập nhật thảo luận");
    }
  };

  const onDeleteDiscussion = async (id) => {
    if (!window.confirm("Xóa thảo luận này?")) return;
    try {
      await api(`/api/discussions/${id}`, { method: "DELETE" });
      await loadDiscussions(selectedCourse);
    } catch (err) {
      setError(err.message || "Không thể xóa thảo luận");
    }
  };

  const onEditReply = async () => {
    if (!editingReply || !selectedDiscussion) return;
    try {
      await api(`/api/discussions/${selectedDiscussion.id}/replies/${editingReply.id}`, {
        method: "PUT",
        body: JSON.stringify({ content: editingReply.content })
      });
      setEditingReply(null);
      const res = await api(`/api/discussions/${selectedDiscussion.id}/replies`);
      setReplies(res.data || []);
    } catch (err) {
      setError(err.message || "Không thể cập nhật phản hồi");
    }
  };

  const onDeleteReply = async (id) => {
    if (!selectedDiscussion) return;
    if (!window.confirm("Xóa phản hồi này?")) return;
    try {
      await api(`/api/discussions/${selectedDiscussion.id}/replies/${id}`, { method: "DELETE" });
      const res = await api(`/api/discussions/${selectedDiscussion.id}/replies`);
      setReplies(res.data || []);
    } catch (err) {
      setError(err.message || "Không thể xóa phản hồi");
    }
  };

  return (
    <div className="page">
      <div className="panel">
        <div className="panel-title">Thảo luận lớp học</div>
        {loading && <div className="muted">Đang tải dữ liệu...</div>}
        {error && <div className="error">{error}</div>}
        {message && <div className="success">{message}</div>}

        {!loading && !error && courses.length > 0 && (
          <div className="form-grid" style={{ marginBottom: 16 }}>
            <label>
              Chọn môn học
              <select
                value={selectedCourse}
                onChange={(e) => setSelectedCourse(e.target.value)}
              >
                {courses.map((c) => (
                  <option key={c.id} value={c.course_id}>
                    {c.code} - {c.title}
                  </option>
                ))}
              </select>
            </label>
            <label>
              Nội dung thảo luận
              <textarea
                rows="3"
                value={content}
                onChange={(e) => setContent(e.target.value)}
                placeholder="Nhập câu hỏi hoặc ý kiến của bạn"
              />
            </label>
            <button className="btn-primary" onClick={onPost}>Đăng</button>
          </div>
        )}

        {!loading && !error && discussions.length === 0 && (
          <div className="muted">Chưa có thảo luận nào.</div>
        )}

        {!loading && !error && discussions.length > 0 && (
          <div className="list">
            {discussions.map((d) => (
              <div className="list-row" key={d.id}>
                <div style={{ flex: 1 }}>
                  <div className="list-title">{d.content}</div>
                  <div className="list-sub">Tác giả: {d.author || "Ẩn danh"}</div>
                </div>
                <div style={{ display: "flex", gap: 8 }}>
                  <button className="btn-secondary" onClick={() => openThread(d)}>Xem</button>
                  {d.author_id === user?.id && (
                    <>
                      <button className="btn-secondary" onClick={() => setEditingDiscussion({ id: d.id, content: d.content })}>Sửa</button>
                      <button className="btn-secondary" onClick={() => onDeleteDiscussion(d.id)}>Xóa</button>
                    </>
                  )}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {selectedDiscussion && (
        <div className="modal-overlay view-modal" onClick={() => setSelectedDiscussion(null)}>
          <div className="modal modal-large" onClick={(e) => e.stopPropagation()}>
            <div className="modal-title">Trao đổi</div>
            <div className="detail-card" style={{ marginTop: 8 }}>
              <div className="detail-card-title">Nội dung</div>
              <div className="detail-grid">
                <div><span>{selectedDiscussion.author || "Ẩn danh"}</span><strong>{selectedDiscussion.content}</strong></div>
              </div>
            </div>
            <div className="detail-card" style={{ marginTop: 12 }}>
              <div className="detail-card-title">Phản hồi</div>
              <div className="detail-grid">
                {replies.length === 0 ? (
                  <div><span>Chưa có phản hồi</span><strong>—</strong></div>
                ) : (
                  replies.map((r) => (
                    <div key={r.id}>
                      <span>{r.author}</span>
                      <strong>{r.content}</strong>
                      {r.author_id === user?.id && (
                        <span style={{ marginLeft: 8 }}>
                          <button className="btn-secondary" type="button" onClick={() => setEditingReply({ id: r.id, content: r.content })}>Sửa</button>
                          <button className="btn-secondary" type="button" onClick={() => onDeleteReply(r.id)}>Xóa</button>
                        </span>
                      )}
                    </div>
                  ))
                )}
              </div>
            </div>
            <div className="form-grid" style={{ marginTop: 12 }}>
              <label>
                Nội dung phản hồi
                <textarea
                  rows="3"
                  value={replyContent}
                  onChange={(e) => setReplyContent(e.target.value)}
                />
              </label>
              <div className="form-actions">
                <button className="btn-primary" onClick={onReply}>Gửi phản hồi</button>
                <button className="btn-secondary" onClick={() => setSelectedDiscussion(null)}>Đóng</button>
              </div>
            </div>
          </div>
        </div>
      )}

      {editingDiscussion && (
        <div className="modal-overlay view-modal" onClick={() => setEditingDiscussion(null)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-title">Chỉnh sửa thảo luận</div>
            <div className="form-grid">
              <label>
                Nội dung
                <textarea
                  rows="4"
                  value={editingDiscussion.content}
                  onChange={(e) => setEditingDiscussion({ ...editingDiscussion, content: e.target.value })}
                />
              </label>
              <div className="form-actions">
                <button className="btn-primary" onClick={onEditDiscussion}>Lưu</button>
                <button className="btn-secondary" onClick={() => setEditingDiscussion(null)}>Hủy</button>
              </div>
            </div>
          </div>
        </div>
      )}

      {editingReply && (
        <div className="modal-overlay view-modal" onClick={() => setEditingReply(null)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-title">Chỉnh sửa phản hồi</div>
            <div className="form-grid">
              <label>
                Nội dung
                <textarea
                  rows="4"
                  value={editingReply.content}
                  onChange={(e) => setEditingReply({ ...editingReply, content: e.target.value })}
                />
              </label>
              <div className="form-actions">
                <button className="btn-primary" onClick={onEditReply}>Lưu</button>
                <button className="btn-secondary" onClick={() => setEditingReply(null)}>Hủy</button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
