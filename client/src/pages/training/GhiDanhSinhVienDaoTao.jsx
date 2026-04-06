import React, { useEffect, useState } from "react";
import { api } from "../../api.js";

export default function GhiDanhSinhVienDaoTao() {
  const [enrollments, setEnrollments] = useState([]);
  const [students, setStudents] = useState([]);
  const [courses, setCourses] = useState([]);
  const [form, setForm] = useState({ student_id: "", course_id: "" });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  const load = async () => {
    const [enrollRes, studentRes, courseRes] = await Promise.all([
      api("/api/enrollments"),
      api("/api/users/students"),
      api("/api/courses")
    ]);
    setEnrollments(enrollRes.data || []);
    setStudents(studentRes.data || []);
    setCourses(courseRes.data || []);
  };

  useEffect(() => {
    let alive = true;
    async function init() {
      try {
        setLoading(true);
        await load();
      } catch (err) {
        if (!alive) return;
        setError(err.message || "Không tải được ghi danh");
      } finally {
        if (alive) setLoading(false);
      }
    }
    init();
    return () => { alive = false; };
  }, []);

  const onSubmit = async (e) => {
    e.preventDefault();
    setError("");
    setSuccess("");
    if (!form.student_id || !form.course_id) {
      setError("Vui lòng chọn sinh viên và môn học");
      return;
    }

    try {
      await api("/api/enrollments", {
        method: "POST",
        body: JSON.stringify({
          student_id: Number(form.student_id),
          course_id: Number(form.course_id)
        })
      });
      setSuccess("Đã ghi danh");
      await load();
    } catch (err) {
      setError(err.message || "Ghi danh thất bại");
    }
  };

  const onDelete = async (item) => {
    if (!window.confirm("Xóa ghi danh này?")) return;
    try {
      await api(`/api/enrollments/${item.id}`, { method: "DELETE" });
      await load();
    } catch (err) {
      setError(err.message || "Không thể xóa ghi danh");
    }
  };

  return (
    <div className="page">
      <div className="panel">
        <div className="panel-title">Ghi danh sinh viên</div>
        {loading && <div className="muted">Đang tải dữ liệu...</div>}
        {error && <div className="error">{error}</div>}
        {success && <div className="success">{success}</div>}

        <form className="form-grid" onSubmit={onSubmit}>
          <label>
            Sinh viên
            <select value={form.student_id} onChange={(e) => setForm({ ...form, student_id: e.target.value })}>
              <option value="">Chọn sinh viên</option>
              {students.map((s) => (
                <option key={s.id} value={s.id}>{s.code} - {s.full_name}</option>
              ))}
            </select>
          </label>
          <label>
            Môn học
            <select value={form.course_id} onChange={(e) => setForm({ ...form, course_id: e.target.value })}>
              <option value="">Chọn môn học</option>
              {courses.map((c) => (
                <option key={c.id} value={c.id}>{c.code} - {c.title}</option>
              ))}
            </select>
          </label>
          <button className="btn-primary" type="submit">Ghi danh</button>
        </form>

        <div className="table-scroll" style={{ marginTop: 16 }}>
          <div className="table">
            <div className="table-row head">
              <div>Sinh viên</div>
              <div>Môn học</div>
              <div>Tiến độ</div>
              <div>Hành động</div>
            </div>
            {enrollments.map((e) => (
              <div className="table-row" key={e.id}>
                <div>{e.student}</div>
                <div>{e.course_code} - {e.course_title}</div>
                <div>{e.progress || 0}%</div>
                <div className="actions-cell">
                  <button className="btn-secondary" onClick={() => onDelete(e)}>Xóa</button>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
