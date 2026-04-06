import React, { useEffect, useMemo, useState } from "react";
import { api } from "../../api.js";

const semesterOptions = ["HK1", "HK2", "HK3"];
const typeOptions = [
  { value: "required", label: "Bắt buộc" },
  { value: "elective", label: "Tự chọn" }
];

export default function KhungChuongTrinhDaoTao() {
  const [curriculums, setCurriculums] = useState([]);
  const [courses, setCourses] = useState([]);
  const [selected, setSelected] = useState(null);
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [formOpen, setFormOpen] = useState(false);
  const [itemForm, setItemForm] = useState({ course_id: "", type: "required", semester: "", credits: 3 });
  const [form, setForm] = useState({ code: "", title: "", year: "", total_credits: 0, status: "active" });

  const load = async () => {
    const [curRes, courseRes] = await Promise.all([
      api("/api/curriculums"),
      api("/api/courses")
    ]);
    setCurriculums(curRes.data || []);
    setCourses(courseRes.data || []);
  };

  const loadItems = async (id) => {
    const res = await api(`/api/curriculums/${id}/courses`);
    setItems(res.data || []);
  };

  useEffect(() => {
    let alive = true;
    async function init() {
      try {
        setLoading(true);
        await load();
      } catch (err) {
        if (!alive) return;
        setError(err.message || "Không tải được chương trình đào tạo");
      } finally {
        if (alive) setLoading(false);
      }
    }
    init();
    return () => { alive = false; };
  }, []);

  const openCreate = () => {
    setForm({ code: "", title: "", year: "", total_credits: 0, status: "active" });
    setFormOpen(true);
  };

  const onSave = async (e) => {
    e.preventDefault();
    setError("");
    setSuccess("");
    if (!form.code || !form.title) {
      setError("Vui lòng nhập mã và tên chương trình");
      return;
    }
    try {
      await api("/api/curriculums", {
        method: "POST",
        body: JSON.stringify(form)
      });
      setSuccess("Đã tạo chương trình đào tạo");
      setFormOpen(false);
      await load();
    } catch (err) {
      setError(err.message || "Không thể tạo chương trình");
    }
  };

  const onDelete = async (item) => {
    if (!window.confirm(`Xóa chương trình ${item.title}?`)) return;
    try {
      await api(`/api/curriculums/${item.id}`, { method: "DELETE" });
      await load();
    } catch (err) {
      setError(err.message || "Không thể xóa");
    }
  };

  const selectCurriculum = async (item) => {
    setSelected(item);
    await loadItems(item.id);
  };

  const onAddItem = async (e) => {
    e.preventDefault();
    if (!selected || !itemForm.course_id) {
      setError("Vui lòng chọn môn học");
      return;
    }
    try {
      await api(`/api/curriculums/${selected.id}/courses`, {
        method: "POST",
        body: JSON.stringify(itemForm)
      });
      setItemForm({ course_id: "", type: "required", semester: "", credits: 3 });
      await loadItems(selected.id);
    } catch (err) {
      setError(err.message || "Không thể thêm môn học");
    }
  };

  const onRemoveItem = async (cid) => {
    if (!selected) return;
    try {
      await api(`/api/curriculums/${selected.id}/courses/${cid}`, { method: "DELETE" });
      await loadItems(selected.id);
    } catch (err) {
      setError(err.message || "Không thể xóa môn học");
    }
  };

  const totalCredits = useMemo(() => items.reduce((sum, i) => sum + (i.credits || 0), 0), [items]);

  return (
    <div className="page">
      <div className="panel">
        <div className="panel-title">Khung chương trình đào tạo</div>
        {loading && <div className="muted">Đang tải dữ liệu...</div>}
        {error && <div className="error">{error}</div>}
        {success && <div className="success">{success}</div>}

        <div className="catalog-toolbar">
          <button className="btn-primary" onClick={openCreate}>Tạo chương trình</button>
        </div>

        <div className="table-scroll" style={{ marginTop: 12 }}>
          <div className="table">
            <div className="table-row head">
              <div>Mã</div>
              <div>Tên chương trình</div>
              <div>Năm</div>
              <div>Tín chỉ</div>
              <div>Hành động</div>
            </div>
            {curriculums.map((c) => (
              <div className="table-row" key={c.id}>
                <div>{c.code}</div>
                <div>{c.title}</div>
                <div>{c.year || "—"}</div>
                <div>{c.total_credits || 0}</div>
                <div className="actions-cell">
                  <button className="btn-secondary" onClick={() => selectCurriculum(c)}>Chi tiết</button>
                  <button className="btn-secondary" onClick={() => onDelete(c)}>Xóa</button>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>

      {selected && (
        <div className="panel" style={{ marginTop: 16 }}>
          <div className="panel-title">Chi tiết chương trình: {selected.title}</div>
          <div className="list-sub">Tổng tín chỉ: {totalCredits}</div>

          <form className="form-grid" onSubmit={onAddItem} style={{ marginTop: 12 }}>
            <label>
              Môn học
              <select value={itemForm.course_id} onChange={(e) => setItemForm({ ...itemForm, course_id: e.target.value })}>
                <option value="">Chọn môn</option>
                {courses.map((c) => (
                  <option key={c.id} value={c.id}>{c.code} - {c.title}</option>
                ))}
              </select>
            </label>
            <label>
              Loại
              <select value={itemForm.type} onChange={(e) => setItemForm({ ...itemForm, type: e.target.value })}>
                {typeOptions.map((t) => (
                  <option key={t.value} value={t.value}>{t.label}</option>
                ))}
              </select>
            </label>
            <label>
              Học kỳ
              <select value={itemForm.semester} onChange={(e) => setItemForm({ ...itemForm, semester: e.target.value })}>
                <option value="">Chọn HK</option>
                {semesterOptions.map((s) => (
                  <option key={s} value={s}>{s}</option>
                ))}
              </select>
            </label>
            <label>
              Tín chỉ
              <select value={itemForm.credits} onChange={(e) => setItemForm({ ...itemForm, credits: Number(e.target.value) })}>
                {[2, 3, 4].map((c) => (
                  <option key={c} value={c}>{c}</option>
                ))}
              </select>
            </label>
            <button className="btn-primary" type="submit">Thêm môn</button>
          </form>

          <div className="table-scroll" style={{ marginTop: 12 }}>
            <div className="table">
              <div className="table-row head">
                <div>Môn học</div>
                <div>Loại</div>
                <div>Học kỳ</div>
                <div>Tín chỉ</div>
                <div>Hành động</div>
              </div>
              {items.map((i) => (
                <div className="table-row" key={i.id}>
                  <div>{i.course_code} - {i.course_title}</div>
                  <div>{i.type === "required" ? "Bắt buộc" : "Tự chọn"}</div>
                  <div>{i.semester || "—"}</div>
                  <div>{i.credits}</div>
                  <div className="actions-cell">
                    <button className="btn-secondary" onClick={() => onRemoveItem(i.id)}>Xóa</button>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {formOpen && (
        <div className="modal-overlay form-modal" onClick={() => setFormOpen(false)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-title">Tạo chương trình đào tạo</div>
            <form className="form-grid" onSubmit={onSave}>
              <label>
                Mã chương trình
                <input value={form.code} onChange={(e) => setForm({ ...form, code: e.target.value })} />
              </label>
              <label>
                Tên chương trình
                <input value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} />
              </label>
              <label>
                Năm áp dụng
                <select value={form.year} onChange={(e) => setForm({ ...form, year: e.target.value })}>
                  <option value="">Chọn năm</option>
                  {[2024, 2025, 2026, 2027, 2028].map((y) => (
                    <option key={y} value={y}>{y}</option>
                  ))}
                </select>
              </label>
              <label>
                Tổng tín chỉ
                <select value={form.total_credits} onChange={(e) => setForm({ ...form, total_credits: Number(e.target.value) })}>
                  {[60, 90, 120, 150].map((c) => (
                    <option key={c} value={c}>{c}</option>
                  ))}
                </select>
              </label>
              <label>
                Trạng thái
                <select value={form.status} onChange={(e) => setForm({ ...form, status: e.target.value })}>
                  <option value="active">Đang áp dụng</option>
                  <option value="inactive">Ngừng áp dụng</option>
                </select>
              </label>
              <div className="form-actions">
                <button className="btn-primary" type="submit">Lưu</button>
                <button className="btn-secondary" type="button" onClick={() => setFormOpen(false)}>Hủy</button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
