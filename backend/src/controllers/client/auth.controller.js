import asyncHandler from "express-async-handler";
import * as authService from "../../services/client/auth.service.js";
import { sendSuccess } from "../../utils/response.js";

// Hàm gửi Cookie chứa Token
const sendTokenResponse = (user, token, statusCode, res, message) => {
  // Tính toán thời gian hết hạn của Cookie (Ví dụ: 30 ngày)
  // Đảm bảo bạn đã có biến JWT_COOKIE_EXPIRES_IN=30 trong file .env
  const cookieOptions = {
    expires: new Date(
      Date.now() + process.env.JWT_COOKIE_EXPIRES_IN * 24 * 60 * 60 * 1000,
    ),
    httpOnly: true, // Chống XSS (Hacker dùng JS không đọc được)
    secure: process.env.NODE_ENV === "production", // Trên Production bắt buộc dùng HTTPS
    sameSite: "strict", // Chống tấn công CSRF
  };

  // Đính kèm cookie vào Response
  res.cookie("jwt", token, cookieOptions);

  // Xóa token khỏi JSON Body trả về để Frontend không lưu bậy bạ
  sendSuccess(res, statusCode, message, { user });
};

/**
 * @route   POST /api/v1/client/auth/register
 * @desc    Đăng ký tài khoản học viên mới
 * @access  Public
 */
export const register = asyncHandler(async (req, res) => {
  // 1. Truyền toàn bộ dữ liệu (đã được Zod làm sạch) xuống cho Service xử lý
  const result = await authService.registerUser(req.body);

  // 2. Trả về kết quả cho Frontend (HTTP Status 201: Created)
  sendSuccess(res, 201, result.message, { email: result.email });
});


/**
 * @route   POST /api/v1/client/auth/verify-otp
 * @desc    Xác thực mã OTP từ email
 * @access  Public
 */
export const verifyOtp = asyncHandler(async (req, res) => {
    // Truyền dữ liệu xuống Service xử lý
    const result = await authService.verifyEmailOtp(req.body);

    // Trả về kết quả thành công HTTP 200 (OK)
    sendSuccess(res, 200, result.message);
});

/**
 * @route   POST /api/v1/client/auth/login
 */
export const login = asyncHandler(async (req, res) => {
    const { user, token } = await authService.loginUser(req.body);

    // [REFACTOR] Sử dụng hàm tiện ích mới để gửi Cookie
    sendTokenResponse(user, token, 200, res, 'Đăng nhập thành công!');
});

/**
 * @route   POST /api/v1/client/auth/resend-otp
 * @desc    Gửi lại mã OTP kích hoạt tài khoản
 * @access  Public
 */
export const resendOtp = asyncHandler(async (req, res) => {
    // Chỉ cần truyền email xuống Service
    const result = await authService.resendEmailOtp(req.body.email);

    sendSuccess(res, 200, result.message);
});
