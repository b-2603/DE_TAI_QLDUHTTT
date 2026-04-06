import React, { useEffect, useMemo, useState } from "react";
import { api } from "../../api.js";

export default function AdminSubjects() {
  const courseCatalog = [
    { title: "Lập trình Web", code: "WEB101" },
    { title: "Cơ sở dữ liệu", code: "DB203" },
    { title: "Hệ thống thông tin", code: "IS220" },
    { title: "Lập trình hướng đối tượng", code: "OOP201" },
    { title: "Cấu trúc dữ liệu & giải thuật", code: "DSA202" },
    { title: "Mạng máy tính", code: "NET210" },
    { title: "An toàn thông tin", code: "SEC230" },
    { title: "Phân tích thiết kế hệ thống", code: "SAD240" },
    { title: "Trí tuệ nhân tạo", code: "AI250" },
    { title: "Kiểm thử phần mềm", code: "TEST260" }
  ];
  const shiftOptions = [
    { value: "CA1", label: "Ca 1 (07:30 - 10:00)", start: "07:30", end: "10:00" },
    { value: "CA2", label: "Ca 2 (10:00 - 12:30)", start: "10:00", end: "12:30" },
    { value: "CA3", label: "Ca 3 (13:30 - 16:00)", start: "13:30", end: "16:00" },
    { value: "CA4", label: "Ca 4 (18:00 - 20:30)", start: "18:00", end: "20:30" }
  ];
  const campusOptions = ["Cơ sở 1", "Cơ sở 2", "Cơ sở 3"];
  const roomOptions = ["A101", "A203", "B105", "B202", "C301", "C402", "D201", "E105"];
  const [courses, setCourses] = useState([]);
  const [classes, setClasses] = useState([]);
  const [instructors, setInstructors] = useState([]);
  const [loading, setLoading] = useState(false);
  const [query, setQuery] = useState("");
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [formOpen, setFormOpen] = useState(false);
  const [editing, setEditing] = useState(null);
  const [detailOpen, setDetailOpen] = useState(false);
  const [selectedCourse, setSelectedCourse] = useState(null);
  const [form, setForm] = useState({
    code: "",
    title: "",
    description: "",
    instructor_id: "",
    campus: "",
    room: "",
    shift: "",
    start_time: "",
    end_time: ""
  });

  const parseMinutes = (value) => {
    if (!value || !/^\d{2}:\d{2}$/.test(value)) return null;
    const [h, m] = value.split(":").map((v) => Number(v));
    if (Number.isNaN(h) || Number.isNaN(m)) return null;
    return h * 60 + m;
  };

  const durationHours = (start, end) => {
    const startMin = parseMinutes(start);
    const endMin = parseMinutes(end);
    if (startMin === null || endMin === null || endMin <= startMin) return 0;
    return (endMin - startMin) / 60;
  };

  const loadCourses = async () => {
    setLoading(true);
    setError("");
    try {
      const data = await api("/api/courses");
      setCourses(data.data || []);
    } catch (err) {
      setError(err.message || "Không tải được danh sách môn học");
    } finally {
      setLoading(false);
    }
  };

  const loadInstructors = async () => {
    try {
      const data = await api("/api/users");
      const rows = (data.data || []).filter((u) => u.role === "instructor");
      setInstructors(rows);
    } catch {
      setInstructors([]);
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
    loadInstructors();
    loadClasses();
  }, []);

  const courseCatalogByTitle = useMemo(() => {
    const map = new Map();
    courseCatalog.forEach((item) => {
      map.set(item.title, item.code);
    });
    return map;
  }, []);

  const courseTitleOptions = useMemo(() => courseCatalog.map((item) => item.title), []);

  const coursesByTitle = useMemo(() => {
    const map = new Map();
    courses.forEach((course) => {
      const key = String(course.title || "").trim();
      if (!key) return;
      const list = map.get(key) || [];
      list.push(course);
      map.set(key, list);
    });
    return map;
  }, [courses]);

  const groupedCourses = useMemo(() => {
    const result = [];
    coursesByTitle.forEach((list, title) => {
      const sorted = [...list].sort((a, b) => a.id - b.id);
      const fixedCode = courseCatalogByTitle.get(title);
      const codes = fixedCode
        ? [fixedCode]
        : Array.from(new Set(sorted.map((c) => c.code).filter(Boolean)));
      const courseIds = sorted.map((c) => c.id);
      const description = sorted.map((c) => c.description).find((d) => d) || "";
      result.push({
        title,
        codes,
        courseIds,
        description,
        representative: sorted[0]
      });
    });
    return result;
  }, [coursesByTitle]);

  const filteredGroups = useMemo(() => {
    const keyword = query.trim().toLowerCase();
    if (!keyword) return groupedCourses;
    return groupedCourses.filter((g) =>
      [g.title, ...(g.codes || [])]
        .filter(Boolean)
        .some((field) => String(field).toLowerCase().includes(keyword))
    );
  }, [groupedCourses, query]);

  const instructorStatsByTitle = useMemo(() => {
    const result = new Map();
    groupedCourses.forEach((group) => {
      const grouped = new Map();
      group.courseIds.forEach((courseId) => {
        classes
          .filter((c) => c.course_id === courseId)
          .forEach((c) => {
            const key = c.instructor_id ?? "none";
            const current = grouped.get(key) || {
              instructor_id: c.instructor_id ?? "none",
              instructor: c.instructor || "Chưa phân công",
              class_count: 0,
              hours: 0
            };
            current.class_count += 1;
            current.hours += durationHours(c.start_time, c.end_time);
            grouped.set(key, current);
          });
      });

      const list = Array.from(grouped.values());
      list.sort((a, b) => {
        if (b.class_count !== a.class_count) return b.class_count - a.class_count;
        return b.hours - a.hours;
      });
      result.set(group.title, list);
    });
    return result;
  }, [groupedCourses, classes]);

  const getDisplayInstructor = (group) => {
    const stats = instructorStatsByTitle.get(group.title);
    if (stats && stats.length) return stats[0].instructor;
    return group.representative?.instructor || "—";
  };

  const openCreate = () => {
    setError("");
    setSuccess("");
    setEditing(null);
    setForm({
      code: "",
      title: "",
      description: "",
      instructor_id: "",
      campus: "",
      room: "",
      shift: "",
      start_time: "",
      end_time: ""
    });
    setFormOpen(true);
  };

  const openEdit = (item) => {
    setError("");
    setSuccess("");
    setEditing(item);
    const nextCode = courseCatalogByTitle.get(item.title) || item.code || "";
    setForm({
      code: nextCode,
      title: item.title || "",
      description: item.description || "",
      instructor_id: item.instructor_id || "",
      campus: item.campus || "",
      room: item.room || "",
      shift: item.shift || "",
      start_time: item.start_time || "",
      end_time: item.end_time || ""
    });
    setFormOpen(true);
  };

  const closeForm = () => {
    setFormOpen(false);
  };

  const onSubmit = async (e) => {
    e.preventDefault();
    setError("");
    setSuccess("");

    if (!form.title.trim()) {
      setError("Vui lòng chọn Tên môn");
      return;
    }

    const payload = {
      title: form.title.trim(),
      description: form.description.trim(),
      instructor_id: form.instructor_id ? Number(form.instructor_id) : null,
      campus: form.campus || null,
      room: form.room || null,
      shift: form.shift || null,
      start_time: form.start_time || null,
      end_time: form.end_time || null
    };

    try {
      if (editing) {
        await api(`/api/courses/${editing.id}`, {
          method: "PUT",
          body: JSON.stringify({
            title: payload.title,
            description: payload.description || null,
            instructor_id: payload.instructor_id,
            campus: payload.campus,
            room: payload.room,
            shift: payload.shift,
            start_time: payload.start_time,
            end_time: payload.end_time
          })
        });
        setSuccess("Cập nhật môn học thành công");
      } else {
        await api("/api/courses", {
          method: "POST",
          body: JSON.stringify({
            ...payload,
            code: courseCatalogByTitle.get(payload.title) || ""
          })
        });
        setSuccess("Thêm môn học thành công");
      }
      await loadCourses();
      setFormOpen(false);
    } catch (err) {
      setError(err.message || "Không thể lưu môn học");
    }
  };

  const onDelete = async (item) => {
    if (!window.confirm(`Xóa môn ${item.code}?`)) return;
    setError("");
    setSuccess("");
    try {
      await api(`/api/courses/${item.id}`, { method: "DELETE" });
      await loadCourses();
      setSuccess("Đã xóa môn học");
    } catch (err) {
      setError(err.message || "Không thể xóa môn học");
    }
  };

  const openDetails = (item) => {
    setSelectedCourse(item);
    setDetailOpen(true);
  };

  const closeDetails = () => {
    setDetailOpen(false);
    setSelectedCourse(null);
  };

  const courseClasses = useMemo(() => {
    if (!selectedCourse) return [];
    if (selectedCourse.courseIds) {
      return classes.filter((c) => selectedCourse.courseIds.includes(c.course_id));
    }
    return classes.filter((c) => c.course_id === selectedCourse.id);
  }, [classes, selectedCourse]);

  const classesByInstructor = useMemo(() => {
    const grouped = new Map();
    courseClasses.forEach((c) => {
      const key = c.instructor_id ?? "none";
      const current = grouped.get(key) || {
        instructor_id: c.instructor_id ?? "none",
        instructor: c.instructor || "Chưa phân công",
        class_count: 0,
        hours: 0,
        classes: []
      };
      current.class_count += 1;
      current.hours += durationHours(c.start_time, c.end_time);
      current.classes.push(c);
      grouped.set(key, current);
    });
    return Array.from(grouped.values());
  }, [courseClasses]);

  const displayInstructorGroups = useMemo(() => {
    const groups = [...classesByInstructor];
    const courseInstructor = selectedCourse?.representative?.instructor || selectedCourse?.instructor || null;
    const courseInstructorId = selectedCourse?.representative?.instructor_id ?? selectedCourse?.instructor_id ?? null;
    if (courseInstructor) {
      const exists = groups.some((g) =>
        courseInstructorId
          ? g.instructor_id === courseInstructorId
          : g.instructor === courseInstructor
      );
      if (!exists) {
        groups.unshift({
          instructor_id: courseInstructorId ?? "course",
          instructor: courseInstructor,
          class_count: 0,
          hours: 0,
          classes: []
        });
      }
    }
    return groups;
  }, [classesByInstructor, selectedCourse]);

  return (
    <div className="page">
      <div className="panel">
        <div className="panel-title">Quản lý môn học</div>

        <div className="catalog-toolbar">
          <div className="catalog-filters">
            <input
              className="search-input"
              placeholder="Tìm theo mã môn, tên môn..."
              value={query}
              onChange={(e) => setQuery(e.target.value)}
            />
          </div>
          <button className="btn-primary" type="button" onClick={openCreate}>
            Thêm môn học
          </button>
        </div>

        {error && <div className="error" style={{ marginTop: 12 }}>{error}</div>}
        {success && <div className="success" style={{ marginTop: 12 }}>{success}</div>}

        <div className="table-scroll" style={{ marginTop: 18 }}>
          <div className="table course-table">
            <div className="table-row head">
              <div>Mã môn</div>
              <div>Tên môn</div>
              <div>Mô tả</div>
              <div>Hành động</div>
            </div>
            {loading ? (
              <div className="list-row">
                <div className="list-title">Đang tải dữ liệu...</div>
              </div>
            ) : filteredGroups.length === 0 ? (
              <div className="list-row">
                <div className="list-title">Chưa có môn học</div>
              </div>
            ) : (
              filteredGroups.map((item) => (
                <div className="table-row" key={item.title}>
                  <div style={{ display: "flex", flexWrap: "wrap", gap: 6 }}>
                    {item.codes.map((code) => (
                      <span className="code-pill" key={code}>{code}</span>
                    ))}
                  </div>
                  <div>
                    <div className="list-title">{item.title}</div>
                    {item.codes.length > 1 && (
                      <div className="list-sub">Gộp {item.codes.length} môn trùng tên</div>
                    )}
                  </div>
                  <div className="list-sub">{item.description || "—"}</div>
                  <div className="actions-cell">
                    <button className="btn-secondary" type="button" onClick={() => openDetails(item)}>
                      Xem
                    </button>
                    <button className="btn-secondary" type="button" onClick={() => openEdit(item.representative)}>
                      Chỉnh sửa
                    </button>
                    <button className="btn-secondary" type="button" onClick={() => onDelete(item.representative)}>
                      Xóa
                    </button>
                  </div>
                </div>
              ))
            )}
          </div>
        </div>
      </div>

      {formOpen && (
        <div className="modal-overlay form-modal" onClick={closeForm}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-title">{editing ? "Cập nhật môn học" : "Thêm môn học"}</div>
            <form className="form-grid" onSubmit={onSubmit}>
              <label>
                Mã môn
                <input
                  value={form.code}
                  onChange={(e) => setForm({ ...form, code: e.target.value })}
                  placeholder={editing ? "" : "Tự động"}
                  disabled
                />
              </label>
              <label>
                Tên môn
                <select
                  value={form.title}
                  onChange={(e) => {
                    const nextTitle = e.target.value;
                    const nextCode = courseCatalogByTitle.get(nextTitle) || "";
                    setForm({ ...form, title: nextTitle, code: nextCode });
                  }}
                  required
                >
                  <option value="">Chọn tên môn</option>
                  {courseTitleOptions.map((title) => (
                    <option key={title} value={title}>
                      {title}
                    </option>
                  ))}
                </select>
              </label>
              <label>
                Giảng viên phụ trách
                <select
                  value={form.instructor_id}
                  onChange={(e) => setForm({ ...form, instructor_id: e.target.value })}
                >
                  <option value="">Chưa phân công</option>
                  {instructors.map((i) => (
                    <option key={i.id} value={i.id}>
                      {i.full_name} ({i.email})
                    </option>
                  ))}
                </select>
              </label>
              <label>
                Ca học
                <select
                  value={form.shift}
                  onChange={(e) => {
                    const next = e.target.value;
                    const found = shiftOptions.find((s) => s.value === next);
                    setForm({
                      ...form,
                      shift: next,
                      start_time: found ? found.start : "",
                      end_time: found ? found.end : ""
                    });
                  }}
                >
                  <option value="">Chọn ca học</option>
                  {shiftOptions.map((s) => (
                    <option key={s.value} value={s.value}>{s.label}</option>
                  ))}
                </select>
              </label>
              <label>
                Phòng học
                <select
                  value={form.room}
                  onChange={(e) => setForm({ ...form, room: e.target.value })}
                >
                  <option value="">Chọn phòng học</option>
                  {roomOptions.map((room) => (
                    <option key={room} value={room}>{room}</option>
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
                  {campusOptions.map((campus) => (
                    <option key={campus} value={campus}>{campus}</option>
                  ))}
                </select>
              </label>
              <label>
                Mô tả
                <textarea
                  rows={4}
                  value={form.description}
                  onChange={(e) => setForm({ ...form, description: e.target.value })}
                  placeholder="Mô tả ngắn gọn nội dung môn học"
                />
              </label>
              <div className="form-actions">
                <button className="btn-primary" type="submit">
                  {editing ? "Lưu cập nhật" : "Tạo môn học"}
                </button>
                <button className="btn-secondary" type="button" onClick={closeForm}>
                  Hủy
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {detailOpen && selectedCourse && (
        <div className="modal-overlay view-modal" onClick={closeDetails}>
          <div className="modal modal-large" onClick={(e) => e.stopPropagation()}>
            <div className="modal-title">Chi tiết môn học</div>
            <div className="detail-header">
              <div className="detail-name">{selectedCourse.title}</div>
              <div className="detail-sub">
                {(selectedCourse.codes || [selectedCourse.code]).map((code) => (
                  <span className="detail-pill" key={code}>{code}</span>
                ))}
                <span className="detail-pill">
                  {getDisplayInstructor(selectedCourse) === "—" ? "Chưa phân công" : getDisplayInstructor(selectedCourse)}
                </span>
              </div>
            </div>

            <div className="detail-sections" style={{ marginTop: 16 }}>
              <div className="detail-card detail-wide">
                <div className="detail-card-title">Giảng viên & danh sách lớp</div>
                {displayInstructorGroups.length === 0 ? (
                  <div className="list-sub">Chưa có giảng viên hoặc lớp học cho môn này</div>
                ) : (
                  <div className="detail-grid">
                    {displayInstructorGroups.map((group) => (
                      <div key={group.instructor_id ?? "none"} style={{ display: "grid", gap: 8 }}>
                        <div className="list-title">{group.instructor}</div>
                        <div className="list-sub">{group.class_count} lớp • {group.hours.toFixed(1)} giờ</div>
                        {group.classes.length === 0 ? (
                          <div className="list-sub">Chưa có lớp học</div>
                        ) : (
                          <div className="detail-grid">
                          {group.classes.map((c) => (
                            <div key={c.id}>
                              <span>{c.name}</span>
                              <strong>
                                {c.day_of_week ? `Thứ ${c.day_of_week} • ` : ""}{c.start_time || "—"} - {c.end_time || "—"} • {c.room || "—"} • {c.campus || "—"}
                              </strong>
                            </div>
                          ))}
                          </div>
                        )}
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>

            <div className="modal-actions">
              <button className="btn-secondary" type="button" onClick={closeDetails}>
                Đóng
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
