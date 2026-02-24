/**
 * @description Class xử lý mọi tác vụ truy vấn danh sách từ Client gửi lên.
 * Biến các tham số trên URL (req.query) thành câu lệnh Mongoose chuẩn.
 */
export default class ApiFeatures {
  /**
   * @param {Object} query - Mongoose Query Object (VD: Course.find())
   * @param {Object} queryString - req.query từ Express (VD: { keyword: 'react', page: 2 })
   */
  constructor(query, queryString) {
    this.query = query;
    this.queryString = queryString;
  }

  // 1. TÌM KIẾM (Search)
  search(searchFields = ["title", "name"]) {
    if (this.queryString.keyword) {
      const keyword = this.queryString.keyword;

      // Tìm kiếm đa trường (VD: Tìm cả trong title và name) bằng Regex (không phân biệt hoa thường)
      const searchQuery = {
        $or: searchFields.map((field) => ({
          [field]: { $regex: keyword, $options: "i" },
        })),
      };

      this.query = this.query.find(searchQuery);
    }
    return this; // Trả về chính nó để nối chuỗi hàm (Method Chaining)
  }

  // 2. LỌC DỮ LIỆU (Filter)
  filter() {
    // Tạo một bản sao của req.query để không làm ảnh hưởng object gốc
    const queryObj = { ...this.queryString };

    // Xóa các tham số chức năng ra khỏi object lọc (chỉ giữ lại các field của DB)
    const excludedFields = ["page", "sort", "limit", "fields", "keyword"];
    excludedFields.forEach((el) => delete queryObj[el]);

    // Xử lý các phép toán: >=, <=, >, <
    // VD client gửi: price[gte]=500000 -> Chuyển thành MongoDB Operator: { price: { $gte: 500000 } }
    let queryStr = JSON.stringify(queryObj);
    queryStr = queryStr.replace(/\b(gte|gt|lte|lt)\b/g, (match) => `$${match}`);

    this.query = this.query.find(JSON.parse(queryStr));
    return this;
  }

  // 3. SẮP XẾP (Sort)
  sort() {
    if (this.queryString.sort) {
      // Client gửi: sort=-price,createdAt -> Chuyển thành Mongoose: sort('-price createdAt')
      const sortBy = this.queryString.sort.split(",").join(" ");
      this.query = this.query.sort(sortBy);
    } else {
      // Mặc định: Bản ghi mới nhất xếp trước
      this.query = this.query.sort("-createdAt");
    }
    return this;
  }

  // 4. GIỚI HẠN TRƯỜNG DỮ LIỆU TRẢ VỀ (Field Limiting)
  limitFields() {
    if (this.queryString.fields) {
      // Client gửi: fields=title,price -> Chuyển thành Mongoose: select('title price')
      const fields = this.queryString.fields.split(",").join(" ");
      this.query = this.query.select(fields);
    } else {
      // Mặc định: Ẩn trường __v (phiên bản do Mongoose tự sinh ra)
      this.query = this.query.select("-__v");
    }
    return this;
  }

  // 5. PHÂN TRANG (Pagination)
  paginate() {
    // Mặc định: trang 1, mỗi trang 10 kết quả
    const page = parseInt(this.queryString.page, 10) || 1;
    const limit = parseInt(this.queryString.limit, 10) || 10;

    // Công thức tính số bản ghi cần bỏ qua (skip)
    const skip = (page - 1) * limit;

    this.query = this.query.skip(skip).limit(limit);
    return this;
  }
}
