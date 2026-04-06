import React, { useEffect, useMemo, useState } from "react";
import { api, getUser } from "../../api.js";

function formatDateTime(value) {
  if (!value) return "—";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "—";
  return `${date.toLocaleDateString("vi-VN")} ${date.toLocaleTimeString("vi-VN", { hour: "2-digit", minute: "2-digit" })}`;
}

function toInputDateTime(value) {
  if (!value) return "";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "";
  const pad = (n) => String(n).padStart(2, "0");
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}T${pad(date.getHours())}:${pad(date.getMinutes())}`;
}

export default function InstructorAssignments() {
  const user = getUser();
  const [assignments, setAssignments] = useState([]);
  const [courses, setCourses] = useState([]);
  const [classes, setClasses] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [query, setQuery] = useState("");
  const [filters, setFilters] = useState({ course_id: "" });
  const [formOpen, setFormOpen] = useState(false);
  const [viewOpen, setViewOpen] = useState(false);
  const [editing, setEditing] = useState(null);
  const [viewing, setViewing] = useState(null);
  const [form, setForm] = useState({
    title: "",
    course_id: "",
    due_date: "",
    max_score: 10
  });

  const loadAssignments = async () => {
    setLoading(true);
    setError("");
    try {
      const data = await api("/api/assignments");
      setAssignments(data.data || []);
    } catch (err) {
      setError(err.message || "Không tải được bài tập");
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
    loadAssignments();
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

  const filteredAssignments = useMemo(() => {
    const keyword = query.trim().toLowerCase();
    return assignments
      .filter((a) => (myCourseIds.size === 0 ? true : myCourseIds.has(a.course_id)))
      .filter((a) => (filters.course_id ? String(a.course_id) === String(filters.course_id) : true))
      .filter((a) => {
        if (!keyword) return true;
        const course = courseMap.get(a.course_id);
        return [a.title, course?.title, course?.code]
          .filter(Boolean)
          .some((field) => String(field).toLowerCase().includes(keyword));
      });
  }, [assignments, filters, query, courseMap, myCourseIds]);

  const openCreate = () => {
    setEditing(null);
    setError("");
    setSuccess("");
    setForm({
      title: "",
      course_id: visibleCourses[0]?.id || "",
      due_date: "",
      max_score: 10
    });
    setFormOpen(true);
  };

  const openEdit = (item) => {
    setEditing(item);
    setError("");
    setSuccess("");
    setForm({
      title: item.title || "",
      course_id: item.course_id || "",
      due_date: toInputDateTime(item.due_date),
      max_score: item.max_score ?? 10
    });
    setFormOpen(true);
  };

  const openView = (item) => {
    setViewing(item);
    setViewOpen(true);
  };

  const closeForm = () => setFormOpen(false);
  const closeView = () => {
    setViewOpen(false);
    setViewing(null);
  };

  const onSubmit = async (e) => {
    e.preventDefault();
    setError("");
    setSuccess("");

    if (!form.course_id || !form.title.trim()) {
      setError("Vui lòng chọn môn học và nhập tiêu đề");
      return;
    }

    const payload = {
      course_id: Number(form.course_id),
      title: form.title.trim(),
      due_date: form.due_date ? new Date(form.due_date).toISOString() : null,
      max_score: Number(form.max_score) || 0
    };

    try {
      if (editing) {
        await api(`/api/assignments/${editing.id}`, {
          method: "PUT",
          body: JSON.stringify(payload)
        });
        setSuccess("Cập nhật bài tập thành công");
      } else {
        await api("/api/assignments", {
          method: "POST",
          body: JSON.stringify(payload)
        });
        setSuccess("Tạo bài tập thành công");
      }
      await loadAssignments();
      setFormOpen(false);
    } catch (err) {
      setError(err.message || "Không thể lưu bài tập");
    }
  };

  const onDelete = async (item) => {
    if (!window.confirm(`Xóa "${item.title}"?`)) return;
    setError("");
    setSuccess("");
    try {
      await api(`/api/assignments/${item.id}`, { method: "DELETE" });
      await loadAssignments();
      setSuccess("Đã xóa bài tập");
    } catch (err) {
      setError(err.message || "Không thể xóa bài tập");
    }
  };

  return (
    <div className="page">
      <div className="panel">
        <div className="panel-title">Quản lý bài tập</div>

        <div className="catalog-toolbar">
          <div className="catalog-filters">
            <input
              className="search-input"
              placeholder="Tìm theo tiêu đề, mã môn..."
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
          <button className="btn-primary" type="button" onClick={openCreate}>
            Thêm bài tập
          </button>
        </div>

        {error && <div className="error" style={{ marginTop: 12 }}>{error}</div>}
        {success && <div className="success" style={{ marginTop: 12 }}>{success}</div>}

        <div className="table-scroll" style={{ marginTop: 18 }}>
          <div className="table assignment-table">
            <div className="table-row head">
              <div>Tiêu đề</div>
              <div>Môn học</div>
              <div>Hạn nộp</div>
              <div>Điểm tối đa</div>
              <div>Hành động</div>
            </div>
            {loading ? (
              <div className="list-row">
                <div className="list-title">Đang tải dữ liệu...</div>
              </div>
            ) : filteredAssignments.length === 0 ? (
              <div className="list-row">
                <div className="list-title">Chưa có bài tập</div>
              </div>
            ) : (
              filteredAssignments.map((item) => {
                const course = courseMap.get(item.course_id);
                return (
                  <div className="table-row" key={item.id}>
                    <div className="list-title">{item.title}</div>
                    <div>
                      <div className="list-title">{course?.title || "—"}</div>
                      <div className="list-sub">{course?.code || "—"}</div>
                    </div>
                    <div className="list-sub">{formatDateTime(item.due_date)}</div>
                    <div>{item.max_score ?? 10}</div>
                    <div className="actions-cell">
                      <button className="btn-secondary" type="button" onClick={() => openView(item)}>
                        Xem
                      </button>
                      <button className="btn-secondary" type="button" onClick={() => openEdit(item)}>
                        Chỉnh sửa
                      </button>
                      <button className="btn-secondary" type="button" onClick={() => onDelete(item)}>
                        Xóa
                      </button>
                    </div>
                  </div>
                );
              })
            )}
          </div>
        </div>
      </div>

      {formOpen && (
        <div className="modal-overlay form-modal" onClick={closeForm}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-title">{editing ? "Cập nhật bài tập" : "Tạo bài tập mới"}</div>
            <form className="form-grid" onSubmit={onSubmit}>
              <label>
                Tiêu đề
                <input
                  value={form.title}
                  onChange={(e) => setForm({ ...form, title: e.target.value })}
                  placeholder="Bài tập tuần 1"
                  required
                />
              </label>
              <label>
                Môn học
                <select
                  value={form.course_id}
                  onChange={(e) => setForm({ ...form, course_id: e.target.value })}
                  required
                >
                  <option value="">Chọn môn học</option>
                  {visibleCourses.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.code} - {c.title}
                    </option>
                  ))}
                </select>
              </label>
              <label>
                Hạn nộp
                <input
                  type="datetime-local"
                  value={form.due_date}
                  onChange={(e) => setForm({ ...form, due_date: e.target.value })}
                />
              </label>
              <label>
                Điểm tối đa
                <input
                  type="number"
                  min="0"
                  value={form.max_score}
                  onChange={(e) => setForm({ ...form, max_score: e.target.value })}
                />
              </label>
              <div className="form-actions">
                <button className="btn-primary" type="submit">
                  {editing ? "Lưu cập nhật" : "Tạo bài tập"}
                </button>
                <button className="btn-secondary" type="button" onClick={closeForm}>
                  Hủy
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {viewOpen && viewing && (
        <div className="modal-overlay view-modal" onClick={closeView}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-title">Chi tiết bài tập</div>
            <div className="detail-header">
              <div className="detail-name">{viewing.title}</div>
              <div className="detail-sub">
                <span className="detail-pill">{courseMap.get(viewing.course_id)?.code || "—"}</span>
              </div>
            </div>
            <div className="detail-sections" style={{ marginTop: 16 }}>
              <div className="detail-card">
                <div className="detail-card-title">Thông tin môn học</div>
                <div className="detail-grid">
                  <div><span>Môn học</span><strong>{courseMap.get(viewing.course_id)?.title || "—"}</strong></div>
                  <div><span>Mã môn</span><strong>{courseMap.get(viewing.course_id)?.code || "—"}</strong></div>
                </div>
              </div>
              <div className="detail-card">
                <div className="detail-card-title">Thông tin bài tập</div>
                <div className="detail-grid">
                  <div><span>Hạn nộp</span><strong>{formatDateTime(viewing.due_date)}</strong></div>
                  <div><span>Điểm tối đa</span><strong>{viewing.max_score ?? 10}</strong></div>
                </div>
              </div>
            </div>
            <div className="modal-actions">
              <button className="btn-secondary" type="button" onClick={closeView}>Đóng</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
