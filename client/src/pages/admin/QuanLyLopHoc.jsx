import React, { useEffect, useMemo, useState } from "react";
import { api, getUser } from "../../api.js";
import DuyetDangKyGiangDay from "./DuyetDangKyGiangDay.jsx";

const shiftOptions = [
  { value: "CA1", label: "Ca 1 (07:30 - 10:00)", start: "07:30", end: "10:00" },
  { value: "CA2", label: "Ca 2 (10:00 - 12:30)", start: "10:00", end: "12:30" },
  { value: "CA3", label: "Ca 3 (13:30 - 16:00)", start: "13:30", end: "16:00" },
  { value: "CA4", label: "Ca 4 (18:00 - 20:30)", start: "18:00", end: "20:30" }
];

const weekDays = [
  { value: 1, label: "Thứ 2" },
  { value: 2, label: "Thứ 3" },
  { value: 3, label: "Thứ 4" },
  { value: 4, label: "Thứ 5" },
  { value: 5, label: "Thứ 6" },
  { value: 6, label: "Thứ 7" },
  { value: 7, label: "Chủ nhật" }
];

const campusOptions = ["Cơ sở 1", "Cơ sở 2", "Cơ sở 3"];
const roomOptions = ["A101", "A203", "B105", "B202", "C301", "C402", "D201", "E105"];

function findShiftValue(start, end) {
  const match = shiftOptions.find((s) => s.start === start && s.end === end);
  return match ? match.value : "";
}

function shiftLabel(value, start, end) {
  const match = shiftOptions.find((s) => s.value === value);
  if (match) return match.label;
  if (start && end) return `${start} - ${end}`;
  return "—";
}

export default function AdminClasses() {
  const [classes, setClasses] = useState([]);
  const [courses, setCourses] = useState([]);
  const [instructors, setInstructors] = useState([]);
  const [loading, setLoading] = useState(false);
  const [query, setQuery] = useState("");
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [formOpen, setFormOpen] = useState(false);
  const [viewOpen, setViewOpen] = useState(false);
  const [activeTab, setActiveTab] = useState("classes");
  const [editing, setEditing] = useState(null);
  const [viewing, setViewing] = useState(null);
  const [filters, setFilters] = useState({
    course_id: "",
    instructor_id: "",
    campus: "",
    shift: ""
  });
  const [form, setForm] = useState({
    course_id: "",
    name: "",
    semester: "",
    year: "",
    instructor_id: "",
    day_of_week: "",
    campus: "",
    room: "",
    shift: "",
    start_time: "",
    end_time: ""
  });

  const loadClasses = async () => {
    setLoading(true);
    setError("");
    try {
      const data = await api("/api/classes");
      setClasses(data.data || []);
    } catch (err) {
      setError(err.message || "Không tải được danh sách lớp");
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

  const loadInstructors = async () => {
    try {
      const user = getUser();
      if (user?.role === "training_manager") {
        const data = await api("/api/users/instructors");
        setInstructors(data.data || []);
        return;
      }
      const data = await api("/api/users");
      setInstructors((data.data || []).filter((u) => u.role === "instructor"));
    } catch {
      setInstructors([]);
    }
  };

  useEffect(() => {
    loadClasses();
    loadCourses();
    loadInstructors();
  }, []);

  const filtered = useMemo(() => {
    const keyword = query.trim().toLowerCase();
    return classes.filter((c) => {
      if (filters.course_id && String(c.course_id) !== String(filters.course_id)) return false;
      if (filters.instructor_id && String(c.instructor_id) !== String(filters.instructor_id)) return false;
      if (filters.campus && c.campus !== filters.campus) return false;
      if (filters.shift && findShiftValue(c.start_time, c.end_time) !== filters.shift) return false;
      if (!keyword) return true;
      return [c.name, c.course, c.instructor, c.room, c.campus]
        .filter(Boolean)
        .some((field) => String(field).toLowerCase().includes(keyword));
    });
  }, [classes, query, filters]);

  const openCreate = () => {
    setError("");
    setSuccess("");
    setEditing(null);
    setForm({
      course_id: "",
      name: "",
      semester: "",
      year: "",
      instructor_id: "",
      day_of_week: "",
      campus: "",
      room: "",
      shift: "",
      start_time: "",
      end_time: ""
    });
    setFormOpen(true);
  };

  const openEdit = (item) => {
    setError("");
    setSuccess("");
    const shiftValue = findShiftValue(item.start_time, item.end_time);
    setEditing(item);
    setForm({
      course_id: item.course_id || "",
      name: item.name || "",
      semester: item.semester || "",
      year: item.year || "",
      instructor_id: item.instructor_id || "",
      day_of_week: item.day_of_week || "",
      campus: item.campus || "",
      room: item.room || "",
      shift: shiftValue,
      start_time: item.start_time || "",
      end_time: item.end_time || ""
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

  const handleShiftChange = (value) => {
    const shift = shiftOptions.find((s) => s.value === value);
    if (!shift) {
      setForm({ ...form, shift: "", start_time: "", end_time: "" });
      return;
    }
    setForm({ ...form, shift: value, start_time: shift.start, end_time: shift.end });
  };

  const hasRoomConflict = (payload, editingId) => {
    if (!payload.room || !payload.campus || !payload.start_time || !payload.end_time) return false;
    return classes.some((c) => {
      if (editingId && c.id === editingId) return false;
      return (
        c.room === payload.room &&
        c.campus === payload.campus &&
        c.start_time === payload.start_time &&
        c.end_time === payload.end_time
      );
    });
  };

  const onSubmit = async (e) => {
    e.preventDefault();
    setError("");
    setSuccess("");

    if (!form.course_id || !form.name.trim()) {
      setError("Vui lòng chọn môn học và nhập tên lớp");
      return;
    }
    if (!form.shift || !form.room || !form.campus) {
      setError("Vui lòng chọn ca học, phòng học và cơ sở");
      return;
    }

    const payload = {
      course_id: Number(form.course_id),
      name: form.name.trim(),
      semester: form.semester.trim() || null,
      year: form.year ? Number(form.year) : null,
      instructor_id: form.instructor_id ? Number(form.instructor_id) : null,
      day_of_week: form.day_of_week ? Number(form.day_of_week) : null,
      campus: form.campus || null,
      room: form.room || null,
      start_time: form.start_time || null,
      end_time: form.end_time || null
    };

    if (hasRoomConflict(payload, editing?.id)) {
      setError("Phòng đã có lớp khác trùng ca học. Vui lòng chọn ca hoặc phòng khác.");
      return;
    }

    try {
      if (editing) {
        await api(`/api/classes/${editing.id}`, {
          method: "PUT",
          body: JSON.stringify(payload)
        });
        setSuccess("Cập nhật lớp thành công");
      } else {
        await api("/api/classes", {
          method: "POST",
          body: JSON.stringify(payload)
        });
        setSuccess("Thêm lớp thành công");
      }
      await loadClasses();
      setFormOpen(false);
    } catch (err) {
      setError(err.message || "Không thể lưu lớp học");
    }
  };

  const onDelete = async (item) => {
    if (!window.confirm(`Xóa lớp ${item.name}?`)) return;
    setError("");
    setSuccess("");
    try {
      await api(`/api/classes/${item.id}`, { method: "DELETE" });
      await loadClasses();
      setSuccess("Đã xóa lớp học");
    } catch (err) {
      setError(err.message || "Không thể xóa lớp học");
    }
  };

  return (
    <div className="page">
      <div className="panel">
        <div className="panel-title">Quản lý lớp học</div>

        <div className="role-tabs">
          <button
            className={`role-tab ${activeTab === "classes" ? "active" : ""}`}
            type="button"
            onClick={() => setActiveTab("classes")}
          >
            Danh sách lớp
          </button>
          <button
            className={`role-tab ${activeTab === "approval" ? "active" : ""}`}
            type="button"
            onClick={() => setActiveTab("approval")}
          >
            Duyệt đăng ký
          </button>
        </div>

        {activeTab === "classes" && (
          <>
            <div className="catalog-toolbar" style={{ marginTop: 12 }}>
              <div className="catalog-filters">
                <input
                  className="search-input"
                  placeholder="Tìm theo tên lớp, môn học, giảng viên..."
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                />
                <select
                  value={filters.course_id}
                  onChange={(e) => setFilters({ ...filters, course_id: e.target.value })}
                >
                  <option value="">Tất cả môn học</option>
                  {courses.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.code} - {c.title}
                    </option>
                  ))}
                </select>
                <select
                  value={filters.instructor_id}
                  onChange={(e) => setFilters({ ...filters, instructor_id: e.target.value })}
                >
                  <option value="">Tất cả giảng viên</option>
                  {instructors.map((i) => (
                    <option key={i.id} value={i.id}>
                      {i.full_name}
                    </option>
                  ))}
                </select>
                <select
                  value={filters.campus}
                  onChange={(e) => setFilters({ ...filters, campus: e.target.value })}
                >
                  <option value="">Tất cả cơ sở</option>
                  {campusOptions.map((campus) => (
                    <option key={campus} value={campus}>{campus}</option>
                  ))}
                </select>
                <select
                  value={filters.shift}
                  onChange={(e) => setFilters({ ...filters, shift: e.target.value })}
                >
                  <option value="">Tất cả ca học</option>
                  {shiftOptions.map((s) => (
                    <option key={s.value} value={s.value}>{s.label}</option>
                  ))}
                </select>
              </div>
            </div>

            {error && <div className="error" style={{ marginTop: 12 }}>{error}</div>}
            {success && <div className="success" style={{ marginTop: 12 }}>{success}</div>}

            <div className="table-scroll" style={{ marginTop: 18 }}>
              <div className="table class-table">
                <div className="table-row head">
                  <div>Lớp</div>
                  <div>Môn học</div>
                  <div>Giảng viên</div>
                  <div>Thứ</div>
                  <div>Hành động</div>
                </div>
                {loading ? (
                  <div className="list-row">
                    <div className="list-title">Đang tải dữ liệu...</div>
                  </div>
                ) : filtered.length === 0 ? (
                  <div className="list-row">
                    <div className="list-title">Chưa có lớp học</div>
                  </div>
                ) : (
                  filtered.map((item) => (
                    <div className="table-row" key={item.id}>
                      <div className="list-title">{item.name}</div>
                      <div>{item.course || "—"}</div>
                      <div>{item.instructor || "—"}</div>
                      <div>{weekDays.find((d) => d.value === item.day_of_week)?.label || "—"}</div>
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
                  ))
                )}
              </div>
            </div>
          </>
        )}

        {activeTab === "approval" && (
          <div style={{ marginTop: 12 }}>
            <DuyetDangKyGiangDay embedded />
          </div>
        )}
      </div>

      {formOpen && (
        <div className="modal-overlay form-modal" onClick={closeForm}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-title">{editing ? "Cập nhật lớp học" : "Thêm lớp học"}</div>
            <form className="form-grid" onSubmit={onSubmit}>
              <label>
                Môn học
                <select
                  value={form.course_id}
                  onChange={(e) => setForm({ ...form, course_id: e.target.value })}
                  required
                >
                  <option value="">Chọn môn học</option>
                  {courses.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.code} - {c.title}
                    </option>
                  ))}
                </select>
              </label>
              <label>
                Tên lớp
                <input
                  value={form.name}
                  onChange={(e) => setForm({ ...form, name: e.target.value })}
                  placeholder="WEB101 - Lớp 1"
                  required
                />
              </label>
              <label>
                Giảng viên
                <select
                  value={form.instructor_id}
                  onChange={(e) => setForm({ ...form, instructor_id: e.target.value })}
                >
                  <option value="">Chưa phân công</option>
                  {instructors.map((i) => (
                    <option key={i.id} value={i.id}>
                      {i.full_name} ({i.email})
                    </option>
                  ))}
                </select>
              </label>
              <label>
                Thứ dạy
                <select
                  value={form.day_of_week}
                  onChange={(e) => setForm({ ...form, day_of_week: e.target.value })}
                >
                  <option value="">Chọn thứ</option>
                  {weekDays.map((d) => (
                    <option key={d.value} value={d.value}>{d.label}</option>
                  ))}
                </select>
              </label>
              <label>
                Học kỳ
                <input
                  value={form.semester}
                  onChange={(e) => setForm({ ...form, semester: e.target.value })}
                  placeholder="HK2"
                />
              </label>
              <label>
                Năm học
                <input
                  type="number"
                  value={form.year}
                  onChange={(e) => setForm({ ...form, year: e.target.value })}
                  placeholder="2026"
                />
              </label>
              <label>
                Ca học
                <select
                  value={form.shift}
                  onChange={(e) => handleShiftChange(e.target.value)}
                >
                  <option value="">Chọn ca học</option>
                  {shiftOptions.map((s) => (
                    <option key={s.value} value={s.value}>{s.label}</option>
                  ))}
                </select>
              </label>
              <label>
                Phòng học
                <select
                  value={form.room}
                  onChange={(e) => setForm({ ...form, room: e.target.value })}
                >
                  <option value="">Chọn phòng học</option>
                  {roomOptions.map((room) => (
                    <option key={room} value={room}>{room}</option>
                  ))}
                </select>
              </label>
              <label>
                Cơ sở
                <select
                  value={form.campus}
                  onChange={(e) => setForm({ ...form, campus: e.target.value })}
                >
                  <option value="">Chọn cơ sở</option>
                  {campusOptions.map((campus) => (
                    <option key={campus} value={campus}>{campus}</option>
                  ))}
                </select>
              </label>
              <div className="form-actions">
                <button className="btn-primary" type="submit">
                  {editing ? "Lưu cập nhật" : "Tạo lớp học"}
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
            <div className="modal-title">Chi tiết lớp học</div>
            <div className="detail-header">
              <div className="detail-name">{viewing.name}</div>
              <div className="detail-sub">
                <span className="detail-pill">{viewing.course || "—"}</span>
                <span className="detail-pill">{viewing.instructor || "Chưa phân công"}</span>
              </div>
            </div>

            <div className="detail-sections" style={{ marginTop: 16 }}>
              <div className="detail-card">
                <div className="detail-card-title">Lịch học</div>
                <div className="detail-grid">
                  <div><span>Ca học</span><strong>{shiftLabel(findShiftValue(viewing.start_time, viewing.end_time), viewing.start_time, viewing.end_time)}</strong></div>
                  <div><span>Giờ vào</span><strong>{viewing.start_time || "—"}</strong></div>
                  <div><span>Giờ ra</span><strong>{viewing.end_time || "—"}</strong></div>
                </div>
              </div>
              <div className="detail-card">
                <div className="detail-card-title">Địa điểm</div>
                <div className="detail-grid">
                  <div><span>Phòng</span><strong>{viewing.room || "—"}</strong></div>
                  <div><span>Cơ sở</span><strong>{viewing.campus || "—"}</strong></div>
                </div>
              </div>
              <div className="detail-card">
                <div className="detail-card-title">Thông tin lớp</div>
                <div className="detail-grid">
                  <div><span>Học kỳ</span><strong>{viewing.semester || "—"}</strong></div>
                  <div><span>Năm học</span><strong>{viewing.year || "—"}</strong></div>
                </div>
              </div>
            </div>

            <div className="modal-actions">
              <button className="btn-secondary" type="button" onClick={closeView}>
                Đóng
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
