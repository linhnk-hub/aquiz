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

const DETAILED_TARGET_AUDIENCE = `+ Lao động giữ chức danh chức vụ
+ Lao động chuyên môn nghiệp vụ
- Tín dụng KHDN
- Tín dụng KHCN
- Thẩm định
- Kế toán GDNB
- Kế toán GDKH
- TTQT & Tài trợ TM
- Xử lý nợ
- Kế hoạch & QLRR
- Kiểm tra giám sát nội bộ
- Công nghệ thông tin
- Nhân sự tiền lương
- Pháp chế
- Xây dựng cơ bản
- Quản trị hành chính
- Văn thư - Lễ tân
- Kiểm ngân`;

export const INITIAL_EXAMS: Exam[] = [
  {
    id: 'exam_1',
    title: 'Đề thi Kiểm tra Nghiệp vụ Tín dụng & Thẩm định (2026)',
    code: 'TD-2026',
    description: 'Đề kiểm tra trắc nghiệm 100 câu (75 câu chuyên môn tín dụng, thẩm định, xử lý nợ; 25 câu kiến thức chung mô hình tổ chức, văn hóa, pháp luật ngân hàng, chuyển đổi số).',
    category: 'Nghiệp vụ Tín dụng',
    targetAudience: DETAILED_TARGET_AUDIENCE,
    timeLimitMinutes: 45,
    passingScore: 50,
    totalQuestions: 10,
    status: 'active',
    createdAt: '2026-03-01',
    structure: {
      targetAudience: DETAILED_TARGET_AUDIENCE,
      format: 'Trắc nghiệm trực tuyến trên hệ thống AQuiz (45 phút / 100 câu hỏi)',
      totalQuestions: 100,
      timeLimitMinutes: 45,
      passingScore: 50,
      breakdown: {
        specializedQuestions: 75,
        generalQuestions: 25,
        generalTopics: [
          'Mô hình tổ chức, điều lệ, văn hóa doanh nghiệp',
          'Sản phẩm dịch vụ',
          'Nội quy lao động',
          'Pháp luật liên quan đến hoạt động ngân hàng',
          'Kỹ năng giao tiếp, CSKH và phát triển khách hàng',
          'Tiêu chuẩn phong cách giao dịch',
          'Chuyển đổi số'
        ]
      }
    }
  },
  {
    id: 'exam_2',
    title: 'Đề thi Kiểm tra Giao dịch viên & Kế toán Ngân quỹ',
    code: 'GDV-KTNQ-2026',
    description: 'Đề kiểm tra nghiệp vụ cho Kế toán giao dịch, Thanh toán quốc tế, Ngân quỹ với 100 câu hỏi theo quy định mới nhất.',
    category: 'Kế toán & Ngân quỹ',
    targetAudience: DETAILED_TARGET_AUDIENCE,
    timeLimitMinutes: 45,
    passingScore: 50,
    totalQuestions: 10,
    status: 'active',
    createdAt: '2026-03-05',
    structure: {
      targetAudience: DETAILED_TARGET_AUDIENCE,
      format: 'Trắc nghiệm trực tuyến trên hệ thống AQuiz (45 phút / 100 câu hỏi)',
      totalQuestions: 100,
      timeLimitMinutes: 45,
      passingScore: 50,
      breakdown: {
        specializedQuestions: 75,
        generalQuestions: 25,
        generalTopics: [
          'Mô hình tổ chức, điều lệ, văn hóa doanh nghiệp',
          'Sản phẩm dịch vụ giao dịch viên',
          'Quy trình hạch toán kế toán ngân hàng',
          'Quy định an toàn quỹ và ngân quỹ'
        ]
      }
    }
  }
];

export const INITIAL_EXAM_PERIODS: ExamPeriod[] = [
  {
    id: 'period_1_2026',
    title: 'Đợt thi định kỳ số 1 năm 2026',
    type: 'periodic',
    year: 2026,
    periodNumber: 1,
    examId: 'exam_1',
    startDate: '2026-04-01',
    endDate: '2026-04-30',
    status: 'active',
    notes: 'Kỳ thi nghiệp vụ định kỳ 6 tháng đầu năm cho toàn thể cán bộ.'
  },
  {
    id: 'period_2_2026',
    title: 'Đợt thi định kỳ số 2 năm 2026',
    type: 'periodic',
    year: 2026,
    periodNumber: 2,
    examId: 'exam_2',
    startDate: '2026-10-01',
    endDate: '2026-10-31',
    status: 'upcoming',
    notes: 'Kỳ thi nghiệp vụ định kỳ 6 tháng cuối năm.'
  },
  {
    id: 'period_ind_1',
    title: 'Đợt thi riêng lẻ - Khảo sát Tín dụng chuyên sâu',
    type: 'individual',
    year: 2026,
    examId: 'exam_1',
    startDate: '2026-05-10',
    endDate: '2026-05-15',
    status: 'upcoming',
    notes: 'Đợt thi đánh giá năng lực cán bộ tín dụng mới tuyển dụng.'
  }
];

export const INITIAL_QUESTIONS: Question[] = [
  {
    id: 'q_1_1',
    examId: 'exam_1',
    stt: 1,
    question: 'Theo quy định hiện hành, tỷ lệ tối đa dư nợ cho vay đối với một khách hàng và người có liên quan là bao nhiêu phần trăm vốn tự có?',
    options: [
      '10% vốn tự có',
      '15% vốn tự có',
      '25% vốn tự có',
      '50% vốn tự có'
    ],
    correctAnswer: 1,
    explanation: 'Theo Luật Các tổ chức tín dụng và quy định nội bộ, giới hạn cấp tín dụng đối với một khách hàng tối đa là 15% vốn tự có, đối với một khách hàng và người có liên quan là 25% vốn tự có.',
    category: 'Nghiệp vụ Tín dụng',
    difficulty: 'Trung bình'
  },
  {
    id: 'q_1_2',
    examId: 'exam_1',
    stt: 2,
    question: 'Khi thẩm định dự án vay vốn đầu tư tài sản cố định, cán bộ tín dụng cần phân tích chỉ tiêu quan trọng nào để đánh giá khả năng thu hồi vốn?',
    options: [
      'Thời gian hoàn vốn (Payback Period) và NPV, IRR',
      'Tổng tài sản của doanh nghiệp trên báo cáo tài chính năm trước',
      'Số lượng nhân viên làm việc tại doanh nghiệp',
      'Địa điểm trụ sở chính của doanh nghiệp'
    ],
    correctAnswer: 0,
    explanation: 'Quy trình thẩm định tín dụng doanh nghiệp yêu cầu đánh giá hiệu quả tài chính dự án qua Thời gian hoàn vốn, NPV, IRR và dòng tiền thuần dự án.',
    category: 'Nghiệp vụ Tín dụng',
    difficulty: 'Khó'
  },
  {
    id: 'q_1_3',
    examId: 'exam_1',
    stt: 3,
    question: 'Theo Điều lệ tổ chức và hoạt động, cơ quan quyền lực cao nhất là đơn vị nào?',
    options: [
      'Hội đồng thành viên',
      'Tổng Giám đốc',
      'Chủ sở hữu nhà nước (Ngân hàng Nhà nước Việt Nam / Chính phủ)',
      'Đảng ủy'
    ],
    correctAnswer: 2,
    explanation: 'Là doanh nghiệp do Nhà nước nắm giữ 100% vốn điều lệ. Chủ sở hữu nhà nước là cơ quan quyết định cao nhất.',
    category: 'Kiến thức chung',
    difficulty: 'Trung bình'
  },
  {
    id: 'q_1_4',
    examId: 'exam_1',
    stt: 4,
    question: 'Slogan chính thức hiện nay trong nhận diện thương hiệu là gì?',
    options: [
      'Tăng trưởng và Phát triển',
      'Mang thị phồn thịnh đến với khách hàng',
      'Ngân hàng phát triển vì nông nghiệp, nông thôn',
      'Cùng bạn vươn xa'
    ],
    correctAnswer: 2,
    explanation: 'Slogan chính thức là "Ngân hàng phát triển vì nông nghiệp, nông thôn".',
    category: 'Kiến thức chung',
    difficulty: 'Dễ'
  }
];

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
