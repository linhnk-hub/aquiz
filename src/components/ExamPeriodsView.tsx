import React from 'react';
import { ExamPeriod, Exam, User } from '../types';
import { Calendar, Clock, Play } from 'lucide-react';
import { HeroBanner } from './HeroBanner';

interface ExamPeriodsViewProps {
  examPeriods: ExamPeriod[];
  exams: Exam[];
  currentUser: User | null;
  onStartExam: (exam: Exam) => void;
  onOpenAuth: () => void;
  onBackToHome: () => void;
}

export const ExamPeriodsView: React.FC<ExamPeriodsViewProps> = ({
  examPeriods,
  exams,
  currentUser,
  onStartExam,
  onOpenAuth,
}) => {
  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-8 animate-fadeIn">
      <HeroBanner
        title="Dữ liệu Kỳ thi Nghiệp vụ"
      />

      {/* Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {examPeriods.map((period) => {
          const linkedExams = exams.filter(
            (e) => e.periodId === period.id || (period.examId && e.id === period.examId)
          );
          const primaryExam = linkedExams[0];
          return (
            <div key={period.id} className="bg-white border border-gray-200 rounded-2xl p-6 shadow-sm space-y-4 flex flex-col justify-between hover:border-red-200 transition-colors">
              <div className="space-y-3">
                <div className="flex justify-between items-start">
                  <span className={`px-2.5 py-1 rounded text-xs font-bold ${
                    period.type === 'periodic' ? 'bg-red-100 text-[#b22222]' : 'bg-emerald-100 text-[#006837]'
                  }`}>
                    {period.type === 'periodic' ? `Định kỳ năm ${period.year} (Đợt ${period.periodNumber})` : 'Kỳ thi riêng lẻ'}
                  </span>
                  <span className={`inline-block px-2.5 py-1 rounded-full text-xs font-bold ${
                    period.status === 'active'
                      ? 'bg-emerald-100 text-[#006837]'
                      : period.status === 'closed'
                      ? 'bg-gray-200 text-gray-700'
                      : 'bg-amber-100 text-amber-800'
                  }`}>
                    {period.status === 'active' ? 'Đang mở' : period.status === 'closed' ? 'Đã đóng' : 'Sắp diễn ra'}
                  </span>
                </div>

                <h3 className="text-lg font-black text-gray-900">{period.title}</h3>
                {linkedExams.length > 0 && (
                  <p className="text-xs text-gray-600">
                    Môn thi: <b className="text-[#b22222]">{linkedExams.map((e) => e.title).join(', ')}</b>
                  </p>
                )}

                <div className="bg-gray-50 p-3.5 rounded-xl border border-gray-200 text-xs space-y-1.5 text-gray-700">
                  <p className="flex items-center space-x-2">
                    <Clock className="w-4 h-4 text-gray-400 shrink-0" />
                    <span>
                      Thời gian:{' '}
                      {period.startDate && period.endDate ? (
                        <><b>{period.startDate}</b> đến <b>{period.endDate}</b></>
                      ) : period.startDate ? (
                        <>Từ <b>{period.startDate}</b></>
                      ) : period.endDate ? (
                        <>Đến <b>{period.endDate}</b></>
                      ) : (
                        <b>Không giới hạn thời gian</b>
                      )}
                    </span>
                  </p>
                  {period.notes && <p className="text-gray-500 italic">• {period.notes}</p>}
                </div>
              </div>

              {primaryExam && (
                <div className="pt-2 border-t border-gray-100 space-y-2">
                  {linkedExams.map((ex) => (
                    <button
                      key={ex.id}
                      onClick={() => {
                        if (!currentUser) {
                          onOpenAuth();
                        } else {
                          onStartExam(ex);
                        }
                      }}
                      className="w-full bg-[#b22222] hover:bg-[#991b1b] text-white font-bold py-2.5 rounded-xl text-xs shadow-sm transition-all flex items-center justify-center space-x-1.5"
                    >
                      <Play className="w-3.5 h-3.5 fill-current" />
                      <span>Vào thi {linkedExams.length > 1 ? ex.code : 'ngay'}</span>
                    </button>
                  ))}
                </div>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
};
