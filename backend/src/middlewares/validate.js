import { ZodError } from "zod";
import AppError from "../utils/AppError.js";

/**
 * @description Middleware kiểm tra dữ liệu đầu vào sử dụng Zod
 * @param {Object} schema - Zod schema chứa cấu trúc dữ liệu mong muốn
 * @returns {Function} Express middleware function
 */
export const validate = (schema) => async (req, res, next) => {
  try {
    // Ép dữ liệu từ Request vào khuôn Zod
    const validData = await schema.parseAsync({
      body: req.body,
      query: req.query,
      params: req.params,
    });

    // 1. Gán lại body bình thường (Vì Express không khóa object body)
    if (validData.body) {
      req.body = validData.body;
    }

    // 2. Gán lại query an toàn (Bypass lỗi Getter của Express)
    if (validData.query) {
      // Xóa hết keys cũ
      Object.keys(req.query).forEach((key) => delete req.query[key]);
      // Nhét dữ liệu sạch đã được Zod duyệt vào
      Object.assign(req.query, validData.query);
    }

    // 3. Gán lại params an toàn
    if (validData.params) {
      Object.keys(req.params).forEach((key) => delete req.params[key]);
      Object.assign(req.params, validData.params);
    }

    // Dữ liệu chuẩn -> Cho phép đi tiếp vào Controller
    next();
  } catch (error) {
    if (error instanceof ZodError) {
      // Format mảng lỗi của Zod thành chuỗi dễ đọc cho Frontend
      const errorMessages = error.errors
        .map((err) => {
          const field = err.path[err.path.length - 1];
          return `${field}: ${err.message}`;
        })
        .join(", ");

      return next(new AppError(`Dữ liệu không hợp lệ (${errorMessages})`, 400));
    }

    // Lỗi hệ thống khác
    next(error);
  }
};
