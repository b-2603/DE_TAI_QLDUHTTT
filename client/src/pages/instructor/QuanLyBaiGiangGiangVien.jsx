import React, { useEffect, useMemo, useState } from "react";
import { api, getUser } from "../../api.js";

const typeOptions = [
  { value: "lecture", label: "Bài giảng", hint: "PDF, PPT, DOC" },
  { value: "video", label: "Video", hint: "MP4, MOV hoặc link" },
  { value: "document", label: "Tài liệu", hint: "Link hoặc file" }
];

const typeLabel = (value) => typeOptions.find((t) => t.value === value)?.label || "—";

function formatDate(value) {
  if (!value) return "—";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "—";
  return `${date.toLocaleDateString("vi-VN")} ${date.toLocaleTimeString("vi-VN", { hour: "2-digit", minute: "2-digit" })}`;
}

export default function InstructorUpload() {
  const user = getUser();
  const [lessons, setLessons] = useState([]);
  const [courses, setCourses] = useState([]);
  const [classes, setClasses] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [query, setQuery] = useState("");
  const [filters, setFilters] = useState({ course_id: "", type: "" });
  const [formOpen, setFormOpen] = useState(false);
  const [viewOpen, setViewOpen] = useState(false);
  const [editing, setEditing] = useState(null);
  const [viewing, setViewing] = useState(null);
  const [form, setForm] = useState({
    title: "",
    course_id: "",
    type: "lecture",
    content_url: ""
  });

  const loadLessons = async () => {
    setLoading(true);
    setError("");
    try {
      const data = await api("/api/lessons");
      setLessons(data.data || []);
    } catch (err) {
      setError(err.message || "Không tải được bài giảng");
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
    loadLessons();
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

  const filteredLessons = useMemo(() => {
    const keyword = query.trim().toLowerCase();
    return lessons
      .filter((l) => (myCourseIds.size === 0 ? true : myCourseIds.has(l.course_id)))
      .filter((l) => (filters.course_id ? String(l.course_id) === String(filters.course_id) : true))
      .filter((l) => (filters.type ? l.type === filters.type : true))
      .filter((l) => {
        if (!keyword) return true;
        const course = courseMap.get(l.course_id);
        return [l.title, course?.title, course?.code]
          .filter(Boolean)
          .some((field) => String(field).toLowerCase().includes(keyword));
      });
  }, [lessons, filters, query, courseMap, myCourseIds]);

  const openCreate = (type = "lecture") => {
    setEditing(null);
    setError("");
    setSuccess("");
    setForm({
      title: "",
      course_id: visibleCourses[0]?.id || "",
      type,
      content_url: ""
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
      type: item.type || "lecture",
      content_url: item.content_url || ""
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
    if (!form.type) {
      setError("Vui lòng chọn loại nội dung");
      return;
    }

    const payload = {
      course_id: Number(form.course_id),
      title: form.title.trim(),
      type: form.type,
      content_url: form.content_url.trim() || null
    };

    try {
      if (editing) {
        await api(`/api/lessons/${editing.id}`, {
          method: "PUT",
          body: JSON.stringify(payload)
        });
        setSuccess("Cập nhật bài giảng thành công");
      } else {
        await api("/api/lessons", {
          method: "POST",
          body: JSON.stringify(payload)
        });
        setSuccess("Tạo bài giảng thành công");
      }
      await loadLessons();
      setFormOpen(false);
    } catch (err) {
      setError(err.message || "Không thể lưu bài giảng");
    }
  };

  const onDelete = async (item) => {
    if (!window.confirm(`Xóa "${item.title}"?`)) return;
    setError("");
    setSuccess("");
    try {
      await api(`/api/lessons/${item.id}`, { method: "DELETE" });
      await loadLessons();
      setSuccess("Đã xóa bài giảng");
    } catch (err) {
      setError(err.message || "Không thể xóa bài giảng");
    }
  };

  return (
    <div className="page">
      <div className="panel">
        <div className="panel-title">Quản lý nội dung bài giảng</div>

        <div className="upload-grid">
          {typeOptions.map((option) => (
            <div className="upload-card" key={option.value}>
              <div className="upload-title">{option.label}</div>
              <div className="upload-sub">{option.hint}</div>
              <button className="btn-primary" type="button" onClick={() => openCreate(option.value)}>
                Tạo mới
              </button>
            </div>
          ))}
        </div>

        <div className="catalog-toolbar" style={{ marginTop: 18 }}>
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
            <select
              value={filters.type}
              onChange={(e) => setFilters({ ...filters, type: e.target.value })}
            >
              <option value="">Tất cả loại</option>
              {typeOptions.map((t) => (
                <option key={t.value} value={t.value}>{t.label}</option>
              ))}
            </select>
          </div>
          <button className="btn-primary" type="button" onClick={() => openCreate("lecture")}>
            Thêm nội dung
          </button>
        </div>

        {error && <div className="error" style={{ marginTop: 12 }}>{error}</div>}
        {success && <div className="success" style={{ marginTop: 12 }}>{success}</div>}

        <div className="table-scroll" style={{ marginTop: 18 }}>
          <div className="table lesson-table">
            <div className="table-row head">
              <div>Tiêu đề</div>
              <div>Môn học</div>
              <div>Loại</div>
              <div>Link tài nguyên</div>
              <div>Ngày tạo</div>
              <div>Hành động</div>
            </div>
            {loading ? (
              <div className="list-row">
                <div className="list-title">Đang tải dữ liệu...</div>
              </div>
            ) : filteredLessons.length === 0 ? (
              <div className="list-row">
                <div className="list-title">Chưa có bài giảng</div>
              </div>
            ) : (
              filteredLessons.map((item) => {
                const course = courseMap.get(item.course_id);
                return (
                  <div className="table-row" key={item.id}>
                    <div className="list-title">{item.title}</div>
                    <div>
                      <div className="list-title">{course?.title || "—"}</div>
                      <div className="list-sub">{course?.code || "—"}</div>
                    </div>
                    <div>{typeLabel(item.type)}</div>
                    <div className="list-sub">{item.content_url || "—"}</div>
                    <div className="list-sub">{formatDate(item.created_at)}</div>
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
            <div className="modal-title">{editing ? "Cập nhật nội dung" : "Tạo nội dung mới"}</div>
            <form className="form-grid" onSubmit={onSubmit}>
              <label>
                Tiêu đề
                <input
                  value={form.title}
                  onChange={(e) => setForm({ ...form, title: e.target.value })}
                  placeholder="Nhập tiêu đề bài giảng"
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
                Loại nội dung
                <select
                  value={form.type}
                  onChange={(e) => setForm({ ...form, type: e.target.value })}
                  required
                >
                  {typeOptions.map((t) => (
                    <option key={t.value} value={t.value}>{t.label}</option>
                  ))}
                </select>
              </label>
              <label>
                Link tài nguyên
                <input
                  value={form.content_url}
                  onChange={(e) => setForm({ ...form, content_url: e.target.value })}
                  placeholder="https://drive.google.com/..."
                />
              </label>
              <div className="form-actions">
                <button className="btn-primary" type="submit">
                  {editing ? "Lưu cập nhật" : "Tạo nội dung"}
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
            <div className="modal-title">Chi tiết bài giảng</div>
            <div className="detail-header">
              <div className="detail-name">{viewing.title}</div>
              <div className="detail-sub">
                <span className="detail-pill">{typeLabel(viewing.type)}</span>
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
                <div className="detail-card-title">Tài nguyên</div>
                <div className="detail-grid">
                  <div><span>Link</span><strong>{viewing.content_url || "—"}</strong></div>
                  <div><span>Ngày tạo</span><strong>{formatDate(viewing.created_at)}</strong></div>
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
