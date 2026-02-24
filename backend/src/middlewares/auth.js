import jwt from "jsonwebtoken";
import AppError from "../utils/AppError.js";
import User from "../models/user.model.js"; // Đã mở khóa import Model

/**
 * @description VÒNG 1: Xác thực người dùng (Authentication)
 * Chặn các request không có token hoặc token không hợp lệ
 */
export const protect = async (req, res, next) => {
  try {
    // 1. Lấy token từ Header của Request (Định dạng chuẩn: "Bearer <token>")
    let token;

    if (
      req.headers.authorization &&
      req.headers.authorization.startsWith("Bearer")
    ) {
      token = req.headers.authorization.split(" ")[1];
    } else if (req.cookies && req.cookies.jwt) {
      token = req.cookies.jwt;
    }

    // Nếu không có token -> Báo lỗi 401 (Unauthorized)
    if (!token) {
      return next(
        new AppError(
          "Bạn chưa đăng nhập. Vui lòng đăng nhập để truy cập!",
          401,
        ),
      );
    }

    // 2. Xác thực Token (Giải mã xem có bị sửa đổi hay hết hạn không)
    const decoded = jwt.verify(token, process.env.JWT_SECRET);

    // 3. Tìm User thật trong Database dựa vào ID giải mã từ Token
    const currentUser = await User.findById(decoded.id);

    // Kịch bản A: User đã bị xóa khỏi DB nhưng Token vẫn còn hạn trên trình duyệt
    if (!currentUser) {
      return next(
        new AppError(
          "Tài khoản thuộc về phiên đăng nhập này không còn tồn tại.",
          401,
        ),
      );
    }

    // Kịch bản B: User vừa bị Admin khóa tài khoản (BANNED), phải đá văng ngay lập tức
    if (currentUser.status === "BANNED") {
      return next(
        new AppError(
          "Tài khoản của bạn đã bị khóa. Vui lòng liên hệ bộ phận hỗ trợ.",
          403,
        ),
      );
    }

    // 4. Kiểm tra xem User có đổi mật khẩu sau khi Token được cấp không?
    // (Nếu có, nghĩa là token cũ này không còn an toàn, bắt đăng nhập lại)
    if (currentUser.changedPasswordAfter(decoded.iat)) {
      return next(
        new AppError(
          "Mật khẩu của bạn mới được thay đổi. Vui lòng đăng nhập lại.",
          401,
        ),
      );
    }

    // 5. Mọi thứ an toàn -> Đưa toàn bộ thông tin User vào Request
    req.user = currentUser;

    // Cấp quyền đi tiếp vào Controller
    next();
  } catch (error) {
    // Bắt lỗi cụ thể của JWT để báo lỗi thân thiện thay vì báo lỗi server 500
    if (error.name === "JsonWebTokenError") {
      return next(
        new AppError(
          "Phiên đăng nhập không hợp lệ. Vui lòng đăng nhập lại!",
          401,
        ),
      );
    }
    if (error.name === "TokenExpiredError") {
      return next(
        new AppError(
          "Phiên đăng nhập đã hết hạn. Vui lòng đăng nhập lại!",
          401,
        ),
      );
    }
    // Các lỗi khác đẩy xuống trạm xử lý lỗi chung
    next(error);
  }
};

/**
 * @description VÒNG 2: Phân quyền truy cập (Authorization)
 * Kiểm tra xem người dùng có Role phù hợp để gọi API này không
 * @param  {...String} roles - Danh sách các quyền được phép (VD: 'ADMIN', 'MODERATOR')
 */
export const restrictTo = (...roles) => {
  return (req, res, next) => {
    // req.user chắc chắn đã tồn tại vì hàm này luôn đứng SAU hàm protect
    if (!roles.includes(req.user.role)) {
      return next(
        new AppError("Bạn không có quyền thực hiện hành động này!", 403),
      );
    }

    // Có quyền -> Đi tiếp vào Controller
    next();
  };
};
