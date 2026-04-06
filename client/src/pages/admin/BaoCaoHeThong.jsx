import React, { useEffect, useMemo, useState } from "react";
import { api } from "../../api.js";

const rangeOptions = [
  { value: "7d", label: "7 ngày" },
  { value: "30d", label: "30 ngày" },
  { value: "90d", label: "90 ngày" },
  { value: "365d", label: "12 tháng" }
];

function formatTime(value) {
  if (!value) return "—";
  const d = new Date(value);
  if (Number.isNaN(d.getTime())) return "—";
  return d.toLocaleString("vi-VN");
}

function downloadCsv(filename, rows) {
  const content = rows.map((row) => row.map((cell) => `"${String(cell ?? "").replace(/"/g, "\"")}"`).join(","));
  const blob = new Blob([content.join("\n")], { type: "text/csv;charset=utf-8;" });
  const link = document.createElement("a");
  link.href = URL.createObjectURL(blob);
  link.setAttribute("download", filename);
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
}

export default function AdminReports() {
  const [summary, setSummary] = useState(null);
  const [learning, setLearning] = useState({ courses: [] });
  const [activity, setActivity] = useState({ timeline: [], byType: {} });
  const [courses, setCourses] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [range, setRange] = useState("30d");
  const [courseFilter, setCourseFilter] = useState("");
  const [activityRange, setActivityRange] = useState("7d");

  const loadSummary = async () => {
    const data = await api("/api/reports/summary");
    setSummary(data.data || null);
  };

  const loadCourses = async () => {
    const data = await api("/api/courses");
    setCourses(data.data || []);
  };

  const loadLearning = async () => {
    const query = new URLSearchParams();
    if (range) query.set("range", range);
    if (courseFilter) query.set("course", courseFilter);
    const data = await api(`/api/reports/learning?${query.toString()}`);
    setLearning(data.data || { courses: [] });
  };

  const loadActivity = async () => {
    const query = new URLSearchParams();
    if (activityRange) query.set("range", activityRange);
    const data = await api(`/api/reports/activity?${query.toString()}`);
    setActivity(data.data || { timeline: [], byType: {} });
  };

  const loadAll = async () => {
    setLoading(true);
    setError("");
    try {
      await Promise.all([loadSummary(), loadCourses(), loadLearning(), loadActivity()]);
    } catch (err) {
      setError(err.message || "Không tải được báo cáo");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadAll();
  }, []);

  useEffect(() => {
    loadLearning();
  }, [range, courseFilter]);

  useEffect(() => {
    loadActivity();
  }, [activityRange]);

  const totalLearning = useMemo(() => {
    const rows = learning.courses || [];
    const totalStudents = rows.reduce((acc, c) => acc + (c.student_count || 0), 0);
    const totalClasses = rows.reduce((acc, c) => acc + (c.class_count || 0), 0);
    return { totalStudents, totalClasses };
  }, [learning]);

  const exportLearning = () => {
    const rows = [
      ["Mã môn", "Tên môn", "Số lớp", "Số SV", "Tiến độ TB (%)", "Điểm TB"],
      ...(learning.courses || []).map((c) => [
        c.code,
        c.title,
        c.class_count,
        c.student_count,
        c.avg_progress,
        c.avg_grade ?? "—"
      ])
    ];
    downloadCsv("bao_cao_hoc_tap.csv", rows);
  };

  return (
    <div className="page">
      <div className="panel">
        <div className="panel-title">Báo cáo hệ thống</div>

        {error && <div className="error" style={{ marginTop: 12 }}>{error}</div>}

        <div className="grid-3" style={{ marginTop: 16 }}>
          <div className="card">
            <div className="card-title">Người dùng</div>
            <div className="card-value">{summary?.users ?? "—"}</div>
            <div className="card-note">Tổng số tài khoản</div>
          </div>
          <div className="card">
            <div className="card-title">Môn học</div>
            <div className="card-value">{summary?.courses ?? "—"}</div>
            <div className="card-note">Số môn đang quản lý</div>
          </div>
          <div className="card">
            <div className="card-title">Lớp học</div>
            <div className="card-value">{summary?.classes ?? "—"}</div>
            <div className="card-note">Lớp đang mở</div>
          </div>
        </div>

        <div className="report-section" style={{ marginTop: 20 }}>
          <div className="report-header">
            <div>
              <div className="report-title">Báo cáo học tập</div>
              <div className="list-sub">Tổng SV: {totalLearning.totalStudents} • Tổng lớp: {totalLearning.totalClasses}</div>
            </div>
            <div className="report-actions">
              <button className="btn-secondary" type="button" onClick={exportLearning}>
                Xuất CSV
              </button>
            </div>
          </div>
          <div className="report-filters">
            <select value={range} onChange={(e) => setRange(e.target.value)}>
              {rangeOptions.map((opt) => (
                <option key={opt.value} value={opt.value}>{opt.label}</option>
              ))}
            </select>
            <select value={courseFilter} onChange={(e) => setCourseFilter(e.target.value)}>
              <option value="">Tất cả môn học</option>
              {courses.map((c) => (
                <option key={c.id} value={c.id}>{c.code} - {c.title}</option>
              ))}
            </select>
            <button className="btn-secondary" type="button" onClick={loadLearning}>
              Làm mới
            </button>
          </div>

          <div className="table report-table" style={{ marginTop: 12 }}>
            <div className="table-row head">
              <div>Mã môn</div>
              <div>Tên môn</div>
              <div>Số lớp</div>
              <div>Số SV</div>
              <div>Tiến độ TB</div>
              <div>Điểm TB</div>
            </div>
            {loading && learning.courses.length === 0 ? (
              <div className="list-row">
                <div className="list-title">Đang tải dữ liệu...</div>
              </div>
            ) : (learning.courses || []).length === 0 ? (
              <div className="list-row">
                <div className="list-title">Chưa có dữ liệu học tập</div>
              </div>
            ) : (
              (learning.courses || []).map((row) => (
                <div className="table-row" key={row.id}>
                  <div className="code-pill">{row.code}</div>
                  <div className="list-title">{row.title}</div>
                  <div>{row.class_count}</div>
                  <div>{row.student_count}</div>
                  <div>
                    <span className="report-badge">{row.avg_progress}%</span>
                  </div>
                  <div>{row.avg_grade ?? "—"}</div>
                </div>
              ))
            )}
          </div>
        </div>

        <div className="report-section" style={{ marginTop: 20 }}>
          <div className="report-header">
            <div>
              <div className="report-title">Báo cáo hoạt động</div>
              <div className="list-sub">Theo dõi đăng nhập, nộp bài, thảo luận</div>
            </div>
          </div>
          <div className="report-filters">
            <select value={activityRange} onChange={(e) => setActivityRange(e.target.value)}>
              {rangeOptions.map((opt) => (
                <option key={opt.value} value={opt.value}>{opt.label}</option>
              ))}
            </select>
            <div className="report-badges">
              <span className="report-badge">Nộp bài: {activity.byType?.submissions ?? 0}</span>
              <span className="report-badge">Thảo luận: {activity.byType?.discussions ?? 0}</span>
              <span className="report-badge">Tham gia: {activity.byType?.enrollments ?? 0}</span>
            </div>
            <button className="btn-secondary" type="button" onClick={loadActivity}>
              Làm mới
            </button>
          </div>

          <div className="list" style={{ marginTop: 12 }}>
            {loading && activity.timeline.length === 0 ? (
              <div className="list-row">
                <div className="list-title">Đang tải dữ liệu...</div>
              </div>
            ) : (activity.timeline || []).length === 0 ? (
              <div className="list-row">
                <div className="list-title">Chưa có hoạt động</div>
              </div>
            ) : (
              (activity.timeline || []).map((item, idx) => (
                <div className="list-row" key={`${item.type}-${idx}`}>
                  <div>
                    <div className="list-title">{item.title}</div>
                    <div className="list-sub">{item.meta}</div>
                  </div>
                  <div className="list-sub">{formatTime(item.created_at)}</div>
                </div>
              ))
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
