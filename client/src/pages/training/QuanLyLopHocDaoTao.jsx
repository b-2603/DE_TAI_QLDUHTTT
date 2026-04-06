import React, { useEffect, useMemo, useState } from "react";
import { api } from "../../api.js";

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
const semesterOptions = ["HK1", "HK2", "HK3"];

function findShiftValue(start, end) {
  const match = shiftOptions.find((s) => s.start === start && s.end === end);
  return match ? match.value : "";
}

export default function QuanLyLopHocDaoTao() {
  const [classes, setClasses] = useState([]);
  const [courses, setCourses] = useState([]);
  const [instructors, setInstructors] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [query, setQuery] = useState("");
  const [editing, setEditing] = useState(null);
  const [formOpen, setFormOpen] = useState(false);
  const [autoName, setAutoName] = useState(true);
  const [formWarning, setFormWarning] = useState("");
  const [form, setForm] = useState({
    name: "",
    course_id: "",
    instructor_id: "",
    semester: "",
    year: "",
    day_of_week: "",
    shift: "",
    start_time: "",
    end_time: "",
    room: "",
    campus: ""
  });

  const load = async () => {
    const [clsRes, courseRes, instructorRes] = await Promise.all([
      api("/api/classes"),
      api("/api/courses"),
      api("/api/users/instructors")
    ]);
    setClasses(clsRes.data || []);
    setCourses(courseRes.data || []);
    setInstructors(instructorRes.data || []);
  };

  useEffect(() => {
    let alive = true;
    async function init() {
      try {
        setLoading(true);
        await load();
      } catch (err) {
        if (!alive) return;
        setError(err.message || "Không tải được lớp học");
      } finally {
        if (alive) setLoading(false);
      }
    }
    init();
    return () => {
      alive = false;
    };
  }, []);

  const filtered = useMemo(() => {
    const keyword = query.trim().toLowerCase();
    return classes.filter((c) => {
      if (!keyword) return true;
      return [c.name, c.course, c.instructor, c.course_code]
        .filter(Boolean)
        .some((v) => String(v).toLowerCase().includes(keyword));
    });
  }, [classes, query]);

  const conflictMessage = useMemo(() => {
    if (!formOpen) return "";
    const day = form.day_of_week ? Number(form.day_of_week) : null;
    const start = form.start_time || "";
    const end = form.end_time || "";
    if (!day || !start || !end) return "";
    const toMin = (t) => {
      const [h, m] = t.split(":").map((v) => Number(v || 0));
      return h * 60 + m;
    };
    const startMin = toMin(start);
    const endMin = toMin(end);
    if (startMin >= endMin) return "Giờ bắt đầu phải trước giờ kết thúc.";

    const sameSemester = (c) => {
      if (form.semester && c.semester && form.semester !== c.semester) return false;
      if (form.year && c.year && Number(form.year) !== Number(c.year)) return false;
      return true;
    };

    const overlaps = (c) => {
      if (!c.start_time || !c.end_time) return false;
      const cStart = toMin(c.start_time);
      const cEnd = toMin(c.end_time);
      return cStart < endMin && cEnd > startMin;
    };

    const conflict = classes.find((c) => {
      if (editing && c.id === editing.id) return false;
      if (!sameSemester(c)) return false;
      if (Number(c.day_of_week) !== day) return false;
      if (!overlaps(c)) return false;
      const roomConflict = form.room && c.room && form.room === c.room && (!form.campus || !c.campus || form.campus === c.campus);
      const instructorConflict = form.instructor_id && c.instructor_id && Number(form.instructor_id) === Number(c.instructor_id);
      return roomConflict || instructorConflict;
    });

    if (conflict) {
      return `Trùng lịch với lớp ${conflict.name}.`;
    }
    return "";
  }, [formOpen, form.day_of_week, form.start_time, form.end_time, form.room, form.campus, form.instructor_id, form.semester, form.year, classes, editing]);

  const openCreate = () => {
    setEditing(null);
    setAutoName(true);
    setForm({
      name: "",
      course_id: courses[0]?.id || "",
      instructor_id: instructors[0]?.id || "",
      semester: "",
      year: "",
      day_of_week: "",
      shift: "",
      start_time: "",
      end_time: "",
      room: "",
      campus: ""
    });
    setFormOpen(true);
  };

  const openEdit = (item) => {
    setEditing(item);
    setAutoName(false);
    setForm({
      name: item.name || "",
      course_id: item.course_id || "",
      instructor_id: item.instructor_id || "",
      semester: item.semester || "",
      year: item.year || "",
      day_of_week: item.day_of_week || "",
      shift: findShiftValue(item.start_time, item.end_time),
      start_time: item.start_time || "",
      end_time: item.end_time || "",
      room: item.room || "",
      campus: item.campus || ""
    });
    setFormOpen(true);
  };

  useEffect(() => {
    if (!formOpen || !autoName) return;
    const course = courses.find((c) => String(c.id) === String(form.course_id));
    const parts = [];
    if (course?.code) parts.push(course.code);
    if (form.semester) parts.push(form.semester);
    if (form.year) parts.push(form.year);
    if (form.shift) parts.push(form.shift);
    const nextName = parts.join("-");
    if (nextName && nextName !== form.name) {
      setForm((prev) => ({ ...prev, name: nextName }));
    }
  }, [formOpen, autoName, form.course_id, form.semester, form.year, form.shift, courses, form.name]);

  const onSubmit = async (e) => {
    e.preventDefault();
    setError("");
    setSuccess("");
    setFormWarning("");
    if (!form.name || !form.course_id) {
      setError("Vui lòng nhập tên lớp và chọn môn học");
      return;
    }
    if (!form.semester || !form.year || !form.day_of_week || !form.shift) {
      setFormWarning("Vui lòng chọn đủ học kỳ, năm, thứ và ca học để tránh sai dữ liệu.");
      return;
    }
    if (!form.room || !form.campus) {
      setFormWarning("Vui lòng chọn phòng và cơ sở để kiểm soát trùng lịch.");
      return;
    }
    if (conflictMessage) {
      setFormWarning(conflictMessage);
      return;
    }

    const payload = {
      name: form.name,
      course_id: Number(form.course_id),
      instructor_id: form.instructor_id ? Number(form.instructor_id) : null,
      semester: form.semester || null,
      year: form.year ? Number(form.year) : null,
      day_of_week: form.day_of_week ? Number(form.day_of_week) : null,
      start_time: form.start_time || null,
      end_time: form.end_time || null,
      room: form.room || null,
      campus: form.campus || null
    };

    try {
      if (editing) {
        await api(`/api/classes/${editing.id}`, { method: "PUT", body: JSON.stringify(payload) });
        setSuccess("Đã cập nhật lớp học");
      } else {
        await api("/api/classes", { method: "POST", body: JSON.stringify(payload) });
        setSuccess("Đã tạo lớp học");
      }
      await load();
      setFormOpen(false);
    } catch (err) {
      setError(err.message || "Không thể lưu lớp học");
    }
  };

  const onDelete = async (item) => {
    if (!window.confirm(`Xóa lớp ${item.name}?`)) return;
    try {
      await api(`/api/classes/${item.id}`, { method: "DELETE" });
      await load();
    } catch (err) {
      setError(err.message || "Không thể xóa lớp học");
    }
  };

  return (
    <div className="page">
      <div className="panel">
        <div className="panel-title">Quản lý lớp học</div>

        <div className="catalog-toolbar">
          <div className="catalog-filters">
            <input
              className="search-input"
              placeholder="Tìm theo tên lớp, môn học, giảng viên..."
              value={query}
              onChange={(e) => setQuery(e.target.value)}
            />
          </div>
          <button className="btn-primary" type="button" onClick={openCreate}>
            Thêm lớp học
          </button>
        </div>

        {loading && <div className="muted">Đang tải dữ liệu...</div>}
        {error && <div className="error">{error}</div>}
        {success && <div className="success">{success}</div>}
        {formWarning && <div className="error">{formWarning}</div>}

        <div className="table-scroll" style={{ marginTop: 16 }}>
          <div className="table">
            <div className="table-row head">
              <div>Lớp</div>
              <div>Môn học</div>
              <div>Giảng viên</div>
              <div>Ca</div>
              <div>Phòng</div>
              <div>Hành động</div>
            </div>
            {filtered.map((c) => (
              <div className="table-row" key={c.id}>
                <div>{c.name}</div>
                <div>{c.course}</div>
                <div>{c.instructor || "—"}</div>
                <div>{c.start_time ? `${c.start_time}-${c.end_time}` : "—"}</div>
                <div>{c.room || "—"}</div>
                <div className="actions-cell">
                  <button className="btn-secondary" onClick={() => openEdit(c)}>Sửa</button>
                  <button className="btn-secondary" onClick={() => onDelete(c)}>Xóa</button>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>

      {formOpen && (
        <div className="modal-overlay form-modal" onClick={() => setFormOpen(false)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-title">{editing ? "Cập nhật lớp học" : "Tạo lớp học"}</div>
            <form className="form-grid" onSubmit={onSubmit}>
              <label>
                Tên lớp
                <input
                  value={form.name}
                  disabled={autoName}
                  onChange={(e) => setForm({ ...form, name: e.target.value })}
                />
                <div style={{ marginTop: 6, fontSize: 12, color: "#6b7280" }}>
                  <label style={{ display: "flex", alignItems: "center", gap: 6 }}>
                    <input
                      type="checkbox"
                      checked={!autoName}
                      onChange={(e) => setAutoName(!e.target.checked)}
                    />
                    Cho phép nhập tay tên lớp
                  </label>
                </div>
              </label>
              <label>
                Môn học
                <select value={form.course_id} onChange={(e) => setForm({ ...form, course_id: e.target.value })}>
                  {courses.map((c) => (
                    <option key={c.id} value={c.id}>{c.code} - {c.title}</option>
                  ))}
                </select>
              </label>
              <label>
                Giảng viên
                <select value={form.instructor_id} onChange={(e) => setForm({ ...form, instructor_id: e.target.value })}>
                  <option value="">Chưa phân công</option>
                  {instructors.map((i) => (
                    <option key={i.id} value={i.id}>{i.full_name}</option>
                  ))}
                </select>
              </label>
              <label>
                Học kỳ
                <select value={form.semester} onChange={(e) => setForm({ ...form, semester: e.target.value })}>
                  <option value="">Chọn học kỳ</option>
                  {semesterOptions.map((s) => (
                    <option key={s} value={s}>{s}</option>
                  ))}
                </select>
              </label>
              <label>
                Năm
                <select value={form.year} onChange={(e) => setForm({ ...form, year: e.target.value })}>
                  <option value="">Chọn năm</option>
                  {[2024, 2025, 2026, 2027, 2028].map((y) => (
                    <option key={y} value={y}>{y}</option>
                  ))}
                </select>
              </label>
              <label>
                Thứ
                <select value={form.day_of_week} onChange={(e) => setForm({ ...form, day_of_week: e.target.value })}>
                  <option value="">Chọn thứ</option>
                  {weekDays.map((d) => (
                    <option key={d.value} value={d.value}>{d.label}</option>
                  ))}
                </select>
              </label>
              <label>
                Ca học
                <select
                  value={form.shift}
                  onChange={(e) => {
                    const value = e.target.value;
                    const shift = shiftOptions.find((s) => s.value === value);
                    setForm({
                      ...form,
                      shift: value,
                      start_time: shift?.start || "",
                      end_time: shift?.end || ""
                    });
                  }}
                >
                  <option value="">Chọn ca</option>
                  {shiftOptions.map((s) => (
                    <option key={s.value} value={s.value}>{s.label}</option>
                  ))}
                </select>
                {conflictMessage && (
                  <div style={{ marginTop: 6, fontSize: 12, color: "#b91c1c" }}>{conflictMessage}</div>
                )}
              </label>
              <label>
                Phòng
                <select value={form.room} onChange={(e) => setForm({ ...form, room: e.target.value })}>
                  <option value="">Chọn phòng</option>
                  {roomOptions.map((r) => (
                    <option key={r} value={r}>{r}</option>
                  ))}
                </select>
              </label>
              <label>
                Cơ sở
                <select value={form.campus} onChange={(e) => setForm({ ...form, campus: e.target.value })}>
                  <option value="">Chọn cơ sở</option>
                  {campusOptions.map((c) => (
                    <option key={c} value={c}>{c}</option>
                  ))}
                </select>
              </label>
              <div className="form-actions">
                <button className="btn-primary" type="submit">Lưu</button>
                <button className="btn-secondary" type="button" onClick={() => setFormOpen(false)}>Hủy</button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
