import React, { useEffect, useMemo, useState } from "react";
import { api, getUser } from "../../api.js";

const statusLabels = {
  submitted: "Chờ chấm",
  graded: "Đã chấm"
};

function formatDateTime(value) {
  if (!value) return "—";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "—";
  return `${date.toLocaleDateString("vi-VN")} ${date.toLocaleTimeString("vi-VN", { hour: "2-digit", minute: "2-digit" })}`;
}

export default function InstructorGrading() {
  const user = getUser();
  const [submissions, setSubmissions] = useState([]);
  const [assignments, setAssignments] = useState([]);
  const [courses, setCourses] = useState([]);
  const [classes, setClasses] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [query, setQuery] = useState("");
  const [filters, setFilters] = useState({ course_id: "", assignment_id: "", status: "submitted" });
  const [gradeOpen, setGradeOpen] = useState(false);
  const [viewOpen, setViewOpen] = useState(false);
  const [selected, setSelected] = useState(null);
  const [gradeForm, setGradeForm] = useState({ score: "", feedback: "" });
  const [seeding, setSeeding] = useState(false);

  const loadSubmissions = async () => {
    setLoading(true);
    setError("");
    try {
      const params = new URLSearchParams();
      if (filters.status) params.set("status", filters.status);
      if (filters.assignment_id) params.set("assignment_id", filters.assignment_id);
      if (filters.course_id) params.set("course_id", filters.course_id);
      const data = await api(`/api/submissions?${params.toString()}`);
      setSubmissions(data.data || []);
    } catch (err) {
      setError(err.message || "Không tải được bài nộp");
    } finally {
      setLoading(false);
    }
  };

  const loadAssignments = async () => {
    try {
      const data = await api("/api/assignments");
      setAssignments(data.data || []);
    } catch {
      setAssignments([]);
    }
  };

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

  useEffect(() => {
    loadAssignments();
    loadCourses();
    loadClasses();
  }, []);

  useEffect(() => {
    loadSubmissions();
  }, [filters]);

  const myCourseIds = useMemo(() => {
    const id = String(user?.id || "");
    return new Set(classes.filter((c) => String(c.instructor_id || "") === id).map((c) => c.course_id));
  }, [classes, user]);

  const visibleCourses = useMemo(() => {
    if (myCourseIds.size === 0) return courses;
    return courses.filter((c) => myCourseIds.has(c.id));
  }, [courses, myCourseIds]);

  const visibleAssignments = useMemo(() => {
    const list = myCourseIds.size === 0 ? assignments : assignments.filter((a) => myCourseIds.has(a.course_id));
    if (!filters.course_id) return list;
    return list.filter((a) => String(a.course_id) === String(filters.course_id));
  }, [assignments, myCourseIds, filters.course_id]);

  const filteredSubmissions = useMemo(() => {
    const keyword = query.trim().toLowerCase();
    return submissions.filter((s) => {
      if (!keyword) return true;
      return [s.student, s.assignment, s.course_title, s.course_code]
        .filter(Boolean)
        .some((field) => String(field).toLowerCase().includes(keyword));
    });
  }, [submissions, query]);

  const openGrade = (item) => {
    setSelected(item);
    setGradeForm({ score: item.score ?? "", feedback: item.feedback || "" });
    setGradeOpen(true);
  };

  const closeGrade = () => {
    setGradeOpen(false);
    setSelected(null);
  };

  const openView = (item) => {
    setSelected(item);
    setViewOpen(true);
  };

  const closeView = () => {
    setViewOpen(false);
    setSelected(null);
  };

  const onGrade = async (e) => {
    e.preventDefault();
    if (!selected) return;
    setError("");
    setSuccess("");

    if (gradeForm.score === "" || Number.isNaN(Number(gradeForm.score))) {
      setError("Vui lòng nhập điểm hợp lệ");
      return;
    }

    try {
      await api(`/api/submissions/${selected.id}/grade`, {
        method: "POST",
        body: JSON.stringify({
          score: Number(gradeForm.score),
          feedback: gradeForm.feedback
        })
      });
      setSuccess("Đã chấm điểm");
      closeGrade();
      await loadSubmissions();
    } catch (err) {
      setError(err.message || "Không thể chấm điểm");
    }
  };

  const onSeed = async () => {
    setSeeding(true);
    setError("");
    setSuccess("");
    try {
      const res = await api("/api/submissions/seed", { method: "POST" });
      setSuccess(res.message || "Đã tạo dữ liệu mẫu");
      await loadSubmissions();
    } catch (err) {
      setError(err.message || "Không thể tạo dữ liệu mẫu");
    } finally {
      setSeeding(false);
    }
  };

  return (
    <div className="page">
      <div className="panel">
        <div className="panel-title">Chấm điểm bài tập</div>

        <div className="catalog-toolbar">
          <div className="catalog-filters">
            <input
              className="search-input"
              placeholder="Tìm theo sinh viên, bài tập..."
              value={query}
              onChange={(e) => setQuery(e.target.value)}
            />
            <select
              value={filters.course_id}
              onChange={(e) => setFilters({ ...filters, course_id: e.target.value, assignment_id: "" })}
            >
              <option value="">Tất cả môn học</option>
              {visibleCourses.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.code} - {c.title}
                </option>
              ))}
            </select>
            <select
              value={filters.assignment_id}
              onChange={(e) => setFilters({ ...filters, assignment_id: e.target.value })}
            >
              <option value="">Tất cả bài tập</option>
              {visibleAssignments.map((a) => (
                <option key={a.id} value={a.id}>
                  {a.title}
                </option>
              ))}
            </select>
            <select
              value={filters.status}
              onChange={(e) => setFilters({ ...filters, status: e.target.value })}
            >
              <option value="submitted">Chờ chấm</option>
              <option value="graded">Đã chấm</option>
              <option value="">Tất cả</option>
            </select>
          </div>
        </div>

        {error && <div className="error" style={{ marginTop: 12 }}>{error}</div>}
        {success && <div className="success" style={{ marginTop: 12 }}>{success}</div>}

        <div className="table-scroll" style={{ marginTop: 18 }}>
          <div className="table grading-table">
            <div className="table-row head">
              <div>Sinh viên</div>
              <div>Bài tập</div>
              <div>Môn học</div>
              <div>Ngày nộp</div>
              <div>Trạng thái</div>
              <div>Hành động</div>
            </div>
            {loading ? (
              <div className="list-row">
                <div className="list-title">Đang tải dữ liệu...</div>
              </div>
            ) : filteredSubmissions.length === 0 ? (
              <div className="list-row" style={{ alignItems: "center" }}>
                <div className="list-title">Chưa có bài nộp</div>
                <button className="btn-secondary" type="button" onClick={onSeed} disabled={seeding}>
                  {seeding ? "Đang tạo..." : "Tạo dữ liệu mẫu"}
                </button>
              </div>
            ) : (
              filteredSubmissions.map((item) => (
                <div className="table-row" key={item.id}>
                  <div>{item.student || "—"}</div>
                  <div>{item.assignment || "—"}</div>
                  <div>
                    <div className="list-title">{item.course_title || "—"}</div>
                    <div className="list-sub">{item.course_code || "—"}</div>
                  </div>
                  <div className="list-sub">{formatDateTime(item.created_at)}</div>
                  <div>
                    <span className={`status-pill ${item.status}`}>{statusLabels[item.status] || "—"}</span>
                  </div>
                  <div className="actions-cell">
                    <button className="btn-secondary" type="button" onClick={() => openView(item)}>
                      Xem
                    </button>
                    <button className="btn-secondary" type="button" onClick={() => openGrade(item)}>
                      {item.status === "graded" ? "Cập nhật" : "Chấm điểm"}
                    </button>
                  </div>
                </div>
              ))
            )}
          </div>
        </div>
      </div>

      {viewOpen && selected && (
        <div className="modal-overlay view-modal" onClick={closeView}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-title">Chi tiết bài nộp</div>
            <div className="detail-header">
              <div className="detail-name">{selected.assignment || "—"}</div>
              <div className="detail-sub">
                <span className="detail-pill">{selected.course_code || "—"}</span>
                <span className="detail-pill">{selected.student || "—"}</span>
              </div>
            </div>
            <div className="detail-sections" style={{ marginTop: 16 }}>
              <div className="detail-card">
                <div className="detail-card-title">Bài nộp</div>
                <div className="detail-grid">
                  <div><span>Link</span><strong>{selected.content_url || "—"}</strong></div>
                  <div><span>Ngày nộp</span><strong>{formatDateTime(selected.created_at)}</strong></div>
                </div>
              </div>
              <div className="detail-card">
                <div className="detail-card-title">Chấm điểm</div>
                <div className="detail-grid">
                  <div><span>Điểm</span><strong>{selected.score ?? "—"}</strong></div>
                  <div><span>Nhận xét</span><strong>{selected.feedback || "—"}</strong></div>
                </div>
              </div>
            </div>
            <div className="modal-actions">
              <button className="btn-secondary" type="button" onClick={closeView}>Đóng</button>
            </div>
          </div>
        </div>
      )}

      {gradeOpen && selected && (
        <div className="modal-overlay form-modal" onClick={closeGrade}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-title">Chấm điểm bài nộp</div>
            <form className="form-grid" onSubmit={onGrade}>
              <label>
                Sinh viên
                <input value={selected.student || ""} disabled />
              </label>
              <label>
                Bài tập
                <input value={selected.assignment || ""} disabled />
              </label>
              <label>
                Điểm
                <input
                  type="number"
                  min="0"
                  value={gradeForm.score}
                  onChange={(e) => setGradeForm({ ...gradeForm, score: e.target.value })}
                />
              </label>
              <label>
                Nhận xét
                <textarea
                  value={gradeForm.feedback}
                  onChange={(e) => setGradeForm({ ...gradeForm, feedback: e.target.value })}
                  placeholder="Góp ý cho sinh viên"
                />
              </label>
              <div className="form-actions">
                <button className="btn-primary" type="submit">Lưu điểm</button>
                <button className="btn-secondary" type="button" onClick={closeGrade}>Hủy</button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
