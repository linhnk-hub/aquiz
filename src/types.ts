export interface User {
  id: string;
  email: string;
  fullName: string;
  phone?: string;
  branch: string;
  role: 'admin' | 'user';
  selectedSkinId?: string;
  isActivated?: boolean;
  activatedAt?: string;
  createdAt: string;
}

export interface Question {
  id: string;
  examId: string;
  examPeriodId?: string; // Liên kết câu hỏi theo đợt thi / kỳ thi
  stt?: number;
  question: string;
  options: [string, string, string, string];
  correctAnswer: number;
  explanation: string;
  category: string;
  difficulty?: 'Dễ' | 'Trung bình' | 'Khó';
}

export interface ExamStructure {
  targetAudience: string;
  format: string;
  totalQuestions: number;
  timeLimitMinutes: number;
  passingScore: number;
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
  createdAt: string;
  periodId?: string;
  periodTitle?: string;
  applyToAllPeriods?: boolean;
  periodIds?: string[];
  hiddenPeriodIds?: string[];
  questionsCount?: number;
  order?: number;
  isHidden?: boolean;
  isHiddenInMock?: boolean;
  isGeneral?: boolean;
  audienceLabel?: string;
  subjectTitle?: string;
}

export interface ExamPeriod {
  id: string;
  title: string;
  type: 'periodic' | 'individual'; // Định kỳ hàng năm hoặc Riêng lẻ
  year: number;
  periodNumber?: number;
  examId?: string;
  startDate?: string;
  endDate?: string;
  status: 'active' | 'upcoming' | 'closed';
  notes?: string;
  order?: number;
}

export interface GeneralKnowledgeGroup {
  id: string;
  name: string;
  generalQuestions: number;
  topicsBreakdown: Record<string, number>;
}

export interface MockSpecializedGroup {
  id: string;
  generalGroupId: string;
  generalGroupName?: string;
  examIds: string[]; // Các môn nghiệp vụ áp dụng cho nhóm kiến thức chung này
  specializedQuestions: number;
  generalQuestions: number;
  generalTopicsBreakdown: Record<string, number>;
}

export interface MockExamConfig {
  id: string;
  periodId: string;
  periodTitle?: string;
  sourcePeriodId?: string; // Đợt ôn thi cung cấp ngân hàng câu hỏi (bỏ trống = tự động lấy đợt mới nhất có câu hỏi)
  title?: string;
  targetAudience: string;
  targetType?: 'manager' | 'specialist';
  examIds: string[]; // Tổng hợp các môn nghiệp vụ
  generalExamIds?: string[]; // Kiến thức chung
  questionCounts: Record<string, number>; // examId -> count
  timeLimitMinutes?: number;
  passingScore?: number;
  specializedGroups?: MockSpecializedGroup[];
  structureBreakdown?: {
    specializedQuestions: number;
    generalQuestions: number;
    generalTopicsBreakdown: Record<string, number>;
  };
  isHidden?: boolean;
  status?: 'active' | 'upcoming' | 'closed';
  updatedAt?: string;
}

export type MockExamsPerRow = 1 | 2 | 3 | 4;

export interface TestAttempt {
  id: string;
  userId: string;
  userEmail: string;
  userName: string;
  examId: string;
  examTitle: string;
  examPeriodId?: string;
  periodTitle?: string;
  score: number;
  totalQuestions: number;
  correctCount: number;
  incorrectCount: number;
  unansweredCount: number;
  passed: boolean;
  timeSpentSeconds: number;
  answers: Record<string, number>;
  startedAt?: string;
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

export interface ExamDraft {
  id: string;
  userId: string;
  mode: 'practice' | 'mock';
  exam: Exam;
  selectedPeriodId?: string;
  periodTitle?: string;
  questions: Question[];
  customTimeLimit?: number;
  showCorrectOnSelect?: boolean;
  answers: Record<string, number>;
  flagged: Record<string, boolean>;
  currentIndex: number;
  elapsedSeconds: number;
  timeLeftSeconds: number;
  startedAt: string;
  updatedAt: string;
}

export interface AqSkin {
  id: string;
  name: string;
  author?: string;
  version?: string;
  description?: string;
  isBuiltIn?: boolean;
  tokens: Record<string, string>;
  customCss?: string;
  updatedAt?: string;
}

