import React, { useState, useEffect, useRef } from 'react';
import { Exam, Question, TestAttempt, User, ExamPeriod, ExamDraft } from '../types';
import { Clock, AlertTriangle, Flag, CheckCircle, ChevronLeft, ChevronRight, Send } from 'lucide-react';
import { getQuestionsForPeriodExam } from '../utils/examPeriodHelper';

interface ExamRoomProps {
  exam: Exam;
  questions: Question[];
  currentUser: User;
  examPeriods?: ExamPeriod[];
  selectedPeriodId?: string;
  initialDraft?: ExamDraft | null;
  onSaveDraft?: (draft: ExamDraft, flushImmediate?: boolean) => void;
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
  selectedPeriodId,
  initialDraft = null,
  onSaveDraft,
  onFinishExam,
  onCancel,
  customQuestions,
  customTimeLimit,
  showCorrectOnSelect = false,
}) => {
  const effectivePeriodId = selectedPeriodId || exam.periodId;
  const selectedPeriodObj = selectedPeriodId
    ? examPeriods.find((p) => p.id === selectedPeriodId)
    : undefined;
  const linkedPeriodTitle =
    selectedPeriodObj?.title ||
    exam.periodTitle ||
    examPeriods.find((p) => p.id === exam.periodId)?.title ||
    '';

  const examQuestions = customQuestions && customQuestions.length > 0 
    ? customQuestions 
    : getQuestionsForPeriodExam(questions, exam, effectivePeriodId, examPeriods).sort((a, b) => (a.stt ?? 0) - (b.stt ?? 0));

  const initialIdx =
    initialDraft && initialDraft.currentIndex >= 0 && initialDraft.currentIndex < examQuestions.length
      ? initialDraft.currentIndex
      : 0;

  const [currentIndex, setCurrentIndex] = useState(initialIdx);
  const [answers, setAnswers] = useState<Record<string, number>>(() => {
    if (initialDraft?.answers) return initialDraft.answers;
    if (exam.id === '__demo_practice__' && examQuestions[0]) {
      return { [examQuestions[0].id]: examQuestions[0].correctAnswer };
    }
    return {};
  });
  const [flagged, setFlagged] = useState<Record<string, boolean>>(() => initialDraft?.flagged || {});
  const hasTimeLimit = (customTimeLimit ?? exam.timeLimitMinutes) && (customTimeLimit ?? exam.timeLimitMinutes!) > 0;
  const [timeLeft, setTimeLeft] = useState(() =>
    hasTimeLimit
      ? initialDraft
        ? Math.max(1, initialDraft.timeLeftSeconds || 1)
        : (customTimeLimit ?? exam.timeLimitMinutes!) * 60
      : 0
  );
  const [showSubmitConfirm, setShowSubmitConfirm] = useState(false);

  const startTimeRef = useRef<number>(Date.now() - ((initialDraft?.elapsedSeconds || 0) * 1000));
  const startedAtRef = useRef<string>(initialDraft?.startedAt || new Date().toISOString());
  const answersRef = useRef<Record<string, number>>(answers);
  const flaggedRef = useRef<Record<string, boolean>>(flagged);
  const currentIndexRef = useRef<number>(currentIndex);
  const timeLeftRef = useRef<number>(timeLeft);
  const submittedRef = useRef<boolean>(false);
  const onSaveDraftRef = useRef(onSaveDraft);

  answersRef.current = answers;
  flaggedRef.current = flagged;
  currentIndexRef.current = currentIndex;
  timeLeftRef.current = timeLeft;
  onSaveDraftRef.current = onSaveDraft;

  const isMockExam = exam.id.startsWith('mock_');

  // Always start at the top of the exam page so mobile browsers don't keep the Home page scroll offset
  useEffect(() => {
    const scrollTopNow = () => {
      window.scrollTo({ top: 0, left: 0, behavior: 'auto' });
      document.documentElement.scrollTop = 0;
      document.body.scrollTop = 0;
    };
    scrollTopNow();
    const rafId = window.requestAnimationFrame(scrollTopNow);
    return () => window.cancelAnimationFrame(rafId);
  }, [exam.id]);

  const buildDraftPayload = (): ExamDraft => {
    const elapsedSeconds = Math.max(0, Math.floor((Date.now() - startTimeRef.current) / 1000));
    return {
      id: currentUser.id,
      userId: currentUser.id,
      mode: isMockExam ? 'mock' : 'practice',
      exam,
      ...(selectedPeriodId ? { selectedPeriodId } : {}),
      ...(linkedPeriodTitle ? { periodTitle: linkedPeriodTitle } : {}),
      questions: examQuestions,
      ...(customTimeLimit !== undefined ? { customTimeLimit } : {}),
      showCorrectOnSelect,
      answers: answersRef.current,
      flagged: flaggedRef.current,
      currentIndex: currentIndexRef.current,
      elapsedSeconds,
      timeLeftSeconds: timeLeftRef.current,
      startedAt: startedAtRef.current,
      updatedAt: new Date().toISOString(),
    };
  };

  // Auto-save whenever answers, flags, or current question change
  useEffect(() => {
    if (submittedRef.current || examQuestions.length === 0) return;
    onSaveDraftRef.current?.(buildDraftPayload(), false);
  }, [answers, flagged, currentIndex, exam.id]);

  // Periodic time-progress save (every 10s) & flush on tab hide / window close / crash protection
  useEffect(() => {
    if (examQuestions.length === 0) return;

    const periodicTimer = setInterval(() => {
      if (!submittedRef.current) {
        onSaveDraftRef.current?.(buildDraftPayload(), false);
      }
    }, 10000);

    const flushDraft = () => {
      if (!submittedRef.current) {
        onSaveDraftRef.current?.(buildDraftPayload(), true);
      }
    };

    const handleVisibilityChange = () => {
      if (document.visibilityState === 'hidden') {
        flushDraft();
      }
    };

    window.addEventListener('pagehide', flushDraft);
    window.addEventListener('beforeunload', flushDraft);
    document.addEventListener('visibilitychange', handleVisibilityChange);

    return () => {
      clearInterval(periodicTimer);
      window.removeEventListener('pagehide', flushDraft);
      window.removeEventListener('beforeunload', flushDraft);
      document.removeEventListener('visibilitychange', handleVisibilityChange);
    };
  }, [exam.id, examQuestions.length]);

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

  const handleSubmitExam = (_isTimeOut = false) => {
    if (submittedRef.current) return;
    submittedRef.current = true;
    const latestAnswers = answersRef.current;
    const timeSpentSeconds = Math.max(0, Math.floor((Date.now() - startTimeRef.current) / 1000));
    let correctCount = 0;
    let incorrectCount = 0;
    let unansweredCount = 0;

    examQuestions.forEach((q) => {
      const selected = latestAnswers[q.id];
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

    const resolvedAttemptPeriodId = selectedPeriodId || exam.periodId || '';
    const attempt: TestAttempt = {
      id: `attempt_${Date.now()}`,
      userId: currentUser.id,
      userEmail: currentUser.email,
      userName: currentUser.fullName,
      examId: exam.id,
      examTitle: exam.title,
      ...(resolvedAttemptPeriodId ? { examPeriodId: resolvedAttemptPeriodId } : {}),
      ...(linkedPeriodTitle ? { periodTitle: linkedPeriodTitle } : {}),
      score,
      totalQuestions: total,
      correctCount,
      incorrectCount,
      unansweredCount,
      passed,
      timeSpentSeconds,
      answers: latestAnswers,
      startedAt: startedAtRef.current,
      submittedAt: new Date().toISOString(),
    };

    onFinishExam(attempt);
  };

  if (examQuestions.length === 0) {
    return (
      <div className="max-w-4xl mx-auto px-4 py-16 text-center">
        <div className="bg-white rounded-2xl shadow-md p-8 border border-red-100">
          <h2 className="text-xl font-bold text-gray-800 mb-2">Đề thi chưa có câu hỏi</h2>
          <p className="text-sm text-gray-600 mb-6">Vui lòng liên hệ Admin.
          </p>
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
  const audienceDisplay = exam.audienceLabel || (exam.targetAudience || '').replace(/^[+\-]\s*/, '');
  const subjectDisplay = exam.subjectTitle || exam.title;

  return (
    <div className="aq-exam-room max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6 space-y-6 animate-fadeIn">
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

        <div className="flex items-center justify-center md:justify-end gap-3 w-full md:w-auto shrink-0">
          <div className={`flex-1 max-w-[160px] md:flex-none md:max-w-none md:w-[134px] py-2.5 md:py-0 md:h-11 px-3 rounded-xl font-mono font-bold text-xs md:text-sm shadow-inner flex items-center justify-center gap-1.5 md:gap-2 shrink-0 ${
            hasTimeLimit && timeLeft < 300 ? 'bg-red-100 text-red-700 animate-pulse border border-red-300' : 'bg-gray-100 text-gray-800'
          }`}>
            <Clock className="w-3.5 h-3.5 md:w-4 md:h-4 text-[#b22222] shrink-0" />
            <span>{hasTimeLimit ? formatTime(timeLeft) : '-/-'}</span>
          </div>

          <button
            type="button"
            onClick={() => setShowSubmitConfirm(true)}
            className="flex-1 max-w-[160px] md:flex-none md:max-w-none md:w-[134px] py-2.5 md:py-0 md:h-11 px-3 bg-[#006837] hover:bg-[#00522b] text-white font-bold rounded-xl text-xs md:text-sm shadow-md transition-all flex items-center justify-center gap-1.5 md:gap-2 shrink-0"
          >
            <Send className="w-3.5 h-3.5 md:w-4 md:h-4 shrink-0" />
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
              {currentQ.options
                .map((option, idx) => ({ option, idx }))
                .filter((item) => item.option && item.option.trim() !== '')
                .map(({ option, idx }, displayIdx) => {
                  const optLetter = ['A', 'B', 'C', 'D'][displayIdx] || String(displayIdx + 1);
                  const isSelected = answers[currentQ.id] === idx;
                  const isCorrectOpt = idx === currentQ.correctAnswer;
                  
                  let btnClass = 'bg-gray-50/50 border-gray-200 hover:border-red-200 hover:bg-gray-50 text-gray-800';
                  let spanClass = 'bg-white border border-gray-300 text-gray-600 group-hover:border-red-300';

                  if (isSelected) {
                    if (showCorrectOnSelect && isCorrectOpt) {
                      btnClass = 'aq-correct-option bg-emerald-50 border-emerald-500 text-[#006837] font-bold shadow-sm';
                      spanClass = 'aq-correct-option-badge bg-[#006837] text-white';
                    } else if (showCorrectOnSelect) {
                      btnClass = 'aq-incorrect-option bg-red-50 border-[#b22222] text-[#b22222] shadow-sm';
                      spanClass = 'aq-incorrect-option-badge bg-[#b22222] text-white';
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
                      className={`aq-exam-option w-full text-left p-4 rounded-xl border transition-all flex items-start space-x-3.5 group ${btnClass}`}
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
        <div className="bg-white rounded-2xl shadow-sm border border-red-100 p-6 flex flex-col">
          <div>
            <h4 className="font-bold text-gray-800 text-sm mb-4 flex items-center justify-between">
              <span>Bảng câu hỏi</span>
              <span className="text-xs text-gray-500 font-normal">{answeredCount}/{examQuestions.length} câu</span>
            </h4>

            <div className="grid grid-cols-5 gap-2 max-h-[480px] overflow-y-auto p-1">
              {examQuestions.map((q, idx) => {
                const answered = isAnswered(q.id);
                const isFlagged = flagged[q.id];
                const isCurrent = currentIndex === idx;

                let btnStyle = 'aq-quiz-nav-unanswered bg-gray-100 text-gray-700 border-gray-200 hover:bg-gray-200';
                if (answered) {
                  btnStyle = 'aq-quiz-nav-answered bg-emerald-50 text-[#006837] border-emerald-300 font-bold';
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
                <span className="aq-quiz-nav-answered-swatch w-3 h-3 rounded bg-emerald-100 border border-emerald-300 inline-block" />
                <span>Đã trả lời</span>
              </div>
              <div className="flex items-center space-x-2">
                <span className="aq-quiz-nav-unanswered-swatch w-3 h-3 rounded bg-gray-100 border border-gray-300 inline-block" />
                <span>Chưa trả lời</span>
              </div>
              <div className="flex items-center space-x-2">
                <span className="w-3 h-3 rounded bg-amber-100 border border-amber-400 inline-block" />
                <span>Đánh dấu xem lại</span>
              </div>
            </div>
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
