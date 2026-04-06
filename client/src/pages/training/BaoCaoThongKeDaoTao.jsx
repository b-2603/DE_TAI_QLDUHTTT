import React, { useEffect, useMemo, useState } from "react";
import { api } from "../../api.js";

function downloadCsv(filename, rows) {
  const csv = rows.map((r) => r.map((v) => `"${String(v).replace(/"/g, '""')}"`).join(",")).join("\n");
  const blob = new Blob(["\ufeff", csv], { type: "text/csv;charset=utf-8;" });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = filename;
  link.click();
  URL.revokeObjectURL(url);
}

export default function TrainingReports() {
  const [learning, setLearning] = useState([]);
  const [activity, setActivity] = useState(null);
  const [range, setRange] = useState("30d");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    let alive = true;
    async function load() {
      try {
        setLoading(true);
        const [learnRes, activityRes] = await Promise.all([
          api(`/api/reports/learning?range=${range}`),
          api(`/api/reports/activity?range=${range}`)
        ]);
        if (!alive) return;
        setLearning(learnRes.data?.courses || []);
        setActivity(activityRes.data || null);
      } catch (err) {
        if (!alive) return;
        setError(err.message || "Không tải được báo cáo thống kê");
      } finally {
        if (alive) setLoading(false);
      }
    }
    load();
    return () => {
      alive = false;
    };
  }, [range]);

  const totals = useMemo(() => {
    const courseCount = learning.length;
    const studentCount = learning.reduce((sum, c) => sum + (c.student_count || 0), 0);
    const avgProgress = courseCount
      ? Math.round(learning.reduce((sum, c) => sum + (c.avg_progress || 0), 0) / courseCount)
      : 0;
    return { courseCount, studentCount, avgProgress };
  }, [learning]);

  const exportLearning = () => {
    if (!learning.length) return;
    downloadCsv(
      "bao-cao-hoc-tap.csv",
      [["Code", "Title", "Student Count", "Avg Progress", "Avg Grade"],
        ...learning.map((c) => [c.code, c.title, c.student_count, c.avg_progress, c.avg_grade ?? ""]) ]
    );
  };

  const exportActivity = () => {
    if (!activity?.timeline?.length) return;
    downloadCsv(
      "bao-cao-hoat-dong.csv",
      [["Type", "Title", "Meta", "Created At"],
        ...activity.timeline.map((t) => [t.type, t.title, t.meta, t.created_at])]
    );
  };

  const printPdf = () => {
    window.print();
  };

  return (
    <div className="page">
      <div className="panel">
        <div className="panel-title">Báo cáo thống kê nâng cao</div>
        <div className="catalog-toolbar">
          <div className="catalog-filters">
            <select value={range} onChange={(e) => setRange(e.target.value)}>
              <option value="7d">7 ngày</option>
              <option value="30d">30 ngày</option>
              <option value="90d">90 ngày</option>
              <option value="365d">1 năm</option>
            </select>
          </div>
          <div className="catalog-filters">
            <button className="btn-secondary" onClick={exportLearning}>Xuất CSV học tập</button>
            <button className="btn-secondary" onClick={exportActivity}>Xuất CSV hoạt động</button>
            <button className="btn-primary" onClick={printPdf}>In/PDF</button>
          </div>
        </div>

        {loading && <div className="muted">Đang tải dữ liệu...</div>}
        {error && <div className="error">{error}</div>}

        {!loading && !error && (
          <>
            <div className="grid-3" style={{ marginTop: 12 }}>
              <div className="card">
                <div className="card-title">Số môn</div>
                <div className="card-value">{totals.courseCount}</div>
                <div className="card-note">Trong phạm vi</div>
              </div>
              <div className="card">
                <div className="card-title">Tổng SV</div>
                <div className="card-value">{totals.studentCount}</div>
                <div className="card-note">Đã ghi danh</div>
              </div>
              <div className="card">
                <div className="card-title">Tiến độ TB</div>
                <div className="card-value">{totals.avgProgress}%</div>
                <div className="card-note">Toàn hệ</div>
              </div>
            </div>

            <div className="panel" style={{ marginTop: 16 }}>
              <div className="panel-title">Biểu đồ tiến độ theo môn</div>
              <div className="list">
                {learning.slice(0, 8).map((c) => (
                  <div className="list-row" key={c.id} style={{ alignItems: "center" }}>
                    <div style={{ minWidth: 220 }}>
                      <div className="list-title">{c.code} - {c.title}</div>
                      <div className="list-sub">SV: {c.student_count}</div>
                    </div>
                    <div style={{ flex: 1, padding: "0 12px" }}>
                      <div className="progress">
                        <div className="progress-bar" style={{ width: `${c.avg_progress || 0}%` }} />
                      </div>
                    </div>
                    <div className="pill soft">{c.avg_progress || 0}%</div>
                  </div>
                ))}
              </div>
            </div>

            <div className="panel" style={{ marginTop: 16 }}>
              <div className="panel-title">Dòng sự kiện hoạt động</div>
              <div className="list">
                {activity?.timeline?.slice(0, 10).map((t, idx) => (
                  <div className="list-row" key={`${t.type}-${idx}`}>
                    <div>
                      <div className="list-title">{t.title}</div>
                      <div className="list-sub">{t.meta}</div>
                    </div>
                    <div className="pill soft">
                      {t.created_at ? new Date(t.created_at).toLocaleString() : ""}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </>
        )}
      </div>
    </div>
  );
}
