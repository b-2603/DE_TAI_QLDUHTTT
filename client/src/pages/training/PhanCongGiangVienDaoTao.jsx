import React, { useEffect, useState } from "react";
import { api } from "../../api.js";

export default function TrainingAssign() {
  const [courses, setCourses] = useState([]);
  const [instructors, setInstructors] = useState([]);
  const [courseId, setCourseId] = useState("");
  const [instructorId, setInstructorId] = useState("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");

  useEffect(() => {
    let alive = true;
    async function load() {
      try {
        setLoading(true);
        const [courseRes, instructorRes] = await Promise.all([
          api("/api/courses"),
          api("/api/users/instructors")
        ]);
        if (!alive) return;
        setCourses(courseRes.data || []);
        setInstructors(instructorRes.data || []);
        if ((courseRes.data || []).length > 0) {
          setCourseId(String(courseRes.data[0].id));
          setInstructorId(String(courseRes.data[0].instructor_id || ""));
        }
      } catch (err) {
        if (!alive) return;
        setError(err.message || "Không tải được dữ liệu phân công");
      } finally {
        if (alive) setLoading(false);
      }
    }
    load();
    return () => {
      alive = false;
    };
  }, []);

  const onSave = async () => {
    try {
      setMessage("");
      await api(`/api/courses/${courseId}`, {
        method: "PUT",
        body: JSON.stringify({
          instructor_id: instructorId ? Number(instructorId) : null
        })
      });
      setMessage("Đã lưu phân công");
    } catch (err) {
      setError(err.message || "Lưu phân công thất bại");
    }
  };

  return (
    <div className="page">
      <div className="panel">
        <div className="panel-title">Phân công giảng viên</div>
        {loading && <div className="muted">Đang tải dữ liệu...</div>}
        {error && <div className="error">{error}</div>}
        {message && <div className="success">{message}</div>}

        {!loading && !error && (
          <div className="form-grid">
            <label>
              Môn học
              <select
                value={courseId}
                onChange={(e) => {
                  const id = e.target.value;
                  setCourseId(id);
                  const found = courses.find((c) => String(c.id) === String(id));
                  setInstructorId(String(found?.instructor_id || ""));
                }}
              >
                {courses.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.code} - {c.title}
                  </option>
                ))}
              </select>
            </label>
            <label>
              Giảng viên
              <select
                value={instructorId}
                onChange={(e) => setInstructorId(e.target.value)}
              >
                <option value="">Chưa phân công</option>
                {instructors.map((i) => (
                  <option key={i.id} value={i.id}>
                    {i.full_name}
                  </option>
                ))}
              </select>
            </label>
            <button className="btn-primary" onClick={onSave}>
              Lưu phân công
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
