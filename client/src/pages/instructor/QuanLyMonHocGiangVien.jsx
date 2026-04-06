import React, { useEffect, useMemo, useState } from "react";
import { api, getUser } from "../../api.js";

function parseMinutes(value) {
  if (!value || !/^\d{2}:\d{2}$/.test(value)) return null;
  const [h, m] = value.split(":").map((v) => Number(v));
  if (Number.isNaN(h) || Number.isNaN(m)) return null;
  return h * 60 + m;
}

function durationHours(start, end) {
  const startMin = parseMinutes(start);
  const endMin = parseMinutes(end);
  if (startMin === null || endMin === null || endMin <= startMin) return 0;
  return (endMin - startMin) / 60;
}

export default function InstructorCourses() {
  const user = getUser();
  const [courses, setCourses] = useState([]);
  const [classes, setClasses] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [query, setQuery] = useState("");
  const [detailOpen, setDetailOpen] = useState(false);
  const [selectedCourse, setSelectedCourse] = useState(null);

  const clsTitleFallback = (list) => {
    if (!list || list.length === 0) return "Không xác định";
    return list[0].course || "Không xác định";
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
    setLoading(true);
    setError("");
    try {
      const data = await api("/api/classes");
      setClasses(data.data || []);
    } catch (err) {
      setError(err.message || "Không tải được danh sách lớp");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadCourses();
    loadClasses();
  }, []);

  const courseMap = useMemo(() => {
    const map = new Map();
    courses.forEach((c) => map.set(c.id, c));
    return map;
  }, [courses]);

  const myClasses = useMemo(() => {
    return classes.filter((c) => String(c.instructor_id || "") === String(user?.id || ""));
  }, [classes, user]);

  const groupedCourses = useMemo(() => {
    const map = new Map();
    myClasses.forEach((cls) => {
      const current = map.get(cls.course_id) || { classes: [], hours: 0 };
      current.classes.push(cls);
      current.hours += durationHours(cls.start_time, cls.end_time);
      map.set(cls.course_id, current);
    });
    return Array.from(map.entries()).map(([courseId, data]) => {
      const course = courseMap.get(courseId) || {};
      return {
        id: courseId,
        code: course.code || "—",
        title: course.title || clsTitleFallback(data.classes),
        description: course.description || "",
        class_count: data.classes.length,
        hours: data.hours,
        classes: data.classes
      };
    });
  }, [myClasses, courseMap]);

  const filtered = useMemo(() => {
    const keyword = query.trim().toLowerCase();
    if (!keyword) return groupedCourses;
    return groupedCourses.filter((c) =>
      [c.code, c.title].filter(Boolean).some((v) => String(v).toLowerCase().includes(keyword))
    );
  }, [groupedCourses, query]);

  const openDetails = (course) => {
    setSelectedCourse(course);
    setDetailOpen(true);
  };

  const closeDetails = () => {
    setDetailOpen(false);
    setSelectedCourse(null);
  };

  return (
    <div className="page">
      <div className="panel">
        <div className="panel-title">Quản lý khóa học</div>

        <div className="catalog-toolbar">
          <div className="catalog-filters">
            <input
              className="search-input"
              placeholder="Tìm theo mã môn, tên môn..."
              value={query}
              onChange={(e) => setQuery(e.target.value)}
            />
          </div>
        </div>

        {error && <div className="error" style={{ marginTop: 12 }}>{error}</div>}

        <div className="course-grid" style={{ marginTop: 18 }}>
          {loading ? (
            <div className="list-row">
              <div className="list-title">Đang tải dữ liệu...</div>
            </div>
          ) : filtered.length === 0 ? (
            <div className="list-row">
              <div className="list-title">Chưa có khóa học</div>
            </div>
          ) : (
            filtered.map((c) => (
              <div className="course-card" key={c.id}>
                <div className="course-title">{c.title}</div>
                <div className="course-sub">Mã môn: {c.code}</div>
                <div className="course-sub">{c.class_count} lớp • {c.hours.toFixed(1)} giờ</div>
                <button className="btn-secondary" type="button" onClick={() => openDetails(c)}>
                  Xem lớp
                </button>
              </div>
            ))
          )}
        </div>
      </div>

      {detailOpen && selectedCourse && (
        <div className="modal-overlay view-modal" onClick={closeDetails}>
          <div className="modal modal-large" onClick={(e) => e.stopPropagation()}>
            <div className="modal-title">Chi tiết lớp đang dạy</div>
            <div className="detail-header">
              <div className="detail-name">{selectedCourse.title}</div>
              <div className="detail-sub">
                <span className="detail-pill">{selectedCourse.code}</span>
              </div>
            </div>

            <div className="detail-card" style={{ marginTop: 16 }}>
              <div className="detail-card-title">Danh sách lớp</div>
              <div className="detail-grid">
                {selectedCourse.classes.map((cls) => (
                  <div key={cls.id}>
                    <span>{cls.name}</span>
                    <strong>
                      {cls.day_of_week ? `Thứ ${cls.day_of_week} • ` : ""}{cls.start_time || "—"} - {cls.end_time || "—"} • {cls.room || "—"} • {cls.campus || "—"}
                    </strong>
                  </div>
                ))}
              </div>
            </div>

            <div className="modal-actions">
              <button className="btn-secondary" type="button" onClick={closeDetails}>Đóng</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
