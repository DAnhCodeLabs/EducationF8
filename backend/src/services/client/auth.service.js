import AppError from "../../utils/AppError.js";
import EmailService from "../../utils/email.js";
import jwt from "jsonwebtoken";
import User from "../../models/user.model.js";
import crypto from "crypto";
/**
 * @description Hàm tiện ích: Tạo mã OTP 6 số ngẫu nhiên
 */
const generateOTP = () => {
  return crypto.randomInt(100000, 999999).toString();
};

// ==========================================
// 1. NGHIỆP VỤ ĐĂNG KÝ MỚI
// ==========================================
export const registerUser = async (userData) => {
  const { fullName, email, password } = userData;

  // 1. Kiểm tra tồn tại
  const existingUser = await User.findOne({ email });

  if (existingUser) {
    if (existingUser.status === "PENDING") {
      throw new AppError(
        'Tài khoản này đã đăng ký nhưng chưa xác thực. Vui lòng xác thực hoặc chọn "Gửi lại mã OTP".',
        400,
      );
    }
    if (existingUser.status === "ACTIVE") {
      throw new AppError("Email này đã được sử dụng. Vui lòng đăng nhập.", 400);
    }
    throw new AppError("Không thể sử dụng email này để đăng ký.", 403);
  }

  // 2. Khởi tạo dữ liệu
  const otpCode = generateOTP(); // Lưu ý: Nhớ update hàm này thành crypto.randomInt như tôi đã đề xuất
  const otpExpires = new Date(Date.now() + 15 * 60 * 1000);

  const baseUsername = email.split("@")[0];
  const uniqueSuffix = Date.now().toString().slice(-6);
  const username = `${baseUsername}_${uniqueSuffix}`;

  // 3. Lưu vào Database (Bước 1 của Transaction)
  const user = await User.create({
    fullName,
    email,
    password,
    username,
    status: "PENDING",
    verificationOtp: otpCode,
    verificationOtpExpires: otpExpires,
  });

  // 4. Gửi email với cơ chế Rollback (Bước 2 của Transaction)
  try {
    const emailService = new EmailService(user);
    // BẮT BUỘC DÙNG AWAIT để biết chắc email đã rời khỏi server
    await emailService.sendVerificationEmail(otpCode);
  } catch (error) {
    // LOG LỖI ĐỂ TRACE BUG TRÊN SERVER
    console.error("[CRITICAL] Lỗi gửi mail OTP đăng ký:", error.message);

    // THỰC HIỆN ROLLBACK: Xóa user vừa tạo để DB sạch sẽ
    await User.findByIdAndDelete(user._id);

    // NÉM LỖI CHO FRONTEND ĐỂ HIỂN THỊ TOAST/ALERT
    throw new AppError(
      "Không thể gửi email xác thực lúc này. Vui lòng thử lại sau.",
      500,
    );
  }

  return {
    message: "Đăng ký thành công! Vui lòng kiểm tra email để lấy mã xác thực.",
    email: user.email,
  };
};

// ==========================================
// 2. NGHIỆP VỤ XÁC THỰC OTP
// ==========================================
export const verifyEmailOtp = async (data) => {
  const { email, otp } = data;

  const session = await mongoose.startSession();
  try {
    session.startTransaction();

    const user = await User.findOne({ email })
      .select("+verificationOtp +verificationOtpExpires")
      .session(session);

    if (!user) throw new AppError("Không tìm thấy tài khoản.", 404);
    if (user.status !== "PENDING")
      throw new AppError("Tài khoản đã xác thực hoặc bị khóa.", 400);
    if (
      !user.verificationOtpExpires ||
      user.verificationOtpExpires < new Date()
    ) {
      throw new AppError("Mã xác thực đã hết hạn.", 400);
    }
    if (!(await user.correctOtp(otp))) {
      throw new AppError("Mã xác thực không đúng.", 400);
    }

    user.status = "ACTIVE";
    user.verificationOtp = undefined;
    user.verificationOtpExpires = undefined;
    user.isEmailVerified = true;
    await user.save({ session, validateBeforeSave: false });

    await session.commitTransaction();
    return { message: "Xác thực thành công! Bạn có thể đăng nhập ngay." };
  } catch (error) {
    await session.abortTransaction();
    throw error;
  } finally {
    session.endSession();
  }
};
// ==========================================
// 3. NGHIỆP VỤ GỬI LẠI OTP
// ==========================================
export const resendEmailOtp = async (email) => {
  const user = await User.findOne({ email });

  if (!user) throw new AppError("Không tìm thấy tài khoản với email này.", 404);
  if (user.status !== "PENDING")
    throw new AppError(
      "Tài khoản này đã được xác thực. Vui lòng đăng nhập.",
      400,
    );

  // Tạo mã mới
  const otpCode = generateOTP();
  const otpExpires = new Date(Date.now() + 15 * 60 * 1000);

  user.verificationOtp = otpCode;
  user.verificationOtpExpires = otpExpires;
  await user.save({ validateBeforeSave: false });

  // Gửi lại email
  try {
    const emailService = new EmailService(user);
    await emailService.sendVerificationEmail(otpCode);
  } catch (error) {
    console.error("[CRITICAL] Lỗi gửi lại mail OTP:", error.message);
    // Ném lỗi để chặn Frontend thông báo "Gửi thành công" sai sự thật
    throw new AppError(
      "Hệ thống gửi mail đang gặp sự cố. Vui lòng thử lại sau vài phút.",
      500,
    );
  }

  return { message: "Mã xác thực mới đã được gửi đến email của bạn." };
};

/**
 * @description Hàm tiện ích tạo JWT Token (Chỉ dùng nội bộ trong file này)
 */
const signToken = (user) => {
  // Nhét id và role vào vé (payload) để sau này Middleware phân quyền đọc được
  return jwt.sign(
    { id: user._id, role: user.role, isPro: user.isPro },
    process.env.JWT_SECRET,
    { expiresIn: process.env.JWT_EXPIRES_IN },
  );
};

/**
 * @description Xử lý logic đăng nhập, cấp phát Token
 */
export const loginUser = async (data) => {
  const { email, password } = data;

  // 1. Tìm user theo email.
  // LƯU Ý: Phải dùng .select('+password') vì trong Model ta đã cài đặt ẩn password mặc định
  const user = await User.findOne({ email }).select("+password");

  // 2. Kịch bản: Sai email HOẶC sai mật khẩu (Gộp chung để bảo mật)
  if (!user || !(await user.correctPassword(password, user.password))) {
    throw new AppError("Email hoặc mật khẩu không chính xác.", 401);
  }

  // 3. Kịch bản: Đăng nhập nhầm luồng (Tài khoản tạo bằng Google/Github)
  if (user.authProvider !== "LOCAL") {
    throw new AppError(
      `Tài khoản này được liên kết với ${user.authProvider}. Vui lòng chọn đúng phương thức đăng nhập.`,
      400,
    );
  }

  // 4. Kịch bản: Kiểm tra trạng thái tài khoản
  if (user.status === "PENDING") {
    throw new AppError(
      "Tài khoản của bạn chưa được xác thực. Vui lòng kiểm tra email để kích hoạt.",
      403,
    );
  }
  if (user.status === "BANNED") {
    throw new AppError(
      "Tài khoản của bạn đã bị khóa do vi phạm chính sách của hệ thống.",
      403,
    );
  }

  // 5. Cấp phát Thẻ (Token)
  const token = signToken(user);

  await User.updateOne(
    { _id: user._id },
    { $set: { lastLoginAt: Date.now() } },
  );
  const userObj = user.toObject();
  delete userObj.password;

  const userDTO = {
    id: user._id,
    fullName: user.fullName,
    email: user.email,
    username: user.username,
    avatar: user.avatar,
    role: user.role,
    isPro: user.isPro,
  };

  return { user: userDTO, token };
};
