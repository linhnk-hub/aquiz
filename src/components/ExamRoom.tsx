import React, { useState, useEffect } from 'react';
import { Exam, Question, TestAttempt, User, ExamPeriod } from '../types';
import { Clock, AlertTriangle, Flag, CheckCircle, ChevronLeft, ChevronRight, Send } from 'lucide-react';

interface ExamRoomProps {
  exam: Exam;
  questions: Question[];
  currentUser: User;
  examPeriods?: ExamPeriod[];
  onFinishExam: (attempt: TestAttempt) => void;
  onCancel: () => void;
  customQuestions?: Question[];
  customTimeLimit?: number;
  showCorrectOnSelect?: boolean;
}

export const ExamRoom: React.FC<ExamRoomProps> = ({
  exam,
  questions,
  currentUser,
  examPeriods = [],
  onFinishExam,
  onCancel,
  customQuestions,
  customTimeLimit,
  showCorrectOnSelect = false,
}) => {
  const examQuestions = customQuestions && customQuestions.length > 0 
    ? customQuestions 
    : questions.filter((q) => q.examId === exam.id).sort((a, b) => (a.stt ?? 0) - (b.stt ?? 0));
  const totalQ = examQuestions.length > 0 ? examQuestions.length : 10; // fallback if fewer

  const [currentIndex, setCurrentIndex] = useState(0);
  const [answers, setAnswers] = useState<Record<string, number>>({});
  const [flagged, setFlagged] = useState<Record<string, boolean>>({});
  const hasTimeLimit = (customTimeLimit ?? exam.timeLimitMinutes) && (customTimeLimit ?? exam.timeLimitMinutes!) > 0;
  const [timeLeft, setTimeLeft] = useState(hasTimeLimit ? (customTimeLimit ?? exam.timeLimitMinutes!) * 60 : 0);
  const [showSubmitConfirm, setShowSubmitConfirm] = useState(false);
  const [startTime] = useState(Date.now());
  const [startedAt] = useState(new Date().toISOString());

  // Timer countdown
  useEffect(() => {
    if (!hasTimeLimit) return;
    const timer = setInterval(() => {
      setTimeLeft((prev) => {
        if (prev <= 1) {
          clearInterval(timer);
          handleSubmitExam(true); // Auto submit when time runs out
          return 0;
        }
        return prev - 1;
      });
    }, 1000);

    return () => clearInterval(timer);
  }, [hasTimeLimit]);

  const formatTime = (seconds: number) => {
    const m = Math.floor(seconds / 60);
    const s = seconds % 60;
    return `${m.toString().padStart(2, '0')}:${s.toString().padStart(2, '0')}`;
  };

  const handleSelectOption = (questionId: string, optionIndex: number) => {
    setAnswers((prev) => ({ ...prev, [questionId]: optionIndex }));
  };

  const toggleFlag = (questionId: string) => {
    setFlagged((prev) => ({ ...prev, [questionId]: !prev[questionId] }));
  };

  const handleSubmitExam = (isTimeOut = false) => {
    const timeSpentSeconds = Math.floor((Date.now() - startTime) / 1000);
    let correctCount = 0;
    let incorrectCount = 0;
    let unansweredCount = 0;

    examQuestions.forEach((q) => {
      const selected = answers[q.id];
      if (selected === undefined || selected === null) {
        unansweredCount++;
      } else if (selected === q.correctAnswer) {
        correctCount++;
      } else {
        incorrectCount++;
      }
    });

    const total = examQuestions.length;
    const score = total > 0 ? Math.round((correctCount / total) * 100) : 0;
    const passed = score >= exam.passingScore;

    const attempt: TestAttempt = {
      id: `attempt_${Date.now()}`,
      userId: currentUser.id,
      userEmail: currentUser.email,
      userName: currentUser.fullName,
      examId: exam.id,
      examTitle: exam.title,
      score,
      totalQuestions: total,
      correctCount,
      incorrectCount,
      unansweredCount,
      passed,
      timeSpentSeconds,
      answers,
      startedAt,
      submittedAt: new Date().toISOString(),
    };

    onFinishExam(attempt);
  };

  if (examQuestions.length === 0) {
    return (
      <div className="max-w-4xl mx-auto px-4 py-16 text-center">
        <div className="bg-white rounded-2xl shadow-md p-8 border border-red-100">
          <h2 className="text-xl font-bold text-gray-800 mb-2">Đề thi chưa có câu hỏi</h2>
          <p className="text-sm text-gray-600 mb-6">Đề thi này hiện chưa được nạp ngân hàng câu hỏi. Vui lòng liên hệ Admin để cập nhật.</p>
          <button
            onClick={onCancel}
            className="bg-[#b22222] text-white px-6 py-2 rounded-xl text-sm font-bold shadow-md"
          >
            Quay lại trang chủ
          </button>
        </div>
      </div>
    );
  }

  const currentQ = examQuestions[currentIndex];
  const isAnswered = (qId: string) => answers[qId] !== undefined && answers[qId] !== null;
  const answeredCount = examQuestions.filter((q) => isAnswered(q.id)).length;
  const linkedPeriodTitle = exam.periodTitle || examPeriods.find((p) => p.id === exam.periodId)?.title || '';
  const isMockExam = exam.id.startsWith('mock_');
  const audienceDisplay = exam.audienceLabel || (exam.targetAudience || '').replace(/^[+\-]\s*/, '');
  const subjectDisplay = exam.subjectTitle || exam.title;

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6 space-y-6 animate-fadeIn">
      {/* Top Exam Header Bar */}
      <div className="bg-white rounded-2xl shadow-sm border border-red-100 p-4 sm:p-6 flex flex-col md:flex-row justify-between items-start md:items-center gap-4 sticky top-20 z-30">
        <div className="space-y-1">
          {(linkedPeriodTitle || exam.code) && (
            <span className="inline-block bg-red-50 text-[#b22222] font-bold text-xs px-2.5 py-1 rounded-md border border-red-200">
              {linkedPeriodTitle || exam.code}
            </span>
          )}
          {isMockExam && audienceDisplay && (
            <div className="text-xs sm:text-sm font-semibold text-gray-600 pt-0.5">
              Đối tượng: <span className="font-bold text-gray-800">{audienceDisplay}</span>
            </div>
          )}
          <h1 className="text-xs sm:text-sm font-semibold text-gray-600 pt-0.5">
            Nghiệp vụ: <span className="font-bold text-gray-900">{subjectDisplay}</span>
          </h1>
        </div>

        <div className="flex items-center space-x-4">
          <div className={`flex items-center space-x-2 px-4 py-2 rounded-xl font-mono font-bold text-base shadow-inner ${
            hasTimeLimit && timeLeft < 300 ? 'bg-red-100 text-red-700 animate-pulse border border-red-300' : 'bg-gray-100 text-gray-800'
          }`}>
            <Clock className="w-5 h-5 text-[#b22222]" />
            <span>{hasTimeLimit ? formatTime(timeLeft) : 'Không giới hạn'}</span>
          </div>

          <button
            onClick={() => setShowSubmitConfirm(true)}
            className="bg-[#006837] hover:bg-[#00522b] text-white font-bold px-5 py-2.5 rounded-xl text-sm shadow-md transition-all flex items-center space-x-2"
          >
            <Send className="w-4 h-4" />
            <span>Nộp bài</span>
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-4 gap-6">
        {/* Main Question Area */}
        <div className="lg:col-span-3 bg-white rounded-2xl shadow-sm border border-red-100 p-6 md:p-8 flex flex-col justify-between min-h-[500px]">
          <div>
            <div className="flex justify-between items-center mb-6 pb-4 border-b border-gray-100">
              <span className="text-sm font-extrabold text-[#b22222] uppercase tracking-wider">
                Câu hỏi {currentIndex + 1} / {examQuestions.length}
              </span>
              <button
                onClick={() => toggleFlag(currentQ.id)}
                className={`flex items-center space-x-1.5 px-3 py-1.5 rounded-lg text-xs font-bold transition-colors ${
                  flagged[currentQ.id]
                    ? 'bg-amber-100 text-amber-800 border border-amber-300'
                    : 'bg-gray-100 text-gray-600 hover:bg-gray-200'
                }`}
              >
                <Flag className={`w-3.5 h-3.5 ${flagged[currentQ.id] ? 'fill-amber-600 text-amber-600' : ''}`} />
                <span>{flagged[currentQ.id] ? 'Đã đánh dấu xem lại' : 'Đánh dấu'}</span>
              </button>
            </div>

            <h3 className="text-base md:text-lg font-bold text-gray-900 mb-6 leading-relaxed">
              {currentQ.question}
            </h3>

            {/* Options */}
            <div className="space-y-3">
              {currentQ.options.map((option, idx) => {
                const optLetter = ['A', 'B', 'C', 'D'][idx];
                const isSelected = answers[currentQ.id] === idx;
                const isCorrectOpt = idx === currentQ.correctAnswer;
                
                let btnClass = 'bg-gray-50/50 border-gray-200 hover:border-red-200 hover:bg-gray-50 text-gray-800';
                let spanClass = 'bg-white border border-gray-300 text-gray-600 group-hover:border-red-300';

                if (isSelected) {
                  if (showCorrectOnSelect && isCorrectOpt) {
                    btnClass = 'bg-emerald-50 border-emerald-500 text-[#006837] font-bold shadow-sm';
                    spanClass = 'bg-[#006837] text-white';
                  } else {
                    btnClass = 'bg-red-50 border-[#b22222] text-[#b22222] shadow-sm';
                    spanClass = 'bg-[#b22222] text-white';
                  }
                }

                return (
                  <button
                    key={idx}
                    type="button"
                    onClick={() => handleSelectOption(currentQ.id, idx)}
                    className={`w-full text-left p-4 rounded-xl border transition-all flex items-start space-x-3.5 group ${btnClass}`}
                  >
                    <span className={`w-7 h-7 rounded-lg flex items-center justify-center font-bold text-xs shrink-0 transition-colors ${spanClass}`}>
                      {optLetter}
                    </span>
                    <span className="text-sm font-medium leading-relaxed pt-0.5">{option}</span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Navigation Bottom Buttons */}
          <div className="flex justify-between items-center gap-2 pt-8 mt-8 border-t border-gray-100">
            <button
              onClick={() => {
                setCurrentIndex((prev) => {
                  const next = Math.max(0, prev - 1);
                  window.scrollTo({ top: 0, behavior: 'smooth' });
                  return next;
                });
              }}
              disabled={currentIndex === 0}
              className="shrink-0 px-3.5 py-2 border border-gray-300 rounded-xl text-xs font-bold text-gray-700 hover:bg-gray-100 disabled:opacity-40 disabled:cursor-not-allowed flex items-center space-x-1"
            >
              <ChevronLeft className="w-4 h-4" />
              <span>Câu trước</span>
            </button>

            <div className="flex flex-col sm:flex-row items-center justify-center text-center text-xs text-gray-500 font-medium leading-tight gap-0.5 sm:gap-1">
              <span>
                Đã trả lời<span className="hidden sm:inline">:</span>
              </span>
              <span>
                <b className="text-[#006837]">{answeredCount}</b> / {examQuestions.length}
              </span>
            </div>

            <button
              onClick={() => {
                setCurrentIndex((prev) => {
                  const next = Math.min(examQuestions.length - 1, prev + 1);
                  window.scrollTo({ top: 0, behavior: 'smooth' });
                  return next;
                });
              }}
              disabled={currentIndex === examQuestions.length - 1}
              className="shrink-0 px-3.5 py-2 bg-[#b22222] hover:bg-[#991b1b] text-white rounded-xl text-xs font-bold shadow-sm disabled:opacity-40 disabled:cursor-not-allowed flex items-center space-x-1"
            >
              <span>Câu tiếp</span>
              <ChevronRight className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Question Navigator Sidebar */}
        <div className="bg-white rounded-2xl shadow-sm border border-red-100 p-6 flex flex-col justify-between">
          <div>
            <h4 className="font-bold text-gray-800 text-sm mb-4 flex items-center justify-between">
              <span>Bảng câu hỏi</span>
              <span className="text-xs text-gray-500 font-normal">{answeredCount}/{examQuestions.length} câu</span>
            </h4>

            <div className="grid grid-cols-5 gap-2 max-h-[380px] overflow-y-auto p-1">
              {examQuestions.map((q, idx) => {
                const answered = isAnswered(q.id);
                const isFlagged = flagged[q.id];
                const isCurrent = currentIndex === idx;

                let btnStyle = 'bg-gray-100 text-gray-700 border-gray-200 hover:bg-gray-200';
                if (answered) {
                  btnStyle = 'bg-emerald-50 text-[#006837] border-emerald-300 font-bold';
                }
                if (isFlagged) {
                  btnStyle = 'bg-amber-100 text-amber-900 border-amber-400 font-bold';
                }
                if (isCurrent) {
                  btnStyle += ' ring-2 ring-[#b22222] font-black scale-105';
                }

                return (
                  <button
                    key={q.id}
                    onClick={() => {
                      setCurrentIndex(idx);
                      window.scrollTo({ top: 0, behavior: 'smooth' });
                    }}
                    className={`h-10 rounded-lg border text-xs font-bold transition-all relative flex items-center justify-center ${btnStyle}`}
                  >
                    {idx + 1}
                    {isFlagged && (
                      <span className="absolute -top-1 -right-1 w-2.5 h-2.5 bg-amber-500 rounded-full border border-white" />
                    )}
                  </button>
                );
              })}
            </div>

            {/* Legend */}
            <div className="mt-6 pt-4 border-t border-gray-100 space-y-2 text-[11px] text-gray-600">
              <div className="flex items-center space-x-2">
                <span className="w-3 h-3 rounded bg-emerald-100 border border-emerald-300 inline-block" />
                <span>Đã trả lời</span>
              </div>
              <div className="flex items-center space-x-2">
                <span className="w-3 h-3 rounded bg-gray-100 border border-gray-300 inline-block" />
                <span>Chưa trả lời</span>
              </div>
              <div className="flex items-center space-x-2">
                <span className="w-3 h-3 rounded bg-amber-100 border border-amber-400 inline-block" />
                <span>Đánh dấu xem lại</span>
              </div>
            </div>
          </div>

          <div className="pt-6 mt-6 border-t border-gray-100">
            <button
              onClick={() => setShowSubmitConfirm(true)}
              className="w-full bg-[#b22222] hover:bg-[#991b1b] text-white font-bold py-3 rounded-xl text-xs shadow-md transition-all flex items-center justify-center space-x-2"
            >
              <Send className="w-4 h-4" />
              <span>Nộp bài</span>
            </button>
          </div>
        </div>
      </div>

      {/* Submit Confirmation Modal */}
      {showSubmitConfirm && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-xs p-4 animate-fadeIn">
          <div className="bg-white rounded-2xl shadow-2xl max-w-md w-full overflow-hidden border border-red-100 p-6 space-y-4">
            <div className="w-12 h-12 rounded-full bg-red-100 text-[#b22222] flex items-center justify-center mx-auto text-xl font-bold">
              <AlertTriangle className="w-6 h-6" />
            </div>
            <div className="text-center">
              <h3 className="text-lg font-black text-gray-900">Xác nhận nộp bài thi?</h3>
              <p className="text-xs text-gray-600 mt-1">
                Bạn đã trả lời <b className="text-[#006837]">{answeredCount}</b> / {examQuestions.length} câu hỏi.
                {examQuestions.length - answeredCount > 0 && (
                  <span className="text-amber-600 block mt-1">⚠️ Còn {examQuestions.length - answeredCount} câu chưa trả lời.</span>
                )}
              </p>
            </div>

            <div className="bg-gray-50 p-4 rounded-xl text-xs space-y-1 text-gray-700">
              <p>• Thời gian làm bài còn lại: <b>{hasTimeLimit ? formatTime(timeLeft) : 'Không giới hạn'}</b></p>
              <p>• Sau khi nộp, bạn sẽ xem được điểm số và chi tiết đáp án.</p>
            </div>

            <div className="flex space-x-3 pt-2">
              <button
                onClick={() => setShowSubmitConfirm(false)}
                className="flex-1 bg-white hover:bg-gray-100 text-gray-700 border border-gray-300 font-bold py-2.5 rounded-xl text-xs"
              >
                Tiếp tục làm bài
              </button>
              <button
                onClick={() => {
                  setShowSubmitConfirm(false);
                  handleSubmitExam(false);
                }}
                className="flex-1 bg-[#006837] hover:bg-[#00522b] text-white font-bold py-2.5 rounded-xl text-xs shadow-md"
              >
                Xác nhận nộp bài
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
