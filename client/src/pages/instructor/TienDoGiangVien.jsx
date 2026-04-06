import React, { useEffect, useMemo, useState } from "react";
import { api, getUser } from "../../api.js";

const statusFromProgress = (value) => {
  if (value >= 80) return { label: "Tốt", tone: "good" };
  if (value >= 60) return { label: "Cần nhắc", tone: "warn" };
  return { label: "Theo dõi", tone: "risk" };
};

export default function InstructorProgress() {
  const user = getUser();
  const [rows, setRows] = useState([]);
  const [courses, setCourses] = useState([]);
  const [classes, setClasses] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [query, setQuery] = useState("");
  const [filters, setFilters] = useState({ course_id: "" });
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

  const loadProgress = async () => {
    setLoading(true);
    setError("");
    try {
      const params = new URLSearchParams();
      if (filters.course_id) params.set("course_id", filters.course_id);
      const data = await api(`/api/enrollments/progress?${params.toString()}`);
      setRows(data.data || []);
    } catch (err) {
      setError(err.message || "Không tải được tiến độ");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadCourses();
    loadClasses();
  }, []);

  useEffect(() => {
    loadProgress();
  }, [filters]);

  const myCourseIds = useMemo(() => {
    const id = String(user?.id || "");
    return new Set(classes.filter((c) => String(c.instructor_id || "") === id).map((c) => c.course_id));
  }, [classes, user]);

  const visibleCourses = useMemo(() => {
    if (myCourseIds.size === 0) return courses;
    return courses.filter((c) => myCourseIds.has(c.id));
  }, [courses, myCourseIds]);

  const filteredRows = useMemo(() => {
    const keyword = query.trim().toLowerCase();
    if (!keyword) return rows;
    return rows.filter((r) =>
      [r.student, r.course_title, r.course_code]
        .filter(Boolean)
        .some((v) => String(v).toLowerCase().includes(keyword))
    );
  }, [rows, query]);

  const onSeed = async () => {
    setSeeding(true);
    setError("");
    setSuccess("");
    try {
      const res = await api("/api/enrollments/progress/seed", { method: "POST" });
      setSuccess(res.message || "Đã tạo dữ liệu mẫu");
      await loadProgress();
    } catch (err) {
      setError(err.message || "Không thể tạo dữ liệu mẫu");
    } finally {
      setSeeding(false);
    }
  };

  return (
    <div className="page">
      <div className="panel">
        <div className="panel-title">Theo dõi tiến độ sinh viên</div>

        <div className="catalog-toolbar">
          <div className="catalog-filters">
            <input
              className="search-input"
              placeholder="Tìm theo sinh viên, môn học..."
              value={query}
              onChange={(e) => setQuery(e.target.value)}
            />
            <select
              value={filters.course_id}
              onChange={(e) => setFilters({ course_id: e.target.value })}
            >
              <option value="">Tất cả môn học</option>
              {visibleCourses.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.code} - {c.title}
                </option>
              ))}
            </select>
          </div>
        </div>

        {error && <div className="error" style={{ marginTop: 12 }}>{error}</div>}
        {success && <div className="success" style={{ marginTop: 12 }}>{success}</div>}

        <div className="table-scroll" style={{ marginTop: 18 }}>
          <div className="table progress-table">
            <div className="table-row head">
              <div>Sinh viên</div>
              <div>Môn</div>
              <div>Tiến độ</div>
              <div>Trạng thái</div>
              <div>Ghi chú</div>
            </div>
            {loading ? (
              <div className="list-row">
                <div className="list-title">Đang tải dữ liệu...</div>
              </div>
            ) : filteredRows.length === 0 ? (
              <div className="list-row" style={{ alignItems: "center" }}>
                <div className="list-title">Chưa có dữ liệu tiến độ</div>
                <button className="btn-secondary" type="button" onClick={onSeed} disabled={seeding}>
                  {seeding ? "Đang tạo..." : "Tạo dữ liệu mẫu"}
                </button>
              </div>
            ) : (
              filteredRows.map((r) => {
                const status = statusFromProgress(r.progress || 0);
                return (
                  <div className="table-row" key={`${r.student_id}-${r.course_id}`}>
                    <div>{r.student || "—"}</div>
                    <div>
                      <div className="list-title">{r.course_title || "—"}</div>
                      <div className="list-sub">{r.course_code || "—"}</div>
                    </div>
                    <div>
                      <div className="progress-bar">
                        <span style={{ width: `${Math.min(Math.max(r.progress || 0, 0), 100)}%` }} />
                      </div>
                      <div className="list-sub" style={{ marginTop: 6 }}>{r.progress ?? 0}%</div>
                    </div>
                    <div>
                      <span className={`status-pill ${status.tone}`}>{status.label}</span>
                    </div>
                    <div className="list-sub">{r.final_grade ? `Điểm cuối kỳ: ${r.final_grade}` : "—"}</div>
                  </div>
                );
              })
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
