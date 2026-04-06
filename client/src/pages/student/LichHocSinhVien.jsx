import React, { useEffect, useMemo, useState } from "react";
import { api, getUser } from "../../api.js";

function startOfWeek(date) {
  const d = new Date(date);
  const day = d.getDay();
  const diff = day === 0 ? -6 : 1 - day; // Monday start
  d.setDate(d.getDate() + diff);
  d.setHours(0, 0, 0, 0);
  return d;
}

function addDays(date, days) {
  const d = new Date(date);
  d.setDate(d.getDate() + days);
  return d;
}

function formatDate(d) {
  return d.toLocaleDateString("vi-VN", { day: "2-digit", month: "2-digit" });
}

function formatTime(d) {
  return d.toLocaleTimeString("vi-VN", { hour: "2-digit", minute: "2-digit", hour12: false });
}

function toMinutes(value) {
  if (value === null || value === undefined) return null;
  if (typeof value === "number") return value;
  if (typeof value === "string" && value.includes(":")) {
    const [h, m] = value.split(":");
    const hh = Number(h);
    const mm = Number(m);
    if (Number.isFinite(hh) && Number.isFinite(mm)) return hh * 60 + mm;
  }
  const d = new Date(value);
  if (!Number.isNaN(d.getTime())) return d.getHours() * 60 + d.getMinutes();
  return null;
}

function dateKey(d) {
  const date = new Date(d);
  if (Number.isNaN(date.getTime())) return "";
  const pad = (n) => String(n).padStart(2, "0");
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
}

export default function LichHocSinhVien() {
  const user = getUser();
  const [classes, setClasses] = useState([]);
  const [exams, setExams] = useState([]);
  const [courses, setCourses] = useState([]);
  const [overrides, setOverrides] = useState([]);
  const [enrollments, setEnrollments] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [weekBase, setWeekBase] = useState(new Date());
  const [selectedDayKey, setSelectedDayKey] = useState("");

  const loadData = async (aliveRef) => {
    try {
      setLoading(true);
      const [clsRes, examRes, courseRes, enrollRes] = await Promise.all([
        api("/api/classes"),
        api("/api/exams"),
        api("/api/courses"),
        api("/api/enrollments/my")
      ]);
      if (aliveRef && !aliveRef.current) return;
      setClasses(clsRes.data || []);
      setExams(examRes.data || []);
      setCourses(courseRes.data || []);
      setEnrollments(enrollRes.data || []);
    } catch (err) {
      if (aliveRef && !aliveRef.current) return;
      setError(err.message || "Không tải được lịch học/thi");
    } finally {
      if (aliveRef && aliveRef.current) setLoading(false);
    }
  };

  const loadOverrides = async (baseDate, aliveRef) => {
    try {
      const weekStart = startOfWeek(baseDate);
      const key = dateKey(weekStart);
      const res = await api(`/api/classes/overrides?week_start=${key}`);
      if (aliveRef && !aliveRef.current) return;
      setOverrides(res.data || []);
    } catch {
      if (aliveRef && !aliveRef.current) return;
      setOverrides([]);
    }
  };

  useEffect(() => {
    const aliveRef = { current: true };
    loadData(aliveRef);
    loadOverrides(weekBase, aliveRef);
    return () => { aliveRef.current = false; };
  }, []);

  useEffect(() => {
    const aliveRef = { current: true };
    loadOverrides(weekBase, aliveRef);
    return () => { aliveRef.current = false; };
  }, [weekBase]);

  useEffect(() => {
    if (!selectedDayKey) return;
    if (loading) return;
    const el = document.getElementById(`day-${selectedDayKey}`);
    if (el) {
      el.scrollIntoView({ behavior: "smooth", block: "center", inline: "center" });
    }
  }, [selectedDayKey, loading]);

  const courseMap = useMemo(() => {
    const map = new Map();
    courses.forEach((c) => map.set(c.id, c));
    return map;
  }, [courses]);

  const weekStart = useMemo(() => startOfWeek(weekBase), [weekBase]);
  const days = useMemo(() => Array.from({ length: 7 }, (_, i) => addDays(weekStart, i)), [weekStart]);

  const allowedCourseIds = useMemo(() => {
    if (!user?.id) return new Set();
    return new Set(
      enrollments
        .filter((e) => String(e.student_id) === String(user.id) || e.student_id === undefined)
        .map((e) => String(e.course_id))
    );
  }, [enrollments, user]);

  const classByDay = useMemo(() => {
    const map = new Map();
    days.forEach((d) => map.set(d.toDateString(), []));
    const overrideMap = new Map(overrides.map((o) => [o.class_id, o]));
    classes.forEach((c) => {
      if (!allowedCourseIds.has(String(c.course_id))) return;
      const ov = overrideMap.get(c.id);
      const dayOfWeek = ov?.day_of_week || c.day_of_week;
      const dayDate = ov?.date ? new Date(ov.date) : null;
      if (!dayOfWeek && !dayDate) return;
      const dayIndex = dayDate
        ? (dayDate.getDay() === 0 ? 6 : dayDate.getDay() - 1)
        : (dayOfWeek === 7 ? 6 : dayOfWeek - 1);
      const targetDate = days[dayIndex];
      if (!targetDate) return;
      const course = courseMap.get(c.course_id);
      map.get(targetDate.toDateString()).push({
        type: "class",
        id: c.id,
        start_time: ov?.start_time || c.start_time,
        end_time: ov?.end_time || c.end_time,
        start_min: toMinutes(ov?.start_time || c.start_time),
        room: ov?.room || c.room,
        campus: ov?.campus || c.campus,
        title: course?.title || c.course || "—",
        code: course?.code || "",
        time: (ov?.start_time || c.start_time) && (ov?.end_time || c.end_time)
          ? `${ov?.start_time || c.start_time} - ${ov?.end_time || c.end_time}`
          : "—",
        instructor: c.instructor || "—"
      });
    });
    return map;
  }, [classes, days, overrides, allowedCourseIds, courseMap]);

  const examByDay = useMemo(() => {
    const map = new Map();
    days.forEach((d) => map.set(d.toDateString(), []));
    exams.forEach((e) => {
      if (!e.exam_date) return;
      if (!allowedCourseIds.has(String(e.course_id))) return;
      const examDate = new Date(e.exam_date);
      days.forEach((d) => {
        const start = new Date(d);
        const end = addDays(d, 1);
        if (examDate >= start && examDate < end) {
          const course = courseMap.get(e.course_id);
          map.get(d.toDateString()).push({
            type: "exam",
            id: e.id,
            start_min: toMinutes(examDate),
            title: course?.title || "—",
            code: course?.code || "",
            time: `${formatTime(examDate)} (${e.duration_min || 0}p)`
          });
        }
      });
    });
    return map;
  }, [exams, days, courseMap, allowedCourseIds]);

  const mergedByDay = useMemo(() => {
    const map = new Map();
    days.forEach((d) => {
      const key = d.toDateString();
      const merged = [...(classByDay.get(key) || []), ...(examByDay.get(key) || [])];
      merged.sort((a, b) => {
        const am = a.start_min ?? 9999;
        const bm = b.start_min ?? 9999;
        return am - bm;
      });
      map.set(key, merged);
    });
    return map;
  }, [days, classByDay, examByDay]);

  return (
    <div className="page">
      <div className="panel">
        <div className="panel-title">Lịch học của bạn</div>
        <div className="catalog-toolbar">
          <div className="catalog-filters">
            <button className="btn-secondary" onClick={() => setWeekBase(addDays(weekBase, -7))}>Tuần trước</button>
            <button className="btn-secondary" onClick={() => setWeekBase(new Date())}>Tuần hiện tại</button>
            <button className="btn-secondary" onClick={() => setWeekBase(addDays(weekBase, 7))}>Tuần sau</button>
          </div>
        </div>
        <div className="list-sub">Tuần bắt đầu: {formatDate(weekStart)}</div>

        {loading && <div className="muted">Đang tải dữ liệu...</div>}
        {error && <div className="error">{error}</div>}

        {!loading && !error && (
          <div
            style={{
              border: "1px solid #e5edf7",
              borderRadius: 16,
              overflow: "hidden",
              background: "#fff"
            }}
          >
            <div
              style={{
                display: "grid",
                gridTemplateColumns: "120px repeat(7, minmax(150px, 1fr))",
                borderBottom: "1px solid #e5edf7",
                background: "linear-gradient(90deg, #f4f8ff 0%, #f8fbff 100%)"
              }}
            >
              <div style={{ padding: "12px 10px", fontWeight: 700, color: "#1f3b73" }}>Ca học</div>
              {days.map((d) => (
                <div
                  key={d.toDateString()}
                  id={`day-${dateKey(d)}`}
                  style={{
                    padding: "10px 8px",
                    borderLeft: "1px solid #e5edf7",
                    background: selectedDayKey === dateKey(d) ? "rgba(37, 99, 235, 0.08)" : "transparent"
                  }}
                >
                  <div style={{ fontWeight: 700, color: "#1f3b73", fontSize: 13 }}>
                    {d.toLocaleDateString("vi-VN", { weekday: "long" })}
                  </div>
                  <div style={{ fontSize: 12, color: "#5b6b8b" }}>{formatDate(d)}</div>
                </div>
              ))}
            </div>

            {["Sáng", "Chiều", "Tối"].map((label, rowIdx) => (
              <div
                key={label}
                style={{
                  display: "grid",
                  gridTemplateColumns: "120px repeat(7, minmax(150px, 1fr))",
                  borderBottom: rowIdx === 2 ? "none" : "1px solid #eef2f7",
                  minHeight: 140
                }}
              >
                <div
                  style={{
                    padding: "14px 10px",
                    background: "rgba(37, 99, 235, 0.06)",
                    fontWeight: 700,
                    color: "#1f3b73",
                    borderRight: "1px solid #e5edf7"
                  }}
                >
                  {label}
                </div>
                {days.map((d) => {
                  const items = mergedByDay.get(d.toDateString()) || [];
                  const slotItems = items.filter((i) => {
                    const mins = i.start_min ?? 0;
                    if (label === "Sáng") return mins < 12 * 60;
                    if (label === "Chiều") return mins >= 12 * 60 && mins < 17 * 60;
                    return mins >= 17 * 60;
                  });
                  return (
                    <div
                      key={`${label}-${d.toDateString()}`}
                      style={{
                        padding: 10,
                        borderLeft: "1px solid #eef2f7",
                        background: "linear-gradient(180deg, #ffffff 0%, #fbfdff 100%)"
                      }}
                    >
                      {slotItems.length === 0 ? (
                        <div style={{ color: "#9aa7bd", fontSize: 12 }}>Không có lịch</div>
                      ) : (
                        slotItems.map((item, idx) => (
                          <div
                            key={`${item.type}-${idx}`}
                            style={{
                              background: item.type === "exam" ? "#fff7e6" : "#e9f4ff",
                              border: `1px solid ${item.type === "exam" ? "#ffd99b" : "#cfe3ff"}`,
                              borderLeft: `5px solid ${item.type === "exam" ? "#f59e0b" : "#2563eb"}`,
                              borderRadius: 10,
                              padding: "8px 10px",
                              marginBottom: 8,
                              boxShadow: "0 6px 14px rgba(15, 40, 90, 0.08)"
                            }}
                          >
                            <div style={{ fontWeight: 700, fontSize: 13, color: "#1f3b73" }}>
                              {item.code ? `${item.code} - ${item.title}` : item.title}
                            </div>
                            <div style={{ fontSize: 12, color: "#5b6b8b" }}>
                              {item.type === "exam" ? "Thi" : "Lớp"} • {item.time}
                            </div>
                            {item.type === "class" && (
                              <div style={{ fontSize: 12, color: "#5b6b8b" }}>
                                {item.room} • {item.instructor}
                              </div>
                            )}
                          </div>
                        ))
                      )}
                    </div>
                  );
                })}
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
