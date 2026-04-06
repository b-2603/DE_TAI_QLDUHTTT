import React, { useEffect, useMemo, useState } from "react";
import { api } from "../../api.js";

const shiftOptions = [
  { value: "CA1", label: "Ca 1 (07:30 - 10:00)", start: "07:30", end: "10:00" },
  { value: "CA2", label: "Ca 2 (10:00 - 12:30)", start: "10:00", end: "12:30" },
  { value: "CA3", label: "Ca 3 (13:30 - 16:00)", start: "13:30", end: "16:00" },
  { value: "CA4", label: "Ca 4 (18:00 - 20:30)", start: "18:00", end: "20:30" }
];

const campusOptions = ["Cơ sở 1", "Cơ sở 2", "Cơ sở 3"];
const roomOptions = ["A101", "A203", "B105", "B202", "C301", "C402", "D201", "E105"];

const statusLabels = {
  pending: "Chờ duyệt",
  approved: "Đã duyệt",
  rejected: "Từ chối"
};

const weekDays = [
  { value: 1, label: "Thứ 2" },
  { value: 2, label: "Thứ 3" },
  { value: 3, label: "Thứ 4" },
  { value: 4, label: "Thứ 5" },
  { value: 5, label: "Thứ 6" },
  { value: 6, label: "Thứ 7" },
  { value: 7, label: "Chủ nhật" }
];

export default function DuyetDangKyGiangDay({ embedded = false }) {
  const [items, setItems] = useState([]);
  const [classes, setClasses] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [filters, setFilters] = useState({ status: "pending" });
  const [modalOpen, setModalOpen] = useState(false);
  const [selected, setSelected] = useState(null);
  const [form, setForm] = useState({
    campus: "",
    room: "",
    shift: "",
    start_time: "",
    end_time: "",
    class_name: ""
  });

  const loadData = async () => {
    setLoading(true);
    setError("");
    try {
      const res = await api("/api/teaching-registrations?scope=all");
      setItems(res.data || []);
      const cls = await api("/api/classes");
      setClasses(cls.data || []);
    } catch (err) {
      setError(err.message || "Không tải được đăng ký");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  const filtered = useMemo(() => {
    if (!filters.status) return items;
    return items.filter((i) => i.status === filters.status);
  }, [items, filters]);

  const openApprove = (item) => {
    setSelected(item);
    const shift = shiftOptions.find((s) => s.value === item.shift) || shiftOptions[0];
    const classCount = classes.filter((c) => c.course_id === item.course_id).length + 1;
    setForm({
      campus: item.campus || "",
      room: item.room || "",
      shift: shift?.value || "",
      start_time: shift?.start || item.start_time || "",
      end_time: shift?.end || item.end_time || "",
      class_name: `${item.course_code} - Lớp ${classCount}`
    });
    setModalOpen(true);
  };

  const closeModal = () => {
    setModalOpen(false);
    setSelected(null);
  };

  const onApprove = async (e) => {
    e.preventDefault();
    setError("");
    setSuccess("");
    if (!form.campus || !form.room || !form.start_time || !form.end_time || !form.class_name) {
      setError("Vui lòng nhập đủ thông tin duyệt");
      return;
    }

    try {
      await api(`/api/teaching-registrations/${selected.id}/approve`, {
        method: "PUT",
        body: JSON.stringify(form)
      });
      setSuccess("Đã duyệt đăng ký");
      closeModal();
      await loadData();
    } catch (err) {
      setError(err.message || "Không thể duyệt đăng ký");
    }
  };

  const onReject = async (item) => {
    const reason = window.prompt("Lý do từ chối (tùy chọn):", "");
    setError("");
    setSuccess("");
    try {
      await api(`/api/teaching-registrations/${item.id}/reject`, {
        method: "PUT",
        body: JSON.stringify({ reason: reason || "" })
      });
      setSuccess("Đã từ chối đăng ký");
      await loadData();
    } catch (err) {
      setError(err.message || "Không thể từ chối");
    }
  };

  const content = (
    <>
      {embedded && <div className="panel-title">Duyệt đăng ký giảng dạy</div>}

      <div className="catalog-toolbar">
        <div className="catalog-filters">
          <select value={filters.status} onChange={(e) => setFilters({ status: e.target.value })}>
            <option value="pending">Chờ duyệt</option>
            <option value="approved">Đã duyệt</option>
            <option value="rejected">Từ chối</option>
            <option value="">Tất cả</option>
          </select>
        </div>
      </div>

      {error && <div className="error" style={{ marginTop: 12 }}>{error}</div>}
      {success && <div className="success" style={{ marginTop: 12 }}>{success}</div>}

      <div className="table-scroll" style={{ marginTop: 18 }}>
        <div className="table approval-table">
          <div className="table-row head">
            <div>Giảng viên</div>
            <div>Môn học</div>
            <div>Thứ</div>
            <div>Ca dạy</div>
            <div>Học kỳ</div>
            <div>Trạng thái</div>
            <div>Hành động</div>
          </div>
          {loading ? (
            <div className="list-row">
              <div className="list-title">Đang tải dữ liệu...</div>
            </div>
          ) : filtered.length === 0 ? (
            <div className="list-row">
              <div className="list-title">Không có đăng ký</div>
            </div>
          ) : (
            filtered.map((item) => (
              <div className="table-row" key={item.id}>
                <div>{item.instructor}</div>
                <div>
                  <div className="list-title">{item.course_title}</div>
                  <div className="list-sub">{item.course_code}</div>
                </div>
                <div>{weekDays.find((d) => d.value === item.day_of_week)?.label || "—"}</div>
                <div>{item.start_time ? `${item.start_time} - ${item.end_time}` : item.shift}</div>
                <div>{item.semester || "—"} / {item.year || "—"}</div>
                <div>
                  <span className={`status-pill ${item.status}`}>{statusLabels[item.status]}</span>
                </div>
                <div className="actions-cell">
                  {item.status === "pending" ? (
                    <>
                      <button className="btn-secondary" type="button" onClick={() => openApprove(item)}>
                        Duyệt
                      </button>
                      <button className="btn-secondary" type="button" onClick={() => onReject(item)}>
                        Từ chối
                      </button>
                    </>
                  ) : (
                    <span className="list-sub">{item.status === "approved" ? "Đã tạo lớp" : item.rejected_reason || "—"}</span>
                  )}
                </div>
              </div>
            ))
          )}
        </div>
      </div>
    </>
  );

  return (
    <div className={embedded ? "" : "page"}>
      {embedded ? (
        content
      ) : (
        <div className="panel">
          <div className="panel-title">Duyệt đăng ký giảng dạy</div>
          {content}
        </div>
      )}

      {modalOpen && selected && (
        <div className="modal-overlay form-modal" onClick={closeModal}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-title">Duyệt đăng ký giảng dạy</div>
            <form className="form-grid" onSubmit={onApprove}>
              <label>
                Giảng viên
                <input value={selected.instructor} disabled />
              </label>
              <label>
                Môn học
                <input value={`${selected.course_code} - ${selected.course_title}`} disabled />
              </label>
              <label>
                Ca dạy
                <select
                  value={form.shift}
                  onChange={(e) => {
                    const shift = shiftOptions.find((s) => s.value === e.target.value);
                    setForm({
                      ...form,
                      shift: e.target.value,
                      start_time: shift?.start || "",
                      end_time: shift?.end || ""
                    });
                  }}
                >
                  <option value="">Chọn ca</option>
                  {shiftOptions.map((s) => (
                    <option key={s.value} value={s.value}>{s.label}</option>
                  ))}
                </select>
              </label>
              <label>
                Phòng học
                <select value={form.room} onChange={(e) => setForm({ ...form, room: e.target.value })}>
                  <option value="">Chọn phòng</option>
                  {roomOptions.map((room) => (
                    <option key={room} value={room}>{room}</option>
                  ))}
                </select>
              </label>
              <label>
                Cơ sở
                <select value={form.campus} onChange={(e) => setForm({ ...form, campus: e.target.value })}>
                  <option value="">Chọn cơ sở</option>
                  {campusOptions.map((campus) => (
                    <option key={campus} value={campus}>{campus}</option>
                  ))}
                </select>
              </label>
              <label>
                Tên lớp
                <input
                  value={form.class_name}
                  onChange={(e) => setForm({ ...form, class_name: e.target.value })}
                  placeholder="IS220 - Lớp 1"
                />
              </label>
              <div className="form-actions">
                <button className="btn-primary" type="submit">Duyệt</button>
                <button className="btn-secondary" type="button" onClick={closeModal}>Hủy</button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
