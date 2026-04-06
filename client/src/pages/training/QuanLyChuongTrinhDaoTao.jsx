import React, { useEffect, useState } from "react";
import { api } from "../../api.js";

const campusOptions = ["Cơ sở 1", "Cơ sở 2", "Cơ sở 3"];
const roomOptions = ["A101", "A203", "B105", "B202", "C301", "C402", "D201", "E105"];
const shiftOptions = [
  { value: "CA1", label: "Ca 1 (07:30 - 10:00)", start: "07:30", end: "10:00" },
  { value: "CA2", label: "Ca 2 (10:00 - 12:30)", start: "10:00", end: "12:30" },
  { value: "CA3", label: "Ca 3 (13:30 - 16:00)", start: "13:30", end: "16:00" },
  { value: "CA4", label: "Ca 4 (18:00 - 20:30)", start: "18:00", end: "20:30" }
];

export default function TrainingProgram() {
  const [courses, setCourses] = useState([]);
  const [instructors, setInstructors] = useState([]);
  const [edits, setEdits] = useState({});
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");

  const load = async () => {
    const [courseRes, instructorRes] = await Promise.all([
      api("/api/courses"),
      api("/api/users/instructors")
    ]);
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
        setError(err.message || "Không tải được chương trình đào tạo");
      } finally {
        if (alive) setLoading(false);
      }
    }
    init();
    return () => {
      alive = false;
    };
  }, []);

  const updateField = (id, field, value) => {
    setEdits((prev) => ({
      ...prev,
      [id]: { ...(prev[id] || {}), [field]: value }
    }));
  };

  const onSave = async (course) => {
    try {
      setMessage("");
    const payload = edits[course.id] || {};
    await api(`/api/courses/${course.id}`, {
      method: "PUT",
      body: JSON.stringify({
        instructor_id: payload.instructor_id || course.instructor_id,
        campus: payload.campus ?? course.campus,
        room: payload.room ?? course.room,
        shift: payload.shift ?? course.shift,
        start_time: payload.start_time ?? course.start_time,
        end_time: payload.end_time ?? course.end_time
      })
    });
      setMessage("Cập nhật thành công");
      await load();
    } catch (err) {
      setError(err.message || "Cập nhật thất bại");
    }
  };

  return (
    <div className="page">
      <div className="panel">
        <div className="panel-title">Quản lý chương trình đào tạo</div>
        {loading && <div className="muted">Đang tải dữ liệu...</div>}
        {error && <div className="error">{error}</div>}
        {message && <div className="success">{message}</div>}

        {!loading && !error && courses.length === 0 && (
          <div className="muted">Chưa có môn học.</div>
        )}

        {!loading && !error && courses.length > 0 && (
          <div className="list">
            {courses.map((c) => (
              <div className="list-row" key={c.id} style={{ alignItems: "flex-start" }}>
                <div style={{ flex: 1 }}>
                  <div className="list-title">{c.code} - {c.title}</div>
                  <div className="list-sub">Giảng viên: {c.instructor || "Chưa phân công"}</div>
                  <div className="form-grid" style={{ marginTop: 12 }}>
                    <label>
                      Giảng viên
                      <select
                        value={edits[c.id]?.instructor_id ?? c.instructor_id ?? ""}
                        onChange={(e) => {
                          const value = e.target.value;
                          updateField(c.id, "instructor_id", value ? Number(value) : null);
                        }}
                      >
                        <option value="">Chưa phân công</option>
                        {instructors.map((i) => (
                          <option key={i.id} value={i.id}>
                            {i.full_name}
                          </option>
                        ))}
                      </select>
                    </label>
                    <label>
                      Cơ sở
                      <select
                        value={edits[c.id]?.campus ?? c.campus ?? ""}
                        onChange={(e) => updateField(c.id, "campus", e.target.value)}
                      >
                        <option value="">Chọn cơ sở</option>
                        {campusOptions.map((campus) => (
                          <option key={campus} value={campus}>{campus}</option>
                        ))}
                      </select>
                    </label>
                    <label>
                      Phòng
                      <select
                        value={edits[c.id]?.room ?? c.room ?? ""}
                        onChange={(e) => updateField(c.id, "room", e.target.value)}
                      >
                        <option value="">Chọn phòng</option>
                        {roomOptions.map((room) => (
                          <option key={room} value={room}>{room}</option>
                        ))}
                      </select>
                    </label>
                    <label>
                      Ca học
                      <select
                        value={edits[c.id]?.shift ?? c.shift ?? ""}
                        onChange={(e) => {
                          const value = e.target.value;
                          const shift = shiftOptions.find((s) => s.value === value);
                          updateField(c.id, "shift", value);
                          updateField(c.id, "start_time", shift?.start || "");
                          updateField(c.id, "end_time", shift?.end || "");
                        }}
                      >
                        <option value="">Chọn ca</option>
                        {shiftOptions.map((s) => (
                          <option key={s.value} value={s.value}>{s.label}</option>
                        ))}
                      </select>
                    </label>
                    <label>
                      Bắt đầu
                      <input value={edits[c.id]?.start_time ?? c.start_time ?? ""} disabled />
                    </label>
                    <label>
                      Kết thúc
                      <input value={edits[c.id]?.end_time ?? c.end_time ?? ""} disabled />
                    </label>
                  </div>
                </div>
                <button className="btn-secondary" onClick={() => onSave(c)}>Cập nhật</button>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
