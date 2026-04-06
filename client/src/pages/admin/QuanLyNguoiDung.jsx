import React, { useEffect, useMemo, useState } from "react";
import { api } from "../../api.js";

const roleLabels = {
  student: "Sinh viên",
  instructor: "Giảng viên",
  training_manager: "Phòng đào tạo",
  admin: "Quản trị viên"
};

const roleOptions = [
  { value: "student", label: "Thêm tài khoản sinh viên" },
  { value: "instructor", label: "Thêm tài khoản giảng viên" },
  { value: "training_manager", label: "Thêm tài khoản phòng đào tạo" },
  { value: "admin", label: "Thêm tài khoản quản trị viên" }
];

const roleTabs = [
  { value: "student", label: "Sinh viên" },
  { value: "instructor", label: "Giảng viên" },
  { value: "training_manager", label: "Phòng đào tạo" }
];

const codeLabels = {
  student: "MSSV",
  instructor: "MSGV",
  training_manager: "MSNV",
  admin: "Mã quản trị"
};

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

const provinces = [
  "An Giang",
  "Bà Rịa - Vũng Tàu",
  "Bắc Giang",
  "Bắc Kạn",
  "Bạc Liêu",
  "Bắc Ninh",
  "Bến Tre",
  "Bình Định",
  "Bình Dương",
  "Bình Phước",
  "Bình Thuận",
  "Cà Mau",
  "Cần Thơ",
  "Cao Bằng",
  "Đà Nẵng",
  "Đắk Lắk",
  "Đắk Nông",
  "Điện Biên",
  "Đồng Nai",
  "Đồng Tháp",
  "Gia Lai",
  "Hà Giang",
  "Hà Nam",
  "Hà Nội",
  "Hà Tĩnh",
  "Hải Dương",
  "Hải Phòng",
  "Hậu Giang",
  "Hòa Bình",
  "Hưng Yên",
  "Khánh Hòa",
  "Kiên Giang",
  "Kon Tum",
  "Lai Châu",
  "Lâm Đồng",
  "Lạng Sơn",
  "Lào Cai",
  "Long An",
  "Nam Định",
  "Nghệ An",
  "Ninh Bình",
  "Ninh Thuận",
  "Phú Thọ",
  "Phú Yên",
  "Quảng Bình",
  "Quảng Nam",
  "Quảng Ngãi",
  "Quảng Ninh",
  "Quảng Trị",
  "Sóc Trăng",
  "Sơn La",
  "Tây Ninh",
  "Thái Bình",
  "Thái Nguyên",
  "Thanh Hóa",
  "Thừa Thiên Huế",
  "Tiền Giang",
  "TP. Hồ Chí Minh",
  "Trà Vinh",
  "Tuyên Quang",
  "Vĩnh Long",
  "Vĩnh Phúc",
  "Yên Bái"
];

function randomDigits(length) {
  return Array.from({ length }, () => Math.floor(Math.random() * 10)).join("");
}

function generateStudentCode(cohort) {
  const prefix = String(cohort || "").padStart(2, "0").slice(0, 2);
  return `${prefix}${randomDigits(6)}`;
}

function generateGeneralCode() {
  return randomDigits(8);
}

function formatDate(value) {
  if (!value) return "—";
  const d = new Date(value);
  if (Number.isNaN(d.getTime())) return "—";
  return d.toLocaleDateString("vi-VN");
}

function genderLabel(value) {
  if (value === "male") return "Nam";
  if (value === "female") return "Nữ";
  return "Khác";
}

export default function AdminUsers() {
  const [users, setUsers] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [form, setForm] = useState({
    full_name: "",
    code: "",
    cohort: "",
    email: "",
    role: "student",
    status: "studying",
    password: "",
    dob: "",
    gender: "other",
    address: "",
    temporary_address: "",
    hometown: "",
    id_number: "",
    id_issue_date: "",
    id_issue_place: "",
    ethnicity: "",
    nationality: "",
    religion: "",
    marital_status: "single",
    department: "",
    class_name: "",
    phone: "",
    join_date: "",
    emergency_contact_name: "",
    emergency_contact_phone: "",
    position: "",
    notes: ""
  });
  const [editingId, setEditingId] = useState(null);
  const [menuOpen, setMenuOpen] = useState(false);
  const [formOpen, setFormOpen] = useState(false);
  const [viewOpen, setViewOpen] = useState(false);
  const [viewingUser, setViewingUser] = useState(null);
  const [activeRole, setActiveRole] = useState("student");

  const isEditing = editingId !== null;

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

  const resetForm = () => {
    setForm({
      full_name: "",
      code: "",
      cohort: "",
      email: "",
      role: "student",
      status: "studying",
      password: "",
      dob: "",
      gender: "other",
      address: "",
      temporary_address: "",
      hometown: "",
      id_number: "",
      id_issue_date: "",
      id_issue_place: "",
      ethnicity: "",
      nationality: "",
      religion: "",
      marital_status: "single",
      department: "",
      class_name: "",
      phone: "",
      join_date: "",
      emergency_contact_name: "",
      emergency_contact_phone: "",
      position: "",
      notes: ""
    });
    setEditingId(null);
  };

  const closeForm = () => {
    resetForm();
    setFormOpen(false);
  };

  const openCreateForRole = (role) => {
    resetForm();
    const firstStatus = statusOptions[role]?.[0]?.value || "studying";
    setForm((prev) => ({ ...prev, role, status: firstStatus, gender: "other" }));
    setFormOpen(true);
    setMenuOpen(false);
  };

  const onSubmit = async (e) => {
    e.preventDefault();
    setError("");
    setSuccess("");

    try {
      if (isEditing) {
        await api(`/api/users/${editingId}`, {
          method: "PUT",
          body: JSON.stringify({
            full_name: form.full_name,
            email: form.email,
            role: form.role,
            status: form.status,
            ...(form.password ? { password: form.password } : {}),
            dob: form.dob || null,
            gender: form.gender,
            address: form.address || null,
            temporary_address: form.temporary_address || null,
            hometown: form.hometown || null,
            id_number: form.id_number || null,
            id_issue_date: form.id_issue_date || null,
            id_issue_place: form.id_issue_place || null,
            ethnicity: form.ethnicity || null,
            nationality: form.nationality || null,
            religion: form.religion || null,
            marital_status: form.marital_status || null,
            department: form.department || null,
            class_name: form.class_name || null,
            phone: form.phone || null,
            join_date: form.join_date || null,
            emergency_contact_name: form.emergency_contact_name || null,
            emergency_contact_phone: form.emergency_contact_phone || null,
            position: form.position || null,
            notes: form.notes || null
          })
        });
        setSuccess("Cập nhật tài khoản thành công");
      } else {
        await api("/api/users", {
          method: "POST",
          body: JSON.stringify({
            ...form,
            dob: form.dob || null,
            address: form.address || null,
            temporary_address: form.temporary_address || null,
            hometown: form.hometown || null,
            id_number: form.id_number || null,
            id_issue_date: form.id_issue_date || null,
            id_issue_place: form.id_issue_place || null,
            ethnicity: form.ethnicity || null,
            nationality: form.nationality || null,
            religion: form.religion || null,
            marital_status: form.marital_status || null,
            department: form.department || null,
            class_name: form.class_name || null,
            phone: form.phone || null,
            join_date: form.join_date || null,
            emergency_contact_name: form.emergency_contact_name || null,
            emergency_contact_phone: form.emergency_contact_phone || null,
            position: form.position || null,
            notes: form.notes || null
          })
        });
        setSuccess("Tạo tài khoản thành công");
      }
      await loadUsers();
      closeForm();
    } catch (err) {
      setError(err.message || "Không thể lưu người dùng");
    }
  };

  const onEdit = async (user) => {
    try {
      setSuccess("");
      const data = await api(`/api/users/${user.id}`);
      setEditingId(user.id);
      setForm({
        full_name: data.full_name,
        code: data.code || "",
        cohort: data.role === "student" && data.code ? data.code.slice(0, 2) : "",
        email: data.email,
        role: data.role,
        status: data.status || "studying",
        password: "",
        dob: data.dob ? data.dob.split("T")[0] : "",
        gender: data.gender || "other",
        address: data.address || "",
        temporary_address: data.temporary_address || "",
        hometown: data.hometown || "",
        id_number: data.id_number || "",
        id_issue_date: data.id_issue_date ? data.id_issue_date.split("T")[0] : "",
        id_issue_place: data.id_issue_place || "",
        ethnicity: data.ethnicity || "",
        nationality: data.nationality || "",
        religion: data.religion || "",
        marital_status: data.marital_status || "single",
        department: data.department || "",
        class_name: data.class_name || "",
        phone: data.phone || "",
        join_date: data.join_date ? data.join_date.split("T")[0] : "",
        emergency_contact_name: data.emergency_contact_name || "",
        emergency_contact_phone: data.emergency_contact_phone || "",
        position: data.position || "",
        notes: data.notes || ""
      });
      setFormOpen(true);
    } catch (err) {
      setError(err.message || "Không thể tải thông tin người dùng");
    }
  };

  const onView = async (user) => {
    try {
      setSuccess("");
      const data = await api(`/api/users/${user.id}`);
      setViewingUser(data);
      setViewOpen(true);
    } catch (err) {
      setError(err.message || "Không thể tải thông tin người dùng");
    }
  };

  const onDelete = async (user) => {
    if (!window.confirm(`Xóa tài khoản ${user.email}?`)) return;
    setError("");
    setSuccess("");
    try {
      await api(`/api/users/${user.id}`, { method: "DELETE" });
      await loadUsers();
      if (editingId === user.id) closeForm();
      setSuccess("Đã chuyển trạng thái tài khoản");
    } catch (err) {
      setError(err.message || "Không thể xóa người dùng");
    }
  };

  const rows = useMemo(() => users.filter((u) => u.role === activeRole), [users, activeRole]);

  const handleGenerateCode = () => {
    if (form.role === "student") {
      if (!/^\d{2}$/.test(form.cohort)) {
        setError("Khóa phải gồm 2 chữ số");
        return;
      }
      setForm((prev) => ({ ...prev, code: generateStudentCode(prev.cohort) }));
      return;
    }
    setForm((prev) => ({ ...prev, code: generateGeneralCode() }));
  };

  return (
    <div className="page">
      <div className="panel">
        <div className="panel-title">Quản lý người dùng</div>

        <div className="role-tabs">
          {roleTabs.map((tab) => (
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

        {error && <div className="error" style={{ marginTop: 16 }}>{error}</div>}
        {success && <div className="success" style={{ marginTop: 16 }}>{success}</div>}

        <div className="table-scroll" style={{ marginTop: 18 }}>
          <div className="table users">
            <div className="table-row head">
              <div>Họ tên</div>
              <div>{codeLabels[activeRole]}</div>
              <div>Email</div>
              <div>Loại tài khoản</div>
              <div>Trạng thái</div>
              <div>Hành động</div>
            </div>
            {loading ? (
              <div className="list-row">
                <div className="list-title">Đang tải dữ liệu...</div>
              </div>
            ) : rows.length === 0 ? (
              <div className="list-row">
                <div className="list-title">Chưa có người dùng</div>
              </div>
            ) : (
              rows.map((u) => (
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
                    <button className="btn-secondary" type="button" onClick={() => onView(u)}>
                      Xem
                    </button>
                    <button className="btn-secondary" type="button" onClick={() => onEdit(u)}>
                      Cập nhật
                    </button>
                    <button className="btn-secondary" type="button" onClick={() => onDelete(u)}>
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
            <div className="modal-title">
              {isEditing ? "Cập nhật tài khoản" : "Thêm tài khoản"}
            </div>
            <form className="form-grid" onSubmit={onSubmit}>
              <label>
                Họ tên
                <input
                  value={form.full_name}
                  onChange={(e) => setForm({ ...form, full_name: e.target.value })}
                  placeholder="Nguyễn Văn A"
                  required
                />
              </label>
              {form.role === "student" && (
                <label>
                  Khóa (2 số)
                  <input
                    value={form.cohort}
                    onChange={(e) => setForm({ ...form, cohort: e.target.value })}
                    placeholder="21"
                    maxLength={2}
                    required
                    disabled={isEditing}
                  />
                </label>
              )}
              <label>
                {codeLabels[form.role]}
                <div className="code-row">
                  <input
                    value={form.code}
                    onChange={(e) => setForm({ ...form, code: e.target.value })}
                    placeholder={`Nhập ${codeLabels[form.role]}`}
                    required={form.role !== "admin"}
                    disabled={isEditing}
                  />
                  <button
                    className="btn-secondary"
                    type="button"
                    onClick={handleGenerateCode}
                    disabled={isEditing}
                  >
                    Tạo mã
                  </button>
                </div>
              </label>
              <label>
                Email
                <input
                  value={form.email}
                  onChange={(e) => setForm({ ...form, email: e.target.value })}
                  placeholder="user@gmail.com"
                  required
                />
              </label>
              <label>
                Loại tài khoản
                <select
                  value={form.role}
                  onChange={(e) => {
                    const nextRole = e.target.value;
                    const nextStatus = statusOptions[nextRole]?.[0]?.value || "studying";
                    setForm({ ...form, role: nextRole, status: nextStatus, code: "", cohort: "" });
                  }}
                  disabled={isEditing}
                >
                  <option value="student">Sinh viên</option>
                  <option value="instructor">Giảng viên</option>
                  <option value="training_manager">Phòng đào tạo</option>
                  <option value="admin">Quản trị viên</option>
                </select>
              </label>
              <label>
                Trạng thái
                <select
                  value={form.status}
                  onChange={(e) => setForm({ ...form, status: e.target.value })}
                >
                  {statusOptions[form.role].map((option) => (
                    <option key={option.value} value={option.value}>
                      {option.label}
                    </option>
                  ))}
                </select>
              </label>
              <label>
                Mật khẩu
                <input
                  type="password"
                  value={form.password}
                  onChange={(e) => setForm({ ...form, password: e.target.value })}
                  placeholder={isEditing ? "Để trống nếu không đổi" : "Nhập mật khẩu"}
                  required={!isEditing}
                />
              </label>
              <label>
                Ngày sinh
                <input
                  type="date"
                  value={form.dob}
                  onChange={(e) => setForm({ ...form, dob: e.target.value })}
                />
              </label>
              <label>
                Giới tính
                <select
                  value={form.gender}
                  onChange={(e) => setForm({ ...form, gender: e.target.value })}
                >
                  <option value="male">Nam</option>
                  <option value="female">Nữ</option>
                  <option value="other">Khác</option>
                </select>
              </label>
              <label>
                Địa chỉ thường trú
                <input
                  value={form.address}
                  onChange={(e) => setForm({ ...form, address: e.target.value })}
                  placeholder="123 Đường ABC, Quận XYZ"
                />
              </label>
              <label>
                Địa chỉ tạm trú
                <input
                  value={form.temporary_address}
                  onChange={(e) => setForm({ ...form, temporary_address: e.target.value })}
                  placeholder="Số nhà, phường/xã, quận/huyện"
                />
              </label>
              <label>
                Quê quán
                <select
                  value={form.hometown}
                  onChange={(e) => setForm({ ...form, hometown: e.target.value })}
                >
                  <option value="">Chọn tỉnh/thành</option>
                  {provinces.map((province) => (
                    <option key={province} value={province}>
                      {province}
                    </option>
                  ))}
                </select>
              </label>
              <label>
                CCCD/CMND
                <input
                  value={form.id_number}
                  onChange={(e) => setForm({ ...form, id_number: e.target.value })}
                  placeholder="012345678901"
                />
              </label>
              <label>
                Ngày cấp CCCD/CMND
                <input
                  type="date"
                  value={form.id_issue_date}
                  onChange={(e) => setForm({ ...form, id_issue_date: e.target.value })}
                />
              </label>
              <label>
                Nơi cấp CCCD/CMND
                <input
                  value={form.id_issue_place}
                  onChange={(e) => setForm({ ...form, id_issue_place: e.target.value })}
                  placeholder="Cục CSQLHC"
                />
              </label>
              <label>
                Dân tộc
                <input
                  value={form.ethnicity}
                  onChange={(e) => setForm({ ...form, ethnicity: e.target.value })}
                  placeholder="Kinh"
                />
              </label>
              <label>
                Quốc tịch
                <input
                  value={form.nationality}
                  onChange={(e) => setForm({ ...form, nationality: e.target.value })}
                  placeholder="Việt Nam"
                />
              </label>
              <label>
                Tôn giáo
                <input
                  value={form.religion}
                  onChange={(e) => setForm({ ...form, religion: e.target.value })}
                  placeholder="Không"
                />
              </label>
              <label>
                Tình trạng hôn nhân
                <select
                  value={form.marital_status}
                  onChange={(e) => setForm({ ...form, marital_status: e.target.value })}
                >
                  <option value="single">Độc thân</option>
                  <option value="married">Đã kết hôn</option>
                  <option value="other">Khác</option>
                </select>
              </label>
              <label>
                Khoa/Ngành
                <input
                  value={form.department}
                  onChange={(e) => setForm({ ...form, department: e.target.value })}
                  placeholder="Công nghệ thông tin"
                />
              </label>
              <label>
                Lớp
                <input
                  value={form.class_name}
                  onChange={(e) => setForm({ ...form, class_name: e.target.value })}
                  placeholder="DHTH-21"
                />
              </label>
              <label>
                Số điện thoại
                <input
                  value={form.phone}
                  onChange={(e) => setForm({ ...form, phone: e.target.value })}
                  placeholder="0123456789"
                />
              </label>
              <label>
                Ngày vào trường/cơ quan
                <input
                  type="date"
                  value={form.join_date}
                  onChange={(e) => setForm({ ...form, join_date: e.target.value })}
                />
              </label>
              <label>
                Người liên hệ khẩn cấp
                <input
                  value={form.emergency_contact_name}
                  onChange={(e) => setForm({ ...form, emergency_contact_name: e.target.value })}
                  placeholder="Nguyễn Văn B"
                />
              </label>
              <label>
                SĐT liên hệ khẩn cấp
                <input
                  value={form.emergency_contact_phone}
                  onChange={(e) => setForm({ ...form, emergency_contact_phone: e.target.value })}
                  placeholder="0987654321"
                />
              </label>
              <label>
                Vị trí
                <input
                  value={form.position}
                  onChange={(e) => setForm({ ...form, position: e.target.value })}
                  placeholder="Giảng viên, Sinh viên, ..."
                />
              </label>
              <label>
                Ghi chú
                <textarea
                  rows={3}
                  value={form.notes}
                  onChange={(e) => setForm({ ...form, notes: e.target.value })}
                  placeholder="Thông tin bổ sung"
                />
              </label>
              <div className="form-actions">
                <button className="btn-primary" type="submit">
                  {isEditing ? "Lưu cập nhật" : "Thêm tài khoản"}
                </button>
                <button className="btn-secondary" type="button" onClick={closeForm}>
                  Hủy
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {viewOpen && viewingUser && (
        <div className="modal-overlay view-modal" onClick={() => setViewOpen(false)}>
          <div className="modal modal-large" onClick={(e) => e.stopPropagation()}>
            <div className="modal-title">Hồ sơ người dùng</div>
            <div className="detail-shell">
              <div className="detail-aside">
                <div className="detail-header">
                  <div className="detail-name">{viewingUser.full_name}</div>
                  <div className="detail-sub">
                    <span className="detail-pill">{roleLabels[viewingUser.role]}</span>
                    <span className={`detail-pill ${viewingUser.status || "studying"}`}>
                      {statusLabels[viewingUser.status]}
                    </span>
                  </div>
                </div>
                <div className="detail-quick">
                  <div className="detail-quick-row">
                    <span>{codeLabels[viewingUser.role]}</span>
                    <strong>{viewingUser.code || "—"}</strong>
                  </div>
                  <div className="detail-quick-row">
                    <span>Email</span>
                    <strong>{viewingUser.email}</strong>
                  </div>
                  <div className="detail-quick-row">
                    <span>Số điện thoại</span>
                    <strong>{viewingUser.phone || "—"}</strong>
                  </div>
                  <div className="detail-quick-row">
                    <span>Ngày sinh</span>
                    <strong>{formatDate(viewingUser.dob)}</strong>
                  </div>
                  <div className="detail-quick-row">
                    <span>Giới tính</span>
                    <strong>{genderLabel(viewingUser.gender)}</strong>
                  </div>
                </div>
              </div>

              <div className="detail-main">
                <div className="detail-sections">
                  <div className="detail-card">
                    <div className="detail-card-title">Địa chỉ</div>
                    <div className="detail-grid">
                      <div><span>Thường trú</span><strong>{viewingUser.address || "—"}</strong></div>
                      <div><span>Tạm trú</span><strong>{viewingUser.temporary_address || "—"}</strong></div>
                      <div><span>Quê quán</span><strong>{viewingUser.hometown || "—"}</strong></div>
                    </div>
                  </div>

                  <div className="detail-card">
                    <div className="detail-card-title">Giấy tờ</div>
                    <div className="detail-grid">
                      <div><span>CCCD/CMND</span><strong>{viewingUser.id_number || "—"}</strong></div>
                      <div><span>Ngày cấp</span><strong>{formatDate(viewingUser.id_issue_date)}</strong></div>
                      <div><span>Nơi cấp</span><strong>{viewingUser.id_issue_place || "—"}</strong></div>
                    </div>
                  </div>

                  <div className="detail-card">
                    <div className="detail-card-title">Nhân thân</div>
                    <div className="detail-grid">
                      <div><span>Dân tộc</span><strong>{viewingUser.ethnicity || "—"}</strong></div>
                      <div><span>Quốc tịch</span><strong>{viewingUser.nationality || "—"}</strong></div>
                      <div><span>Tôn giáo</span><strong>{viewingUser.religion || "—"}</strong></div>
                      <div><span>Hôn nhân</span><strong>{viewingUser.marital_status === "married" ? "Đã kết hôn" : viewingUser.marital_status === "single" ? "Độc thân" : viewingUser.marital_status ? "Khác" : "—"}</strong></div>
                    </div>
                  </div>

                  <div className="detail-card">
                    <div className="detail-card-title">Công việc / Học tập</div>
                    <div className="detail-grid">
                      <div><span>Khoa/Ngành</span><strong>{viewingUser.department || "—"}</strong></div>
                      <div><span>Lớp</span><strong>{viewingUser.class_name || "—"}</strong></div>
                      <div><span>Vị trí</span><strong>{viewingUser.position || "—"}</strong></div>
                      <div><span>Ngày vào</span><strong>{formatDate(viewingUser.join_date)}</strong></div>
                    </div>
                  </div>

                  <div className="detail-card">
                    <div className="detail-card-title">Liên hệ khẩn cấp</div>
                    <div className="detail-grid">
                      <div><span>Người liên hệ</span><strong>{viewingUser.emergency_contact_name || "—"}</strong></div>
                      <div><span>SĐT khẩn cấp</span><strong>{viewingUser.emergency_contact_phone || "—"}</strong></div>
                    </div>
                  </div>

                  <div className="detail-card detail-wide">
                    <div className="detail-card-title">Ghi chú</div>
                    <div className="detail-note">{viewingUser.notes || "—"}</div>
                  </div>
                </div>
              </div>
            </div>

            <div className="modal-actions">
              <button className="btn-secondary" type="button" onClick={() => setViewOpen(false)}>
                Đóng
              </button>
            </div>
          </div>
        </div>
      )}

      <div className="fab-wrap">
        {menuOpen && (
          <div className="fab-menu open">
            {roleOptions.map((item) => (
              <button
                key={item.value}
                className="fab-menu-item"
                type="button"
                onClick={() => openCreateForRole(item.value)}
              >
                {item.label}
              </button>
            ))}
          </div>
        )}
        <button
          className={`fab ${menuOpen ? "open" : ""}`}
          type="button"
          onClick={() => setMenuOpen((v) => !v)}
          aria-label="Thêm tài khoản"
        >
          +
        </button>
      </div>
    </div>
  );
}
