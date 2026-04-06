import React, { useEffect, useMemo, useState } from "react";
import { api } from "../../api.js";

const weekDays = [
  { value: 1, label: "Thứ 2" },
  { value: 2, label: "Thứ 3" },
  { value: 3, label: "Thứ 4" },
  { value: 4, label: "Thứ 5" },
  { value: 5, label: "Thứ 6" },
  { value: 6, label: "Thứ 7" },
  { value: 7, label: "Chủ nhật" }
];
const campusOptions = ["Cơ sở 1", "Cơ sở 2", "Cơ sở 3"];
const roomOptions = ["A101", "A203", "B105", "B202", "C301", "C402", "D201", "E105"];
const hours24 = Array.from({ length: 24 }, (_, i) => String(i).padStart(2, "0"));
const minutes24 = ["00", "15", "30", "45"];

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

function toInputDateTime(value) {
  if (!value) return "";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "";
  const pad = (n) => String(n).padStart(2, "0");
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}T${pad(date.getHours())}:${pad(date.getMinutes())}`;
}

function dateKey(d) {
  const date = new Date(d);
  if (Number.isNaN(date.getTime())) return "";
  const pad = (n) => String(n).padStart(2, "0");
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
}

function buildLocalDate(dateStr, hourStr, minStr) {
  if (!dateStr) return null;
  const [y, m, d] = dateStr.split("-").map((v) => Number(v));
  if (!y || !m || !d) return null;
  const h = Number(hourStr || 0);
  const min = Number(minStr || 0);
  return new Date(y, m - 1, d, h, min, 0, 0);
}

function isDateInWeek(date, weekBase) {
  if (!date || Number.isNaN(new Date(date).getTime())) return false;
  const start = startOfWeek(weekBase);
  const end = addDays(start, 7);
  const t = new Date(date);
  return t >= start && t < end;
}

function dateFromWeekDay(weekBase, dayOfWeek) {
  const base = startOfWeek(weekBase);
  const dayIndex = Number(dayOfWeek) === 7 ? 6 : Number(dayOfWeek) - 1;
  return addDays(base, dayIndex);
}

function toInputDate(value) {
  if (!value) return "";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "";
  const pad = (n) => String(n).padStart(2, "0");
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
}

function toInputTime(value) {
  if (!value) return { h: "", m: "" };
  if (typeof value === "string" && value.includes(":")) {
    const [h, m] = value.split(":");
    return { h: h || "", m: (m || "").slice(0, 2) };
  }
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return { h: "", m: "" };
  const pad = (n) => String(n).padStart(2, "0");
  return { h: pad(date.getHours()), m: pad(date.getMinutes()) };
}

export default function LichHocSinhVienDaoTao() {
  const [classes, setClasses] = useState([]);
  const [exams, setExams] = useState([]);
  const [courses, setCourses] = useState([]);
  const [overrides, setOverrides] = useState([]);
  const [students, setStudents] = useState([]);
  const [enrollments, setEnrollments] = useState([]);
  const [studentFilter, setStudentFilter] = useState("");
  const [studentCode, setStudentCode] = useState("");
  const [studentHint, setStudentHint] = useState("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [weekBase, setWeekBase] = useState(new Date());
  const [editMode, setEditMode] = useState(false);
  const [selectedDayKey, setSelectedDayKey] = useState("");
  const [formOpen, setFormOpen] = useState(false);
  const [formType, setFormType] = useState("");
  const [editing, setEditing] = useState(null);
  const [form, setForm] = useState({
    day_of_week: "",
    start_hour: "",
    start_min: "",
    end_hour: "",
    end_min: "",
    room: "",
    campus: "",
    exam_date: "",
    exam_hour: "",
    exam_min: "",
    duration_min: 60
  });

  const loadData = async (aliveRef) => {
    try {
      setLoading(true);
      const [clsRes, examRes, courseRes, studentRes, enrollRes] = await Promise.all([
        api("/api/classes"),
        api("/api/exams"),
        api("/api/courses"),
        api("/api/users/students"),
        api("/api/enrollments")
      ]);
      if (aliveRef && !aliveRef.current) return;
      setClasses(clsRes.data || []);
      setExams(examRes.data || []);
      setCourses(courseRes.data || []);
      setStudents(studentRes.data || []);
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

  const classByDay = useMemo(() => {
    const map = new Map();
    days.forEach((d) => map.set(d.toDateString(), []));
    const overrideMap = new Map(overrides.map((o) => [o.class_id, o]));
    const allowedCourseIds = new Set(
      studentFilter
        ? enrollments.filter((e) => String(e.student_id) === String(studentFilter)).map((e) => e.course_id)
        : enrollments.map((e) => e.course_id)
    );
    classes.forEach((c) => {
      if (studentFilter && !allowedCourseIds.has(c.course_id)) return;
      const ov = overrideMap.get(c.id);
      const dayOfWeek = ov?.day_of_week || c.day_of_week;
      const dayDate = ov?.date ? new Date(ov.date) : null;
      if (!dayOfWeek && !dayDate) return;
      const dayIndex = dayDate
        ? (dayDate.getDay() === 0 ? 6 : dayDate.getDay() - 1)
        : (dayOfWeek === 7 ? 6 : dayOfWeek - 1);
      const targetDate = days[dayIndex];
      if (!targetDate) return;
      map.get(targetDate.toDateString()).push({
        type: "class",
        id: c.id,
        course_id: c.course_id,
        instructor_id: c.instructor_id,
        day_of_week: dayOfWeek,
        start_time: ov?.start_time || c.start_time,
        end_time: ov?.end_time || c.end_time,
        start_min: toMinutes(ov?.start_time || c.start_time),
        campus: ov?.campus || c.campus,
        title: c.course || "—",
        code: c.course_code || "",
        time: (ov?.start_time || c.start_time) && (ov?.end_time || c.end_time)
          ? `${ov?.start_time || c.start_time} - ${ov?.end_time || c.end_time}`
          : "—",
        room: ov?.room || c.room || "—",
        instructor: c.instructor || "—"
      });
    });
    return map;
  }, [classes, days, overrides, studentFilter, enrollments]);

  const examByDay = useMemo(() => {
    const map = new Map();
    days.forEach((d) => map.set(d.toDateString(), []));
    const allowedCourseIds = new Set(
      studentFilter
        ? enrollments.filter((e) => String(e.student_id) === String(studentFilter)).map((e) => e.course_id)
        : enrollments.map((e) => e.course_id)
    );
    exams.forEach((e) => {
      if (!e.exam_date) return;
      const examDate = new Date(e.exam_date);
      days.forEach((d) => {
        const start = new Date(d);
        const end = addDays(d, 1);
        if (examDate >= start && examDate < end) {
          const course = courseMap.get(e.course_id);
          if (studentFilter && !allowedCourseIds.has(e.course_id)) return;
          map.get(d.toDateString()).push({
            type: "exam",
            id: e.id,
            course_id: e.course_id,
            exam_date: e.exam_date,
            duration_min: e.duration_min,
            start_min: toMinutes(examDate),
            title: course?.title || "—",
            code: course?.code || "",
            time: `${formatTime(examDate)} (${e.duration_min || 0}p)`
          });
        }
      });
    });
    return map;
  }, [exams, days, courseMap]);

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

  const openEdit = (item) => {
    setError("");
    setSuccess("");
    setEditing(item);
    setFormType(item.type);
    if (item.type === "class") {
      const start = toInputTime(item.start_time || "");
      const end = toInputTime(item.end_time || "");
      setForm({
        day_of_week: item.day_of_week || "",
        start_hour: start.h,
        start_min: start.m,
        end_hour: end.h,
        end_min: end.m,
        room: item.room || "",
        campus: item.campus || "",
        exam_date: "",
        exam_hour: "",
        exam_min: "",
        duration_min: 60
      });
      if (item.day_of_week) {
        const base = startOfWeek(weekBase);
        const dayIndex = Number(item.day_of_week) === 7 ? 6 : Number(item.day_of_week) - 1;
        setSelectedDayKey(dateKey(addDays(base, dayIndex)));
      }
    } else {
      const time = toInputTime(item.exam_date);
      setForm({
        day_of_week: "",
        start_hour: "",
        start_min: "",
        end_hour: "",
        end_min: "",
        room: "",
        campus: "",
        exam_date: toInputDate(item.exam_date),
        exam_hour: time.h,
        exam_min: time.m,
        duration_min: item.duration_min || 60
      });
      if (item.exam_date) {
        setSelectedDayKey(dateKey(new Date(item.exam_date)));
      }
    }
    setFormOpen(true);
  };

  const closeForm = (keepEditing = false) => {
    setFormOpen(false);
    if (!keepEditing) {
      setEditing(null);
      setFormType("");
    }
  };

  const jumpToEditedSchedule = () => {
    if (!editing) return;
    if (formType === "exam" && form.exam_date) {
      const target = buildLocalDate(form.exam_date, form.exam_hour, form.exam_min);
      if (!target) return;
      if (!isDateInWeek(target, weekBase)) {
        setSelectedDayKey("");
        return;
      }
      setSelectedDayKey(dateKey(target));
      return;
    }
    if (formType === "class" && form.day_of_week) {
      const base = startOfWeek(weekBase);
      const dayIndex = Number(form.day_of_week) === 7 ? 6 : Number(form.day_of_week) - 1;
      const target = addDays(base, dayIndex);
      setSelectedDayKey(dateKey(target));
    }
  };

  const applyPreviewUpdate = () => {
    if (!editing) return;
    if (formType === "class") {
      const start_time =
        form.start_hour && form.start_min ? `${form.start_hour}:${form.start_min}` : editing.start_time || null;
      const end_time =
        form.end_hour && form.end_min ? `${form.end_hour}:${form.end_min}` : editing.end_time || null;
      const day_of_week = Number(form.day_of_week) || editing.day_of_week || null;
      const date = day_of_week ? dateFromWeekDay(weekBase, day_of_week) : null;
      setOverrides((prev) => {
        const exists = prev.find((o) => o.class_id === editing.id);
        const next = {
          id: exists?.id || `preview-${editing.id}`,
          class_id: editing.id,
          week_start: startOfWeek(weekBase),
          date,
          day_of_week,
          start_time,
          end_time,
          room: form.room || editing.room || null,
          campus: form.campus || editing.campus || null
        };
        if (exists) {
          return prev.map((o) => (o.class_id === editing.id ? { ...o, ...next } : o));
        }
        return [...prev, next];
      });
    } else if (formType === "exam") {
      const examDate = buildLocalDate(form.exam_date, form.exam_hour, form.exam_min) || editing.exam_date;
      setExams((prev) =>
        prev.map((e) =>
          e.id === editing.id
            ? {
                ...e,
                exam_date: examDate,
                duration_min: Number(form.duration_min) || e.duration_min || 0
              }
            : e
        )
      );
    }
  };

  const closeFormAndFocus = () => {
    applyPreviewUpdate();
    if (formType === "class" && form.day_of_week) {
      const base = startOfWeek(weekBase);
      const dayIndex = Number(form.day_of_week) === 7 ? 6 : Number(form.day_of_week) - 1;
      setSelectedDayKey(dateKey(addDays(base, dayIndex)));
    }
    if (formType === "exam" && form.exam_date) {
      const target = buildLocalDate(form.exam_date, form.exam_hour, form.exam_min);
      if (target && isDateInWeek(target, weekBase)) setSelectedDayKey(dateKey(target));
      if (target && !isDateInWeek(target, weekBase)) setSelectedDayKey("");
    }
    jumpToEditedSchedule();
    closeForm(true);
  };

  const onSave = async () => {
    if (!editing) return;
    try {
      if (formType === "class") {
        const start_time = form.start_hour && form.start_min ? `${form.start_hour}:${form.start_min}` : null;
        const end_time = form.end_hour && form.end_min ? `${form.end_hour}:${form.end_min}` : null;
        const date = form.day_of_week ? dateFromWeekDay(weekBase, form.day_of_week) : null;
        await api(`/api/classes/${editing.id}/override`, {
          method: "POST",
          body: JSON.stringify({
            week_start: dateKey(startOfWeek(weekBase)),
            date: date ? dateKey(date) : null,
            day_of_week: Number(form.day_of_week) || null,
            start_time,
            end_time,
            room: form.room || null,
            campus: form.campus || null
          })
        });
        setSuccess("Đã cập nhật lịch học tuần này");
      } else {
        const examDate = buildLocalDate(form.exam_date, form.exam_hour, form.exam_min);
        await api(`/api/exams/${editing.id}`, {
          method: "PUT",
          body: JSON.stringify({
            exam_date: examDate ? examDate.toISOString() : null,
            duration_min: Number(form.duration_min) || 0
          })
        });
        setSuccess("Đã cập nhật lịch thi");
      }
      await loadOverrides(weekBase, { current: true });
      closeForm(false);
      setEditing(null);
      setFormType("");
      setSuccess((prev) => prev || "Đã lưu lịch");
    } catch (err) {
      setError(err.message || "Không thể cập nhật lịch");
    }
  };

  const findStudentByCode = () => {
    const keyword = studentCode.trim().toLowerCase();
    if (!keyword) {
      setStudentFilter("");
      setStudentHint("Vui lòng nhập mã số sinh viên.");
      return;
    }
    const found = students.find((s) => String(s.code || "").toLowerCase() === keyword);
    if (!found) {
      setStudentFilter("");
      setStudentHint("Không tìm thấy mã số sinh viên.");
      return;
    }
    setStudentFilter(found.id);
    setStudentHint(`${found.full_name} • ${found.code}`);
  };

  const clearStudentFilter = () => {
    setStudentFilter("");
    setStudentCode("");
    setStudentHint("");
  };

  return (
    <div className="page">
      <div className="panel">
        <div className="panel-title">Lịch học sinh viên</div>
        <div className="catalog-toolbar">
          <div className="catalog-filters">
            <button className="btn-secondary" onClick={() => setWeekBase(addDays(weekBase, -7))}>Tuần trước</button>
            <button className="btn-secondary" onClick={() => setWeekBase(new Date())}>Tuần hiện tại</button>
            <button className="btn-secondary" onClick={() => setWeekBase(addDays(weekBase, 7))}>Tuần sau</button>
            <input
              type="text"
              placeholder="Nhập mã số sinh viên"
              value={studentCode}
              onChange={(e) => {
                setStudentCode(e.target.value);
                setStudentHint("");
              }}
              onKeyDown={(e) => {
                if (e.key === "Enter") {
                  e.preventDefault();
                  findStudentByCode();
                }
              }}
              style={{ minWidth: 220 }}
            />
            <button className="btn-secondary" onClick={findStudentByCode}>Tìm</button>
            <button className="btn-secondary" onClick={clearStudentFilter} disabled={!studentFilter && !studentCode}>
              Xóa lọc
            </button>
          </div>
          <div className="catalog-filters">
            {!editMode ? (
              <button className="btn-primary" onClick={() => { setEditMode(true); setSuccess(""); setError(""); }}>
                Chỉnh sửa lịch
              </button>
            ) : (
              <>
                <button className="btn-primary" onClick={onSave} disabled={!editing}>
                  Lưu lịch
                </button>
                <button
                  className="btn-secondary"
                  onClick={async () => {
                    setEditMode(false);
                    closeForm(false);
                    setSelectedDayKey("");
                    await loadOverrides(weekBase, { current: true });
                  }}
                >
                  Hủy chỉnh sửa
                </button>
              </>
            )}
          </div>
        </div>
        {studentHint && <div className="list-sub" style={{ marginTop: 6 }}>{studentHint}</div>}
        <div className="list-sub">Tuần bắt đầu: {formatDate(weekStart)}</div>
        {editMode && (
          <div className="list-sub" style={{ marginTop: 6 }}>
            Chạm vào lịch bất kỳ để chỉnh sửa.
          </div>
        )}

        {loading && <div className="muted">Đang tải dữ liệu...</div>}
        {error && <div className="error">{error}</div>}
        {success && <div className="success">{success}</div>}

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
                            onClick={() => editMode && openEdit(item)}
                            style={{
                              cursor: editMode ? "pointer" : "default",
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

      {formOpen && editing && (
        <div className="modal-overlay form-modal" onClick={closeForm}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-title">
              {formType === "class" ? "Chỉnh sửa lịch học" : "Chỉnh sửa lịch thi"}
            </div>
            <form className="form-grid" onSubmit={(e) => e.preventDefault()}>
              {formType === "class" ? (
                <>
                  <label>
                    Thứ
                    <select
                      value={form.day_of_week}
                      onChange={(e) => setForm({ ...form, day_of_week: e.target.value })}
                    >
                      <option value="">Chọn thứ</option>
                      {weekDays.map((d) => (
                        <option key={d.value} value={d.value}>{d.label}</option>
                      ))}
                    </select>
                  </label>
                  <label>
                    Giờ bắt đầu
                    <div style={{ display: "flex", gap: 8 }}>
                      <select
                        value={form.start_hour}
                        onChange={(e) => setForm({ ...form, start_hour: e.target.value })}
                      >
                        <option value="">Giờ</option>
                        {hours24.map((h) => (
                          <option key={h} value={h}>{h}</option>
                        ))}
                      </select>
                      <select
                        value={form.start_min}
                        onChange={(e) => setForm({ ...form, start_min: e.target.value })}
                      >
                        <option value="">Phút</option>
                        {minutes24.map((m) => (
                          <option key={m} value={m}>{m}</option>
                        ))}
                      </select>
                    </div>
                  </label>
                  <label>
                    Giờ kết thúc
                    <div style={{ display: "flex", gap: 8 }}>
                      <select
                        value={form.end_hour}
                        onChange={(e) => setForm({ ...form, end_hour: e.target.value })}
                      >
                        <option value="">Giờ</option>
                        {hours24.map((h) => (
                          <option key={h} value={h}>{h}</option>
                        ))}
                      </select>
                      <select
                        value={form.end_min}
                        onChange={(e) => setForm({ ...form, end_min: e.target.value })}
                      >
                        <option value="">Phút</option>
                        {minutes24.map((m) => (
                          <option key={m} value={m}>{m}</option>
                        ))}
                      </select>
                    </div>
                  </label>
                  <label>
                    Phòng
                    <select
                      value={form.room}
                      onChange={(e) => setForm({ ...form, room: e.target.value })}
                    >
                      <option value="">Chọn phòng</option>
                      {roomOptions.map((r) => (
                        <option key={r} value={r}>{r}</option>
                      ))}
                    </select>
                  </label>
                  <label>
                    Cơ sở
                    <select
                      value={form.campus}
                      onChange={(e) => setForm({ ...form, campus: e.target.value })}
                    >
                      <option value="">Chọn cơ sở</option>
                      {campusOptions.map((c) => (
                        <option key={c} value={c}>{c}</option>
                      ))}
                    </select>
                  </label>
                </>
              ) : (
                <>
                  <label>
                    Ngày thi
                    <input
                      type="date"
                      value={form.exam_date}
                      onChange={(e) => setForm({ ...form, exam_date: e.target.value })}
                    />
                  </label>
                  <label>
                    Giờ thi
                    <div style={{ display: "flex", gap: 8 }}>
                      <select
                        value={form.exam_hour}
                        onChange={(e) => setForm({ ...form, exam_hour: e.target.value })}
                      >
                        <option value="">Giờ</option>
                        {hours24.map((h) => (
                          <option key={h} value={h}>{h}</option>
                        ))}
                      </select>
                      <select
                        value={form.exam_min}
                        onChange={(e) => setForm({ ...form, exam_min: e.target.value })}
                      >
                        <option value="">Phút</option>
                        {minutes24.map((m) => (
                          <option key={m} value={m}>{m}</option>
                        ))}
                      </select>
                    </div>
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
                </>
              )}
              <div className="form-actions">
                <button className="btn-secondary" type="button" onClick={closeFormAndFocus}>
                  Đóng
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
