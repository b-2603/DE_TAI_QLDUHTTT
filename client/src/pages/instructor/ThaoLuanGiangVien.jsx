import React, { useEffect, useMemo, useState } from "react";
import { api, getUser } from "../../api.js";

function formatDateTime(value) {
  if (!value) return "—";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "—";
  return `${date.toLocaleDateString("vi-VN")} ${date.toLocaleTimeString("vi-VN", { hour: "2-digit", minute: "2-digit" })}`;
}

export default function InstructorDiscussions() {
  const user = getUser();
  const [discussions, setDiscussions] = useState([]);
  const [courses, setCourses] = useState([]);
  const [classes, setClasses] = useState([]);
  const [replies, setReplies] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [query, setQuery] = useState("");
  const [filters, setFilters] = useState({ course_id: "" });
  const [threadOpen, setThreadOpen] = useState(false);
  const [selectedDiscussion, setSelectedDiscussion] = useState(null);
  const [message, setMessage] = useState("");

  const loadDiscussions = async () => {
    setLoading(true);
    setError("");
    try {
      const data = await api("/api/discussions");
      setDiscussions(data.data || []);
    } catch (err) {
      setError(err.message || "Không tải được thảo luận");
    } finally {
      setLoading(false);
    }
  };

  const loadCourses = async () => {
    try {
      const data = await api("/api/courses");
      setCourses(data.data || []);
    } catch {
      setCourses([]);
    }
  };

  const loadClasses = async () => {
    try {
      const data = await api("/api/classes");
      setClasses(data.data || []);
    } catch {
      setClasses([]);
    }
  };

  useEffect(() => {
    loadDiscussions();
    loadCourses();
    loadClasses();
  }, []);

  const myCourseIds = useMemo(() => {
    const id = String(user?.id || "");
    return new Set(classes.filter((c) => String(c.instructor_id || "") === id).map((c) => c.course_id));
  }, [classes, user]);

  const visibleCourses = useMemo(() => {
    if (myCourseIds.size === 0) return courses;
    return courses.filter((c) => myCourseIds.has(c.id));
  }, [courses, myCourseIds]);

  const courseMap = useMemo(() => {
    const map = new Map();
    courses.forEach((c) => map.set(c.id, c));
    return map;
  }, [courses]);

  const filteredDiscussions = useMemo(() => {
    const keyword = query.trim().toLowerCase();
    return discussions
      .filter((d) => (myCourseIds.size === 0 ? true : myCourseIds.has(d.course_id)))
      .filter((d) => (filters.course_id ? String(d.course_id) === String(filters.course_id) : true))
      .filter((d) => {
        if (!keyword) return true;
        const course = courseMap.get(d.course_id);
        return [d.content, d.author, course?.title, course?.code]
          .filter(Boolean)
          .some((field) => String(field).toLowerCase().includes(keyword));
      });
  }, [discussions, filters, query, courseMap, myCourseIds]);

  const openThread = async (discussion) => {
    setSelectedDiscussion(discussion);
    setMessage("");
    setThreadOpen(true);
    try {
      const res = await api(`/api/discussions/${discussion.id}/replies`);
      setReplies(res.data || []);
    } catch (err) {
      setError(err.message || "Không tải được phản hồi");
    }
  };

  const closeThread = () => {
    setThreadOpen(false);
    setSelectedDiscussion(null);
  };

  const onSend = async (e) => {
    e.preventDefault();
    setError("");
    setSuccess("");

    if (!selectedDiscussion || !message.trim()) {
      setError("Vui lòng nhập nội dung");
      return;
    }

    try {
      await api(`/api/discussions/${selectedDiscussion.id}/replies`, {
        method: "POST",
        body: JSON.stringify({ content: message.trim() })
      });
      setMessage("");
      setSuccess("Đã gửi phản hồi");
      const res = await api(`/api/discussions/${selectedDiscussion.id}/replies`);
      setReplies(res.data || []);
    } catch (err) {
      setError(err.message || "Không thể gửi phản hồi");
    }
  };

  return (
    <div className="page">
      <div className="panel">
        <div className="panel-title">Quản lý thảo luận</div>

        <div className="catalog-toolbar">
          <div className="catalog-filters">
            <input
              className="search-input"
              placeholder="Tìm theo nội dung, môn học..."
              value={query}
              onChange={(e) => setQuery(e.target.value)}
            />
            <select
              value={filters.course_id}
              onChange={(e) => setFilters({ ...filters, course_id: e.target.value })}
            >
              <option value="">Tất cả môn học</option>
              {visibleCourses.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.code} - {c.title}
                </option>
              ))}
            </select>
          </div>
        </div>

        {error && <div className="error" style={{ marginTop: 12 }}>{error}</div>}
        {success && <div className="success" style={{ marginTop: 12 }}>{success}</div>}

        <div className="list" style={{ marginTop: 16 }}>
          {loading ? (
            <div className="list-row">
              <div className="list-title">Đang tải dữ liệu...</div>
            </div>
          ) : filteredDiscussions.length === 0 ? (
            <div className="list-row">
              <div className="list-title">Chưa có thảo luận</div>
            </div>
          ) : (
            filteredDiscussions.map((item) => {
              const course = courseMap.get(item.course_id);
              return (
                <div className="list-row" key={item.id}>
                  <div>
                    <div className="list-title">{item.content}</div>
                    <div className="list-sub">{course?.code || "—"} • {course?.title || "—"}</div>
                    <div className="list-sub">{item.author || "Ẩn danh"} • {formatDateTime(item.created_at)}</div>
                  </div>
                  <button className="btn-secondary" type="button" onClick={() => openThread(item)}>
                    Trả lời
                  </button>
                </div>
              );
            })
          )}
        </div>
      </div>

      {threadOpen && selectedDiscussion && (
        <div className="modal-overlay view-modal" onClick={closeThread}>
          <div className="modal modal-large" onClick={(e) => e.stopPropagation()}>
            <div className="modal-title">Thảo luận</div>
            <div className="detail-header">
              <div className="detail-name">{selectedDiscussion.content}</div>
              <div className="detail-sub">
                <span className="detail-pill">{courseMap.get(selectedDiscussion.course_id)?.code || "—"}</span>
              </div>
            </div>

            <div className="detail-card" style={{ marginTop: 16 }}>
              <div className="detail-card-title">Phản hồi</div>
              <div className="detail-grid">
                {replies.length === 0 ? (
                  <div><span>Chưa có phản hồi</span><strong>—</strong></div>
                ) : (
                  replies.map((m) => (
                    <div key={m.id}>
                      <span>{m.author}</span>
                      <strong>{m.content}</strong>
                    </div>
                  ))
                )}
              </div>
            </div>

            <form className="form-grid" style={{ marginTop: 16 }} onSubmit={onSend}>
              <label>
                Nội dung phản hồi
                <textarea
                  value={message}
                  onChange={(e) => setMessage(e.target.value)}
                  placeholder="Nhập nội dung phản hồi"
                />
              </label>
              <div className="form-actions">
                <button className="btn-primary" type="submit">Gửi phản hồi</button>
                <button className="btn-secondary" type="button" onClick={closeThread}>Đóng</button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
