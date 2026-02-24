import mongoose from "mongoose";
import bcrypt from "bcryptjs";

const userSchema = new mongoose.Schema(
  {
    // ==========================================
    // 1. ĐỊNH DANH & XÁC THỰC
    // ==========================================
    email: {
      type: String,
      required: [true, "Email là bắt buộc"],
      unique: true,
      lowercase: true,
      trim: true,
      index: true,
    },
    username: {
      type: String,
      required: [true, "Username là bắt buộc"],
      unique: true,
      trim: true,
    },
    password: {
      type: String,
      // Không bắt buộc vì user có thể đăng nhập bằng Google/Github
      required: false,
      // CỰC KỲ QUAN TRỌNG: Không bao giờ trả về password khi query DB mặc định
      select: false,
    },
    authProvider: {
      type: String,
      enum: ["LOCAL", "GOOGLE", "GITHUB"],
      default: "LOCAL",
    },
    googleId: {
      type: String,
      // sparse: true giúp MongoDB bỏ qua việc check unique nếu field này không tồn tại (Null)
      sparse: true,
      unique: true,
    },
    githubId: {
      type: String,
      sparse: true,
      unique: true,
    },

    // ==========================================
    // 2. HỒ SƠ (PROFILE)
    // ==========================================
    fullName: {
      type: String,
      required: [true, "Họ và tên là bắt buộc"],
      trim: true,
    },
    avatar: {
      type: String,
      default:
        "https://res.cloudinary.com/demo/image/upload/v1312461204/sample.jpg", // Đổi thành URL ảnh mặc định của dự án sau
    },
    bio: {
      type: String,
      default: "",
      maxLength: [250, "Tiểu sử không được vượt quá 250 ký tự"],
    },
    socialLinks: {
      github: { type: String, default: "" },
      facebook: { type: String, default: "" },
      linkedin: { type: String, default: "" },
      website: { type: String, default: "" },
    },

    // ==========================================
    // 3. GAMIFICATION
    // ==========================================
    totalXP: {
      type: Number,
      default: 0,
      min: [0, "Điểm kinh nghiệm không thể âm"],
    },

    // ==========================================
    // 4. QUYỀN & GÓI CƯỚC (MEMBERSHIP)
    // ==========================================
    role: {
      type: String,
      enum: ["USER", "MODERATOR", "ADMIN"],
      default: "USER",
    },
    isPro: {
      type: Boolean,
      default: false,
      // Đánh index để lọc nhanh các user PRO khi cần gửi thông báo khuyến mãi, v.v.
      index: true,
    },
    proExpireAt: {
      type: Date,
      default: null,
    },

    // ==========================================
    // 5. BẢO MẬT & TRẠNG THÁI
    // ==========================================
    status: {
      type: String,
      enum: ["PENDING", "ACTIVE", "BANNED", "DELETED"],
      default: "PENDING",
      index: true,
    },
    isEmailVerified: {
      type: Boolean,
      default: false,
    },
    verificationOtp: {
      type: String,
      select: false,
    },
    verificationOtpExpires: {
      type: Date,
      select: false,
    },
    passwordChangedAt: {
      type: Date,
    },
    lastLoginAt: {
      type: Date,
      default: null,
    },
  },
  {
    // Tự động tạo createdAt và updatedAt
    timestamps: true,
    // Khi convert sang JSON (để trả về Frontend), xóa bỏ các field nhạy cảm hoặc thừa
    toJSON: { virtuals: true },
    toObject: { virtuals: true },
  },
);

// ==========================================
// MIDDLEWARE (HOOKS) CỦA MONGOOSE
// ==========================================

// 1. Hook chạy TRƯỚC KHI LƯU (Pre-save) để mã hóa mật khẩu
userSchema.pre("save", async function () {
  // 2. Chỉ dùng 'return' để thoát hàm sớm (Vì đang là async function)
  if (!this.isModified("password") || !this.password) return;

  this.password = await bcrypt.hash(this.password, 12);

  if (!this.isNew) {
    this.passwordChangedAt = Date.now() - 1000;
  }

  if (this.isModified("verificationOtp") && this.verificationOtp) {
    this.verificationOtp = await bcrypt.hash(this.verificationOtp, 10); // cost 10 đủ an toàn cho OTP 6 số
  }
});

// 2. Hook chạy TRƯỚC KHI QUERY (Pre-find) để tự động ẩn các user đã bị Soft Delete
userSchema.pre(/^find/, function (next) {
  // 'this' đại diện cho câu lệnh query hiện tại
  this.find({ status: { $ne: "DELETED" } });
});

// ==========================================
// CÁC HÀM TIỆN ÍCH CỦA INSTANCE (INSTANCE METHODS)
// ==========================================

// Hàm kiểm tra mật khẩu khi đăng nhập
userSchema.methods.correctPassword = async function (
  candidatePassword,
  userPassword,
) {
  return await bcrypt.compare(candidatePassword, userPassword);
};

// Hàm kiểm tra xem user có đổi mật khẩu sau khi token được cấp hay không (dùng cho Auth Guard)
userSchema.methods.changedPasswordAfter = function (JWTTimestamp) {
  if (this.passwordChangedAt) {
    const changedTimestamp = parseInt(
      this.passwordChangedAt.getTime() / 1000,
      10,
    );
    return JWTTimestamp < changedTimestamp;
  }
  // False nghĩa là KHÔNG đổi mật khẩu
  return false;
};

const User = mongoose.model("User", userSchema);

export default User;
