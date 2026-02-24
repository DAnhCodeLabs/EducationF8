/**
 * @description Class chuẩn hóa lỗi cho toàn bộ hệ thống
 * Giúp phân biệt lỗi do người dùng (Operational) và lỗi do bug code (Programming)
 */
class AppError extends Error {
  constructor(message, statusCode) {
    super(message);

    this.statusCode = statusCode;
    // Nếu mã lỗi bắt đầu bằng 4 (400, 401, 403, 404) -> 'fail' (người dùng sai)
    // Nếu mã lỗi bắt đầu bằng 5 (500) -> 'error' (server sai)
    this.status = `${statusCode}`.startsWith("4") ? "fail" : "error";

    // Đánh dấu đây là lỗi hệ thống lường trước được (VD: Sai password, Không tìm thấy bài học)
    // Để phân biệt với các lỗi do code sai (VD: undefined variable)
    this.isOperational = true;

    // Lưu lại dấu vết (Stack Trace) để dễ debug, không bao gồm chính hàm khởi tạo này
    Error.captureStackTrace(this, this.constructor);
  }
}

export default AppError;
