import React, { useEffect, useMemo, useState } from "react";
import { api } from "../../api.js";

export default function StudentGrades() {
  const [courses, setCourses] = useState([]);
  const [submissions, setSubmissions] = useState([]);
  const [attempts, setAttempts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    let alive = true;
    async function load() {
      try {
        setLoading(true);
        const [enrollRes, subRes, attemptRes] = await Promise.all([
          api("/api/enrollments/my"),
          api("/api/submissions/my"),
          api("/api/exams/attempts/my")
        ]);
        if (!alive) return;
        setCourses(enrollRes.data || []);
        setSubmissions(subRes.data || []);
        setAttempts(attemptRes.data || []);
      } catch (err) {
        if (!alive) return;
        setError(err.message || "Không tải được điểm số");
      } finally {
        if (alive) setLoading(false);
      }
    }
    load();
    return () => {
      alive = false;
    };
  }, []);

  const rows = useMemo(() => {
    const byCourse = new Map();
    submissions.forEach((s) => {
      if (!s.course_id) return;
      const entry = byCourse.get(s.course_id) || { assignmentScores: [], examScores: [] };
      if (typeof s.score === "number") entry.assignmentScores.push(s.score);
      byCourse.set(s.course_id, entry);
    });

    attempts.forEach((a) => {
      const entry = byCourse.get(a.course_id) || { assignmentScores: [], examScores: [] };
      if (typeof a.score === "number") entry.examScores.push(a.score);
      byCourse.set(a.course_id, entry);
    });

    return courses.map((c) => {
      const entry = byCourse.get(c.course_id) || { assignmentScores: [], examScores: [] };
      const avgAssign = entry.assignmentScores.length
        ? Math.round((entry.assignmentScores.reduce((a, b) => a + b, 0) / entry.assignmentScores.length) * 10) / 10
        : null;
      const avgExam = entry.examScores.length
        ? Math.round((entry.examScores.reduce((a, b) => a + b, 0) / entry.examScores.length) * 10) / 10
        : null;
      const total = avgAssign !== null || avgExam !== null
        ? Math.round(((avgAssign || 0) * 0.4 + (avgExam || 0) * 0.6) * 10) / 10
        : null;
      return {
        id: c.id,
        title: c.title,
        avgAssign,
        avgExam,
        total,
        finalGrade: c.final_grade
      };
    });
  }, [courses, submissions, attempts]);

  return (
    <div className="page">
      <div className="panel">
        <div className="panel-title">Điểm số</div>
        {loading && <div className="muted">Đang tải dữ liệu...</div>}
        {error && <div className="error">{error}</div>}
        {!loading && !error && rows.length === 0 && (
          <div className="muted">Chưa có dữ liệu điểm.</div>
        )}
        {!loading && !error && rows.length > 0 && (
          <div className="table">
            <div className="table-row head">
              <div>Môn học</div>
              <div>Điểm bài tập TB</div>
              <div>Điểm kiểm tra TB</div>
              <div>Tổng kết (40/60)</div>
            </div>
            {rows.map((g) => (
              <div className="table-row" key={g.id}>
                <div>{g.title}</div>
                <div>{g.avgAssign !== null ? g.avgAssign : "--"}</div>
                <div>{g.avgExam !== null ? g.avgExam : "--"}</div>
                <div>{g.total !== null ? g.total : (g.finalGrade ?? "--")}</div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
