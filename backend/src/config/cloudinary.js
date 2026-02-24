import { v2 as cloudinary } from "cloudinary";
import dotenv from "dotenv";

// Load biến môi trường (phòng trường hợp module này được gọi độc lập)
dotenv.config();

// Kiểm tra xem biến môi trường đã có đủ chưa
if (
  !process.env.CLOUDINARY_CLOUD_NAME ||
  !process.env.CLOUDINARY_API_KEY ||
  !process.env.CLOUDINARY_API_SECRET
) {
  console.error(
    "[CLOUDINARY]: 🔴 Thiếu thông tin cấu hình Cloudinary trong file .env",
  );
  process.exit(1);
}

// Cấu hình Cloudinary
cloudinary.config({
  cloud_name: process.env.CLOUDINARY_CLOUD_NAME,
  api_key: process.env.CLOUDINARY_API_KEY,
  api_secret: process.env.CLOUDINARY_API_SECRET,
  // Tùy chọn bảo mật: Bắt buộc dùng HTTPS cho mọi URL trả về
  secure: true,
});

export default cloudinary;
