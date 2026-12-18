import React from 'react';
import { TestAttempt, User, Exam, ExamPeriod, MockExamConfig } from '../types';
import { History, Trash2 } from 'lucide-react';
import { HeroBanner } from './HeroBanner';

interface HistoryViewProps {
  attempts: TestAttempt[];
  currentUser: User;
  onBackToHome: () => void;
  exams: Exam[];
  examPeriods: ExamPeriod[];
  mockExamConfigs?: MockExamConfig[];
  onDeleteAttempt: (id: string) => void;
}

export const HistoryView: React.FC<HistoryViewProps> = ({
  attempts,
  currentUser,
  onBackToHome,
  exams,
  examPeriods,
  mockExamConfigs = [],
  onDeleteAttempt,
}) => {
  void onBackToHome;
  const userAttempts = attempts.filter((att) => att.userId === currentUser.id);

  const resolveAttemptDetails = (att: TestAttempt) => {
    const exam = exams.find((e) => e.id === att.examId);
    const isMock = att.examId.startsWith('mock_') || !exam;

    if (!isMock && exam) {
      const period = examPeriods.find((p) => p.id === exam.periodId);
      return {
        isMock: false,
        periodTitle: period?.title || '',
        subjectTitle: exam.title || att.examTitle,
        audienceLabel: '',
      };
    }

    const titleMatch = (att.examTitle || '').match(/^(.+?)\s*\(([^()]+)\)\s*$/);
    const parsedAudience = titleMatch ? titleMatch[1].trim() : '';
    const parsedSubject = titleMatch ? titleMatch[2].trim() : att.examTitle;

    const matchedSubjectExam = exams.find(
      (e) => e.title.trim().toLowerCase() === parsedSubject.toLowerCase()
    );

    const matchedMockConfig =
      mockExamConfigs.find((cfg) => att.examId.startsWith(`mock_${cfg.id}_`)) ||
      mockExamConfigs.find((cfg) => {
        const cleanTarget = (cfg.targetAudience || '').replace(/^[+\-]\s*/, '').trim().toLowerCase();
        const cfgTitle = (cfg.title || '').trim().toLowerCase();
        const audLower = parsedAudience.toLowerCase();
        return (
          (cfgTitle && audLower === cfgTitle) ||
          (cleanTarget && audLower === cleanTarget) ||
          (matchedSubjectExam &&
            ((cfg.examIds || []).includes(matchedSubjectExam.id) ||
              (cfg.specializedGroups || []).some((g) => (g.examIds || []).includes(matchedSubjectExam.id))))
        );
      });

    const periodTitle =
      matchedMockConfig?.periodTitle !== undefined
        ? matchedMockConfig.periodTitle || examPeriods.find((p) => p.id === matchedMockConfig.periodId)?.title || ''
        : (
            examPeriods.find((p) => p.id === matchedMockConfig?.periodId) ||
            examPeriods.find((p) => p.type === 'periodic' && !p.title.toLowerCase().includes('ôn tập')) ||
            examPeriods.find((p) => p.id === matchedSubjectExam?.periodId)
          )?.title || '';

    const audienceLabel =
      matchedMockConfig?.title ||
      (matchedMockConfig?.targetAudience || '').replace(/^[+\-]\s*/, '') ||
      parsedAudience;

    return {
      isMock: true,
      periodTitle,
      subjectTitle: parsedSubject,
      audienceLabel,
    };
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-8 animate-fadeIn">
      <HeroBanner
        title="Thống kê"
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
              const details = resolveAttemptDetails(att);

              return (
                <div
                  key={att.id}
                  className="bg-gray-50 border border-gray-200 rounded-xl p-5 flex flex-col md:flex-row justify-between items-start md:items-center gap-4 hover:border-red-200 transition-colors"
                >
                  <div className="space-y-1.5">
                    {/* Hàng 1: Nút Đạt / Chưa đạt */}
                    <div>
                      <span
                        className={`inline-block px-2.5 py-0.5 rounded-full text-xs font-bold ${
                          att.passed ? 'bg-emerald-100 text-[#006837]' : 'bg-red-100 text-[#b22222]'
                        }`}
                      >
                        {att.passed ? 'ĐẠT' : 'CHƯA ĐẠT'}
                      </span>
                    </div>

                    {/* Hàng 2: Tiêu đề kỳ thi */}
                    {details.periodTitle && (
                      <div className="text-xs font-bold text-[#b22222] uppercase tracking-wider">
                        {details.periodTitle}
                      </div>
                    )}

                    {/* Hàng 3 (và 4 nếu là thi thử): Đối tượng + Môn thi */}
                    {details.isMock ? (
                      <>
                        {details.audienceLabel && (
                          <div className="text-sm font-bold text-gray-900">
                            Đối tượng: {details.audienceLabel}
                          </div>
                        )}
                        <h3 className="text-sm font-bold text-gray-900">
                          Môn thi: {details.subjectTitle}
                        </h3>
                      </>
                    ) : (
                      <h3 className="text-sm font-bold text-gray-900">{details.subjectTitle}</h3>
                    )}

                    {/* Thời gian bắt đầu, kết thúc */}
                    <p className="text-xs text-gray-500">
                      Bắt đầu: {att.startedAt ? new Date(att.startedAt).toLocaleString('vi-VN') : '---'} • Kết thúc: {new Date(att.submittedAt).toLocaleString('vi-VN')}
                    </p>

                    {/* Thời gian làm bài */}
                    <p className="text-xs text-gray-600">
                      Thời gian: {Math.floor(att.timeSpentSeconds / 60)} phút {att.timeSpentSeconds % 60} giây
                    </p>

                    {/* Số câu đúng */}
                    <p className="text-xs text-gray-600">
                      Số câu đúng: <b className="text-[#006837]">{att.correctCount}</b> / {att.totalQuestions}
                    </p>
                  </div>

                  <div className="flex items-center space-x-4 shrink-0 self-end md:self-center">
                    <div className="text-center md:text-right">
                      <div className="text-xs text-gray-500 font-bold uppercase">Điểm số</div>
                      <div className="text-3xl font-black text-[#b22222]">
                        {att.score}
                        <span className="text-sm font-bold text-gray-400">/100</span>
                      </div>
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
