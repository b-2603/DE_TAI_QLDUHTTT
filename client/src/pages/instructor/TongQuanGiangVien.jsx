import React, { useEffect, useMemo, useState } from "react";
import InfoCard from "../../components/InfoCard.jsx";
import { api, getUser } from "../../api.js";

export default function InstructorDashboard() {
  const [courses, setCourses] = useState([]);
  const [classes, setClasses] = useState([]);
  const [pendingSubmissions, setPendingSubmissions] = useState([]);
  const [progressRows, setProgressRows] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    let alive = true;
    async function load() {
      try {
        setLoading(true);
        const [courseRes, classRes, pendingRes, progressRes] = await Promise.all([
          api("/api/courses"),
          api("/api/classes"),
          api("/api/submissions/pending"),
          api("/api/enrollments/progress")
        ]);
        if (!alive) return;
        setCourses(courseRes.data || []);
        setClasses(classRes.data || []);
        setPendingSubmissions(pendingRes.data || []);
        setProgressRows(progressRes.data || []);
      } catch (err) {
        if (!alive) return;
        setError(err.message || "Không tải được dữ liệu giảng viên");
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
    const user = getUser();
    const myCourses = courses.filter((c) => String(c.instructor_id) === String(user?.id));
    const myClasses = classes.filter((c) => String(c.instructor_id) === String(user?.id));
    const uniqueStudents = new Set(progressRows.map((r) => r.student_id)).size;
    return { myCourses, myClasses, uniqueStudents };
  }, [courses, classes, progressRows]);

  return (
    <div className="page">
      {loading && <div className="muted">Đang tải dữ liệu...</div>}
      {error && <div className="error">{error}</div>}

      {!loading && !error && (
        <>
          <div className="grid-3">
            <InfoCard
              title="Khóa học phụ trách"
              value={String(stats.myCourses.length)}
              note={`${stats.myClasses.length} lớp đang mở`}
            />
            <InfoCard
              title="Bài kiểm tra cần chấm"
              value={String(pendingSubmissions.length)}
              note="Theo bài nộp mới"
            />
            <InfoCard
              title="Sinh viên đang học"
              value={String(stats.uniqueStudents)}
              note="Theo lớp phụ trách"
            />
          </div>
          <div className="panel">
            <div className="panel-title">Hoạt động gần đây</div>
            <div className="list">
              {pendingSubmissions.length === 0 && (
                <div className="muted">Chưa có bài nộp mới.</div>
              )}
              {pendingSubmissions.slice(0, 6).map((s) => (
                <div className="list-row" key={`${s.student}-${s.assignment}`}>
                  <div>
                    <div className="list-title">{s.assignment}</div>
                    <div className="list-sub">Sinh viên: {s.student}</div>
                  </div>
                  <div className="pill soft">Chờ chấm</div>
                </div>
              ))}
            </div>
          </div>
        </>
      )}
    </div>
  );
}
