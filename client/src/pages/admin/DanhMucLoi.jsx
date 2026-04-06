import React, { useEffect, useMemo, useState } from "react";
import { api } from "../../api.js";

const severityLabels = {
  low: "Thấp",
  medium: "Trung bình",
  high: "Cao",
  critical: "Nghiêm trọng"
};

const statusLabels = {
  active: "Đang dùng",
  inactive: "Tạm ngưng"
};

const baseCategories = [
  "Xác thực",
  "Tài khoản",
  "Nộp bài",
  "Điểm số",
  "Bài kiểm tra",
  "Lớp học",
  "Khóa học",
  "Thông báo",
  "Báo cáo",
  "Hệ thống"
];

export default function AdminErrorCatalog() {
  const [errors, setErrors] = useState([]);
  const [loading, setLoading] = useState(false);
  const [query, setQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");
  const [severityFilter, setSeverityFilter] = useState("all");
  const [editing, setEditing] = useState(null);
  const [formOpen, setFormOpen] = useState(false);
  const [form, setForm] = useState({
    code: "",
    title: "",
    category: "",
    severity: "medium",
    status: "active",
    description: ""
  });
  const [success, setSuccess] = useState("");
  const [error, setError] = useState("");

  const loadErrors = async () => {
    setLoading(true);
    setError("");
    try {
      const data = await api("/api/error-catalog");
      setErrors(data.data || []);
    } catch (err) {
      setError(err.message || "Không tải được danh mục lỗi");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadErrors();
  }, []);

  const categoryOptions = useMemo(() => {
    const dynamic = Array.from(
      new Set(errors.map((item) => String(item.category || "").trim()).filter(Boolean))
    );
    const merged = [...baseCategories, ...dynamic];
    return Array.from(new Set(merged));
  }, [errors]);

  const rows = useMemo(() => {
    const keyword = query.trim().toLowerCase();
    return errors.filter((e) => {
      if (statusFilter !== "all" && e.status !== statusFilter) return false;
      if (severityFilter !== "all" && e.severity !== severityFilter) return false;
      if (!keyword) return true;
      return (
        e.code.toLowerCase().includes(keyword) ||
        e.title.toLowerCase().includes(keyword) ||
        e.category.toLowerCase().includes(keyword)
      );
    });
  }, [errors, query, statusFilter, severityFilter]);

  const openCreate = () => {
    setError("");
    setSuccess("");
    setEditing(null);
    setForm({
      code: "",
      title: "",
      category: "",
      severity: "medium",
      status: "active",
      description: ""
    });
    setFormOpen(true);
  };

  const openEdit = (item) => {
    setError("");
    setSuccess("");
    setEditing(item);
    setForm({
      code: item.code,
      title: item.title,
      category: item.category,
      severity: item.severity,
      status: item.status,
      description: item.description
    });
    setFormOpen(true);
  };

  const closeForm = () => {
    setFormOpen(false);
  };

  const onSubmit = (e) => {
    e.preventDefault();
    setError("");
    setSuccess("");

    if (!form.title.trim() || !form.category.trim()) {
      setError("Vui lòng nhập đủ Tiêu đề và chọn Nhóm lỗi");
      return;
    }

    const payload = {
      title: form.title.trim(),
      category: form.category.trim(),
      severity: form.severity,
      status: form.status,
      description: form.description.trim()
    };

    const submit = async () => {
      try {
        if (editing) {
          payload.code = form.code.trim().toUpperCase();
          await api(`/api/error-catalog/${editing.id}`, {
            method: "PUT",
            body: JSON.stringify(payload)
          });
          setSuccess("Cập nhật lỗi thành công");
        } else {
          await api("/api/error-catalog", {
            method: "POST",
            body: JSON.stringify(payload)
          });
          setSuccess("Thêm lỗi mới thành công");
        }
        await loadErrors();
        setFormOpen(false);
      } catch (err) {
        setError(err.message || "Không thể lưu danh mục lỗi");
      }
    };

    submit();
  };

  const onDelete = (item) => {
    if (!window.confirm(`Xóa mã lỗi ${item.code}?`)) return;
    const remove = async () => {
      setError("");
      setSuccess("");
      try {
        await api(`/api/error-catalog/${item.id}`, { method: "DELETE" });
        await loadErrors();
        setSuccess("Đã xóa mã lỗi");
      } catch (err) {
        setError(err.message || "Không thể xóa mã lỗi");
      }
    };
    remove();
  };

  const formatDate = (value) => {
    if (!value) return "—";
    const d = new Date(value);
    if (Number.isNaN(d.getTime())) return value;
    return d.toLocaleDateString("vi-VN");
  };

  return (
    <div className="page">
      <div className="panel">
        <div className="panel-title">Quản lý danh mục lỗi</div>

        <div className="catalog-toolbar">
          <div className="catalog-filters">
            <input
              className="search-input"
              placeholder="Tìm theo mã, tiêu đề, nhóm lỗi..."
              value={query}
              onChange={(e) => setQuery(e.target.value)}
            />
            <select value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)}>
              <option value="all">Tất cả trạng thái</option>
              <option value="active">Đang dùng</option>
              <option value="inactive">Tạm ngưng</option>
            </select>
            <select value={severityFilter} onChange={(e) => setSeverityFilter(e.target.value)}>
              <option value="all">Tất cả mức độ</option>
              <option value="low">Thấp</option>
              <option value="medium">Trung bình</option>
              <option value="high">Cao</option>
              <option value="critical">Nghiêm trọng</option>
            </select>
          </div>
          <button className="btn-primary" type="button" onClick={openCreate}>
            Thêm mã lỗi
          </button>
        </div>

        {error && <div className="error" style={{ marginTop: 12 }}>{error}</div>}
        {success && <div className="success" style={{ marginTop: 12 }}>{success}</div>}

        <div className="table-scroll" style={{ marginTop: 18 }}>
          <div className="table catalog-table">
            <div className="table-row head">
              <div>Mã lỗi</div>
              <div>Tiêu đề</div>
              <div>Nhóm</div>
              <div>Mức độ</div>
              <div>Trạng thái</div>
              <div>Cập nhật</div>
              <div>Hành động</div>
            </div>
            {loading ? (
              <div className="list-row">
                <div className="list-title">Đang tải dữ liệu...</div>
              </div>
            ) : rows.length === 0 ? (
              <div className="list-row">
                <div className="list-title">Không có mã lỗi phù hợp</div>
              </div>
            ) : (
              rows.map((item) => (
                <div className="table-row" key={item.id}>
                  <div className="code-pill">{item.code}</div>
                  <div>
                    <div className="list-title">{item.title}</div>
                    <div className="list-sub">{item.description || "—"}</div>
                  </div>
                  <div>
                    <span className="role-tag">{item.category}</span>
                  </div>
                  <div>
                    <span className={`severity-tag ${item.severity}`}>{severityLabels[item.severity]}</span>
                  </div>
                  <div>
                    <span className={`status-tag ${item.status}`}>{statusLabels[item.status]}</span>
                  </div>
                  <div>{formatDate(item.updated_at)}</div>
                  <div className="actions-cell">
                    <button className="btn-secondary" type="button" onClick={() => openEdit(item)}>
                      Chỉnh sửa
                    </button>
                    <button className="btn-secondary" type="button" onClick={() => onDelete(item)}>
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
            <div className="modal-title">{editing ? "Cập nhật mã lỗi" : "Thêm mã lỗi"}</div>
            <form className="form-grid" onSubmit={onSubmit}>
              <label>
                Mã lỗi
                <input
                  value={form.code}
                  onChange={(e) => setForm({ ...form, code: e.target.value })}
                  placeholder={editing ? "" : "Tự động"}
                  disabled
                />
              </label>
              <label>
                Tiêu đề lỗi
                <input
                  value={form.title}
                  onChange={(e) => setForm({ ...form, title: e.target.value })}
                  placeholder="Lỗi đăng nhập"
                  required
                />
              </label>
              <label>
                Nhóm lỗi
                <select
                  value={form.category}
                  onChange={(e) => setForm({ ...form, category: e.target.value })}
                  required
                >
                  <option value="">Chọn nhóm lỗi</option>
                  {categoryOptions.map((item) => (
                    <option key={item} value={item}>
                      {item}
                    </option>
                  ))}
                </select>
              </label>
              <label>
                Mức độ
                <select value={form.severity} onChange={(e) => setForm({ ...form, severity: e.target.value })}>
                  <option value="low">Thấp</option>
                  <option value="medium">Trung bình</option>
                  <option value="high">Cao</option>
                  <option value="critical">Nghiêm trọng</option>
                </select>
              </label>
              <label>
                Trạng thái
                <select value={form.status} onChange={(e) => setForm({ ...form, status: e.target.value })}>
                  <option value="active">Đang dùng</option>
                  <option value="inactive">Tạm ngưng</option>
                </select>
              </label>
              <label>
                Mô tả chi tiết
                <textarea
                  rows={4}
                  value={form.description}
                  onChange={(e) => setForm({ ...form, description: e.target.value })}
                  placeholder="Mô tả ngắn gọn nguyên nhân và cách xử lý"
                />
              </label>
              <div className="form-actions">
                <button className="btn-primary" type="submit">
                  {editing ? "Lưu cập nhật" : "Tạo mã lỗi"}
                </button>
                <button className="btn-secondary" type="button" onClick={closeForm}>
                  Hủy
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
