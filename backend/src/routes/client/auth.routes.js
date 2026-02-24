import express from "express";
import rateLimit from "express-rate-limit";

import { validate } from "../../middlewares/validate.js";
import {
  loginSchema,
  registerSchema,
  resendOtpSchema,
  verifyOtpSchema,
} from "../../validations/client/auth.validation.js";
import {
  login,
  register,
  resendOtp,
  verifyOtp,
} from "../../controllers/client/auth.controller.js";

const clientAuthRoutes = express.Router();

// ==========================================
// TRẠM BẢO VỆ: Chống Spam Đăng ký
// Giới hạn 5 lần gọi API trong vòng 1 giờ cho mỗi IP
// ==========================================
const registerLimiter = rateLimit({
  windowMs: 60 * 60 * 1000, // 1 giờ
  max: 5,
  message: {
    status: "fail",
    message: "Bạn đã tạo tài khoản quá nhiều lần. Vui lòng thử lại sau 1 giờ.",
  },
  standardHeaders: true,
  legacyHeaders: false,
});

// ==========================================
// TRẠM BẢO VỆ RIÊNG CHO ĐĂNG NHẬP
// Khóa IP 15 phút nếu nhập sai/gọi API 5 lần liên tiếp
// ==========================================
const loginLimiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 phút
  max: 5,
  message: {
    status: "fail",
    message:
      "Bạn đã đăng nhập sai quá nhiều lần. Vui lòng thử lại sau 15 phút để bảo vệ tài khoản.",
  },
  standardHeaders: true,
  legacyHeaders: false,
});

// ==========================================
// ĐỊNH NGHĨA TUYẾN ĐƯỜNG
// ==========================================

// Luồng đi: Nhận Request -> Chống Spam -> Zod lọc dữ liệu -> Gọi Controller xử lý
clientAuthRoutes.post(
  "/register",
  registerLimiter,
  validate(registerSchema),
  register,
);
// API Xác thực OTP
clientAuthRoutes.post("/verify-otp", validate(verifyOtpSchema), verifyOtp);
// Luồng đi: Nhận Request -> Chống Brute-force -> Zod lọc -> Gọi Controller xử lý
clientAuthRoutes.post("/login", loginLimiter, validate(loginSchema), login);
// Route gửi lại OTP (Cũng dùng chung khiên rate limit của register để chống spam)
clientAuthRoutes.post(
  "/resend-otp",
  registerLimiter,
  validate(resendOtpSchema),
  resendOtp,
);
export default clientAuthRoutes;
