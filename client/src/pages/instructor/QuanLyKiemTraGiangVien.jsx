import React, { useEffect, useMemo, useState } from "react";
import { api, getUser } from "../../api.js";

function formatDateTime(value) {
  if (!value) return "—";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "—";
  return `${date.toLocaleDateString("vi-VN")} ${date.toLocaleTimeString("vi-VN", { hour: "2-digit", minute: "2-digit" })}`;
}

function toInputDateTime(value) {
  if (!value) return "";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "";
  const pad = (n) => String(n).padStart(2, "0");
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}T${pad(date.getHours())}:${pad(date.getMinutes())}`;
}

export default function InstructorExams() {
  const user = getUser();
  const [exams, setExams] = useState([]);
  const [courses, setCourses] = useState([]);
  const [classes, setClasses] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [query, setQuery] = useState("");
  const [filters, setFilters] = useState({ course_id: "" });
  const [formOpen, setFormOpen] = useState(false);
  const [viewOpen, setViewOpen] = useState(false);
  const [editing, setEditing] = useState(null);
  const [viewing, setViewing] = useState(null);
  const [questions, setQuestions] = useState([]);
  const [questionForm, setQuestionForm] = useState({
    text: "",
    optionsText: "",
    correct_index: 0,
    points: 1
  });
  const [form, setForm] = useState({
    title: "",
    course_id: "",
    exam_date: "",
    duration_min: 60,
    max_score: 10
  });

  const loadExams = async () => {
    setLoading(true);
    setError("");
    try {
      const data = await api("/api/exams");
      setExams(data.data || []);
    } catch (err) {
      setError(err.message || "Không tải được bài kiểm tra");
    } finally {
      setLoading(false);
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
    loadExams();
    loadCourses();
    loadClasses();
  }, []);

  const myCourseIds = useMemo(() => {
    const id = String(user?.id || "");
    return new Set(classes.filter((c) => String(c.instructor_id || "") === id).map((c) => c.course_id));
  }, [classes, user]);

  const visibleCourses = useMemo(() => {
    if (myCourseIds.size === 0) return courses;
    return courses.filter((c) => myCourseIds.has(c.id));
  }, [courses, myCourseIds]);

  const courseMap = useMemo(() => {
    const map = new Map();
    courses.forEach((c) => map.set(c.id, c));
    return map;
  }, [courses]);

  const filteredExams = useMemo(() => {
    const keyword = query.trim().toLowerCase();
    return exams
      .filter((e) => (myCourseIds.size === 0 ? true : myCourseIds.has(e.course_id)))
      .filter((e) => (filters.course_id ? String(e.course_id) === String(filters.course_id) : true))
      .filter((e) => {
        if (!keyword) return true;
        const course = courseMap.get(e.course_id);
        return [e.title, course?.title, course?.code]
          .filter(Boolean)
          .some((field) => String(field).toLowerCase().includes(keyword));
      });
  }, [exams, filters, query, courseMap, myCourseIds]);

  const openCreate = () => {
    setEditing(null);
    setError("");
    setSuccess("");
    setForm({
      title: "",
      course_id: visibleCourses[0]?.id || "",
      exam_date: "",
      duration_min: 60,
      max_score: 10
    });
    setFormOpen(true);
  };

  const openEdit = (item) => {
    setEditing(item);
    setError("");
    setSuccess("");
    setForm({
      title: item.title || "",
      course_id: item.course_id || "",
      exam_date: toInputDateTime(item.exam_date),
      duration_min: item.duration_min ?? 60,
      max_score: item.max_score ?? 10
    });
    setFormOpen(true);
  };

  const openView = (item) => {
    setViewing(item);
    setViewOpen(true);
    loadQuestions(item.id);
  };

  const closeForm = () => setFormOpen(false);
  const closeView = () => {
    setViewOpen(false);
    setViewing(null);
    setQuestions([]);
  };

  const loadQuestions = async (examId) => {
    try {
      const res = await api(`/api/exams/${examId}/questions`);
      setQuestions(res.data || []);
    } catch {
      setQuestions([]);
    }
  };

  const onSubmit = async (e) => {
    e.preventDefault();
    setError("");
    setSuccess("");

    if (!form.course_id || !form.title.trim()) {
      setError("Vui lòng chọn môn học và nhập tiêu đề");
      return;
    }

    const payload = {
      course_id: Number(form.course_id),
      title: form.title.trim(),
      exam_date: form.exam_date ? new Date(form.exam_date).toISOString() : null,
      duration_min: Number(form.duration_min) || 0,
      max_score: Number(form.max_score) || 0
    };

    try {
      if (editing) {
        await api(`/api/exams/${editing.id}`, {
          method: "PUT",
          body: JSON.stringify(payload)
        });
        setSuccess("Cập nhật bài kiểm tra thành công");
      } else {
        await api("/api/exams", {
          method: "POST",
          body: JSON.stringify(payload)
        });
        setSuccess("Tạo bài kiểm tra thành công");
      }
      await loadExams();
      setFormOpen(false);
    } catch (err) {
      setError(err.message || "Không thể lưu bài kiểm tra");
    }
  };

  const onDelete = async (item) => {
    if (!window.confirm(`Xóa "${item.title}"?`)) return;
    setError("");
    setSuccess("");
    try {
      await api(`/api/exams/${item.id}`, { method: "DELETE" });
      await loadExams();
      setSuccess("Đã xóa bài kiểm tra");
    } catch (err) {
      setError(err.message || "Không thể xóa bài kiểm tra");
    }
  };

  const onAddQuestion = async (e) => {
    e.preventDefault();
    if (!viewing) return;
    const options = questionForm.optionsText
      .split("\n")
      .map((o) => o.trim())
      .filter(Boolean);
    if (!questionForm.text.trim() || options.length < 2) {
      setError("Câu hỏi cần ít nhất 2 đáp án");
      return;
    }
    const safeCorrect =
      Number.isFinite(Number(questionForm.correct_index)) &&
      Number(questionForm.correct_index) >= 0 &&
      Number(questionForm.correct_index) < options.length
        ? Number(questionForm.correct_index)
        : 0;
    try {
      await api(`/api/exams/${viewing.id}/questions`, {
        method: "POST",
        body: JSON.stringify({
          text: questionForm.text.trim(),
          options,
          correct_index: safeCorrect,
          points: Number(questionForm.points) || 1
        })
      });
      setQuestionForm({ text: "", optionsText: "", correct_index: 0, points: 1 });
      await loadQuestions(viewing.id);
      setSuccess("Đã thêm câu hỏi");
    } catch (err) {
      setError(err.message || "Không thể thêm câu hỏi");
    }
  };

  const onDeleteQuestion = async (qid) => {
    if (!viewing) return;
    if (!window.confirm("Xóa câu hỏi này?")) return;
    try {
      await api(`/api/exams/${viewing.id}/questions/${qid}`, { method: "DELETE" });
      await loadQuestions(viewing.id);
    } catch (err) {
      setError(err.message || "Không thể xóa câu hỏi");
    }
  };

  return (
    <div className="page">
      <div className="panel">
        <div className="panel-title">Quản lý bài kiểm tra</div>

        <div className="catalog-toolbar">
          <div className="catalog-filters">
            <input
              className="search-input"
              placeholder="Tìm theo tiêu đề, mã môn..."
              value={query}
              onChange={(e) => setQuery(e.target.value)}
            />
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
          </div>
          <button className="btn-primary" type="button" onClick={openCreate}>
            Thêm bài kiểm tra
          </button>
        </div>

        {error && <div className="error" style={{ marginTop: 12 }}>{error}</div>}
        {success && <div className="success" style={{ marginTop: 12 }}>{success}</div>}

        <div className="table-scroll" style={{ marginTop: 18 }}>
          <div className="table exam-table">
            <div className="table-row head">
              <div>Tiêu đề</div>
              <div>Môn học</div>
              <div>Ngày thi</div>
              <div>Thời lượng</div>
              <div>Điểm tối đa</div>
              <div>Hành động</div>
            </div>
            {loading ? (
              <div className="list-row">
                <div className="list-title">Đang tải dữ liệu...</div>
              </div>
            ) : filteredExams.length === 0 ? (
              <div className="list-row">
                <div className="list-title">Chưa có bài kiểm tra</div>
              </div>
            ) : (
              filteredExams.map((item) => {
                const course = courseMap.get(item.course_id);
                return (
                  <div className="table-row" key={item.id}>
                    <div className="list-title">{item.title}</div>
                    <div>
                      <div className="list-title">{course?.title || "—"}</div>
                      <div className="list-sub">{course?.code || "—"}</div>
                    </div>
                    <div className="list-sub">{formatDateTime(item.exam_date)}</div>
                    <div>{item.duration_min ?? 60} phút</div>
                    <div>{item.max_score ?? 10}</div>
                    <div className="actions-cell">
                      <button className="btn-secondary" type="button" onClick={() => openView(item)}>
                        Xem
                      </button>
                      <button className="btn-secondary" type="button" onClick={() => openEdit(item)}>
                        Chỉnh sửa
                      </button>
                      <button className="btn-secondary" type="button" onClick={() => onDelete(item)}>
                        Xóa
                      </button>
                    </div>
                  </div>
                );
              })
            )}
          </div>
        </div>
      </div>

      {formOpen && (
        <div className="modal-overlay form-modal" onClick={closeForm}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-title">{editing ? "Cập nhật bài kiểm tra" : "Tạo bài kiểm tra mới"}</div>
            <form className="form-grid" onSubmit={onSubmit}>
              <label>
                Tiêu đề
                <input
                  value={form.title}
                  onChange={(e) => setForm({ ...form, title: e.target.value })}
                  placeholder="Giữa kỳ"
                  required
                />
              </label>
              <label>
                Môn học
                <select
                  value={form.course_id}
                  onChange={(e) => setForm({ ...form, course_id: e.target.value })}
                  required
                >
                  <option value="">Chọn môn học</option>
                  {visibleCourses.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.code} - {c.title}
                    </option>
                  ))}
                </select>
              </label>
              <label>
                Ngày thi
                <input
                  type="datetime-local"
                  value={form.exam_date}
                  onChange={(e) => setForm({ ...form, exam_date: e.target.value })}
                />
              </label>
              <label>
                Thời lượng (phút)
                <input
                  type="number"
                  min="0"
                  value={form.duration_min}
                  onChange={(e) => setForm({ ...form, duration_min: e.target.value })}
                />
              </label>
              <label>
                Điểm tối đa
                <input
                  type="number"
                  min="0"
                  value={form.max_score}
                  onChange={(e) => setForm({ ...form, max_score: e.target.value })}
                />
              </label>
              <div className="form-actions">
                <button className="btn-primary" type="submit">
                  {editing ? "Lưu cập nhật" : "Tạo bài kiểm tra"}
                </button>
                <button className="btn-secondary" type="button" onClick={closeForm}>
                  Hủy
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {viewOpen && viewing && (
        <div className="modal-overlay view-modal" onClick={closeView}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-title">Chi tiết bài kiểm tra</div>
            <div className="detail-header">
              <div className="detail-name">{viewing.title}</div>
              <div className="detail-sub">
                <span className="detail-pill">{courseMap.get(viewing.course_id)?.code || "—"}</span>
              </div>
            </div>
            <div className="detail-sections" style={{ marginTop: 16 }}>
              <div className="detail-card">
                <div className="detail-card-title">Thông tin môn học</div>
                <div className="detail-grid">
                  <div><span>Môn học</span><strong>{courseMap.get(viewing.course_id)?.title || "—"}</strong></div>
                  <div><span>Mã môn</span><strong>{courseMap.get(viewing.course_id)?.code || "—"}</strong></div>
                </div>
              </div>
              <div className="detail-card">
                <div className="detail-card-title">Thông tin bài kiểm tra</div>
                <div className="detail-grid">
                  <div><span>Ngày thi</span><strong>{formatDateTime(viewing.exam_date)}</strong></div>
                  <div><span>Thời lượng</span><strong>{viewing.duration_min ?? 60} phút</strong></div>
                  <div><span>Điểm tối đa</span><strong>{viewing.max_score ?? 10}</strong></div>
                </div>
              </div>
            </div>
            <div className="detail-card" style={{ marginTop: 16 }}>
              <div className="detail-card-title">Ngân hàng câu hỏi</div>
              <div className="detail-grid">
                {questions.length === 0 ? (
                  <div><span>Chưa có câu hỏi</span><strong>—</strong></div>
                ) : (
                  questions.map((q, idx) => (
                    <div key={q.id}>
                      <span>{idx + 1}. {q.text}</span>
                      <strong>
                        Đáp án đúng: {q.options?.[q.correct_index] ?? "—"}
                      </strong>
                      <button className="btn-secondary" type="button" onClick={() => onDeleteQuestion(q.id)}>
                        Xóa
                      </button>
                    </div>
                  ))
                )}
              </div>
              <form className="form-grid" style={{ marginTop: 12 }} onSubmit={onAddQuestion}>
                <label>
                  Câu hỏi
                  <input
                    value={questionForm.text}
                    onChange={(e) => setQuestionForm({ ...questionForm, text: e.target.value })}
                    placeholder="Nhập câu hỏi"
                  />
                </label>
                <label>
                  Đáp án (mỗi dòng 1 đáp án)
                  <textarea
                    rows="4"
                    value={questionForm.optionsText}
                    onChange={(e) => setQuestionForm({ ...questionForm, optionsText: e.target.value })}
                    placeholder="A\nB\nC\nD"
                  />
                </label>
                <label>
                  Đáp án đúng
                  <select
                    value={questionForm.correct_index}
                    onChange={(e) => setQuestionForm({ ...questionForm, correct_index: e.target.value })}
                  >
                    {questionForm.optionsText
                      .split("\n")
                      .map((o) => o.trim())
                      .filter(Boolean)
                      .map((opt, idx) => (
                        <option key={idx} value={idx}>
                          {idx + 1}. {opt}
                        </option>
                      ))}
                    {questionForm.optionsText.trim() === "" && (
                      <option value={0}>Nhập đáp án trước</option>
                    )}
                  </select>
                </label>
                <label>
                  Điểm câu hỏi
                  <input
                    type="number"
                    min="1"
                    value={questionForm.points}
                    onChange={(e) => setQuestionForm({ ...questionForm, points: e.target.value })}
                  />
                </label>
                <div className="form-actions">
                  <button className="btn-primary" type="submit">Thêm câu hỏi</button>
                </div>
              </form>
            </div>
            <div className="modal-actions">
              <button className="btn-secondary" type="button" onClick={closeView}>Đóng</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
