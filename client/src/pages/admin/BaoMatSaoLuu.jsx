import React, { useEffect, useState } from "react";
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

const backupLocations = [
  { value: "server", label: "Lưu tại máy chủ" },
  { value: "cloud", label: "Lưu trữ đám mây" },
  { value: "hybrid", label: "Kết hợp" }
];

export default function AdminSecurity() {
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [form, setForm] = useState({
    password_min_length: 8,
    password_require_upper: true,
    password_require_lower: true,
    password_require_number: true,
    password_require_symbol: false,
    password_expiry_days: 0,
    max_login_attempts: 5,
    lockout_minutes: 15,
    mfa_required: false,
    backup_enabled: true,
    backup_frequency: "daily",
    backup_time: "02:00",
    backup_day_of_week: 1,
    backup_day_of_month: 1,
    backup_retention_days: 30,
    backup_location: "server",
    last_backup_at: null,
    last_backup_status: null
  });

  const loadData = async () => {
    setLoading(true);
    setError("");
    try {
      const data = await api("/api/security-settings");
      if (data.data) {
        setForm((prev) => ({ ...prev, ...data.data }));
      }
    } catch (err) {
      setError(err.message || "Không tải được cấu hình");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  const onSubmit = async (e) => {
    e.preventDefault();
    setError("");
    setSuccess("");
    setSaving(true);

    if (form.password_min_length < 6) {
      setError("Độ dài mật khẩu tối thiểu nên từ 6 ký tự trở lên");
      setSaving(false);
      return;
    }
    if (form.backup_retention_days < 7) {
      setError("Thời gian lưu sao lưu tối thiểu 7 ngày");
      setSaving(false);
      return;
    }

    try {
      await api("/api/security-settings", {
        method: "PUT",
        body: JSON.stringify(form)
      });
      setSuccess("Đã lưu cấu hình bảo mật & sao lưu");
    } catch (err) {
      setError(err.message || "Không thể lưu cấu hình");
    } finally {
      setSaving(false);
    }
  };

  const runBackup = async () => {
    setError("");
    setSuccess("");
    try {
      const res = await api("/api/security-settings/backup-run", { method: "POST" });
      setForm((prev) => ({
        ...prev,
        last_backup_at: res.last_backup_at || new Date().toISOString(),
        last_backup_status: "success"
      }));
      setSuccess("Đã chạy sao lưu thủ công");
    } catch (err) {
      setError(err.message || "Không thể chạy sao lưu");
    }
  };

  const backupScheduleLabel = () => {
    if (!form.backup_enabled) return "Đang tắt";
    if (form.backup_frequency === "daily") return `Hàng ngày ${form.backup_time}`;
    if (form.backup_frequency === "weekly") {
      const day = weekDays.find((d) => d.value === Number(form.backup_day_of_week));
      return `Hàng tuần ${day?.label || ""} ${form.backup_time}`;
    }
    return `Hàng tháng ngày ${form.backup_day_of_month} ${form.backup_time}`;
  };

  return (
    <div className="page">
      <form className="panel" onSubmit={onSubmit}>
        <div className="panel-title">Cấu hình bảo mật & sao lưu</div>

        {error && <div className="error" style={{ marginTop: 12 }}>{error}</div>}
        {success && <div className="success" style={{ marginTop: 12 }}>{success}</div>}

        <div className="settings-grid" style={{ marginTop: 16 }}>
          <div className="settings-card">
            <div className="settings-title">Chính sách mật khẩu</div>
            <div className="settings-row">
              <label>
                Độ dài tối thiểu
                <input
                  type="number"
                  min={6}
                  value={form.password_min_length}
                  onChange={(e) => setForm({ ...form, password_min_length: Number(e.target.value) })}
                />
              </label>
              <label>
                Hết hạn (ngày)
                <input
                  type="number"
                  min={0}
                  value={form.password_expiry_days}
                  onChange={(e) => setForm({ ...form, password_expiry_days: Number(e.target.value) })}
                />
              </label>
            </div>
            <div className="settings-row">
              <label className="toggle">
                <input
                  type="checkbox"
                  checked={form.password_require_upper}
                  onChange={(e) => setForm({ ...form, password_require_upper: e.target.checked })}
                />
                Bắt buộc chữ in hoa
              </label>
              <label className="toggle">
                <input
                  type="checkbox"
                  checked={form.password_require_lower}
                  onChange={(e) => setForm({ ...form, password_require_lower: e.target.checked })}
                />
                Bắt buộc chữ thường
              </label>
              <label className="toggle">
                <input
                  type="checkbox"
                  checked={form.password_require_number}
                  onChange={(e) => setForm({ ...form, password_require_number: e.target.checked })}
                />
                Bắt buộc số
              </label>
              <label className="toggle">
                <input
                  type="checkbox"
                  checked={form.password_require_symbol}
                  onChange={(e) => setForm({ ...form, password_require_symbol: e.target.checked })}
                />
                Bắt buộc ký tự đặc biệt
              </label>
            </div>
          </div>

          <div className="settings-card">
            <div className="settings-title">Chính sách đăng nhập</div>
            <div className="settings-row">
              <label>
                Số lần thử tối đa
                <input
                  type="number"
                  min={3}
                  value={form.max_login_attempts}
                  onChange={(e) => setForm({ ...form, max_login_attempts: Number(e.target.value) })}
                />
              </label>
              <label>
                Thời gian khóa (phút)
                <input
                  type="number"
                  min={5}
                  value={form.lockout_minutes}
                  onChange={(e) => setForm({ ...form, lockout_minutes: Number(e.target.value) })}
                />
              </label>
            </div>
            <label className="toggle" style={{ marginTop: 8 }}>
              <input
                type="checkbox"
                checked={form.mfa_required}
                onChange={(e) => setForm({ ...form, mfa_required: e.target.checked })}
              />
              Bắt buộc xác thực 2 lớp (MFA)
            </label>
          </div>

          <div className="settings-card">
            <div className="settings-title">Lịch sao lưu</div>
            <div className="settings-row">
              <label className="toggle">
                <input
                  type="checkbox"
                  checked={form.backup_enabled}
                  onChange={(e) => setForm({ ...form, backup_enabled: e.target.checked })}
                />
                Bật sao lưu tự động
              </label>
              <label>
                Tần suất
                <select
                  value={form.backup_frequency}
                  onChange={(e) => setForm({ ...form, backup_frequency: e.target.value })}
                >
                  <option value="daily">Hằng ngày</option>
                  <option value="weekly">Hằng tuần</option>
                  <option value="monthly">Hằng tháng</option>
                </select>
              </label>
              <label>
                Giờ chạy
                <input
                  type="time"
                  value={form.backup_time}
                  onChange={(e) => setForm({ ...form, backup_time: e.target.value })}
                />
              </label>
              {form.backup_frequency === "weekly" && (
                <label>
                  Thứ
                  <select
                    value={form.backup_day_of_week}
                    onChange={(e) => setForm({ ...form, backup_day_of_week: Number(e.target.value) })}
                  >
                    {weekDays.map((d) => (
                      <option key={d.value} value={d.value}>{d.label}</option>
                    ))}
                  </select>
                </label>
              )}
              {form.backup_frequency === "monthly" && (
                <label>
                  Ngày
                  <input
                    type="number"
                    min={1}
                    max={28}
                    value={form.backup_day_of_month}
                    onChange={(e) => setForm({ ...form, backup_day_of_month: Number(e.target.value) })}
                  />
                </label>
              )}
            </div>
          </div>

          <div className="settings-card">
            <div className="settings-title">Lưu trữ & kiểm soát</div>
            <div className="settings-row">
              <label>
                Thời gian giữ bản sao (ngày)
                <input
                  type="number"
                  min={7}
                  value={form.backup_retention_days}
                  onChange={(e) => setForm({ ...form, backup_retention_days: Number(e.target.value) })}
                />
              </label>
              <label>
                Vị trí lưu
                <select
                  value={form.backup_location}
                  onChange={(e) => setForm({ ...form, backup_location: e.target.value })}
                >
                  {backupLocations.map((b) => (
                    <option key={b.value} value={b.value}>{b.label}</option>
                  ))}
                </select>
              </label>
            </div>
            <div className="settings-row">
              <div className="settings-kpi">
                <span>Lần sao lưu gần nhất</span>
                <strong>{form.last_backup_at ? new Date(form.last_backup_at).toLocaleString("vi-VN") : "—"}</strong>
              </div>
              <div className="settings-kpi">
                <span>Trạng thái</span>
                <strong>{form.last_backup_status || "—"}</strong>
              </div>
              <div className="settings-kpi">
                <span>Lịch hiện tại</span>
                <strong>{backupScheduleLabel()}</strong>
              </div>
            </div>
            <div className="settings-actions">
              <button className="btn-secondary" type="button" onClick={runBackup}>
                Sao lưu ngay
              </button>
              <button className="btn-primary" type="submit" disabled={saving}>
                {saving ? "Đang lưu..." : "Lưu cấu hình"}
              </button>
            </div>
          </div>
        </div>

        {loading && (
          <div className="list-row" style={{ marginTop: 12 }}>
            <div className="list-title">Đang tải cấu hình...</div>
          </div>
        )}
      </form>
    </div>
  );
}
