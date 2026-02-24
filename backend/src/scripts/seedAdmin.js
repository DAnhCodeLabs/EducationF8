import mongoose from "mongoose";
import dotenv from "dotenv";
import User from "../models/user.model.js";

// Nạp biến môi trường để lấy MONGODB_URI
dotenv.config();

/**
 * @description Script tự động khởi tạo tài khoản Admin gốc cho hệ thống
 */
const seedAdmin = async () => {
  try {
    // 1. Kết nối Database
    await mongoose.connect(process.env.MONGODB_URI);
    console.log("[SEEDER]: 🟢 Đã kết nối Database thành công.");

    // 2. Thông tin Admin mặc định (Bạn có thể đổi theo ý muốn)
    const adminData = {
      fullName: "Quản Trị Viên Hệ Thống",
      email: "admin@f8clone.edu.vn",
      password: "AdminPassword123!", // Mật khẩu an toàn
      username: "super_admin_f8",
      role: "ADMIN", // Cấp quyền Admin
      status: "ACTIVE", // Bỏ qua bước PENDING
      isEmailVerified: true, // Bỏ qua bước xác thực Email OTP
    };

    // 3. Kiểm tra xem Admin này đã tồn tại chưa
    const existingAdmin = await User.findOne({ email: adminData.email });

    if (existingAdmin) {
      console.log(
        "[SEEDER]: 🟡 Tài khoản Admin này đã tồn tại trong hệ thống. Không cần tạo lại.",
      );
      process.exit(0);
    }

    // 4. Tạo tài khoản Admin mới (Mongoose Hook pre-save sẽ tự động băm mật khẩu này)
    await User.create(adminData);
    console.log(
      "[SEEDER]: 🟢 Tuyệt vời! Đã khởi tạo thành công tài khoản ADMIN.",
    );
    console.log(
      `[SEEDER]: Email: ${adminData.email} | Mật khẩu: ${adminData.password}`,
    );

    // 5. Ngắt kết nối và thoát
    process.exit(0);
  } catch (error) {
    console.error("[SEEDER]: 🔴 Lỗi khởi tạo Admin:", error);
    process.exit(1);
  }
};

// Thực thi hàm
seedAdmin();
