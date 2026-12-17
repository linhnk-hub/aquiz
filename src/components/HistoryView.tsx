import React from 'react';
import { TestAttempt, User, Exam, ExamPeriod } from '../types';
import { History, Trash2 } from 'lucide-react';
import { HeroBanner } from './HeroBanner';

interface HistoryViewProps {
  attempts: TestAttempt[];
  currentUser: User;
  onBackToHome: () => void;
  exams: Exam[];
  examPeriods: ExamPeriod[];
  onDeleteAttempt: (id: string) => void;
}

export const HistoryView: React.FC<HistoryViewProps> = ({
  attempts,
  currentUser,
  onBackToHome,
  exams,
  examPeriods,
  onDeleteAttempt,
}) => {
  void onBackToHome;
  const userAttempts = attempts.filter((att) => att.userId === currentUser.id);

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-8 animate-fadeIn">
      <HeroBanner
        title="Kết quả thi"
      />

      <div className="bg-white rounded-2xl shadow-sm border border-red-100 p-6 md:p-8 space-y-4">
        <h2 className="text-lg font-black text-gray-900">Danh sách lượt thi ({userAttempts.length})</h2>

        {userAttempts.length === 0 ? (
          <div className="text-center py-16 bg-gray-50 rounded-xl border border-dashed border-gray-300">
            <History className="w-12 h-12 text-gray-300 mx-auto mb-3" />
            <p className="text-base font-bold text-gray-700">Bạn chưa có lượt thi nào.</p>
            <p className="text-xs text-gray-500 mt-1">Hãy chọn đề thi từ trang chủ để bắt đầu làm bài ôn luyện.</p>
          </div>
        ) : (
          <div className="space-y-4">
            {userAttempts.map((att) => {
              const exam = exams.find((e) => e.id === att.examId);
              const period = examPeriods.find((p) => p.id === exam?.periodId);

              return (
                <div
                  key={att.id}
                  className="bg-gray-50 border border-gray-200 rounded-xl p-5 flex flex-col md:flex-row justify-between items-start md:items-center gap-4 hover:border-red-200 transition-colors"
                >
                  <div className="space-y-1">
                    {period && (
                      <div className="text-xs font-bold text-[#b22222] uppercase tracking-wider">
                        {period.title}
                      </div>
                    )}
                    <div className="flex items-center space-x-2">
                      <span className={`px-2.5 py-0.5 rounded-full text-xs font-bold ${
                        att.passed ? 'bg-emerald-100 text-[#006837]' : 'bg-red-100 text-[#b22222]'
                      }`}>
                        {att.passed ? 'ĐẠT' : 'CHƯA ĐẠT'}
                      </span>
                      <span className="text-xs text-gray-500">
                        Bắt đầu: {att.startedAt ? new Date(att.startedAt).toLocaleString('vi-VN') : '---'} • Nộp bài: {new Date(att.submittedAt).toLocaleString('vi-VN')}
                      </span>
                    </div>
                    <h3 className="text-base font-bold text-gray-900">{att.examTitle}</h3>
                    <p className="text-xs text-gray-600">
                      Số câu đúng: <b className="text-[#006837]">{att.correctCount}</b> / {att.totalQuestions} • Thời gian: {Math.floor(att.timeSpentSeconds / 60)} phút {att.timeSpentSeconds % 60} giây
                    </p>
                  </div>

                  <div className="flex items-center space-x-4 shrink-0">
                    <div className="text-center md:text-right">
                      <div className="text-xs text-gray-500 font-bold uppercase">Điểm số</div>
                      <div className="text-3xl font-black text-[#b22222]">{att.score}%</div>
                    </div>
                    <button
                      type="button"
                      onClick={() => onDeleteAttempt(att.id)}
                      className="text-gray-400 hover:text-red-600 p-2 rounded-lg hover:bg-red-50 transition-colors"
                      title="Xóa dữ liệu thi"
                    >
                      <Trash2 className="w-5 h-5" />
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
};
