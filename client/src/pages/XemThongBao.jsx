import React, { useEffect, useMemo, useState } from "react";
import { api, getUser } from "../api.js";

const roleLabels = {
  student: "Sinh viên",
  instructor: "Giảng viên",
  training_manager: "Phòng đào tạo",
  admin: "Quản trị viên"
};

export default function Notifications() {
  const currentUser = getUser();
  const isAdmin = currentUser?.role === "admin";
  const [items, setItems] = useState([]);
  const [users, setUsers] = useState([]);
  const [scope, setScope] = useState(isAdmin ? "all" : "mine");
  const [query, setQuery] = useState("");
  const [roleFilter, setRoleFilter] = useState("");
  const [userFilter, setUserFilter] = useState("");
  const [formOpen, setFormOpen] = useState(false);
  const [form, setForm] = useState({
    title: "",
    body: "",
    target_role: "",
    user_id: ""
  });
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  const loadNotifications = async () => {
    setLoading(true);
    setError("");
    try {
      const queryString = isAdmin && scope === "all" ? "?scope=all" : "";
      const res = await api(`/api/notifications${queryString}`);
      setItems(res.data || []);
    } catch (err) {
      setError(err.message || "Không tải được thông báo");
    } finally {
      setLoading(false);
    }
  };

  const loadUsers = async () => {
    if (!isAdmin) return;
    try {
      const res = await api("/api/users");
      setUsers(res.data || []);
    } catch {
      setUsers([]);
    }
  };

  useEffect(() => {
    loadNotifications();
    loadUsers();
  }, [scope]);

  const filtered = useMemo(() => {
    const keyword = query.trim().toLowerCase();
    return items.filter((n) => {
      if (roleFilter && n.target_role !== roleFilter) return false;
      if (userFilter && String(n.user_id || "") !== String(userFilter)) return false;
      if (!keyword) return true;
      return [n.title, n.body, n.user_name].filter(Boolean).some((v) => String(v).toLowerCase().includes(keyword));
    });
  }, [items, query, roleFilter, userFilter]);

  const openForm = () => {
    setError("");
    setSuccess("");
    setForm({ title: "", body: "", target_role: "", user_id: "" });
    setFormOpen(true);
  };

  const closeForm = () => setFormOpen(false);

  const onSubmit = async (e) => {
    e.preventDefault();
    setError("");
    setSuccess("");
    if (!form.title.trim()) {
      setError("Vui lòng nhập tiêu đề");
      return;
    }
    try {
      await api("/api/notifications", {
        method: "POST",
        body: JSON.stringify({
          title: form.title.trim(),
          body: form.body.trim(),
          target_role: form.target_role || null,
          user_id: form.user_id ? Number(form.user_id) : null
        })
      });
      setSuccess("Đã gửi thông báo");
      setFormOpen(false);
      await loadNotifications();
    } catch (err) {
      setError(err.message || "Không thể gửi thông báo");
    }
  };

  const onDelete = async (item) => {
    if (!window.confirm(`Xóa thông báo "${item.title}"?`)) return;
    setError("");
    setSuccess("");
    try {
      await api(`/api/notifications/${item.id}`, { method: "DELETE" });
      setSuccess("Đã xóa thông báo");
      await loadNotifications();
    } catch (err) {
      setError(err.message || "Không thể xóa thông báo");
    }
  };

  return (
    <div className="page">
      <div className="panel">
        <div className="panel-title">Thông báo</div>

        {isAdmin && (
          <div className="catalog-toolbar" style={{ marginTop: 8 }}>
            <div className="catalog-filters">
              <input
                className="search-input"
                placeholder="Tìm theo tiêu đề, nội dung..."
                value={query}
                onChange={(e) => setQuery(e.target.value)}
              />
              <select value={scope} onChange={(e) => setScope(e.target.value)}>
                <option value="all">Tất cả thông báo</option>
                <option value="mine">Thông báo của tôi</option>
              </select>
              <select value={roleFilter} onChange={(e) => setRoleFilter(e.target.value)}>
                <option value="">Tất cả vai trò</option>
                <option value="student">Sinh viên</option>
                <option value="instructor">Giảng viên</option>
                <option value="training_manager">Phòng đào tạo</option>
                <option value="admin">Quản trị viên</option>
              </select>
              <select value={userFilter} onChange={(e) => setUserFilter(e.target.value)}>
                <option value="">Tất cả người nhận</option>
                {users.map((u) => (
                  <option key={u.id} value={u.id}>{u.full_name}</option>
                ))}
              </select>
            </div>
            <button className="btn-primary" type="button" onClick={openForm}>
              Tạo thông báo
            </button>
          </div>
        )}

        {!isAdmin && (
          <div className="catalog-toolbar" style={{ marginTop: 8 }}>
            <div className="catalog-filters">
              <input
                className="search-input"
                placeholder="Tìm theo tiêu đề, nội dung..."
                value={query}
                onChange={(e) => setQuery(e.target.value)}
              />
            </div>
          </div>
        )}

        {error && <div className="error" style={{ marginTop: 12 }}>{error}</div>}
        {success && <div className="success" style={{ marginTop: 12 }}>{success}</div>}

        <div className="list" style={{ marginTop: 12 }}>
          {loading && items.length === 0 ? (
            <div className="list-row">
              <div className="list-title">Đang tải thông báo...</div>
            </div>
          ) : filtered.length === 0 && !error ? (
            <div className="list-row">
              <div className="list-title">Chưa có thông báo</div>
            </div>
          ) : (
            filtered.map((n) => (
              <div className="list-row" key={n.id}>
                <div>
                  <div className="list-title">{n.title}</div>
                  <div className="list-sub">{n.body || "Không có nội dung"}</div>
                  {(n.target_role || n.user_name) && (
                    <div className="detail-sub" style={{ marginTop: 6 }}>
                      {n.user_name ? <span className="detail-pill">{n.user_name}</span> : null}
                      {n.target_role ? <span className="detail-pill">{roleLabels[n.target_role] || n.target_role}</span> : null}
                    </div>
                  )}
                </div>
                <div className="actions-cell">
                  <div className="pill soft">
                    {new Date(n.created_at).toLocaleDateString("vi-VN")}
                  </div>
                  {isAdmin && (
                    <button className="btn-secondary" type="button" onClick={() => onDelete(n)}>
                      Xóa
                    </button>
                  )}
                </div>
              </div>
            ))
          )}
        </div>
      </div>

      {formOpen && (
        <div className="modal-overlay form-modal" onClick={closeForm}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-title">Tạo thông báo</div>
            <form className="form-grid" onSubmit={onSubmit}>
              <label>
                Tiêu đề
                <input
                  value={form.title}
                  onChange={(e) => setForm({ ...form, title: e.target.value })}
                  placeholder="Nhập tiêu đề"
                  required
                />
              </label>
              <label>
                Vai trò nhận
                <select
                  value={form.target_role}
                  onChange={(e) => setForm({ ...form, target_role: e.target.value, user_id: "" })}
                >
                  <option value="">Gửi cho tất cả</option>
                  <option value="student">Sinh viên</option>
                  <option value="instructor">Giảng viên</option>
                  <option value="training_manager">Phòng đào tạo</option>
                  <option value="admin">Quản trị viên</option>
                </select>
              </label>
              <label>
                Người nhận cụ thể
                <select
                  value={form.user_id}
                  onChange={(e) => setForm({ ...form, user_id: e.target.value, target_role: "" })}
                >
                  <option value="">Không chọn</option>
                  {users.map((u) => (
                    <option key={u.id} value={u.id}>{u.full_name}</option>
                  ))}
                </select>
              </label>
              <label>
                Nội dung
                <textarea
                  rows={4}
                  value={form.body}
                  onChange={(e) => setForm({ ...form, body: e.target.value })}
                  placeholder="Nội dung thông báo"
                />
              </label>
              <div className="form-actions">
                <button className="btn-primary" type="submit">Gửi thông báo</button>
                <button className="btn-secondary" type="button" onClick={closeForm}>Hủy</button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
