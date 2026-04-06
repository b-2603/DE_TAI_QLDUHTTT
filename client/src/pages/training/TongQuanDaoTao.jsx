import React, { useEffect, useState } from "react";
import { api } from "../../api.js";

export default function TrainingDashboard() {
  const [summary, setSummary] = useState(null);
  const [instructors, setInstructors] = useState([]);
  const [activity, setActivity] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    let alive = true;
    async function load() {
      try {
        setLoading(true);
        const [summaryRes, instructorRes, activityRes] = await Promise.all([
          api("/api/reports/summary"),
          api("/api/users/instructors"),
          api("/api/reports/activity?range=30d")
        ]);
        if (!alive) return;
        setSummary(summaryRes.data || null);
        setInstructors(instructorRes.data || []);
        setActivity(activityRes.data || null);
      } catch (err) {
        if (!alive) return;
        setError(err.message || "Không tải được tổng quan đào tạo");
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

      {!loading && !error && summary && (
        <>
          <div className="grid-3">
            <div className="card">
              <div className="card-title">Chương trình đào tạo</div>
              <div className="card-value">{summary.courses}</div>
              <div className="card-note">Đang triển khai</div>
            </div>
            <div className="card">
              <div className="card-title">Giảng viên</div>
              <div className="card-value">{instructors.length}</div>
              <div className="card-note">Đã phân công</div>
            </div>
            <div className="card">
              <div className="card-title">Bài nộp</div>
              <div className="card-value">{summary.submissions}</div>
              <div className="card-note">Trong hệ thống</div>
            </div>
          </div>

          <div className="panel">
            <div className="panel-title">Theo dõi tổng quan</div>
            <div className="list">
              <div className="list-row">
                <div>
                  <div className="list-title">Hoạt động gần đây</div>
                  <div className="list-sub">30 ngày gần nhất</div>
                </div>
                <div className="pill soft">{activity?.timeline?.length || 0} sự kiện</div>
              </div>
              <div className="list-row">
                <div>
                  <div className="list-title">Tỉ lệ tham gia</div>
                  <div className="list-sub">Theo đăng ký</div>
                </div>
                <div className="pill soft">{activity?.byType?.enrollments || 0}</div>
              </div>
            </div>
          </div>
        </>
      )}
    </div>
  );
}
