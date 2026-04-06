import React, { useEffect, useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import {
  Grid,
  Typography,
  Paper,
  List,
  ListItem,
  ListItemText,
  Box,
  Chip,
  LinearProgress,
  Divider,
  Avatar,
  ListItemAvatar,
  Button
} from "@mui/material";
import {
  School,
  Timeline,
  Grade,
  Schedule,
  Notifications,
  Assignment,
  Forum,
  TrendingUp
} from "@mui/icons-material";
import InfoCard from "../../components/InfoCard.jsx";
import { api } from "../../api.js";

export default function StudentDashboard() {
  const navigate = useNavigate();
  const [courses, setCourses] = useState([]);
  const [submissions, setSubmissions] = useState([]);
  const [notifications, setNotifications] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    let alive = true;
    async function load() {
      try {
        setLoading(true);
        const [enrollRes, subRes, notiRes] = await Promise.all([
          api("/api/enrollments/my"),
          api("/api/submissions/my"),
          api("/api/notifications")
        ]);
        if (!alive) return;
        setCourses(enrollRes.data || []);
        setSubmissions(subRes.data || []);
        setNotifications((notiRes.data || []).slice(0, 6));
      } catch (err) {
        if (!alive) return;
        setError(err.message || "Không tải được dữ liệu tổng quan");
      } finally {
        if (alive) setLoading(false);
      }
    }
    load();
    return () => {
      alive = false;
    };
  }, []);

  const stats = useMemo(() => {
    const courseCount = courses.length;
    const avgProgress = courseCount
      ? Math.round(courses.reduce((sum, c) => sum + (c.progress || 0), 0) / courseCount)
      : 0;
    const graded = submissions.filter((s) => typeof s.score === "number");
    const avgScore = graded.length
      ? Math.round(graded.reduce((sum, s) => sum + (s.score || 0), 0) / graded.length * 10) / 10
      : null;
    const pendingCount = submissions.filter((s) => s.status === "submitted").length;
    return { courseCount, avgProgress, avgScore, pendingCount };
  }, [courses, submissions]);

  return (
    <Box>
      <Box sx={{ display: "flex", justifyContent: "space-between", alignItems: "center", mb: 3 }}>
        <Typography variant="h4" component="h1">
          Tổng quan học tập
        </Typography>
        <Button variant="contained" startIcon={<TrendingUp />} onClick={() => navigate("/student/diem-so")}>
          Xem báo cáo chi tiết
        </Button>
      </Box>

      {loading && <div className="muted">Đang tải dữ liệu...</div>}
      {error && <div className="error">{error}</div>}

      {!loading && !error && (
        <>
          <Grid container spacing={3} sx={{ mb: 4 }}>
            <Grid item xs={12} sm={6} md={3}>
              <InfoCard
                title="Khóa học đang học"
                value={String(stats.courseCount)}
                note="Theo kỳ hiện tại"
                icon={<School />}
                color="primary"
              />
            </Grid>
            <Grid item xs={12} sm={6} md={3}>
              <InfoCard
                title="Tiến độ trung bình"
                value={`${stats.avgProgress}%`}
                note="Cập nhật mới nhất"
                icon={<Timeline />}
                color="secondary"
              />
            </Grid>
            <Grid item xs={12} sm={6} md={3}>
              <InfoCard
                title="Điểm trung bình"
                value={stats.avgScore !== null ? String(stats.avgScore) : "--"}
                note="Tính theo bài đã chấm"
                icon={<Grade />}
                color="success"
              />
            </Grid>
            <Grid item xs={12} sm={6} md={3}>
              <InfoCard
                title="Bài nộp chờ chấm"
                value={String(stats.pendingCount)}
                note="Cập nhật theo bài nộp"
                icon={<Assignment />}
                color="warning"
              />
            </Grid>
          </Grid>

          <Grid container spacing={3} sx={{ mb: 4 }}>
            <Grid item xs={12} md={8}>
              <Paper sx={{ p: 3 }}>
                <Typography variant="h6" component="h2" gutterBottom sx={{ display: "flex", alignItems: "center" }}>
                  <Timeline sx={{ mr: 1 }} />
                  Tiến độ khóa học
                </Typography>
                {courses.length === 0 && <div className="muted">Chưa có dữ liệu khóa học.</div>}
                {courses.map((c) => (
                  <Box sx={{ mb: 2 }} key={c.id}>
                    <Box sx={{ display: "flex", justifyContent: "space-between", mb: 1 }}>
                      <Typography variant="body2">{c.title}</Typography>
                      <Typography variant="body2">{c.progress || 0}%</Typography>
                    </Box>
                    <LinearProgress variant="determinate" value={c.progress || 0} sx={{ height: 8, borderRadius: 4 }} />
                  </Box>
                ))}
              </Paper>
            </Grid>

            <Grid item xs={12} md={4}>
              <Paper sx={{ p: 3 }}>
                <Typography variant="h6" component="h2" gutterBottom sx={{ display: "flex", alignItems: "center" }}>
                  <Notifications sx={{ mr: 1 }} />
                  Thông báo mới
                </Typography>
                {notifications.length === 0 && <div className="muted">Chưa có thông báo.</div>}
                <List>
                  {notifications.map((n, idx) => (
                    <React.Fragment key={n.id}>
                      <ListItem sx={{ px: 0 }}>
                        <ListItemAvatar>
                          <Avatar sx={{ bgcolor: "primary.main" }}>
                            <Assignment />
                          </Avatar>
                        </ListItemAvatar>
                        <ListItemText
                          primary={n.title}
                          secondary={n.body || "Thông báo hệ thống"}
                        />
                      </ListItem>
                      {idx < notifications.length - 1 && <Divider variant="inset" component="li" />}
                    </React.Fragment>
                  ))}
                </List>
              </Paper>
            </Grid>
          </Grid>

          <Paper sx={{ p: 3 }}>
            <Typography variant="h6" component="h2" gutterBottom sx={{ display: "flex", alignItems: "center" }}>
              <Schedule sx={{ mr: 1 }} />
              Lịch học gần nhất
            </Typography>
            <List>
              {courses.length === 0 && <div className="muted">Chưa có lịch học.</div>}
              {courses.map((c, idx) => (
                <ListItem sx={{ borderBottom: 1, borderColor: "divider" }} key={c.id}>
                  <ListItemText
                    primary={
                      <Box sx={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                        <Box>
                          <Typography variant="subtitle1" component="div">
                            {c.title}
                          </Typography>
                          <Typography variant="body2" color="text.secondary">
                            {c.room ? `Phòng ${c.room}` : "Phòng chưa cập nhật"}
                          </Typography>
                        </Box>
                        <Chip
                          icon={<Schedule />}
                          label={c.shift || "Chưa cập nhật"}
                          variant="outlined"
                          color="primary"
                        />
                      </Box>
                    }
                  />
                </ListItem>
              ))}
            </List>
          </Paper>
        </>
      )}
    </Box>
  );
}
