// Cấu hình web của Firebase (không phải bí mật: ai mở trang cũng thấy được; dữ liệu được bảo vệ bằng Security Rules).
// Để null = tắt đăng nhập / đồng bộ. App vẫn học bình thường, chỉ lưu trên máy này.
// Cách lấy: Firebase console → Project settings → Your apps → Web app → SDK setup and configuration → Config.
export const FIREBASE = {
  apiKey: 'AIzaSyCN1aTw4fgUCYeDg4NrJ5ubxY26Q3ZjIgc',
  authDomain: 'english-daily-f90cc.firebaseapp.com',
  projectId: 'english-daily-f90cc',
  storageBucket: 'english-daily-f90cc.firebasestorage.app',
  messagingSenderId: '134550575404',
  appId: '1:134550575404:web:0d1c60dbe2dba47847f489',
};
/* Ví dụ:
export const FIREBASE = {
  apiKey: 'AIza...',
  authDomain: 'ten-project.firebaseapp.com',
  projectId: 'ten-project',
  appId: '1:123:web:abc',
};
*/
