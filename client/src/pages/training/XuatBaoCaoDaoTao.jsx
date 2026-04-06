import React, { useEffect, useState } from "react";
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

export default function TrainingExport() {
  const [summary, setSummary] = useState(null);
  const [learning, setLearning] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    let alive = true;
    async function load() {
      try {
        setLoading(true);
        const [summaryRes, learningRes] = await Promise.all([
          api("/api/reports/summary"),
          api("/api/reports/learning?range=30d")
        ]);
        if (!alive) return;
        setSummary(summaryRes.data || null);
        setLearning(learningRes.data?.courses || []);
      } catch (err) {
        if (!alive) return;
        setError(err.message || "Không tải được dữ liệu xuất báo cáo");
      } finally {
        if (alive) setLoading(false);
      }
    }
    load();
    return () => {
      alive = false;
    };
  }, []);

  const exportSummary = () => {
    if (!summary) return;
    downloadCsv("bao-cao-tong-hop.csv", [
      ["Users", summary.users],
      ["Courses", summary.courses],
      ["Classes", summary.classes],
      ["Submissions", summary.submissions]
    ]);
  };

  const exportLearning = () => {
    if (!learning.length) return;
    downloadCsv(
      "bao-cao-hoc-tap.csv",
      [["Code", "Title", "Student Count", "Avg Progress", "Avg Grade"],
        ...learning.map((c) => [c.code, c.title, c.student_count, c.avg_progress, c.avg_grade ?? ""]) ]
    );
  };

  return (
    <div className="page">
      <div className="panel">
        <div className="panel-title">Xuất báo cáo</div>
        {loading && <div className="muted">Đang tải dữ liệu...</div>}
        {error && <div className="error">{error}</div>}

        {!loading && !error && (
          <div className="list">
            <div className="list-row">
              <div>
                <div className="list-title">Báo cáo tổng hợp</div>
                <div className="list-sub">Dữ liệu hệ thống hiện tại</div>
              </div>
              <button className="btn-secondary" onClick={exportSummary}>Xuất</button>
            </div>
            <div className="list-row">
              <div>
                <div className="list-title">Báo cáo học tập</div>
                <div className="list-sub">Theo môn học trong 30 ngày</div>
              </div>
              <button className="btn-secondary" onClick={exportLearning}>Xuất</button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
