import { z } from "zod";

export const registerSchema = z.object({
  body: z.object({
    fullName: z
      .string({ required_error: "Họ và tên là bắt buộc" })
      .trim()
      .min(3, "Họ và tên phải có ít nhất 3 ký tự")
      .max(50, "Họ và tên không được vượt quá 50 ký tự"),
    email: z
      .string({ required_error: "Email là bắt buộc" })
      .trim()
      .email("Email không đúng định dạng (VD: ten@gmail.com)"),
    password: z
      .string({ required_error: "Mật khẩu là bắt buộc" })
      .min(8, "Mật khẩu phải có ít nhất 8 ký tự"),
  }),
});

export const verifyOtpSchema = z.object({
  body: z.object({
    email: z
      .string({ required_error: "Email là bắt buộc" })
      .trim()
      .email("Email không đúng định dạng"),
    otp: z
      .string({ required_error: "Mã xác thực là bắt buộc" })
      .length(6, "Mã xác thực phải bao gồm đúng 6 chữ số"),
  }),
});

export const loginSchema = z.object({
  body: z.object({
    email: z
      .string({ required_error: "Vui lòng nhập email" })
      .trim()
      .email("Email không đúng định dạng"),
    password: z
      .string({ required_error: "Vui lòng nhập mật khẩu" })
      .min(1, "Mật khẩu không được để trống"), // Chỉ cần kiểm tra có nhập hay không
  }),
});

export const resendOtpSchema = z.object({
  body: z.object({
    email: z
      .string({ required_error: "Email là bắt buộc" })
      .trim()
      .email("Email không đúng định dạng"),
  }),
});