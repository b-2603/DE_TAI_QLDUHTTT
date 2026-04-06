import React, { useEffect, useMemo, useState } from "react";
import { api } from "../../api.js";

export default function StudentLessons() {
  const [courses, setCourses] = useState([]);
  const [selectedCourse, setSelectedCourse] = useState("");
  const [lessons, setLessons] = useState([]);
  const [progress, setProgress] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    let alive = true;
    async function loadCourses() {
      try {
        setLoading(true);
        const res = await api("/api/enrollments/my");
        if (!alive) return;
        const data = res.data || [];
        setCourses(data);
        if (data.length > 0) {
          setSelectedCourse(String(data[0].course_id));
        }
      } catch (err) {
        if (!alive) return;
        setError(err.message || "Không tải được danh sách khóa học");
      } finally {
        if (alive) setLoading(false);
      }
    }
    loadCourses();
    return () => {
      alive = false;
    };
  }, []);

  const loadLessons = async (courseId) => {
    const [lessonRes, progressRes] = await Promise.all([
      api(`/api/lessons?course_id=${courseId}`),
      api(`/api/lessons/progress?course_id=${courseId}`)
    ]);
    setLessons(lessonRes.data || []);
    setProgress(progressRes.data || []);
  };

  useEffect(() => {
    let alive = true;
    async function load() {
      if (!selectedCourse) return;
      try {
        await loadLessons(selectedCourse);
      } catch (err) {
        if (!alive) return;
        setError(err.message || "Không tải được bài học");
      }
    }
    load();
    return () => {
      alive = false;
    };
  }, [selectedCourse]);

  const viewedSet = useMemo(() => new Set(progress.map((p) => p.lesson_id)), [progress]);

  const openLesson = async (lesson) => {
    if (lesson.content_url) {
      window.open(lesson.content_url, "_blank", "noopener,noreferrer");
    }
    try {
      await api(`/api/lessons/${lesson.id}/view`, { method: "POST" });
      await loadLessons(selectedCourse);
    } catch (err) {
      setError(err.message || "Không thể cập nhật trạng thái bài học");
    }
  };

  return (
    <div className="page">
      <div className="panel">
        <div className="panel-title">Nội dung học tập</div>
        {loading && <div className="muted">Đang tải dữ liệu...</div>}
        {error && <div className="error">{error}</div>}
        {!loading && !error && courses.length > 0 && (
          <div className="form-grid" style={{ marginBottom: 16 }}>
            <label>
              Chọn môn học
              <select
                value={selectedCourse}
                onChange={(e) => setSelectedCourse(e.target.value)}
              >
                {courses.map((c) => (
                  <option key={c.id} value={c.course_id}>
                    {c.code} - {c.title}
                  </option>
                ))}
              </select>
            </label>
          </div>
        )}

        {!loading && !error && lessons.length === 0 && (
          <div className="muted">Chưa có bài học nào.</div>
        )}

        {!loading && !error && lessons.length > 0 && (
          <div className="list">
            {lessons.map((l) => (
              <div className="list-row" key={l.id}>
                <div>
                  <div className="list-title">{l.title}</div>
                  <div className="list-sub">Loại: {l.type}</div>
                </div>
                <div style={{ display: "flex", gap: 8, alignItems: "center" }}>
                  <div className={`pill ${viewedSet.has(l.id) ? "success" : "soft"}`}>
                    {viewedSet.has(l.id) ? "Đã xem" : "Chưa xem"}
                  </div>
                  <button className="btn-secondary" onClick={() => openLesson(l)}>
                    Mở bài học
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
