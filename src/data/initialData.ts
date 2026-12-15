import { Exam, Question, User } from '../types';

export const INITIAL_USERS: User[] = [
  {
    id: 'usr_admin',
    email: 'admin@agribank.com.vn',
    fullName: 'Quản trị viên Hệ thống aQuiz',
    phone: '0901234567',
    branch: 'Trụ sở chính Agribank',
    role: 'admin',
    createdAt: '2026-01-01',
  },
  {
    id: 'usr_user1',
    email: 'nguyenvana@agribank.com.vn',
    fullName: 'Nguyễn Văn A',
    phone: '0987654321',
    branch: 'Chi nhánh Agribank Hà Nội I',
    role: 'user',
    createdAt: '2026-02-01',
  },
  {
    id: 'usr_user2',
    email: 'tranthib@agribank.com.vn',
    fullName: 'Trần Thị B',
    phone: '0912345678',
    branch: 'Chi nhánh Agribank TP. Hồ Chí Minh',
    role: 'user',
    createdAt: '2026-02-10',
  },
];

export const INITIAL_EXAMS: Exam[] = [
  {
    id: 'exam_1',
    title: 'Đề thi Kiểm tra Nghiệp vụ Cán bộ Tín dụng Chi nhánh Loại I (2026)',
    code: 'TD-CN1-2026',
    description: 'Đề kiểm tra trắc nghiệm 100 câu (75 câu chuyên môn tín dụng, thẩm định, xử lý nợ; 25 câu kiến thức chung mô hình tổ chức, văn hóa, pháp luật ngân hàng, chuyển đổi số Agribank).',
    category: 'Nghiệp vụ Tín dụng',
    targetAudience: 'Cán bộ Tín dụng, Thẩm định, Xử lý nợ - Chi nhánh loại I',
    timeLimitMinutes: 45,
    passingScore: 50,
    totalQuestions: 10, // Preview size
    status: 'active',
    createdAt: '2026-03-01',
    structure: {
      targetAudience: 'Cán bộ Tín dụng, Thẩm định, Xử lý nợ - Chi nhánh loại I',
      format: 'Trắc nghiệm trực tuyến trên hệ thống aQuiz (45 phút / 100 câu hỏi)',
      totalQuestions: 100,
      timeLimitMinutes: 45,
      passingScore: 50,
      breakdown: {
        specializedQuestions: 75,
        generalQuestions: 25,
        generalTopics: [
          'Mô hình tổ chức, điều lệ, văn hóa Agribank',
          'Sản phẩm dịch vụ Agribank',
          'Nội quy lao động Agribank',
          'Pháp luật liên quan đến hoạt động ngân hàng',
          'Kỹ năng giao tiếp, CSKH và phát triển khách hàng',
          'Tiêu chuẩn phong cách giao dịch',
          'Chuyển đổi số tại Agribank'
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
    targetAudience: 'Kế toán giao dịch nội bộ, TTQT và Tài trợ thương mại',
    timeLimitMinutes: 45,
    passingScore: 50,
    totalQuestions: 10,
    status: 'active',
    createdAt: '2026-03-05',
    structure: {
      targetAudience: 'Kế toán giao dịch nội bộ, TTQT và Tài trợ thương mại',
      format: 'Trắc nghiệm trực tuyến trên hệ thống aQuiz (45 phút / 100 câu hỏi)',
      totalQuestions: 100,
      timeLimitMinutes: 45,
      passingScore: 50,
      breakdown: {
        specializedQuestions: 75,
        generalQuestions: 25,
        generalTopics: [
          'Mô hình tổ chức, điều lệ, văn hóa Agribank',
          'Sản phẩm dịch vụ giao dịch viên',
          'Quy trình hạch toán kế toán ngân hàng',
          'Quy định an toàn quỹ và ngân quỹ'
        ]
      }
    }
  },
  {
    id: 'exam_3',
    title: 'Đề kiểm tra Kiến thức Chung & Văn hóa Doanh nghiệp Agribank',
    code: 'KTC-VHDN-2026',
    description: 'Đề thi tổng hợp kiến thức chung về lịch sử phát triển, văn hóa ứng xử, điều lệ tổ chức và định hướng chuyển đổi số Agribank.',
    category: 'Kiến thức chung',
    targetAudience: 'Toàn thể người lao động Agribank',
    timeLimitMinutes: 30,
    passingScore: 60,
    totalQuestions: 10,
    status: 'active',
    createdAt: '2026-03-10',
    structure: {
      targetAudience: 'Toàn thể người lao động Agribank (trừ Ban Giám đốc Chi nhánh loại I)',
      format: 'Trắc nghiệm trực tuyến trên aQuiz (30 phút / 50 câu)',
      totalQuestions: 50,
      timeLimitMinutes: 30,
      passingScore: 60,
      breakdown: {
        specializedQuestions: 25,
        generalQuestions: 25
      }
    }
  }
];

export const INITIAL_QUESTIONS: Question[] = [
  // Exam 1 Questions
  {
    id: 'q_1_1',
    examId: 'exam_1',
    stt: 1,
    question: 'Theo quy định hiện hành của Agribank, tỷ lệ tối đa dư nợ cho vay đối với một khách hàng và người có liên quan là bao nhiêu phần trăm vốn tự có của Agribank?',
    options: [
      '10% vốn tự có',
      '15% vốn tự có',
      '25% vốn tự có',
      '50% vốn tự có'
    ],
    correctAnswer: 1,
    explanation: 'Theo Luật Các tổ chức tín dụng và quy định nội bộ Agribank, giới hạn cấp tín dụng đối với một khách hàng tối đa là 15% vốn tự có, đối với một khách hàng và người có liên quan là 25% vốn tự có.',
    category: 'Nghiệp vụ Tín dụng',
    difficulty: 'Trung bình'
  },
  {
    id: 'q_1_2',
    examId: 'exam_1',
    stt: 2,
    question: 'Khi thẩm định dự án vay vốn đầu tư tài sản cố định, cán bộ tín dụng Agribank cần phân tích chỉ tiêu quan trọng nào để đánh giá khả năng thu hồi vốn?',
    options: [
      'Thời gian hoàn vốn (Payback Period) và NPV, IRR',
      'Tổng tài sản của doanh nghiệp trên báo cáo tài chính năm trước',
      'Số lượng nhân viên làm việc tại doanh nghiệp',
      'Địa điểm trụ sở chính của doanh nghiệp'
    ],
    correctAnswer: 0,
    explanation: 'Quy trình thẩm định tín dụng doanh nghiệp Agribank yêu cầu đánh giá hiệu quả tài chính dự án qua Thời gian hoàn vốn, NPV, IRR và dòng tiền thuần dự án.',
    category: 'Nghiệp vụ Tín dụng',
    difficulty: 'Khó'
  },
  {
    id: 'q_1_3',
    examId: 'exam_1',
    stt: 3,
    question: 'Theo Điều lệ tổ chức và hoạt động của Agribank, cơ quan quyền lực cao nhất của Agribank là đơn vị nào?',
    options: [
      'Hội đồng thành viên Agribank',
      'Tổng Giám đốc Agribank',
      'Chủ sở hữu nhà nước (Ngân hàng Nhà nước Việt Nam / Chính phủ)',
      'Đảng ủy Agribank'
    ],
    correctAnswer: 2,
    explanation: 'Agribank là Ngân hàng Thương mại TNHH MTV do Nhà nước nắm giữ 100% vốn điều lệ. Chủ sở hữu nhà nước là cơ quan quyết định cao nhất.',
    category: 'Kiến thức chung',
    difficulty: 'Trung bình'
  },
  {
    id: 'q_1_4',
    examId: 'exam_1',
    stt: 4,
    question: 'Slogan chính thức hiện nay trong nhận diện thương hiệu của Agribank là gì?',
    options: [
      'Agribank - Tăng trưởng và Phát triển',
      'Agribank - Mang thị phồn thịnh đến với khách hàng',
      'Agribank - Ngân hàng phát triển vì nông nghiệp, nông thôn',
      'Agribank - Cùng bạn vươn xa'
    ],
    correctAnswer: 2,
    explanation: 'Slogan chính thức của Agribank là "Agribank - Ngân hàng phát triển vì nông nghiệp, nông thôn".',
    category: 'Kiến thức chung',
    difficulty: 'Dễ'
  },
  {
    id: 'q_1_5',
    examId: 'exam_1',
    stt: 5,
    question: 'Trong chiến lược chuyển đổi số của Agribank đến năm 2025, tầm nhìn 2030, mục tiêu trọng tâm là gì?',
    options: [
      'Chuyển đổi hoàn toàn sang giao dịch trực tuyến không cần phòng giao dịch vật lý',
      'Phát triển ngân hàng số hiện đại, lấy khách hàng làm trung tâm, kết hợp thế mạnh nông nghiệp',
      'Cắt giảm toàn bộ nhân sự truyền thống để thay thế bằng AI',
      'Chỉ tập trung vào phân khúc khách hàng doanh nghiệp lớn'
    ],
    correctAnswer: 1,
    explanation: 'Chiến lược chuyển đổi số Agribank hướng tới ngân hàng số thông minh, lấy khách hàng làm trọng tâm trên nền tảng công nghệ tiên tiến.',
    category: 'Kiến thức chung',
    difficulty: 'Trung bình'
  },
  {
    id: 'q_1_6',
    examId: 'exam_1',
    stt: 6,
    question: 'Tài sản bảo đảm nào sau đây KHÔNG được nhận làm tài sản bảo đảm cho khoản vay theo quy định pháp luật và Agribank?',
    options: [
      'Quyền sử dụng đất có Giấy chứng nhận hợp pháp',
      'Nhà xưởng gắn liền với đất thuộc sở hữu hợp pháp của bên thế chấp',
      'Quyền sử dụng đất đang tranh chấp chưa có quyết định giải quyết của cơ quan có thẩm quyền',
      'Trái phiếu Chính phủ'
    ],
    correctAnswer: 2,
    explanation: 'Tài sản đang có tranh chấp, khiếu kiện chưa giải quyết không đủ điều kiện pháp lý để nhận làm tài sản bảo đảm.',
    category: 'Nghiệp vụ Tín dụng',
    difficulty: 'Dễ'
  },
  {
    id: 'q_1_7',
    examId: 'exam_1',
    stt: 7,
    question: 'Theo quy định phân loại nợ (Thông tư 11/2021/TT-NHNN và quy định nội bộ Agribank), khoản nợ nhóm 2 là nợ gì?',
    options: [
      'Nợ đủ tiêu chuẩn',
      'Nợ cần chú ý',
      'Nợ dưới tiêu chuẩn',
      'Nợ có khả năng mất vốn'
    ],
    correctAnswer: 1,
    explanation: 'Nợ nhóm 2 là nợ cần chú ý (bao gồm các khoản nợ quá hạn dưới 91 ngày và các trường hợp cơ cấu lại thời hạn trả nợ lần đầu còn trong hạn).',
    category: 'Nghiệp vụ Tín dụng',
    difficulty: 'Trung bình'
  },
  {
    id: 'q_1_8',
    examId: 'exam_1',
    stt: 8,
    question: 'Khi phát hiện giao dịch có dấu hiệu đáng ngờ liên quan đến rửa tiền, cán bộ Agribank có trách nhiệm gì?',
    options: [
      'Báo cáo ngay cho Trưởng bộ phận / Người chịu trách nhiệm phòng chống rửa tiền của Chi nhánh để xử lý theo quy định',
      'Tự ý phong tỏa tài khoản khách hàng ngay lập tức mà không cần báo cáo',
      'Bỏ qua nếu giá trị giao dịch nhỏ hơn 100 triệu đồng',
      'Thông báo trực tiếp cho khách hàng biết đang bị nghi ngờ'
    ],
    correctAnswer: 0,
    explanation: 'Theo Luật Phòng chống rửa tiền và quy định Agribank, khi có dấu hiệu đáng ngờ phải báo cáo bộ phận tuân thủ / AML của đơn vị theo đúng quy trình bảo mật.',
    category: 'Pháp chế & Tuân thủ',
    difficulty: 'Trung bình'
  },
  {
    id: 'q_1_9',
    examId: 'exam_1',
    stt: 9,
    question: 'Quy tắc ứng xử văn hóa giao tiếp của cán bộ nhân viên Agribank với khách hàng bao gồm phương châm nào?',
    options: [
      'Nhanh chóng - Chính xác - Tận tâm - Lịch sự',
      'Khách hàng là thượng đế, nhân viên là người phục vụ',
      'Im lặng là vàng, làm nhanh về sớm',
      'Thờ ơ, lạnh lùng để giữ uy tín'
    ],
    correctAnswer: 0,
    explanation: 'Bộ quy tắc văn hóa doanh nghiệp Agribank luôn đề cao sự tận tâm, chuyên nghiệp, chính xác và lịch sự trong giao tiếp với khách hàng.',
    category: 'Kiến thức chung',
    difficulty: 'Dễ'
  },
  {
    id: 'q_1_10',
    examId: 'exam_1',
    stt: 10,
    question: 'Hạn mức phê duyệt tín dụng tại Chi nhánh loại I được quy định dựa trên yếu tố nào?',
    options: [
      'Quyết định phân cấp ủy quyền ủy nhiệm của Hội đồng thành viên / Tổng Giám đốc Agribank từng thời kỳ',
      'Sở thích cá nhân của Giám đốc chi nhánh',
      'Yêu cầu trực tiếp của khách hàng vay vốn',
      'Số lượng nhân viên trong phòng tín dụng'
    ],
    correctAnswer: 0,
    explanation: 'Phê duyệt tín dụng tại các cấp chi nhánh phải tuân thủ nghiêm ngặt Quy chế phân cấp ủy quyền (PCUQ) hiện hành của Agribank.',
    category: 'Nghiệp vụ Tín dụng',
    difficulty: 'Khó'
  }
];
