import React, { useEffect, useMemo, useState } from "react";
import InfoCard from "../../components/InfoCard.jsx";
import { api } from "../../api.js";

export default function StudentProgress() {
  const [courses, setCourses] = useState([]);
  const [submissions, setSubmissions] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    let alive = true;
    async function load() {
      try {
        setLoading(true);
        const [enrollRes, subRes] = await Promise.all([
          api("/api/enrollments/my"),
          api("/api/submissions/my")
        ]);
        if (!alive) return;
        setCourses(enrollRes.data || []);
        setSubmissions(subRes.data || []);
      } catch (err) {
        if (!alive) return;
        setError(err.message || "Không tải được tiến độ học tập");
      } finally {
        if (alive) setLoading(false);
      }
    }
    load();
    return () => {
      alive = false;
    };
  }, []);

  const stats = useMemo(() => {
    const avgProgress = courses.length
      ? Math.round(courses.reduce((sum, c) => sum + (c.progress || 0), 0) / courses.length)
      : 0;
    const gradedCount = submissions.filter((s) => s.status === "graded").length;
    const submittedCount = submissions.filter((s) => s.status === "submitted").length;
    return { avgProgress, gradedCount, submittedCount };
  }, [courses, submissions]);

  return (
    <div className="page">
      {loading && <div className="muted">Đang tải dữ liệu...</div>}
      {error && <div className="error">{error}</div>}

      {!loading && !error && (
        <>
          <div className="grid-2">
            <InfoCard title="Tiến độ trung bình" value={`${stats.avgProgress}%`} note="Tất cả môn học" />
            <InfoCard
              title="Bài đã chấm"
              value={`${stats.gradedCount}/${stats.gradedCount + stats.submittedCount}`}
              note="Theo bài nộp"
            />
          </div>
          <div className="panel">
            <div className="panel-title">Trạng thái hoàn thành khóa học</div>
            <div className="list">
              {courses.length === 0 && <div className="muted">Chưa có khóa học.</div>}
              {courses.map((c) => {
                const status = (c.progress || 0) >= 80 || (c.final_grade || 0) >= 5 ? "Đạt" : "Đang học";
                return (
                  <div className="list-row" key={c.id}>
                    <div className="list-title">{c.title}</div>
                    <div className={`pill ${status === "Đạt" ? "success" : "soft"}`}>{status}</div>
                  </div>
                );
              })}
            </div>
          </div>
        </>
      )}
    </div>
  );
}
