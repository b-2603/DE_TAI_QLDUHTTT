import React, { useState } from "react";
import { NavLink, useNavigate } from "react-router-dom";
import {
  AppBar,
  Toolbar,
  Typography,
  Drawer,
  List,
  ListItem,
  ListItemButton,
  ListItemIcon,
  ListItemText,
  IconButton,
  Box,
  Avatar,
  Menu,
  MenuItem,
  useMediaQuery,
  useTheme,
} from '@mui/material';
import {
  Menu as MenuIcon,
  Dashboard,
  Book,
  Assignment,
  EventAvailable,
  Quiz,
  Grade,
  Timeline,
  Forum,
  Report,
  ContentCopy,
  People,
  Security,
  Settings,
  Notifications,
  AccountCircle,
  Logout,
} from '@mui/icons-material';
import { clearSession, getUser } from "../api.js";

const NAV_CONFIG = {
  student: [
    { label: "Danh sách lớp/môn học", path: "/student/khoa-hoc", icon: <Book /> },
    { label: "Nội dung học tập", path: "/student/bai-hoc", icon: <Dashboard /> },
    { label: "Bài kiểm tra trắc nghiệm", path: "/student/kiem-tra", icon: <Quiz /> },
    { label: "Nộp bài tập", path: "/student/bai-tap", icon: <Assignment /> },
    { label: "Xem điểm & kết quả", path: "/student/diem-so", icon: <Grade /> },
    { label: "Theo dõi tiến độ", path: "/student/tien-do", icon: <Timeline /> },
    { label: "Thảo luận", path: "/student/thao-luan", icon: <Forum /> },
    { label: "Lịch học", path: "/student/lich-hoc", icon: <Timeline /> }
  ],
  instructor: [
    { label: "Quản lý lớp/môn học", path: "/instructor/khoa-hoc", icon: <Book /> },
    { label: "Đăng ký ca dạy", path: "/instructor/dang-ky-giang-day", icon: <EventAvailable /> },
    { label: "Quản lý nội dung bài giảng", path: "/instructor/bai-giang", icon: <Dashboard /> },
    { label: "Quản lý bài tập", path: "/instructor/bai-tap", icon: <Assignment /> },
    { label: "Quản lý bài kiểm tra", path: "/instructor/kiem-tra", icon: <Quiz /> },
    { label: "Chấm điểm & phản hồi", path: "/instructor/cham-diem", icon: <Grade /> },
    { label: "Theo dõi tiến độ", path: "/instructor/tien-do", icon: <Timeline /> },
    { label: "Quản lý thảo luận", path: "/instructor/thao-luan", icon: <Forum /> },
    { label: "Xuất báo cáo điểm", path: "/instructor/bao-cao", icon: <Report /> },
    { label: "Sao chép khóa học", path: "/instructor/sao-chep", icon: <ContentCopy /> }
  ],
  training_manager: [
    { label: "Tổng quan", path: "/training", icon: <Dashboard /> },
    { label: "Quản lý chương trình đào tạo", path: "/training/dao-tao", icon: <Book /> },
    { label: "Phân công giảng viên", path: "/training/phan-cong", icon: <People /> },
    { label: "Quản lý lớp học", path: "/training/lop-hoc", icon: <Book /> },
    { label: "Ghi danh sinh viên", path: "/training/ghi-danh", icon: <People /> },
    { label: "Duyệt đăng ký giảng dạy", path: "/training/duyet-dang-ky-giang-day", icon: <EventAvailable /> },
    { label: "Lịch dạy giảng viên", path: "/training/lich-giang-vien", icon: <Timeline /> },
    { label: "Lịch học sinh viên", path: "/training/lich-sinh-vien", icon: <Timeline /> },
    { label: "Khung chương trình", path: "/training/khung-chuong-trinh", icon: <Book /> },
    { label: "Theo dõi tổng quan", path: "/training/tong-quan", icon: <Timeline /> },
    { label: "Xem báo cáo thống kê", path: "/training/bao-cao", icon: <Report /> },
    { label: "Xuất báo cáo", path: "/training/xuat-bao-cao", icon: <Report /> },
    { label: "Xem thông báo", path: "/notifications", icon: <Notifications /> },
    
  ],
  admin: [
    { label: "Tổng quan", path: "/admin", icon: <Dashboard /> },
    { label: "Quản lý tài khoản người dùng", path: "/admin/nguoi-dung", icon: <People /> },
    { label: "Phân quyền người dùng", path: "/admin/phan-quyen", icon: <Security /> },
    { label: "Quản lý danh mục lỗi", path: "/admin/danh-muc-loi", icon: <Settings /> },
    { label: "Quản lý chương trình đào tạo", path: "/admin/dao-tao", icon: <Book /> },
    { label: "Phân công giảng viên", path: "/admin/phan-cong", icon: <People /> },
    { label: "Quản lý môn học", path: "/admin/mon-hoc", icon: <Book /> },
    { label: "Quản lý lớp học", path: "/admin/lop-hoc", icon: <Book /> },
    { label: "Giám sát hoạt động hệ thống", path: "/admin/giam-sat", icon: <Timeline /> },
    { label: "Cấu hình bảo mật & sao lưu", path: "/admin/bao-mat", icon: <Security /> },
    { label: "Báo cáo hệ thống", path: "/admin/bao-cao", icon: <Report /> },
    { label: "Xem thông báo", path: "/notifications", icon: <Notifications /> },
    
  ]
};

const drawerWidth = 280;

export default function DashboardLayout({ children }) {
  const user = getUser();
  const navigate = useNavigate();
  const theme = useTheme();
  const isMobile = useMediaQuery(theme.breakpoints.down('md'));

  const [mobileOpen, setMobileOpen] = useState(false);
  const [anchorEl, setAnchorEl] = useState(null);

  const handleDrawerToggle = () => {
    setMobileOpen(!mobileOpen);
  };

  const handleProfileMenuOpen = (event) => {
    setAnchorEl(event.currentTarget);
  };

  const handleProfileMenuClose = () => {
    setAnchorEl(null);
  };

  const onLogout = () => {
    clearSession();
    navigate("/login", { replace: true });
  };

  if (!user) return null;

  const getRoleDisplayName = (role) => {
    switch (role) {
      case "student": return "Sinh viên";
      case "instructor": return "Giảng viên";
      case "training_manager": return "Quản lý đào tạo";
      case "admin": return "Quản trị viên";
      default: return "Người dùng";
    }
  };

  const drawer = (
    <Box sx={{ height: '100%', display: 'flex', flexDirection: 'column' }}>
      <Box sx={{ p: 2, borderBottom: 1, borderColor: 'divider' }}>
        <NavLink to="/" style={{ textDecoration: "none" }}>
          <Typography variant="h6" component="div" sx={{ fontWeight: 'bold', color: 'primary.main' }}>
            LMS
          </Typography>
          <Typography variant="body2" color="text.secondary">
            Nền tảng học tập thông minh
          </Typography>
        </NavLink>
      </Box>

      <Box sx={{ p: 2, borderBottom: 1, borderColor: 'divider' }}>
        <Box sx={{ display: 'flex', alignItems: 'center', gap: 2 }}>
          <Avatar sx={{ bgcolor: 'primary.main' }}>
            {user.name?.slice(0, 1) || "U"}
          </Avatar>
          <Box>
            <Typography variant="subtitle2">{user.name}</Typography>
            <Typography variant="body2" color="text.secondary">
              {getRoleDisplayName(user.role)}
            </Typography>
          </Box>
        </Box>
      </Box>

      <List sx={{ flexGrow: 1, pt: 1 }}>
        {NAV_CONFIG[user.role].map((item) => (
          <ListItem key={item.path} disablePadding>
            <ListItemButton
              component={NavLink}
              to={item.path}
              sx={{
                '&.active': {
                  bgcolor: 'primary.main',
                  color: 'primary.contrastText',
                  '& .MuiListItemIcon-root': {
                    color: 'primary.contrastText',
                  },
                },
              }}
            >
              <ListItemIcon sx={{ minWidth: 40 }}>
                {item.icon}
              </ListItemIcon>
              <ListItemText primary={item.label} />
            </ListItemButton>
          </ListItem>
        ))}
      </List>

      <Box sx={{ p: 2, borderTop: 1, borderColor: 'divider' }}>
        <ListItemButton onClick={onLogout}>
          <ListItemIcon sx={{ minWidth: 40 }}>
            <Logout />
          </ListItemIcon>
          <ListItemText primary="Đăng xuất" />
        </ListItemButton>
      </Box>
    </Box>
  );

  return (
    <Box sx={{ display: 'flex' }}>
      <AppBar
        position="fixed"
        sx={{
          width: { md: `calc(100% - ${drawerWidth}px)` },
          ml: { md: `${drawerWidth}px` },
        }}
      >
        <Toolbar>
          <IconButton
            color="inherit"
            aria-label="open drawer"
            edge="start"
            onClick={handleDrawerToggle}
            sx={{ mr: 2, display: { md: 'none' } }}
          >
            <MenuIcon />
          </IconButton>
          <Typography variant="h6" noWrap component="div" sx={{ flexGrow: 1 }}>
            Xin chào, {user.name}
          </Typography>
          <IconButton color="inherit">
            <Notifications />
          </IconButton>
          <IconButton
            color="inherit"
            onClick={handleProfileMenuOpen}
          >
            <AccountCircle />
          </IconButton>
          <Menu
            anchorEl={anchorEl}
            open={Boolean(anchorEl)}
            onClose={handleProfileMenuClose}
          >
            <MenuItem onClick={onLogout}>
              <Logout sx={{ mr: 1 }} />
              Đăng xuất
            </MenuItem>
          </Menu>
        </Toolbar>
      </AppBar>

      <Box
        component="nav"
        sx={{ width: { md: drawerWidth }, flexShrink: { md: 0 } }}
      >
        <Drawer
          variant="temporary"
          open={mobileOpen}
          onClose={handleDrawerToggle}
          ModalProps={{
            keepMounted: true, // Better open performance on mobile.
          }}
          sx={{
            display: { xs: 'block', md: 'none' },
            '& .MuiDrawer-paper': { boxSizing: 'border-box', width: drawerWidth },
          }}
        >
          {drawer}
        </Drawer>
        <Drawer
          variant="permanent"
          sx={{
            display: { xs: 'none', md: 'block' },
            '& .MuiDrawer-paper': { boxSizing: 'border-box', width: drawerWidth },
          }}
          open
        >
          {drawer}
        </Drawer>
      </Box>

      <Box
        component="main"
        sx={{
          flexGrow: 1,
          p: 3,
          width: { md: `calc(100% - ${drawerWidth}px)` },
          mt: '64px', // AppBar height
        }}
      >
        {children}
      </Box>
    </Box>
  );
}
