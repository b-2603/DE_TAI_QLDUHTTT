import React, { useEffect, useMemo, useState } from "react";
import { api, getUser } from "../../api.js";

export default function InstructorClone() {
  const user = getUser();
  const [courses, setCourses] = useState([]);
  const [classes, setClasses] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [form, setForm] = useState({
    source_course_id: "",
    new_title: "",
    new_label: ""
  });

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

  const onSubmit = async (e) => {
    e.preventDefault();
    setError("");
    setSuccess("");

    if (!form.source_course_id) {
      setError("Vui lòng chọn khóa học nguồn");
      return;
    }

    setLoading(true);
    try {
      const res = await api("/api/courses/clone", {
        method: "POST",
        body: JSON.stringify({
          source_course_id: Number(form.source_course_id),
          new_title: form.new_title || undefined,
          new_label: form.new_label || undefined
        })
      });
      setSuccess(`Đã sao chép khóa học. Đã tạo ${res.cloned?.lessons || 0} bài giảng, ${res.cloned?.assignments || 0} bài tập, ${res.cloned?.exams || 0} bài kiểm tra.`);
      setForm({ source_course_id: "", new_title: "", new_label: "" });
      await loadCourses();
    } catch (err) {
      setError(err.message || "Không thể sao chép khóa học");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="page">
      <div className="panel">
        <div className="panel-title">Sao chép khóa học</div>
        <form className="form-grid" onSubmit={onSubmit}>
          <label>
            Chọn khóa học nguồn
            <select
              value={form.source_course_id}
              onChange={(e) => setForm({ ...form, source_course_id: e.target.value })}
            >
              <option value="">Chọn khóa học</option>
              {visibleCourses.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.code} - {c.title}
                </option>
              ))}
            </select>
          </label>
          <label>
            Tên khóa học mới (tuỳ chọn)
            <input
              type="text"
              placeholder="Lập trình Web"
              value={form.new_title}
              onChange={(e) => setForm({ ...form, new_title: e.target.value })}
            />
          </label>
          <label>
            Ghi chú học kỳ
            <input
              type="text"
              placeholder="HK2"
              value={form.new_label}
              onChange={(e) => setForm({ ...form, new_label: e.target.value })}
            />
          </label>
          <div className="form-actions">
            <button className="btn-primary" type="submit" disabled={loading}>
              {loading ? "Đang sao chép..." : "Sao chép"}
            </button>
          </div>
        </form>

        {error && <div className="error" style={{ marginTop: 12 }}>{error}</div>}
        {success && <div className="success" style={{ marginTop: 12 }}>{success}</div>}

        <div className="list" style={{ marginTop: 16 }}>
          <div className="list-row">
            <div>
              <div className="list-title">Dữ liệu sẽ được sao chép</div>
              <div className="list-sub">Bài giảng • Bài tập • Bài kiểm tra</div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
