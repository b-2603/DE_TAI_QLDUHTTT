import React, { useEffect, useState } from "react";
import { api } from "../../api.js";

export default function StudentCourses() {
  const [courses, setCourses] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    let alive = true;
    async function load() {
      try {
        setLoading(true);
        const res = await api("/api/enrollments/my");
        if (!alive) return;
        setCourses(res.data || []);
      } catch (err) {
        if (!alive) return;
        setError(err.message || "Không tải được danh sách môn học");
      } finally {
        if (alive) setLoading(false);
      }
    }
    load();
    return () => {
      alive = false;
    };
  }, []);

  return (
    <div className="page">
      <div className="panel">
        <div className="panel-title">Danh sách khóa học</div>
        {loading && <div className="muted">Đang tải dữ liệu...</div>}
        {error && <div className="error">{error}</div>}
        {!loading && !error && courses.length === 0 && (
          <div className="muted">Chưa có khóa học nào.</div>
        )}
        {!loading && !error && courses.length > 0 && (
          <div className="course-grid">
            {courses.map((c) => (
              <div className="course-card" key={c.id}>
                <div className="course-title">{c.title}</div>
                <div className="course-sub">Mã môn: {c.code}</div>
                <div className="course-sub">
                  Giảng viên: {c.instructor || "Chưa phân công"}
                </div>
                <div className="progress">
                  <div className="progress-bar" style={{ width: `${c.progress || 0}%` }} />
                </div>
                <div className="course-meta">Tiến độ {c.progress || 0}%</div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
