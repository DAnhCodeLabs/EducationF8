import nodemailer from "nodemailer";

/**
 * @description Class dịch vụ gửi email chuẩn OOP cho toàn hệ thống
 */
export default class EmailService {
  /**
   * @param {Object} user - Chứa thông tin người nhận { email, fullName }
   */
  constructor(user) {
    this.to = user.email;
    // Lấy tên gọi (tên đầu tiên) hoặc gọi chung là "Học viên"
    this.name = user.fullName;
    this.from = `F8 - Học lập trình để đi làm <${process.env.EMAIL_FROM}>`;
  }

  /**
   * @description Hàm private tạo cổng kết nối (Transporter)
   */
  _newTransport() {
    return nodemailer.createTransport({
      host: process.env.SMTP_HOST,
      port: process.env.SMTP_PORT,
      auth: {
        user: process.env.SMTP_USER,
        pass: process.env.SMTP_PASS,
      },
    });
  }

  /**
   * @description Hàm private thực thi gửi email
   * @param {String} subject - Tiêu đề email
   * @param {String} content - Nội dung HTML (Tạm thời là string, sau này gắn template engine)
   */
  async _send(subject, content) {
    const mailOptions = {
      from: this.from,
      to: this.to,
      subject: subject,
      html: content,
    };

    // Bắn email đi
    await this._newTransport().sendMail(mailOptions);
  }

  // ==========================================
  // NHÓM 1: XÁC THỰC & BẢO MẬT
  // ==========================================

  // 1. Gửi mã OTP / Link xác thực tài khoản
  async sendVerificationEmail(otpOrLink) {
    const subject = "Mã xác thực tài khoản F8 của bạn";

    // Sử dụng Template Literal, cấu trúc Table + Inline CSS để đảm bảo hiển thị đồng nhất trên mọi Email Client (Gmail, Outlook...)
    const content = `
      <!DOCTYPE html>
      <html>
      <head>
        <meta charset="UTF-8">
        <meta name="viewport" content="width=device-width, initial-scale=1.0">
      </head>
      <body style="margin: 0; padding: 0; font-family: 'Helvetica Neue', Helvetica, Arial, sans-serif; background-color: #f4f7fa; color: #333333;">
        <table width="100%" border="0" cellspacing="0" cellpadding="0" style="background-color: #f4f7fa; padding: 40px 10px;">
          <tr>
            <td align="center">
              <table width="600" border="0" cellspacing="0" cellpadding="0" style="background-color: #ffffff; border-radius: 8px; overflow: hidden; box-shadow: 0 4px 15px rgba(0,0,0,0.05); max-width: 600px; width: 100%;">

                <!-- Header -->
                <tr>
                  <td align="center" style="padding: 30px 40px; border-bottom: 1px solid #f0f0f0;">
                    <!-- Nếu có logo dạng URL public, thay thế thẻ h1 bằng thẻ img: <img src="URL_LOGO" alt="F8 Logo" style="height: 40px; display: block;" /> -->
                    <h1 style="margin: 0; color: #f05123; font-size: 28px; font-weight: 800; letter-spacing: 1px;">F8</h1>
                  </td>
                </tr>

                <!-- Body Content -->
                <tr>
                  <td style="padding: 40px;">
                    <h2 style="margin-top: 0; font-size: 20px; color: #111111; font-weight: 600;">Xin chào ${this.name},</h2>
                    <p style="font-size: 16px; line-height: 1.6; color: #444444; margin-bottom: 24px;">
                      Chúng tôi nhận được yêu cầu xác thực tài khoản từ bạn. Dưới đây là mã xác thực (OTP) dành cho bạn:
                    </p>

                    <!-- OTP Box -->
                    <div style="text-align: center; margin: 35px 0;">
                      <span style="display: inline-block; padding: 18px 36px; background-color: #fdf5f3; border: 1px dashed #f05123; border-radius: 6px; font-size: 34px; font-weight: bold; letter-spacing: 8px; color: #f05123;">
                        ${otpOrLink}
                      </span>
                    </div>

                    <!-- Security Warnings -->
                    <p style="font-size: 15px; line-height: 1.6; color: #555555; margin-bottom: 12px;">
                      ⏳ Mã này chỉ có hiệu lực trong vòng <strong>15 phút</strong>.
                    </p>
                    <p style="font-size: 15px; line-height: 1.6; color: #d9534f; margin-bottom: 30px; font-weight: 500;">
                      ⚠️ Tuyệt đối <strong>KHÔNG</strong> chia sẻ mã này cho bất kỳ ai, kể cả nhân viên F8, để bảo vệ an toàn cho tài khoản của bạn.
                    </p>

                    <hr style="border: none; border-top: 1px solid #eeeeee; margin: 30px 0;" />

                    <p style="font-size: 14px; line-height: 1.5; color: #888888; margin: 0;">
                      Nếu bạn không thực hiện yêu cầu này, vui lòng bỏ qua email này hoặc liên hệ ngay với bộ phận hỗ trợ để được bảo vệ.
                    </p>
                  </td>
                </tr>

                <!-- Footer -->
                <tr>
                  <td style="background-color: #f9fafb; padding: 20px 40px; text-align: center; border-top: 1px solid #eeeeee;">
                    <p style="margin: 0; font-size: 13px; color: #888888;">
                      © ${new Date().getFullYear()} F8 - Học lập trình để đi làm. Tất cả các quyền được bảo lưu.
                    </p>
                    <p style="margin: 6px 0 0 0; font-size: 13px; color: #888888;">
                      Hỗ trợ: <a href="mailto:support@f8.edu.vn" style="color: #f05123; text-decoration: none;">support@f8.edu.vn</a>
                    </p>
                  </td>
                </tr>

              </table>
            </td>
          </tr>
        </table>
      </body>
      </html>
    `;

    await this._send(subject, content);
  }

  // 2. Email chào mừng thành viên mới
  async sendWelcomeEmail() {
    const subject =
      "Chào mừng bạn đến với F8 - Nền tảng học lập trình thực chiến!";
    const content = `<!DOCTYPE html>
<html>
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>Preview Welcome Email</title>
</head>
<body style="margin: 0; padding: 0; font-family: 'Helvetica Neue', Helvetica, Arial, sans-serif; background-color: #f4f7fa; color: #333333;">
  <table width="100%" border="0" cellspacing="0" cellpadding="0" style="background-color: #f4f7fa; padding: 40px 10px;">
    <tr>
      <td align="center">
        <table width="600" border="0" cellspacing="0" cellpadding="0" style="background-color: #ffffff; border-radius: 12px; overflow: hidden; box-shadow: 0 5px 20px rgba(0,0,0,0.05); max-width: 600px; width: 100%;">

          <!-- Header -->
          <tr>
            <td align="center" style="padding: 45px 40px; background: linear-gradient(135deg, #f05123 0%, #d84315 100%);">
              <h1 style="margin: 0; color: #ffffff; font-size: 42px; font-weight: 900; letter-spacing: 3px; text-shadow: 0 2px 4px rgba(0,0,0,0.2);">F8</h1>
              <p style="margin: 12px 0 0 0; color: rgba(255, 255, 255, 0.95); font-size: 16px; font-weight: 500; letter-spacing: 0.5px; text-transform: uppercase;">Học lập trình để đi làm</p>
            </td>
          </tr>

          <!-- Body Content -->
          <tr>
            <td style="padding: 45px 40px 30px 40px;">
              <h2 style="margin-top: 0; font-size: 26px; color: #111111; font-weight: 700; text-align: center;">Tuyệt vời! Chào mừng ${this.name} 🎉</h2>
              <p style="font-size: 16px; line-height: 1.7; color: #444444; margin-bottom: 25px; text-align: center;">
                Cảm ơn bạn đã tin tưởng và chính thức gia nhập cộng đồng hơn 1 triệu lập trình viên tại F8. Chúng tôi rất vinh dự được đồng hành cùng bạn trên con đường chinh phục sự nghiệp IT.
              </p>

              <!-- Highlight Box (Next Steps) -->
              <table width="100%" border="0" cellspacing="0" cellpadding="0" style="background-color: #fdfaf9; border-left: 4px solid #f05123; border-radius: 0 8px 8px 0; margin-bottom: 35px;">
                <tr>
                  <td style="padding: 25px;">
                    <h3 style="margin: 0 0 15px 0; font-size: 18px; color: #111111;">🚀 Hành trình của bạn bắt đầu từ đây:</h3>

                    <table width="100%" border="0" cellspacing="0" cellpadding="0">
                      <tr>
                        <td width="30" valign="top" style="padding-bottom: 12px; font-size: 16px;">1️⃣</td>
                        <td valign="top" style="padding-bottom: 12px; font-size: 15px; line-height: 1.5; color: #444444;"><strong>Chọn lộ trình phù hợp:</strong> Front-end, Back-end hay Mobile. Đi từ cơ bản đến nâng cao.</td>
                      </tr>
                      <tr>
                        <td width="30" valign="top" style="padding-bottom: 12px; font-size: 16px;">2️⃣</td>
                        <td valign="top" style="padding-bottom: 12px; font-size: 15px; line-height: 1.5; color: #444444;"><strong>Tham gia cộng đồng:</strong> Giao lưu, hỏi đáp và chia sẻ kiến thức cùng hàng trăm ngàn học viên khác.</td>
                      </tr>
                      <tr>
                        <td width="30" valign="top" style="font-size: 16px;">3️⃣</td>
                        <td valign="top" style="font-size: 15px; line-height: 1.5; color: #444444;"><strong>Kiên trì mỗi ngày:</strong> Code không khó, chỉ cần bạn không bỏ cuộc.</td>
                      </tr>
                    </table>
                  </td>
                </tr>
              </table>

              <!-- CTA Button -->
              <table border="0" cellspacing="0" cellpadding="0" style="margin: 0 auto;">
                <tr>
                  <td align="center" style="border-radius: 50px; background-color: #f05123; box-shadow: 0 4px 15px rgba(240, 81, 35, 0.3);">
                    <a href="https://fullstack.edu.vn" target="_blank" style="display: inline-block; padding: 16px 45px; font-family: 'Helvetica Neue', Helvetica, Arial, sans-serif; font-size: 18px; color: #ffffff; text-decoration: none; font-weight: bold; border-radius: 50px;">Bắt đầu học ngay</a>
                  </td>
                </tr>
              </table>
            </td>
          </tr>

          <!-- Community Banner -->
          <tr>
            <td style="padding: 0 40px 40px 40px;">
              <hr style="border: none; border-top: 1px solid #eeeeee; margin: 0 0 25px 0;" />
              <table width="100%" border="0" cellspacing="0" cellpadding="0" style="background-color: #f0f7ff; border-radius: 8px;">
                <tr>
                  <td style="padding: 20px; text-align: center;">
                    <p style="font-size: 15px; line-height: 1.6; color: #0056b3; margin: 0;">
                      💡 <strong>Bạn có thắc mắc?</strong> Tham gia ngay <a href="https://www.facebook.com/groups/649972919142215" target="_blank" style="color: #f05123; text-decoration: none; font-weight: bold;">Group Facebook F8</a> để được hỗ trợ 24/7.
                    </p>
                  </td>
                </tr>
              </table>
            </td>
          </tr>

          <!-- Footer -->
          <tr>
            <td style="background-color: #f9fafb; padding: 30px 40px; text-align: center; border-top: 1px solid #eeeeee;">
              <p style="margin: 0; font-size: 13px; color: #888888; line-height: 1.6;">
                © 2026 F8 - Học lập trình để đi làm. Tất cả các quyền được bảo lưu.
              </p>
              <p style="margin: 10px 0 0 0; font-size: 13px; color: #888888; line-height: 1.6;">
                Bạn nhận được email này vì đã đăng ký tài khoản tại <a href="https://fullstack.edu.vn" style="color: #f05123; text-decoration: none;">fullstack.edu.vn</a>.<br/>
                Hỗ trợ kỹ thuật: <a href="mailto:support@f8.edu.vn" style="color: #f05123; text-decoration: none;">support@f8.edu.vn</a>
              </p>
            </td>
          </tr>

        </table>
      </td>
    </tr>
  </table>
</body>
</html>`;
    await this._send(subject, content);
  }

  // 3. Email khôi phục mật khẩu
  async sendPasswordReset(otpOrLink) {
    const subject = "Yêu cầu đặt lại mật khẩu - F8";
    const content = `
            <h2>Chào ${this.name},</h2>
            <p>Bạn vừa yêu cầu đặt lại mật khẩu. Vui lòng click vào link bên dưới để thiết lập mật khẩu mới (có hiệu lực 10 phút):</p>
             ${otpOrLink}
            <p>Nếu bạn không thực hiện yêu cầu này, hãy bỏ qua email này.</p>
        `;
    await this._send(subject, content);
  }

  // 4. Email cảnh báo bảo mật
  async sendSecurityAlert(deviceInfo, ipAddress) {
    const subject = "[CẢNH BÁO] Đăng nhập từ thiết bị lạ - F8";
    const content = `
            <h2>Cảnh báo bảo mật, ${this.name}!</h2>
            <p>Tài khoản của bạn vừa được đăng nhập từ một thiết bị mới.</p>
            <ul>
                <li>Thiết bị: ${deviceInfo}</li>
                <li>IP: ${ipAddress}</li>
            </ul>
            <p>Nếu không phải bạn, hãy đổi mật khẩu ngay lập tức!</p>
        `;
    await this._send(subject, content);
  }

  // ==========================================
  // NHÓM 2: HÀNH TRÌNH HỌC TẬP
  // ==========================================

  // 5. Email thông báo đăng ký khóa học
  async sendCourseEnrollment(courseName, courseUrl) {
    const subject = `Bạn đã đăng ký thành công khóa học: ${courseName}`;
    const content = `
            <h2>Chúc mừng ${this.name},</h2>
            <p>Bạn đã đăng ký thành công khóa học <strong>${courseName}</strong>.</p>
            <p>Hành trình ngàn dặm bắt đầu từ bước chân đầu tiên. Hãy vào học ngay nào!</p>
            <a href="${courseUrl}">Vào bài học đầu tiên</a>
        `;
    await this._send(subject, content);
  }

  // 6. Email cấp chứng chỉ hoàn thành
  async sendCourseCompletion(courseName, certificateUrl) {
    const subject = `🏆 Chúc mừng bạn đã hoàn thành khóa học: ${courseName}`;
    const content = `
            <h2>Tuyệt vời quá ${this.name} ơi!</h2>
            <p>Bạn đã xuất sắc hoàn thành 100% khóa học <strong>${courseName}</strong>.</p>
            <p>Đây là chứng chỉ của bạn, hãy tải về và khoe thành tích với bạn bè nhé:</p>
            <a href="${certificateUrl}">Tải Chứng Chỉ</a>
        `;
    await this._send(subject, content);
  }

  // ==========================================
  // NHÓM 3: THANH TOÁN (BILLING)
  // ==========================================

  // 7. Email gửi biên lai thanh toán khóa PRO
  async sendPaymentReceipt(orderId, planName, amount) {
    const subject = "Biên lai thanh toán thành công - F8 PRO";
    const content = `
            <h2>Cảm ơn ${this.name} đã nâng cấp tài khoản!</h2>
            <p>Thanh toán của bạn đã được xác nhận thành công.</p>
            <ul>
                <li>Mã đơn hàng: ${orderId}</li>
                <li>Gói dịch vụ: ${planName}</li>
                <li>Số tiền: ${amount} VNĐ</li>
            </ul>
            <p>Quyền lợi PRO của bạn đã được kích hoạt. Chúc bạn học tốt!</p>
        `;
    await this._send(subject, content);
  }
}
