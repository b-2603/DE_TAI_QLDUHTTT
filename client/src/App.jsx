import React from "react";
import { Routes, Route, Navigate } from "react-router-dom";
import DangNhap from "./pages/DangNhap.jsx";
import ProtectedRoute from "./components/ProtectedRoute.jsx";
import RoleGate from "./components/RoleGate.jsx";
import DashboardLayout from "./layouts/DashboardLayout.jsx";
import { getUser } from "./api.js";

import TongQuanSinhVien from "./pages/student/TongQuanSinhVien.jsx";
import DanhSachMonHocSinhVien from "./pages/student/DanhSachMonHocSinhVien.jsx";
import NoiDungHocTapSinhVien from "./pages/student/NoiDungHocTapSinhVien.jsx";
import NopBaiTapSinhVien from "./pages/student/NopBaiTapSinhVien.jsx";
import DiemSoSinhVien from "./pages/student/DiemSoSinhVien.jsx";
import TienDoSinhVien from "./pages/student/TienDoSinhVien.jsx";
import TracNghiemSinhVien from "./pages/student/TracNghiemSinhVien.jsx";
import ThaoLuanSinhVien from "./pages/student/ThaoLuanSinhVien.jsx";
import LichHocSinhVien from "./pages/student/LichHocSinhVien.jsx";

import TongQuanGiangVien from "./pages/instructor/TongQuanGiangVien.jsx";
import QuanLyMonHocGiangVien from "./pages/instructor/QuanLyMonHocGiangVien.jsx";
import QuanLyBaiGiangGiangVien from "./pages/instructor/QuanLyBaiGiangGiangVien.jsx";
import QuanLyBaiTapGiangVien from "./pages/instructor/QuanLyBaiTapGiangVien.jsx";
import QuanLyKiemTraGiangVien from "./pages/instructor/QuanLyKiemTraGiangVien.jsx";
import ChamDiemGiangVien from "./pages/instructor/ChamDiemGiangVien.jsx";
import TienDoGiangVien from "./pages/instructor/TienDoGiangVien.jsx";
import ThaoLuanGiangVien from "./pages/instructor/ThaoLuanGiangVien.jsx";
import BaoCaoDiemGiangVien from "./pages/instructor/BaoCaoDiemGiangVien.jsx";
import SaoChepKhoaHocGiangVien from "./pages/instructor/SaoChepKhoaHocGiangVien.jsx";
import DangKyGiangDay from "./pages/instructor/DangKyGiangDay.jsx";

import TongQuanAdmin from "./pages/admin/TongQuanAdmin.jsx";
import QuanLyNguoiDung from "./pages/admin/QuanLyNguoiDung.jsx";
import QuanLyMonHocAdmin from "./pages/admin/QuanLyMonHocAdmin.jsx";
import QuanLyLopHoc from "./pages/admin/QuanLyLopHoc.jsx";
import BaoCaoHeThong from "./pages/admin/BaoCaoHeThong.jsx";
import PhanQuyenNguoiDung from "./pages/admin/PhanQuyenNguoiDung.jsx";
import GiamSatHeThong from "./pages/admin/GiamSatHeThong.jsx";
import BaoMatSaoLuu from "./pages/admin/BaoMatSaoLuu.jsx";
import DanhMucLoi from "./pages/admin/DanhMucLoi.jsx";
import DuyetDangKyGiangDay from "./pages/admin/DuyetDangKyGiangDay.jsx";
import AdminTraining from "./pages/admin/AdminTraining.jsx";
import AdminAssign from "./pages/admin/AdminAssign.jsx";

import TongQuanDaoTao from "./pages/training/TongQuanDaoTao.jsx";
import QuanLyChuongTrinhDaoTao from "./pages/training/QuanLyChuongTrinhDaoTao.jsx";
import PhanCongGiangVienDaoTao from "./pages/training/PhanCongGiangVienDaoTao.jsx";
import TheoDoiTongQuanDaoTao from "./pages/training/TheoDoiTongQuanDaoTao.jsx";
import BaoCaoThongKeDaoTao from "./pages/training/BaoCaoThongKeDaoTao.jsx";
import XuatBaoCaoDaoTao from "./pages/training/XuatBaoCaoDaoTao.jsx";
import QuanLyLopHocDaoTao from "./pages/training/QuanLyLopHocDaoTao.jsx";
import GhiDanhSinhVienDaoTao from "./pages/training/GhiDanhSinhVienDaoTao.jsx";
import DuyetDangKyGiangDayDaoTao from "./pages/training/DuyetDangKyGiangDayDaoTao.jsx";
import LichHocThiDaoTao from "./pages/training/LichHocThiDaoTao.jsx";
import LichHocSinhVienDaoTao from "./pages/training/LichHocSinhVienDaoTao.jsx";
import KhungChuongTrinhDaoTao from "./pages/training/KhungChuongTrinhDaoTao.jsx";

import XemThongBao from "./pages/XemThongBao.jsx";

function IndexRedirect() {
  const user = getUser();
  if (!user) return <Navigate to="/login" replace />;
  return <Navigate to={`/${user.role === "training_manager" ? "training" : user.role}`} replace />;
}

function withLayout(role, page) {
  return (
    <ProtectedRoute>
      <RoleGate role={role}>
        <DashboardLayout>{page}</DashboardLayout>
      </RoleGate>
    </ProtectedRoute>
  );
}

function withLayoutAny(page) {
  return (
    <ProtectedRoute>
      <DashboardLayout>{page}</DashboardLayout>
    </ProtectedRoute>
  );
}

export default function App() {
  return (
    <Routes>
      <Route path="/" element={<IndexRedirect />} />
      <Route path="/login" element={<DangNhap />} />

      <Route path="/student" element={withLayout("student", <TongQuanSinhVien />)} />
      <Route path="/student/khoa-hoc" element={withLayout("student", <DanhSachMonHocSinhVien />)} />
      <Route path="/student/bai-hoc" element={withLayout("student", <NoiDungHocTapSinhVien />)} />
      <Route path="/student/kiem-tra" element={withLayout("student", <TracNghiemSinhVien />)} />
      <Route path="/student/bai-tap" element={withLayout("student", <NopBaiTapSinhVien />)} />
      <Route path="/student/diem-so" element={withLayout("student", <DiemSoSinhVien />)} />
      <Route path="/student/tien-do" element={withLayout("student", <TienDoSinhVien />)} />
      <Route path="/student/thao-luan" element={withLayout("student", <ThaoLuanSinhVien />)} />
      <Route path="/student/lich-hoc" element={withLayout("student", <LichHocSinhVien />)} />

      <Route path="/instructor" element={withLayout("instructor", <TongQuanGiangVien />)} />
      <Route path="/instructor/khoa-hoc" element={withLayout("instructor", <QuanLyMonHocGiangVien />)} />
      <Route path="/instructor/bai-giang" element={withLayout("instructor", <QuanLyBaiGiangGiangVien />)} />
      <Route path="/instructor/bai-tap" element={withLayout("instructor", <QuanLyBaiTapGiangVien />)} />
      <Route path="/instructor/kiem-tra" element={withLayout("instructor", <QuanLyKiemTraGiangVien />)} />
      <Route path="/instructor/cham-diem" element={withLayout("instructor", <ChamDiemGiangVien />)} />
      <Route path="/instructor/tien-do" element={withLayout("instructor", <TienDoGiangVien />)} />
      <Route path="/instructor/thao-luan" element={withLayout("instructor", <ThaoLuanGiangVien />)} />
      <Route path="/instructor/bao-cao" element={withLayout("instructor", <BaoCaoDiemGiangVien />)} />
      <Route path="/instructor/sao-chep" element={withLayout("instructor", <SaoChepKhoaHocGiangVien />)} />
      <Route path="/instructor/dang-ky-giang-day" element={withLayout("instructor", <DangKyGiangDay />)} />

      <Route path="/training" element={withLayout("training_manager", <TongQuanDaoTao />)} />
      <Route path="/training/dao-tao" element={withLayout("training_manager", <QuanLyChuongTrinhDaoTao />)} />
      <Route path="/training/phan-cong" element={withLayout("training_manager", <PhanCongGiangVienDaoTao />)} />
      <Route path="/training/tong-quan" element={withLayout("training_manager", <TheoDoiTongQuanDaoTao />)} />
      <Route path="/training/bao-cao" element={withLayout("training_manager", <BaoCaoThongKeDaoTao />)} />
      <Route path="/training/xuat-bao-cao" element={withLayout("training_manager", <XuatBaoCaoDaoTao />)} />
      <Route path="/training/lop-hoc" element={withLayout("training_manager", <QuanLyLopHocDaoTao />)} />
      <Route path="/training/ghi-danh" element={withLayout("training_manager", <GhiDanhSinhVienDaoTao />)} />
      <Route path="/training/duyet-dang-ky-giang-day" element={withLayout("training_manager", <DuyetDangKyGiangDayDaoTao />)} />
      <Route path="/training/lich-giang-vien" element={withLayout("training_manager", <LichHocThiDaoTao />)} />
      <Route path="/training/lich-sinh-vien" element={withLayout("training_manager", <LichHocSinhVienDaoTao />)} />
      <Route path="/training/khung-chuong-trinh" element={withLayout("training_manager", <KhungChuongTrinhDaoTao />)} />

      <Route path="/admin" element={withLayout("admin", <TongQuanAdmin />)} />
      <Route path="/admin/nguoi-dung" element={withLayout("admin", <QuanLyNguoiDung />)} />
      <Route path="/admin/phan-quyen" element={withLayout("admin", <PhanQuyenNguoiDung />)} />
      <Route path="/admin/danh-muc-loi" element={withLayout("admin", <DanhMucLoi />)} />
      <Route path="/admin/dao-tao" element={withLayout("admin", <AdminTraining />)} />
      <Route path="/admin/phan-cong" element={withLayout("admin", <AdminAssign />)} />
      <Route path="/admin/mon-hoc" element={withLayout("admin", <QuanLyMonHocAdmin />)} />
      <Route path="/admin/lop-hoc" element={withLayout("admin", <QuanLyLopHoc />)} />
      <Route path="/admin/giam-sat" element={withLayout("admin", <GiamSatHeThong />)} />
      <Route path="/admin/bao-mat" element={withLayout("admin", <BaoMatSaoLuu />)} />
      <Route path="/admin/bao-cao" element={withLayout("admin", <BaoCaoHeThong />)} />
      <Route path="/admin/duyet-dang-ky-giang-day" element={withLayout("admin", <DuyetDangKyGiangDay />)} />

      <Route path="/notifications" element={withLayoutAny(<XemThongBao />)} />

      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
}
      <Route path="/training/lich-hoc-thi" element={<Navigate to="/training/lich-giang-vien" replace />} />
