import React, { useEffect, useState } from "react";
import InfoCard from "../../components/InfoCard.jsx";
import { api } from "../../api.js";

export default function AdminDashboard() {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    let alive = true;
    async function load() {
      try {
        setLoading(true);
        const res = await api("/api/system-monitor");
        if (!alive) return;
        setData(res);
      } catch (err) {
        if (!alive) return;
        setError(err.message || "Không tải được dữ liệu hệ thống");
      } finally {
        if (alive) setLoading(false);
      }
    }
    load();
    return () => {
      alive = false;
    };
  }, []);

  return (
    <div className="page">
      {loading && <div className="muted">Đang tải dữ liệu...</div>}
      {error && <div className="error">{error}</div>}

      {!loading && !error && data && (
        <>
          <div className="grid-3">
            <InfoCard title="Tổng người dùng" value={String(data.counts.users)} note="Toàn hệ thống" />
            <InfoCard title="Khóa học" value={String(data.counts.courses)} note="Đang hoạt động" />
            <InfoCard
              title="Lớp học"
              value={String(data.counts.classes)}
              note="Theo kỳ hiện tại"
            />
          </div>
          <div className="panel">
            <div className="panel-title">Giám sát hoạt động</div>
            <div className="list">
              {data.events.length === 0 && <div className="muted">Chưa có hoạt động gần đây.</div>}
              {data.events.map((e, idx) => (
                <div className="list-row" key={`${e.type}-${idx}`}>
                  <div>
                    <div className="list-title">{e.title}</div>
                    <div className="list-sub">{e.meta || ""}</div>
                  </div>
                  <div className="pill soft">
                    {e.created_at ? new Date(e.created_at).toLocaleString() : ""}
                  </div>
                </div>
              ))}
            </div>
          </div>
        </>
      )}
    </div>
  );
}
