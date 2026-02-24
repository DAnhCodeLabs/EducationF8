// Trả về lỗi chi tiết dành cho lập trình viên (Môi trường Dev)
const sendErrorDev = (err, res) => {
  res.status(err.statusCode).json({
    status: err.status,
    message: err.message,
    error: err,
    stack: err.stack, // Dấu vết lỗi để fix bug
  });
};

// Trả về lỗi an toàn dành cho người dùng (Môi trường Production)
const sendErrorProd = (err, res) => {
  // Nếu là lỗi mình đã lường trước (isOperational = true) -> Cho người dùng xem message
  if (err.isOperational) {
    res.status(err.statusCode).json({
      status: err.status,
      message: err.message,
    });
  }
  // Nếu là lỗi lạ do code hoặc thư viện (Bug rò rỉ) -> Giấu kỹ, không cho hacker thấy
  else {
    console.error("💥 LỖI NGHIÊM TRỌNG (BUG CHƯA BẮT):", err);
    res.status(500).json({
      status: "error",
      message: "Đã có lỗi xảy ra từ phía máy chủ!",
    });
  }
};

/**
 * @description Middleware bắt lỗi toàn cục cho Express
 */
export const globalErrorHandler = (err, req, res, next) => {
  err.statusCode = err.statusCode || 500;
  err.status = err.status || "error";

  if (process.env.NODE_ENV === "development") {
    sendErrorDev(err, res);
  } else {
    // Clone object lỗi để xử lý an toàn
    let error = { ...err, message: err.message, name: err.name };

    // (Sau này chúng ta sẽ bổ sung các bộ lọc lỗi Mongoose/JWT ở đây)
    // VD: Lỗi trùng email MongoDB, Lỗi Token hết hạn...

    sendErrorProd(error, res);
  }
};
