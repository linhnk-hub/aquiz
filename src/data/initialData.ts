import { Exam, Question, User, Feedback, ExamPeriod } from '../types';

export const INITIAL_USERS: User[] = [
  {
    id: 'usr_admin',
    email: 'linhnguyenkhanh3@agribank.com.vn',
    fullName: 'Linh Nguyễn Khánh (Admin)',
    phone: '0901234567',
    branch: 'Trụ sở chính (IPCAS: 001)',
    role: 'admin',
    createdAt: '2026-01-01',
  },
  {
    id: 'usr_user1',
    email: 'nguyenvana@agribank.com.vn',
    fullName: 'Nguyễn Văn A',
    phone: '0987654321',
    branch: 'Chi nhánh Hà Nội I (IPCAS: 102)',
    role: 'user',
    createdAt: '2026-02-01',
  },
];

export const TARGET_AUDIENCE_SINGLE = '+ Lao động giữ chức danh chức vụ';
export const TARGET_AUDIENCE_GROUP_LABEL = '+ Lao động chuyên môn nghiệp vụ';
export const TARGET_AUDIENCE_GROUP_ITEMS = [
  '- Tín dụng KHDN',
  '- Tín dụng KHCN',
  '- Thẩm định',
  '- Kế toán GDNB',
  '- Kế toán GDKH',
  '- TTQT & Tài trợ TM',
  '- Xử lý nợ',
  '- Kế hoạch & QLRR',
  '- Kiểm tra giám sát nội bộ',
  '- Công nghệ thông tin',
  '- Nhân sự tiền lương',
  '- Pháp chế',
  '- Xây dựng cơ bản',
  '- Quản trị hành chính',
  '- Văn thư - Lễ tân',
  '- Kiểm ngân',
];

export const INITIAL_EXAMS: Exam[] = [];

export const INITIAL_EXAM_PERIODS: ExamPeriod[] = [
  {
    id: 'period_1_2026',
    title: 'Kỳ thi định kỳ số 1 năm 2026',
    type: 'periodic',
    year: 2026,
    periodNumber: 1,
    startDate: '2026-04-01',
    endDate: '2026-04-30',
    status: 'active',
    notes: 'Kỳ thi nghiệp vụ định kỳ 6 tháng đầu năm cho toàn thể cán bộ.'
  },
  {
    id: 'period_2_2026',
    title: 'Kỳ thi định kỳ số 2 năm 2026',
    type: 'periodic',
    year: 2026,
    periodNumber: 2,
    startDate: '2026-10-01',
    endDate: '2026-10-31',
    status: 'upcoming',
    notes: 'Kỳ thi nghiệp vụ định kỳ 6 tháng cuối năm.'
  },
  {
    id: 'period_ind_1',
    title: 'Kỳ thi riêng lẻ - Khảo sát Tín dụng chuyên sâu',
    type: 'individual',
    year: 2026,
    startDate: '2026-05-10',
    endDate: '2026-05-15',
    status: 'upcoming',
    notes: 'Kỳ thi đánh giá năng lực cán bộ tín dụng mới tuyển dụng.'
  }
];

export const INITIAL_QUESTIONS: Question[] = [];

export const INITIAL_FEEDBACK: Feedback[] = [
  {
    id: 'fb_1',
    userId: 'usr_user1',
    userEmail: 'nguyenvana@agribank.com.vn',
    userName: 'Nguyễn Văn A',
    content: 'Đề thi phần tín dụng rất sát với thực tế nghiệp vụ.',
    type: 'suggestion',
    createdAt: '2026-03-02',
    status: 'pending'
  }
];
