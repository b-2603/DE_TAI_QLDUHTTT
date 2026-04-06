import React, { useEffect, useMemo, useState } from "react";
import { api, getUser } from "../../api.js";

const rangeOptions = [
  { value: "", label: "Tất cả" },
  { value: "7d", label: "7 ngày" },
  { value: "30d", label: "30 ngày" },
  { value: "90d", label: "90 ngày" }
];

const statusLabel = (value) => {
  if (value === "graded") return "Đã chấm";
  if (value === "submitted") return "Chờ chấm";
  return "—";
};

function formatDateTime(value) {
  if (!value) return "—";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "—";
  return `${date.toLocaleDateString("vi-VN")} ${date.toLocaleTimeString("vi-VN", { hour: "2-digit", minute: "2-digit" })}`;
}

function buildCsv(rows) {
  const header = ["Sinh viên", "Môn học", "Bài tập", "Điểm", "Điểm tối đa", "Trạng thái", "Ngày nộp"];
  const lines = rows.map((r) => [
    r.student || "",
    `${r.course_code || ""} ${r.course_title || ""}`.trim(),
    r.assignment || "",
    r.score ?? "",
    r.max_score ?? "",
    statusLabel(r.status),
    formatDateTime(r.created_at)
  ]);
  return [header, ...lines]
    .map((line) => line.map((v) => `"${String(v).replace(/"/g, '""')}"`).join(","))
    .join("\n");
}

export default function InstructorReports() {
  const user = getUser();
  const [rows, setRows] = useState([]);
  const [courses, setCourses] = useState([]);
  const [classes, setClasses] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [filters, setFilters] = useState({ course_id: "", range: "" });
  const [seeding, setSeeding] = useState(false);

  const loadCourses = async () => {
    try {
      const data = await api("/api/courses");
      setCourses(data.data || []);
    } catch {
      setCourses([]);
    }
  };

  const loadClasses = async () => {
    try {
      const data = await api("/api/classes");
      setClasses(data.data || []);
    } catch {
      setClasses([]);
    }
  };

  const loadReport = async () => {
    setLoading(true);
    setError("");
    try {
      const params = new URLSearchParams();
      if (filters.course_id) params.set("course_id", filters.course_id);
      if (filters.range) params.set("range", filters.range);
      const data = await api(`/api/reports/grades?${params.toString()}`);
      setRows(data.data || []);
    } catch (err) {
      setError(err.message || "Không tải được báo cáo");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadCourses();
    loadClasses();
  }, []);

  useEffect(() => {
    loadReport();
  }, [filters]);

  const myCourseIds = useMemo(() => {
    const id = String(user?.id || "");
    return new Set(classes.filter((c) => String(c.instructor_id || "") === id).map((c) => c.course_id));
  }, [classes, user]);

  const visibleCourses = useMemo(() => {
    if (myCourseIds.size === 0) return courses;
    return courses.filter((c) => myCourseIds.has(c.id));
  }, [courses, myCourseIds]);

  const summary = useMemo(() => {
    const graded = rows.filter((r) => r.status === "graded" && r.score !== null && r.score !== undefined);
    const avgScore = graded.length
      ? Math.round((graded.reduce((sum, r) => sum + Number(r.score || 0), 0) / graded.length) * 10) / 10
      : 0;
    return {
      total: rows.length,
      graded: graded.length,
      avgScore
    };
  }, [rows]);

  const onExport = () => {
    if (rows.length === 0) return;
    const csv = buildCsv(rows);
    const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = "bao-cao-diem.csv";
    link.click();
    URL.revokeObjectURL(url);
    setSuccess("Đã xuất báo cáo");
  };

  const onSeed = async () => {
    setSeeding(true);
    setError("");
    setSuccess("");
    try {
      const res = await api("/api/submissions/seed", { method: "POST" });
      setSuccess(res.message || "Đã tạo dữ liệu mẫu");
      await loadReport();
    } catch (err) {
      setError(err.message || "Không thể tạo dữ liệu mẫu");
    } finally {
      setSeeding(false);
    }
  };

  return (
    <div className="page">
      <div className="panel">
        <div className="panel-title">Xuất báo cáo điểm</div>

        <div className="catalog-toolbar">
          <div className="catalog-filters">
            <select
              value={filters.course_id}
              onChange={(e) => setFilters({ ...filters, course_id: e.target.value })}
            >
              <option value="">Tất cả môn học</option>
              {visibleCourses.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.code} - {c.title}
                </option>
              ))}
            </select>
            <select
              value={filters.range}
              onChange={(e) => setFilters({ ...filters, range: e.target.value })}
            >
              {rangeOptions.map((r) => (
                <option key={r.value} value={r.value}>{r.label}</option>
              ))}
            </select>
          </div>
          <button className="btn-primary" type="button" onClick={onExport} disabled={rows.length === 0}>
            Xuất CSV
          </button>
        </div>

        {error && <div className="error" style={{ marginTop: 12 }}>{error}</div>}
        {success && <div className="success" style={{ marginTop: 12 }}>{success}</div>}

        <div className="list" style={{ marginTop: 14 }}>
          <div className="list-row">
            <div>
              <div className="list-title">Tổng bài nộp</div>
              <div className="list-sub">{summary.total}</div>
            </div>
            <div>
              <div className="list-title">Đã chấm</div>
              <div className="list-sub">{summary.graded}</div>
            </div>
            <div>
              <div className="list-title">Điểm trung bình</div>
              <div className="list-sub">{summary.avgScore}</div>
            </div>
          </div>
        </div>

        <div className="table-scroll" style={{ marginTop: 18 }}>
          <div className="table instructor-report-table">
            <div className="table-row head">
              <div>Sinh viên</div>
              <div>Môn học</div>
              <div>Bài tập</div>
              <div>Điểm</div>
              <div>Trạng thái</div>
              <div>Ngày nộp</div>
            </div>
            {loading ? (
              <div className="list-row">
                <div className="list-title">Đang tải dữ liệu...</div>
              </div>
            ) : rows.length === 0 ? (
              <div className="list-row" style={{ alignItems: "center" }}>
                <div className="list-title">Chưa có dữ liệu báo cáo</div>
                <button className="btn-secondary" type="button" onClick={onSeed} disabled={seeding}>
                  {seeding ? "Đang tạo..." : "Tạo dữ liệu mẫu"}
                </button>
              </div>
            ) : (
              rows.map((row) => (
                <div className="table-row" key={row.id}>
                  <div>{row.student || "—"}</div>
                  <div>
                    <div className="list-title">{row.course_title || "—"}</div>
                    <div className="list-sub">{row.course_code || "—"}</div>
                  </div>
                  <div>{row.assignment || "—"}</div>
                  <div>{row.score ?? "—"} / {row.max_score ?? "—"}</div>
                  <div>{statusLabel(row.status)}</div>
                  <div className="list-sub">{formatDateTime(row.created_at)}</div>
                </div>
              ))
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
