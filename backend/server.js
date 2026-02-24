import express from "express";
import cors from "cors";
import helmet from "helmet";
import morgan from "morgan";
import dotenv from "dotenv";
import cookieParser from "cookie-parser";

// Import các file cấu hình
import connectDB from "./src/config/database.js";
import { globalErrorHandler } from "./src/middlewares/errorHandler.js";
import AppError from "./src/utils/AppError.js";
import { sendSuccess } from "./src/utils/response.js";
import clientAuthRoutes from "./src/routes/client/auth.routes.js";

// ==========================================
// 1. XỬ LÝ LỖI HỆ THỐNG (Phải đặt trên cùng)
// Bắt các lỗi code JS chưa được handle để tránh crash server âm thầm
// ==========================================
process.on("uncaughtException", (err) => {
  console.error(
    "[SYSTEM]: 🔴 Lỗi hệ thống nghiêm trọng (Uncaught Exception):",
    err.name,
    err.message,
  );
  process.exit(1);
});

// Load biến môi trường
dotenv.config();

// Khởi tạo Express
const app = express();

// Giúp Rate Limiter lấy đúng IP của người dùng khi chạy qua Load Balancer/Nginx
app.set('trust proxy', 1);

// ==========================================
// 2. KẾT NỐI DATABASE
// ==========================================
connectDB();

// ==========================================
// 3. GLOBAL MIDDLEWARES (Bảo mật & Parser)
// ==========================================
app.use(helmet());
app.use(
  cors({
    origin: "http://localhost:3000", // Đổi thành URL Frontend của bạn
    credentials: true,
  }),
);

// Chỉ bật log môi trường dev để tránh rác log ở production
if (process.env.NODE_ENV === "development") {
  app.use(morgan("dev"));
}

app.use(express.json());
app.use(express.urlencoded({ extended: true }));
app.use(cookieParser());

// ==========================================
// 4. MAIN ROUTES (Các API chính của dự án sẽ đặt ở đây)
// ==========================================
// Ví dụ: app.use('/api/v1/users', userRoutes);
// Ví dụ: app.use('/api/v1/courses', courseRoutes);

app.get("/api/v1/health", (req, res) => {
  // Dùng hàm sendSuccess mới tạo
  sendSuccess(res, 200, "Hệ thống Backend F8 Clone đang hoạt động ổn định!");
});

app.use("/api/v1/client/auth", clientAuthRoutes);

app.get("/api/v1/test-error", (req, res, next) => {
  // Giả lập ném ra 1 lỗi (Ví dụ: Không tìm thấy bài học)
  // express-async-handler hoặc next() sẽ tự đẩy nó xuống trạm xử lý lỗi bên dưới
  next(new AppError("Không tìm thấy bài học bạn yêu cầu!", 404));
});

// ==========================================
// 5. CATCH 404 & GLOBAL ERROR HANDLER
// ==========================================
// Bắt lỗi 404
app.use((req, res, next) => {
  next(
    new AppError(
      `Không tìm thấy đường dẫn: ${req.originalUrl} trên máy chủ!`,
      404,
    ),
  );
});

// Xử lý lỗi tập trung
app.use((err, req, res, next) => {
  // Phải lấy err.statusCode (kiểu số), nếu không có thì mặc định là 500
  const statusCode = err.statusCode || 500;

  // Trả về cho Frontend
  res.status(statusCode).json({
    // err.status sẽ chứa chữ 'fail' (lỗi 4xx) hoặc 'error' (lỗi 5xx)
    status: err.status || "error",
    message: err.message || "Lỗi hệ thống nội bộ",
    // Chỉ in ra stack trace nếu đang ở môi trường Dev
    stack: process.env.NODE_ENV === "development" ? err.stack : undefined,
  });
});

// ==========================================
// 6. KHỞI ĐỘNG SERVER & BẮT LỖI PROMISE
// ==========================================
const PORT = process.env.PORT || 5000;

const server = app.listen(PORT, () => {
  console.log(`=================================`);
  console.log(`🚀 Server đang chạy tại cổng: ${PORT}`);
  console.log(`🌍 Môi trường: ${process.env.NODE_ENV}`);
  console.log(`=================================`);
});

// Bắt lỗi Promise bị từ chối (Ví dụ: Lỗi gọi API bên thứ 3)
process.on("unhandledRejection", (err) => {
  console.error(
    "[SYSTEM]: 🔴 Lỗi Promise không xác định (Unhandled Rejection):",
    err.name,
    err.message,
  );
  console.log("[SYSTEM]: ⏳ Đang tắt server an toàn...");
  server.close(() => {
    process.exit(1);
  });
});
