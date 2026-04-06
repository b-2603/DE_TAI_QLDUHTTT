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

const statusLabels = {
  pending: "Chờ duyệt",
  approved: "Đã duyệt",
  rejected: "Từ chối"
};

export default function DangKyGiangDay() {
  const [courses, setCourses] = useState([]);
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [formOpen, setFormOpen] = useState(false);
  const [editing, setEditing] = useState(null);
  const [form, setForm] = useState({
    course_id: "",
    day_of_week: "",
    shift: "",
    start_time: "",
    end_time: "",
    note: ""
  });

  const loadCourses = async () => {
    const data = await api("/api/courses");
    setCourses(data.data || []);
  };

  const loadRegistrations = async () => {
    setLoading(true);
    setError("");
    try {
      const data = await api("/api/teaching-registrations");
      setItems(data.data || []);
    } catch (err) {
      setError(err.message || "Không tải được đăng ký");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadCourses();
    loadRegistrations();
  }, []);

  const openForm = () => {
    setError("");
    setSuccess("");
    setEditing(null);
    setForm({
      course_id: "",
      day_of_week: "",
      shift: "",
      start_time: "",
      end_time: "",
      note: ""
    });
    setFormOpen(true);
  };

  const openEdit = (item) => {
    setError("");
    setSuccess("");
    setEditing(item);
    setForm({
      course_id: item.course_id || "",
      day_of_week: item.day_of_week || "",
      shift: item.shift || "",
      start_time: item.start_time || "",
      end_time: item.end_time || "",
      note: item.note || ""
    });
    setFormOpen(true);
  };

  const closeForm = () => setFormOpen(false);

  const onSubmit = async (e) => {
    e.preventDefault();
    setError("");
    setSuccess("");

    if (!form.course_id || !form.shift) {
      setError("Vui lòng chọn môn học và ca dạy");
      return;
    }

    try {
      const payload = {
        course_id: Number(form.course_id),
        day_of_week: form.day_of_week ? Number(form.day_of_week) : null,
        shift: form.shift,
        start_time: form.start_time,
        end_time: form.end_time,
        note: form.note
      };
      if (editing) {
        await api(`/api/teaching-registrations/${editing.id}`, {
          method: "PUT",
          body: JSON.stringify(payload)
        });
        setSuccess("Đã cập nhật đăng ký");
      } else {
        await api("/api/teaching-registrations", {
          method: "POST",
          body: JSON.stringify(payload)
        });
        setSuccess("Đã gửi đăng ký");
      }
      setFormOpen(false);
      await loadRegistrations();
    } catch (err) {
      setError(err.message || "Không thể gửi đăng ký");
    }
  };

  const onCancel = async (item) => {
    if (!window.confirm(`Hủy đăng ký môn ${item.course_code}?`)) return;
    setError("");
    setSuccess("");
    try {
      await api(`/api/teaching-registrations/${item.id}`, { method: "DELETE" });
      setSuccess("Đã hủy đăng ký");
      await loadRegistrations();
    } catch (err) {
      setError(err.message || "Không thể hủy đăng ký");
    }
  };

  const sorted = useMemo(
    () => [...items].sort((a, b) => new Date(b.created_at) - new Date(a.created_at)),
    [items]
  );

  return (
    <div className="page">
      <div className="panel">
        <div className="panel-title">Đăng ký ca dạy</div>

        <div className="catalog-toolbar">
          <div className="catalog-filters">
            <div className="list-sub">Đăng ký môn dạy và ca dạy để admin sắp xếp lớp học.</div>
          </div>
          <button className="btn-primary" type="button" onClick={openForm}>
            Tạo đăng ký
          </button>
        </div>

        {error && <div className="error" style={{ marginTop: 12 }}>{error}</div>}
        {success && <div className="success" style={{ marginTop: 12 }}>{success}</div>}

        <div className="table-scroll" style={{ marginTop: 18 }}>
          <div className="table registration-table">
            <div className="table-row head">
              <div>Môn học</div>
              <div>Thứ</div>
              <div>Ca dạy</div>
              <div>Trạng thái</div>
              <div>Hành động</div>
            </div>
            {loading ? (
              <div className="list-row">
                <div className="list-title">Đang tải dữ liệu...</div>
              </div>
            ) : sorted.length === 0 ? (
              <div className="list-row">
                <div className="list-title">Chưa có đăng ký</div>
              </div>
            ) : (
              sorted.map((item) => (
                <div className="table-row" key={item.id}>
                  <div>
                    <div className="list-title">{item.course_title}</div>
                    <div className="list-sub">{item.course_code}</div>
                  </div>
                  <div>{weekDays.find((d) => d.value === item.day_of_week)?.label || "—"}</div>
                  <div>{item.start_time ? `${item.start_time} - ${item.end_time}` : item.shift || "—"}</div>
                  <div>
                    <span className={`status-pill ${item.status}`}>{statusLabels[item.status] || item.status}</span>
                  </div>
                  <div className="actions-cell">
                    {item.status === "pending" ? (
                      <>
                        <button className="btn-secondary" type="button" onClick={() => openEdit(item)}>
                          Chỉnh sửa
                        </button>
                        <button className="btn-secondary" type="button" onClick={() => onCancel(item)}>
                          Hủy
                        </button>
                      </>
                    ) : (
                      <span className="list-sub">—</span>
                    )}
                  </div>
                </div>
              ))
            )}
          </div>
        </div>
      </div>

      {formOpen && (
        <div className="modal-overlay form-modal" onClick={closeForm}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-title">{editing ? "Cập nhật đăng ký" : "Tạo đăng ký giảng dạy"}</div>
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
                    <option key={c.id} value={c.id}>{c.code} - {c.title}</option>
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
                Ca dạy
                <select
                  value={form.shift}
                  onChange={(e) => {
                    const shift = shiftOptions.find((s) => s.value === e.target.value);
                    setForm({
                      ...form,
                      shift: e.target.value,
                      start_time: shift?.start || "",
                      end_time: shift?.end || ""
                    });
                  }}
                  required
                >
                  <option value="">Chọn ca dạy</option>
                  {shiftOptions.map((s) => (
                    <option key={s.value} value={s.value}>{s.label}</option>
                  ))}
                </select>
              </label>
              <label>
                Ghi chú
                <textarea
                  rows={3}
                  value={form.note}
                  onChange={(e) => setForm({ ...form, note: e.target.value })}
                  placeholder="Yêu cầu đặc biệt (nếu có)"
                />
              </label>
              <div className="form-actions">
                <button className="btn-primary" type="submit">
                  {editing ? "Lưu thay đổi" : "Gửi đăng ký"}
                </button>
                <button className="btn-secondary" type="button" onClick={closeForm}>Hủy</button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
