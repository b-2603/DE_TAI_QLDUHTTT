import React, { useEffect, useMemo, useState } from "react";
import { api } from "../../api.js";

function formatUptime(seconds) {
  if (!seconds && seconds !== 0) return "—";
  const hrs = Math.floor(seconds / 3600);
  const mins = Math.floor((seconds % 3600) / 60);
  return `${hrs}h ${mins}m`;
}

function formatTime(value) {
  if (!value) return "—";
  const d = new Date(value);
  if (Number.isNaN(d.getTime())) return "—";
  return d.toLocaleString("vi-VN");
}

export default function AdminSystem() {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [system, setSystem] = useState(null);
  const [counts, setCounts] = useState(null);
  const [events, setEvents] = useState([]);

  const loadData = async () => {
    setLoading(true);
    setError("");
    try {
      const data = await api("/api/system-monitor");
      setSystem(data.system || null);
      setCounts(data.counts || null);
      setEvents(data.events || []);
    } catch (err) {
      setError(err.message || "Không tải được dữ liệu giám sát");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
    const timer = setInterval(loadData, 15000);
    return () => clearInterval(timer);
  }, []);

  const health = useMemo(() => {
    if (!system) return { cpu: "—", mem: "—" };
    const cpu = system.cpu_percent >= 85 ? "Cảnh báo" : system.cpu_percent >= 65 ? "Cần chú ý" : "Ổn định";
    const mem = system.memory_percent >= 85 ? "Cảnh báo" : system.memory_percent >= 65 ? "Cần chú ý" : "Ổn định";
    return { cpu, mem };
  }, [system]);

  return (
    <div className="page">
      <div className="panel">
        <div className="panel-title">Giám sát hoạt động hệ thống</div>

        {error && <div className="error" style={{ marginTop: 12 }}>{error}</div>}

        <div className="monitor-grid" style={{ marginTop: 16 }}>
          <div className="monitor-card">
            <div className="monitor-label">CPU</div>
            <div className="monitor-value">{system ? `${system.cpu_percent}%` : "—"}</div>
            <div className="monitor-sub">{health.cpu}</div>
            <div className="progress" style={{ marginTop: 8 }}>
              <div className="progress-bar" style={{ width: `${system?.cpu_percent || 0}%` }} />
            </div>
          </div>
          <div className="monitor-card">
            <div className="monitor-label">RAM</div>
            <div className="monitor-value">{system ? `${system.memory_percent}%` : "—"}</div>
            <div className="monitor-sub">{health.mem}</div>
            <div className="progress" style={{ marginTop: 8 }}>
              <div className="progress-bar" style={{ width: `${system?.memory_percent || 0}%` }} />
            </div>
          </div>
          <div className="monitor-card">
            <div className="monitor-label">Uptime</div>
            <div className="monitor-value">{system ? formatUptime(system.uptime_seconds) : "—"}</div>
            <div className="monitor-sub">Máy chủ: {system?.host || "—"}</div>
          </div>
          <div className="monitor-card">
            <div className="monitor-label">Database</div>
            <div className={`monitor-pill ${system?.db_status === "connected" ? "ok" : "warn"}`}>
              {system?.db_status === "connected" ? "Kết nối" : "Mất kết nối"}
            </div>
            <div className="monitor-sub">Cập nhật mỗi 15 giây</div>
          </div>
        </div>

        <div className="grid-3" style={{ marginTop: 18 }}>
          <div className="card">
            <div className="card-title">Người dùng</div>
            <div className="card-value">{counts?.users ?? "—"}</div>
            <div className="card-note">Tổng số tài khoản</div>
          </div>
          <div className="card">
            <div className="card-title">Môn học</div>
            <div className="card-value">{counts?.courses ?? "—"}</div>
            <div className="card-note">Môn học đang quản lý</div>
          </div>
          <div className="card">
            <div className="card-title">Lớp học</div>
            <div className="card-value">{counts?.classes ?? "—"}</div>
            <div className="card-note">Lớp học đang mở</div>
          </div>
          <div className="card">
            <div className="card-title">Bài nộp</div>
            <div className="card-value">{counts?.submissions ?? "—"}</div>
            <div className="card-note">Bài nộp trong hệ thống</div>
          </div>
          <div className="card">
            <div className="card-title">Thảo luận</div>
            <div className="card-value">{counts?.discussions ?? "—"}</div>
            <div className="card-note">Chủ đề thảo luận</div>
          </div>
          <div className="card">
            <div className="card-title">Thông báo</div>
            <div className="card-value">{counts?.notifications ?? "—"}</div>
            <div className="card-note">Thông báo đã gửi</div>
          </div>
        </div>

        <div className="panel" style={{ marginTop: 20, padding: 18 }}>
          <div className="panel-title">Hoạt động gần đây</div>
          <div className="list">
            {loading && events.length === 0 ? (
              <div className="list-row">
                <div className="list-title">Đang tải dữ liệu...</div>
              </div>
            ) : events.length === 0 ? (
              <div className="list-row">
                <div className="list-title">Chưa có hoạt động</div>
              </div>
            ) : (
              events.map((e, idx) => (
                <div className="list-row" key={`${e.type}-${idx}`}>
                  <div>
                    <div className="list-title">{e.title}</div>
                    <div className="list-sub">{e.meta || "—"}</div>
                  </div>
                  <div className="list-sub">{formatTime(e.created_at)}</div>
                </div>
              ))
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
