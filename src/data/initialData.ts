import { Exam, Question, User, Feedback, ExamPeriod, GeneralKnowledgeGroup } from '../types';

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

export const DEFAULT_GENERAL_GROUPS: GeneralKnowledgeGroup[] = [
  {
    id: 'group_a',
    name: 'A - Quản lý',
    generalQuestions: 25,
    topicsBreakdown: {
      'Mô hình tổ chức, điều lệ, văn hóa': 3,
      'Sản phẩm dịch vụ': 4,
      'Nội quy lao động': 2,
      'Kỹ năng quản lý lãnh đạo': 5,
      'Pháp luật liên quan đến hoạt động ngân hàng': 4,
      'Kỹ năng giao tiếp, chăm sóc và phát triển khách hàng': 4,
      'Chuyển đổi số': 3,
    },
  },
  {
    id: 'group_b',
    name: 'B - Tín dụng / Thẩm định / Xử lý nợ / Kế toán / TTQT / ',
    generalQuestions: 25,
    topicsBreakdown: {
      'Mô hình tổ chức, điều lệ, văn hóa': 3,
      'Sản phẩm dịch vụ': 4,
      'Nội quy lao động': 3,
      'Pháp luật liên quan đến hoạt động ngân hàng': 4,
      'Kỹ năng giao tiếp, chăm sóc và phát triển khách hàng': 5,
      'Tiêu chuẩn phong cách giao dịch': 3,
      'Chuyển đổi số': 3,
    },
  },
  {
    id: 'group_c',
    name: 'C - KHQLRR / KTGS / CNTT / NS / VT-LT / Pháp chế / Hành chính / XDCB / Kiểm ngân',
    generalQuestions: 25,
    topicsBreakdown: {
      'Mô hình tổ chức, điều lệ, văn hóa': 3,
      'Sản phẩm dịch vụ': 5,
      'Nội quy lao động': 3,
      'Pháp luật liên quan đến hoạt động ngân hàng': 4,
      'Kỹ năng giao tiếp, chăm sóc và phát triển khách hàng': 5,
      'Chuyển đổi số': 5,
    },
  },
];

export const INITIAL_EXAMS: Exam[] = [];

export const INITIAL_QUESTIONS: Question[] = [];

