import React, { useEffect, useState } from "react";
import { api } from "../../api.js";

export default function TrainingOverview() {
  const [summary, setSummary] = useState({ avgProgress: 0, avgGrade: 0, courseCount: 0 });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    let alive = true;
    async function load() {
      try {
        setLoading(true);
        const res = await api("/api/reports/learning?range=30d");
        if (!alive) return;
        const courses = res.data?.courses || [];
        const avgProgress = courses.length
          ? Math.round(courses.reduce((sum, c) => sum + (c.avg_progress || 0), 0) / courses.length)
          : 0;
        const grades = courses.map((c) => c.avg_grade).filter((g) => g !== null && g !== undefined);
        const avgGrade = grades.length
          ? Math.round(grades.reduce((sum, g) => sum + g, 0) / grades.length * 10) / 10
          : 0;
        setSummary({ avgProgress, avgGrade, courseCount: courses.length });
      } catch (err) {
        if (!alive) return;
        setError(err.message || "Không tải được dữ liệu tổng quan");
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
        <div className="panel-title">Theo dõi tổng quan</div>
        {loading && <div className="muted">Đang tải dữ liệu...</div>}
        {error && <div className="error">{error}</div>}

        {!loading && !error && (
          <div className="list">
            <div className="list-row">
              <div className="list-title">Tỉ lệ hoàn thành</div>
              <div className="pill soft">{summary.avgProgress}%</div>
            </div>
            <div className="list-row">
              <div className="list-title">Điểm trung bình</div>
              <div className="pill soft">{summary.avgGrade || "--"}</div>
            </div>
            <div className="list-row">
              <div className="list-title">Số môn đang theo dõi</div>
              <div className="pill soft">{summary.courseCount}</div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
