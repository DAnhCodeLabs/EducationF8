/**
 * @description Hàm chuẩn hóa cấu trúc JSON trả về cho Client
 * @param {Object} res - Đối tượng response của Express
 * @param {Number} statusCode - Mã trạng thái HTTP (200, 201)
 * @param {String} message - Lời nhắn (VD: 'Tạo khóa học thành công')
 * @param {Object|Array} data - Dữ liệu trả về (Khóa học, Bài học, User...)
 */
export const sendSuccess = (res, statusCode, message, data = null) => {
  const responsePayload = {
    status: "success",
    message,
  };

  // Chỉ đính kèm data nếu có dữ liệu thực tế
  if (data) {
    responsePayload.data = data;
  }

  res.status(statusCode).json(responsePayload);
};
