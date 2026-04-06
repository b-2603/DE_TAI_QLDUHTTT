import React, { useEffect, useMemo, useState } from "react";
import { api } from "../../api.js";

export default function StudentAssignments() {
  const [courses, setCourses] = useState([]);
  const [selectedCourse, setSelectedCourse] = useState("");
  const [assignments, setAssignments] = useState([]);
  const [submissions, setSubmissions] = useState([]);
  const [contentUrls, setContentUrls] = useState({});
  const [uploading, setUploading] = useState({});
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
        setError(err.message || "Không tải được danh sách khóa học");
      } finally {
        if (alive) setLoading(false);
      }
    }
    loadCourses();
    return () => {
      alive = false;
    };
  }, []);

  const reloadAssignments = async (courseId) => {
    if (!courseId) return;
    const [assignRes, subRes] = await Promise.all([
      api(`/api/assignments?course_id=${courseId}`),
      api(`/api/submissions/my?course_id=${courseId}`)
    ]);
    setAssignments(assignRes.data || []);
    setSubmissions(subRes.data || []);
  };

  useEffect(() => {
    let alive = true;
    async function load() {
      if (!selectedCourse) return;
      try {
        await reloadAssignments(selectedCourse);
      } catch (err) {
        if (!alive) return;
        setError(err.message || "Không tải được bài tập");
      }
    }
    load();
    return () => {
      alive = false;
    };
  }, [selectedCourse]);

  const submissionMap = useMemo(() => {
    const map = new Map();
    submissions.forEach((s) => map.set(s.assignment_id, s));
    return map;
  }, [submissions]);

  const uploadFile = async (assignmentId, file) => {
    if (!file) return;
    setUploading((prev) => ({ ...prev, [assignmentId]: true }));
    try {
      const dataUrl = await new Promise((resolve, reject) => {
        const reader = new FileReader();
        reader.onload = () => resolve(reader.result);
        reader.onerror = reject;
        reader.readAsDataURL(file);
      });
      const res = await api("/api/uploads/base64", {
        method: "POST",
        body: JSON.stringify({ filename: file.name, data: dataUrl })
      });
      setContentUrls((prev) => ({ ...prev, [assignmentId]: res.url }));
      setMessage("Đã tải tệp lên, bấm Nộp bài để hoàn tất");
    } catch (err) {
      setError(err.message || "Tải tệp lên thất bại");
    } finally {
      setUploading((prev) => ({ ...prev, [assignmentId]: false }));
    }
  };

  const onSubmit = async (assignmentId) => {
    try {
      setMessage("");
      await api("/api/submissions", {
        method: "POST",
        body: JSON.stringify({
          assignment_id: assignmentId,
          content_url: contentUrls[assignmentId] || ""
        })
      });
      setMessage("Đã nộp bài thành công");
      await reloadAssignments(selectedCourse);
    } catch (err) {
      setError(err.message || "Nộp bài thất bại");
    }
  };

  return (
    <div className="page">
      <div className="panel">
        <div className="panel-title">Bài tập cần nộp</div>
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

        {!loading && !error && assignments.length === 0 && (
          <div className="muted">Chưa có bài tập nào.</div>
        )}

        {!loading && !error && assignments.length > 0 && (
          <div className="list">
            {assignments.map((a) => {
              const sub = submissionMap.get(a.id);
              const dueDate = a.due_date ? new Date(a.due_date) : null;
              const isLate = dueDate ? new Date() > dueDate : false;
              const submittedLate = sub?.created_at && dueDate ? new Date(sub.created_at) > dueDate : false;
              return (
                <div className="list-row" key={a.id}>
                  <div style={{ flex: 1 }}>
                    <div className="list-title">{a.title}</div>
                    <div className="list-sub">
                      Hạn nộp: {dueDate ? dueDate.toLocaleDateString() : "Chưa đặt"}
                    </div>
                    <div className="list-sub">
                      Trạng thái: {sub ? (sub.status === "graded" ? "Đã chấm" : "Đã nộp") : "Chưa nộp"}
                      {sub ? (submittedLate ? " (Trễ)" : "") : (isLate ? " (Trễ)" : "")}
                    </div>
                  </div>
                  <div style={{ minWidth: 280 }}>
                    <input
                      type="text"
                      placeholder="Link bài nộp (Google Drive, ... )"
                      value={contentUrls[a.id] || ""}
                      onChange={(e) =>
                        setContentUrls((prev) => ({ ...prev, [a.id]: e.target.value }))
                      }
                    />
                    <input
                      type="file"
                      onChange={(e) => uploadFile(a.id, e.target.files?.[0])}
                      style={{ marginTop: 8 }}
                    />
                    <button
                      className="btn-secondary"
                      onClick={() => onSubmit(a.id)}
                      disabled={uploading[a.id]}
                      style={{ marginTop: 8 }}
                    >
                      {uploading[a.id] ? "Đang tải..." : sub ? "Nộp lại" : "Nộp bài"}
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
