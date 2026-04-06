import React, { useEffect, useMemo, useState } from "react";
import { api } from "../../api.js";

export default function StudentQuizzes() {
  const [courses, setCourses] = useState([]);
  const [selectedCourse, setSelectedCourse] = useState("");
  const [exams, setExams] = useState([]);
  const [attempts, setAttempts] = useState([]);
  const [questions, setQuestions] = useState([]);
  const [activeExam, setActiveExam] = useState(null);
  const [answers, setAnswers] = useState({});
  const [timeLeft, setTimeLeft] = useState(null);
  const [submitting, setSubmitting] = useState(false);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");

  useEffect(() => {
    let alive = true;
    async function loadCourses() {
      try {
        setLoading(true);
        const res = await api("/api/enrollments/my");
        if (!alive) return;
        const data = res.data || [];
        setCourses(data);
        if (data.length > 0) {
          setSelectedCourse(String(data[0].course_id));
        }
      } catch (err) {
        if (!alive) return;
        setError(err.message || "Không tải được danh sách môn học");
      } finally {
        if (alive) setLoading(false);
      }
    }
    loadCourses();
    return () => {
      alive = false;
    };
  }, []);

  const loadExams = async (courseId) => {
    const res = await api(`/api/exams?course_id=${courseId}`);
    setExams(res.data || []);
    const attemptRes = await api(`/api/exams/attempts/my?course_id=${courseId}`);
    setAttempts(attemptRes.data || []);
  };

  useEffect(() => {
    let alive = true;
    async function load() {
      if (!selectedCourse) return;
      try {
        await loadExams(selectedCourse);
      } catch (err) {
        if (!alive) return;
        setError(err.message || "Không tải được bài kiểm tra");
      }
    }
    load();
    return () => {
      alive = false;
    };
  }, [selectedCourse]);

  const attemptMap = useMemo(() => {
    const map = new Map();
    attempts.forEach((a) => map.set(a.exam_id, a));
    return map;
  }, [attempts]);

  const startExam = async (exam) => {
    try {
      setMessage("");
      setError("");
      const res = await api(`/api/exams/${exam.id}/questions`);
      setQuestions(res.data || []);
      setActiveExam(exam);
      setAnswers({});
      setTimeLeft((exam.duration_min || 0) * 60);
    } catch (err) {
      setError(err.message || "Không tải được câu hỏi");
    }
  };

  const submitExam = async () => {
    try {
      if (!activeExam) return;
      if (submitting) return;
      setSubmitting(true);
      const payload = questions.map((q) => ({
        question_id: q.id,
        answer_index: answers[q.id]
      }));
      const res = await api(`/api/exams/${activeExam.id}/attempt`, {
        method: "POST",
        body: JSON.stringify({ answers: payload })
      });
      setMessage(`Đã nộp bài. Điểm: ${res.score}`);
      setActiveExam(null);
      setQuestions([]);
      setTimeLeft(null);
      await loadExams(selectedCourse);
    } catch (err) {
      setError(err.message || "Nộp bài thất bại");
    } finally {
      setSubmitting(false);
    }
  };

  const now = new Date();
  useEffect(() => {
    if (!activeExam || timeLeft === null) return;
    if (timeLeft <= 0) {
      submitExam();
      return;
    }
    const timer = setInterval(() => {
      setTimeLeft((t) => (t === null ? t : t - 1));
    }, 1000);
    return () => clearInterval(timer);
  }, [activeExam, timeLeft]);

  const formatTime = (value) => {
    if (value === null) return "";
    const min = Math.floor(value / 60);
    const sec = value % 60;
    return `${String(min).padStart(2, "0")}:${String(sec).padStart(2, "0")}`;
  };

  return (
    <div className="page">
      <div className="panel">
        <div className="panel-title">Bài kiểm tra trắc nghiệm</div>
        {loading && <div className="muted">Đang tải dữ liệu...</div>}
        {error && <div className="error">{error}</div>}
        {message && <div className="success">{message}</div>}

        {!loading && !error && courses.length > 0 && (
          <div className="form-grid" style={{ marginBottom: 16 }}>
            <label>
              Chọn môn học
              <select
                value={selectedCourse}
                onChange={(e) => setSelectedCourse(e.target.value)}
              >
                {courses.map((c) => (
                  <option key={c.id} value={c.course_id}>
                    {c.code} - {c.title}
                  </option>
                ))}
              </select>
            </label>
          </div>
        )}

        {!loading && !error && exams.length === 0 && (
          <div className="muted">Chưa có bài kiểm tra.</div>
        )}

        {!loading && !error && exams.length > 0 && (
          <div className="list">
            {exams.map((q) => {
              const examDate = q.exam_date ? new Date(q.exam_date) : null;
              const status = examDate && examDate < now ? "Đã qua" : "Chưa thi";
              const attempt = attemptMap.get(q.id);
              const examAttempts = attempts.filter((a) => a.exam_id === q.id);
              return (
                <div className="list-row" key={q.id}>
                  <div>
                    <div className="list-title">{q.title}</div>
                    <div className="list-sub">Thời lượng: {q.duration_min} phút</div>
                    <div className="list-sub">Trạng thái: {status}</div>
                    {attempt && <div className="list-sub">Điểm lần gần nhất: {attempt.score}</div>}
                    {examAttempts.length > 0 && (
                      <div className="list-sub">Số lần làm: {examAttempts.length}</div>
                    )}
                  </div>
                  <button className="btn-secondary" onClick={() => startExam(q)}>
                    Làm bài
                  </button>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {activeExam && (
        <div className="modal-overlay view-modal" onClick={() => setActiveExam(null)}>
          <div className="modal modal-large" onClick={(e) => e.stopPropagation()}>
            <div className="modal-title">Làm bài kiểm tra: {activeExam.title}</div>
            <div className="list-sub" style={{ marginBottom: 12 }}>
              Thời gian còn lại: {formatTime(timeLeft)}
            </div>
            {questions.length === 0 ? (
              <div className="muted">Bài kiểm tra chưa có câu hỏi.</div>
            ) : (
              <div className="list">
                {questions.map((q, idx) => (
                  <div className="list-row" key={q.id} style={{ flexDirection: "column", alignItems: "flex-start" }}>
                    <div className="list-title">{idx + 1}. {q.text}</div>
                    <div className="list-sub" style={{ marginTop: 8 }}>
                      {q.options.map((opt, oIdx) => (
                        <label key={oIdx} style={{ display: "block" }}>
                          <input
                            type="radio"
                            name={`q-${q.id}`}
                            checked={answers[q.id] === oIdx}
                            onChange={() => setAnswers((prev) => ({ ...prev, [q.id]: oIdx }))}
                          />
                          {opt}
                        </label>
                      ))}
                    </div>
                  </div>
                ))}
              </div>
            )}
            <div className="modal-actions">
              <button className="btn-primary" type="button" onClick={submitExam}>
                {submitting ? "Đang nộp..." : "Nộp bài"}
              </button>
              <button className="btn-secondary" type="button" onClick={() => setActiveExam(null)}>
                Đóng
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
