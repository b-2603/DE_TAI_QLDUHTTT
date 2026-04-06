import React, { useEffect, useMemo, useState } from "react";
import { api } from "../../api.js";

const roleLabels = {
  student: "Sinh viên",
  instructor: "Giảng viên",
  training_manager: "Phòng đào tạo",
  admin: "Quản trị viên"
};

const roleOptions = [
  { value: "student", label: "Sinh viên" },
  { value: "instructor", label: "Giảng viên" },
  { value: "training_manager", label: "Phòng đào tạo" },
  { value: "admin", label: "Quản trị viên" }
];

const statusOptions = {
  student: [
    { value: "studying", label: "Đang học" },
    { value: "inactive", label: "Đã nghỉ" },
    { value: "graduated", label: "Đã tốt nghiệp" }
  ],
  instructor: [
    { value: "active", label: "Đang hoạt động" },
    { value: "transferred", label: "Đã chuyển công tác" },
    { value: "retired", label: "Đã nghỉ" }
  ],
  training_manager: [
    { value: "active", label: "Đang hoạt động" },
    { value: "transferred", label: "Đã chuyển công tác" },
    { value: "retired", label: "Đã nghỉ" }
  ],
  admin: [
    { value: "active", label: "Đang hoạt động" },
    { value: "retired", label: "Đã nghỉ" }
  ]
};

const statusLabels = Object.fromEntries(
  Object.values(statusOptions)
    .flat()
    .map((s) => [s.value, s.label])
);

const codeLabels = {
  student: "MSSV",
  instructor: "MSGV",
  training_manager: "MSNV",
  admin: "Mã quản trị"
};

export default function AdminPermissions() {
  const [users, setUsers] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [query, setQuery] = useState("");
  const [activeRole, setActiveRole] = useState("all");
  const [editingUser, setEditingUser] = useState(null);
  const [form, setForm] = useState({ role: "student", status: "studying" });

  const loadUsers = async () => {
    setLoading(true);
    setError("");
    setSuccess("");
    try {
      const data = await api("/api/users");
      setUsers(data.data || []);
    } catch (err) {
      setError(err.message || "Không tải được danh sách người dùng");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadUsers();
  }, []);

  const filtered = useMemo(() => {
    const keyword = query.trim().toLowerCase();
    return users.filter((u) => {
      if (activeRole !== "all" && u.role !== activeRole) return false;
      if (!keyword) return true;
      return (
        u.full_name?.toLowerCase().includes(keyword) ||
        u.email?.toLowerCase().includes(keyword) ||
        String(u.code || "").toLowerCase().includes(keyword)
      );
    });
  }, [users, query, activeRole]);

  const openEdit = (user) => {
    setError("");
    setSuccess("");
    setEditingUser(user);
    const currentRole = user.role || "student";
    const defaultStatus = statusOptions[currentRole]?.[0]?.value || "active";
    setForm({
      role: currentRole,
      status: user.status || defaultStatus
    });
  };

  const closeEdit = () => {
    setEditingUser(null);
  };

  const onSubmit = async (e) => {
    e.preventDefault();
    if (!editingUser) return;
    setError("");
    setSuccess("");
    try {
      await api(`/api/users/${editingUser.id}`, {
        method: "PUT",
        body: JSON.stringify({
          role: form.role,
          status: form.status
        })
      });
      await loadUsers();
      setSuccess("Cập nhật phân quyền thành công");
      closeEdit();
    } catch (err) {
      setError(err.message || "Không thể cập nhật phân quyền");
    }
  };

  return (
    <div className="page">
      <div className="panel">
        <div className="panel-title">Phân quyền người dùng</div>

        <div className="role-tabs" style={{ marginTop: 12 }}>
          {[
            { value: "all", label: "Tất cả" },
            { value: "student", label: "Sinh viên" },
            { value: "instructor", label: "Giảng viên" },
            { value: "training_manager", label: "Phòng đào tạo" },
            { value: "admin", label: "Quản trị viên" }
          ].map((tab) => (
            <button
              key={tab.value}
              type="button"
              className={`role-tab ${activeRole === tab.value ? "active" : ""}`}
              onClick={() => setActiveRole(tab.value)}
            >
              {tab.label}
            </button>
          ))}
        </div>

        <div className="search-row" style={{ marginTop: 16 }}>
          <input
            className="search-input"
            placeholder="Tìm theo họ tên hoặc email..."
            value={query}
            onChange={(e) => setQuery(e.target.value)}
          />
        </div>

        {error && <div className="error" style={{ marginTop: 16 }}>{error}</div>}
        {success && <div className="success" style={{ marginTop: 16 }}>{success}</div>}

        <div className="table permissions-table" style={{ marginTop: 18 }}>
          <div className="table-row head">
            <div>Họ tên</div>
            <div>Mã số</div>
            <div>Email</div>
            <div>Vai trò</div>
            <div>Trạng thái</div>
            <div>Hành động</div>
          </div>
          {loading ? (
            <div className="list-row">
              <div className="list-title">Đang tải dữ liệu...</div>
            </div>
          ) : filtered.length === 0 ? (
            <div className="list-row">
              <div className="list-title">Không có người dùng phù hợp</div>
            </div>
          ) : (
            filtered.map((u) => (
              <div className="table-row" key={u.id}>
                <div>{u.full_name}</div>
                <div>{u.code || "—"}</div>
                <div>{u.email}</div>
                <div>
                  <span className="role-tag">{roleLabels[u.role] || u.role}</span>
                </div>
                <div>
                  <span className={`status-tag ${u.status || "studying"}`}>
                    {statusLabels[u.status || "studying"]}
                  </span>
                </div>
                <div className="actions-cell">
                  <button className="btn-secondary" type="button" onClick={() => openEdit(u)}>
                    Cập nhật quyền
                  </button>
                </div>
              </div>
            ))
          )}
        </div>
      </div>

      {editingUser && (
        <div className="modal-overlay form-modal" onClick={closeEdit}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-title">Cập nhật phân quyền</div>
            <form className="form-grid" onSubmit={onSubmit}>
              <label>
                Họ tên
                <input value={editingUser.full_name} disabled />
              </label>
              <label>
                Email
                <input value={editingUser.email} disabled />
              </label>
              <label>
                Vai trò
                <select
                  value={form.role}
                  onChange={(e) => {
                    const nextRole = e.target.value;
                    const nextStatus = statusOptions[nextRole]?.[0]?.value || "active";
                    setForm({ role: nextRole, status: nextStatus });
                  }}
                >
                  {roleOptions.map((opt) => (
                    <option key={opt.value} value={opt.value}>
                      {opt.label}
                    </option>
                  ))}
                </select>
              </label>
              <label>
                Trạng thái
                <select
                  value={form.status}
                  onChange={(e) => setForm({ ...form, status: e.target.value })}
                >
                  {statusOptions[form.role].map((opt) => (
                    <option key={opt.value} value={opt.value}>
                      {opt.label}
                    </option>
                  ))}
                </select>
              </label>
              <div className="form-actions">
                <button className="btn-primary" type="submit">
                  Lưu thay đổi
                </button>
                <button className="btn-secondary" type="button" onClick={closeEdit}>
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
