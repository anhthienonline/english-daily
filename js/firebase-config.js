// Cấu hình web của Firebase (không phải bí mật: ai mở trang cũng thấy được; dữ liệu được bảo vệ bằng Security Rules).
// Để null = tắt đăng nhập / đồng bộ. App vẫn học bình thường, chỉ lưu trên máy này.
// Cách lấy: Firebase console → Project settings → Your apps → Web app → SDK setup and configuration → Config.
export const FIREBASE = null;
/* Ví dụ:
export const FIREBASE = {
  apiKey: 'AIza...',
  authDomain: 'ten-project.firebaseapp.com',
  projectId: 'ten-project',
  appId: '1:123:web:abc',
};
*/
