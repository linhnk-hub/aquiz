export interface User {
  id: string;
  email: string;
  fullName: string;
  phone?: string;
  branch: string;
  role: 'admin' | 'user';
  createdAt: string;
}

export interface Question {
  id: string;
  examId: string;
  stt?: number;
  question: string;
  options: [string, string, string, string]; // 4 options matching ĐÁP ÁN 1, 2, 3, 4
  correctAnswer: number; // 0, 1, 2, or 3 (corresponding to ĐÁP ÁN ĐÚNG A, B, C, D)
  explanation: string; // Trích dẫn nguồn câu hỏi / giải thích
  category: string; // Chuyên môn hoặc Kiến thức chung
  difficulty?: 'Dễ' | 'Trung bình' | 'Khó';
}

export interface ExamStructure {
  targetAudience: string; // Đối tượng
  format: string; // Hình thức
  totalQuestions: number; // e.g., 100 câu
  timeLimitMinutes: number; // e.g., 45 phút
  passingScore: number; // e.g., 50%
  breakdown: {
    specializedQuestions: number;
    generalQuestions: number;
    generalTopics?: string[];
  };
}

export interface Exam {
  id: string;
  title: string;
  code: string;
  description: string;
  category: string;
  targetAudience: string;
  timeLimitMinutes: number;
  passingScore: number;
  totalQuestions: number;
  structure: ExamStructure;
  status: 'active' | 'draft' | 'closed';
  createdAt: string;
  questionsCount?: number;
}

export interface TestAttempt {
  id: string;
  userId: string;
  userEmail: string;
  userName: string;
  examId: string;
  examTitle: string;
  score: number;
  totalQuestions: number;
  correctCount: number;
  incorrectCount: number;
  unansweredCount: number;
  passed: boolean;
  timeSpentSeconds: number;
  answers: Record<string, number>;
  submittedAt: string;
}

export interface Feedback {
  id: string;
  userId: string;
  userEmail: string;
  userName: string;
  content: string;
  type: 'bug' | 'suggestion' | 'other';
  createdAt: string;
  status: 'pending' | 'resolved';
}
