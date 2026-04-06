import React, { useState, useEffect, useMemo, useRef } from "react";
import { useNavigate } from "react-router-dom";
import {
  Container,
  Grid,
  Paper,
  TextField,
  Button,
  Typography,
  Box,
  Alert,
  Card,
  CardContent,
  Chip,
  IconButton,
  useTheme,
  useMediaQuery,
} from '@mui/material';
import { LoadingButton } from '@mui/lab';
import { School, Person, SupervisorAccount, Refresh } from '@mui/icons-material';
import { api, setSession } from "../api.js";

// Advanced CAPTCHA component (canvas-based)
const SimpleCaptcha = ({ onVerify, onRefresh }) => {
  const canvasRef = useRef(null);
  const [captchaText, setCaptchaText] = useState("");
  const [userInput, setUserInput] = useState("");
  const [isVerified, setIsVerified] = useState(false);
  const [seed, setSeed] = useState(0);

  const chars = useMemo(() => "ABCDEFGHJKLMNPQRSTUVWXYZ23456789", []);

  const generateCaptcha = () => {
    let result = "";
    for (let i = 0; i < 6; i++) {
      result += chars.charAt(Math.floor(Math.random() * chars.length));
    }
    setCaptchaText(result);
    setUserInput("");
    setIsVerified(false);
    setSeed(Math.random());
    onRefresh && onRefresh();
    onVerify(false);
  };

  useEffect(() => {
    generateCaptcha();
  }, []);

  const drawCaptcha = () => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const width = canvas.width;
    const height = canvas.height;

    ctx.clearRect(0, 0, width, height);
    const gradient = ctx.createLinearGradient(0, 0, width, height);
    gradient.addColorStop(0, "#f8fafc");
    gradient.addColorStop(1, "#e5eefc");
    ctx.fillStyle = gradient;
    ctx.fillRect(0, 0, width, height);

    for (let i = 0; i < 60; i++) {
      ctx.fillStyle = `rgba(11, 94, 215, ${Math.random() * 0.2})`;
      ctx.beginPath();
      ctx.arc(Math.random() * width, Math.random() * height, Math.random() * 2.2, 0, Math.PI * 2);
      ctx.fill();
    }

    for (let i = 0; i < 4; i++) {
      ctx.strokeStyle = `rgba(13, 50, 120, ${0.25 + Math.random() * 0.2})`;
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      ctx.moveTo(Math.random() * width, Math.random() * height);
      ctx.bezierCurveTo(
        Math.random() * width, Math.random() * height,
        Math.random() * width, Math.random() * height,
        Math.random() * width, Math.random() * height
      );
      ctx.stroke();
    }

    const charSpacing = width / (captchaText.length + 1);
    for (let i = 0; i < captchaText.length; i++) {
      const char = captchaText[i];
      const x = charSpacing * (i + 1);
      const y = height / 2 + (Math.random() * 10 - 5);
      const rotation = Math.random() * 0.5 - 0.25;
      ctx.save();
      ctx.translate(x, y);
      ctx.rotate(rotation);
      ctx.font = "700 26px 'Trebuchet MS', 'Segoe UI', sans-serif";
      ctx.fillStyle = `rgba(10, 47, 110, ${0.85 + Math.random() * 0.15})`;
      ctx.fillText(char, -8, 10);
      ctx.restore();
    }
  };

  useEffect(() => {
    drawCaptcha();
  }, [captchaText, seed]);

  const handleInputChange = (value) => {
    setUserInput(value);
    const verified = value.trim().toUpperCase() === captchaText.toUpperCase();
    setIsVerified(verified);
    onVerify(verified);
  };

  return (
    <Box sx={{ mb: 3 }}>
      <Box sx={{ display: "flex", alignItems: "center", gap: 1, mb: 2 }}>
        <Typography variant="body2" sx={{ fontWeight: "bold", color: "text.primary" }}>
          Mã xác nhận bảo mật
        </Typography>
        <Chip
          label="Bảo vệ"
          size="small"
          color="primary"
          variant="outlined"
          sx={{ fontSize: "0.7rem", height: 20 }}
        />
      </Box>

      <Box sx={{ display: "flex", gap: 2, alignItems: "center", flexWrap: "wrap" }}>
        <TextField
          sx={{ minWidth: 160, flex: 1 }}
          label="Nhập mã"
          value={userInput}
          onChange={(e) => handleInputChange(e.target.value)}
          placeholder="Nhập mã chính xác"
          variant="outlined"
          size="small"
          error={userInput && !isVerified}
          helperText={
            userInput && !isVerified
              ? "Mã không đúng"
              : userInput && isVerified
              ? "Đúng"
              : ""
          }
          InputProps={{
            sx: {
              borderRadius: 2,
              bgcolor: "background.paper"
            }
          }}
        />

        <IconButton
          onClick={generateCaptcha}
          sx={{
            border: "1px solid",
            borderColor: "divider",
            borderRadius: 2,
            p: 1.2,
            color: "primary.main",
            "&:hover": {
              bgcolor: "rgba(11, 94, 215, 0.08)"
            }
          }}
          aria-label="Làm mới mã xác nhận"
        >
          <Refresh />
        </IconButton>

        <Box
          sx={{
            width: 180,
            height: 52,
            borderRadius: 2,
            border: "1px dashed",
            borderColor: "divider",
            bgcolor: "#f9fafb",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            boxShadow: isVerified ? "0 0 0 3px rgba(76, 175, 80, 0.15)" : "none"
          }}
        >
          <canvas
            ref={canvasRef}
            width={180}
            height={52}
            style={{ display: "block", borderRadius: 8, userSelect: "none" }}
          />
        </Box>
      </Box>
    </Box>
  );
};
export default function Login() {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [captchaVerified, setCaptchaVerified] = useState(false);
  const navigate = useNavigate();
  const theme = useTheme();
  const isMobile = useMediaQuery(theme.breakpoints.down('md'));

  const onSubmit = async (e) => {
    e.preventDefault();
    setError("");

    if (!captchaVerified) {
      setError("Vui lòng hoàn thành mã xác nhận bảo mật");
      return;
    }
    if (!email.toLowerCase().endsWith("@gmail.com")) {
      setError("Email phải có đuôi @gmail.com");
      return;
    }

    setLoading(true);
    try {
      const data = await api("/api/auth/login", {
        method: "POST",
        body: JSON.stringify({ email, password })
      });
      setSession(data.token, data.user);
      navigate(`/${data.user.role === "training_manager" ? "training" : data.user.role}`, { replace: true });
    } catch (err) {
      setError(err.message || "Không kết nối được server");
    } finally {
      setLoading(false);
    }
  };

  return (
      <Box
        sx={{
          minHeight: '100vh',
          display: 'flex',
          alignItems: 'center',
          position: 'relative',
          px: { xs: 2, md: 4 },
          py: { xs: 3, md: 4 },
          background: 'radial-gradient(circle at top left, #ffffff 0%, #f6f9ff 45%, #e9f2ff 100%)',
        }}
      >
        <Box
          sx={{
            position: 'absolute',
            inset: { xs: 8, md: 16 },
            borderRadius: { xs: 20, md: 32 },
            background:
              'radial-gradient(circle at 20% 25%, rgba(56, 163, 255, 0.18) 0%, rgba(56, 163, 255, 0) 50%), radial-gradient(circle at 85% 40%, rgba(11, 94, 215, 0.14) 0%, rgba(11, 94, 215, 0) 55%), linear-gradient(135deg, #ffffff 0%, #f4f8ff 55%, #e9f2ff 100%)',
            boxShadow: '0 24px 60px rgba(10, 47, 110, 0.12)',
            zIndex: 0,
          }}
        />
      <Container maxWidth="lg" sx={{ position: 'relative', zIndex: 1 }}>
        <Grid container spacing={4} alignItems="center">
        {/* Hero Section */}
        <Grid item xs={12} md={7}>
          <Box
            sx={{
              textAlign: { xs: 'center', md: 'left' },
              color: 'white',
              background:
                'radial-gradient(circle at 20% 30%, rgba(255,255,255,0.12) 0%, rgba(255,255,255,0) 55%), linear-gradient(135deg, #0a2f6e 0%, #0b5ed7 55%, #5aa9ff 100%)',
              borderRadius: 0,
              p: { xs: 3.5, md: 6 },
              boxShadow: '0 30px 70px rgba(7, 35, 82, 0.35)',
              position: 'relative',
              overflow: 'hidden',
              height: '100%',
              minHeight: { xs: 520, md: 560 },
              display: 'flex',
              flexDirection: 'column',
              gap: { xs: 3, md: 4 },
              clipPath: { md: 'polygon(0 0, 92% 0, 100% 8%, 100% 100%, 0 100%)' },
              '&::after': {
                content: '""',
                position: 'absolute',
                right: -140,
                top: -20,
                width: 520,
                height: 520,
                borderRadius: 0,
                background: 'rgba(56, 163, 255, 0.22)',
              },
            }}
          >
            <Box sx={{ position: 'relative', zIndex: 1 }}>
            <Chip
              label="Hệ thống quản lý học tập"
              color="primary"
              variant="outlined"
              sx={{
                mb: 2,
                color: 'white',
                borderColor: 'rgba(255,255,255,0.55)',
                background: 'rgba(255,255,255,0.12)',
                px: 1,
              }}
            />
            <Typography
              variant="h3"
              component="h1"
              sx={{
                fontWeight: 'bold',
                mb: 2,
                color: '#f6f9ff',
              }}
            >
              Học tập thông minh, quản lý tinh gọn.
            </Typography>
            <Typography
              variant="h6"
              sx={{ mb: 4, lineHeight: 1.6, color: 'rgba(246, 249, 255, 0.85)' }}
            >
              Tập trung hoá nội dung, đánh giá, tiến độ và tương tác trong một nền tảng duy nhất.
            </Typography>
            </Box>

            <Grid container spacing={2} sx={{ mt: 'auto', position: 'relative', zIndex: 1 }}>
              {[
                { title: "Sinh viên", desc: "Theo dõi tiến độ & điểm số", icon: <School /> },
                { title: "Giảng viên", desc: "Tạo nội dung & đánh giá nhanh", icon: <Person /> },
                { title: "Quản lý đào tạo", desc: "Theo dõi tổng quan & báo cáo", icon: <SupervisorAccount /> },
              ].map((item, index) => (
                <Grid item xs={12} sm={4} key={index}>
                  <Card
                    sx={{
                      height: '100%',
                      background: 'rgba(255, 255, 255, 0.18)',
                      border: '1px solid rgba(255, 255, 255, 0.3)',
                      boxShadow: 'none',
                      backdropFilter: 'blur(6px)',
                      borderRadius: 3,
                    }}
                  >
                    <CardContent sx={{ textAlign: 'center', py: 2 }}>
                      <Box sx={{ color: 'rgba(255,255,255,0.95)', mb: 1 }}>{item.icon}</Box>
                      <Typography variant="subtitle2" sx={{ fontWeight: 'bold', color: 'white' }}>
                        {item.title}
                      </Typography>
                      <Typography variant="body2" sx={{ color: 'rgba(246, 249, 255, 0.8)' }}>
                        {item.desc}
                      </Typography>
                    </CardContent>
                  </Card>
                </Grid>
              ))}
            </Grid>
            <Box
              sx={{
                mt: { xs: 3, md: 4 },
                alignSelf: { xs: 'center', md: 'flex-start' },
                bgcolor: 'rgba(255,255,255,0.18)',
                border: '1px solid rgba(255,255,255,0.35)',
                color: 'rgba(246,249,255,0.9)',
                px: 2,
                py: 0.6,
                borderRadius: 999,
                fontSize: 12,
                letterSpacing: 0.2,
              }}
            >
              Quản lý học tập, nâng tầm năng lực
            </Box>
          </Box>
        </Grid>

        {/* Login Form */}
        <Grid item xs={12} md={5}>
          <Paper
            elevation={8}
            sx={{
              p: 4,
              borderRadius: 4,
              background: 'rgba(255, 255, 255, 0.95)',
              backdropFilter: 'blur(10px)',
              border: '1px solid #d7e2f5',
              boxShadow: '0 30px 70px rgba(10, 47, 110, 0.22)',
              position: 'relative',
              zIndex: 2,
              ml: { md: -10 },
              alignSelf: { md: 'center' },
            }}
          >
            <Typography variant="h4" component="h2" gutterBottom sx={{ textAlign: 'center', fontWeight: 'bold' }}>
              Đăng nhập hệ thống
            </Typography>
            <Typography variant="body1" color="text.secondary" sx={{ textAlign: 'center', mb: 3 }}>
              Vui lòng dùng tài khoản được cấp
            </Typography>

            <Box component="form" onSubmit={onSubmit} sx={{ mt: 2 }}>
              <TextField
                fullWidth
                label="Email"
                type="email"
                placeholder="you@gmail.com"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                required
                sx={{ mb: 2 }}
                variant="outlined"
              />
              <TextField
                fullWidth
                label="Mật khẩu"
                type="password"
                placeholder="••••••"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                required
                sx={{ mb: 2 }}
                variant="outlined"
              />

              <SimpleCaptcha
                onVerify={setCaptchaVerified}
                onRefresh={() => setCaptchaVerified(false)}
              />

              {error && (
                <Alert severity="error" sx={{ mb: 2 }}>
                  {error}
                </Alert>
              )}

              <LoadingButton
                fullWidth
                type="submit"
                variant="contained"
                size="large"
                loading={loading}
                disabled={!captchaVerified}
                sx={{ mb: 3, py: 1.5 }}
              >
                {loading ? "Đang đăng nhập..." : "Đăng nhập"}
              </LoadingButton>
            </Box>
            </Paper>
        </Grid>
      </Grid>
    </Container>
    </Box>
  );
}



