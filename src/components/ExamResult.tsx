import React, { useState, useEffect } from 'react';
import { TestAttempt, Exam, Question, User, ExamPeriod } from '../types';
import { CheckCircle2, XCircle, ArrowLeft, HelpCircle, AlertCircle } from 'lucide-react';
import { HeroBanner } from './HeroBanner';
import confetti from 'canvas-confetti';

interface ExamResultProps {
  attempt: TestAttempt;
  exam: Exam;
  questions: Question[];
  customQuestions?: Question[];
  examPeriods?: ExamPeriod[];
  onBackToHome: () => void;
  currentUser: User;
}

export const ExamResult: React.FC<ExamResultProps> = ({
  attempt,
  exam,
  questions,
  customQuestions,
  examPeriods = [],
  onBackToHome,
}) => {
  const answeredQuestionIds = Object.keys(attempt.answers || {});
  const examQuestions =
    customQuestions && customQuestions.length > 0
      ? customQuestions
      : questions
          .filter((q) => answeredQuestionIds.includes(q.id) || q.examId === exam?.id)
          .sort((a, b) => (a.stt ?? 0) - (b.stt ?? 0));
  const [filter, setFilter] = useState<'all' | 'correct' | 'incorrect' | 'unanswered'>('all');

  useEffect(() => {
    if (attempt.passed) {
      confetti({
        particleCount: 120,
        spread: 80,
        origin: { y: 0.6 },
      });
    }
  }, [attempt.passed]);

  const formatTime = (seconds: number) => {
    const m = Math.floor(seconds / 60);
    const s = seconds % 60;
    return `${m} phút ${s} giây`;
  };

  const unansweredInPoolCount = examQuestions.filter((q) => {
    const userAns = attempt.answers[q.id];
    return userAns === undefined || userAns === null;
  }).length;

  const filteredQuestions = examQuestions.filter((q) => {
    const userAns = attempt.answers[q.id];
    const isCorrect = userAns === q.correctAnswer;
    const isUnanswered = userAns === undefined || userAns === null;

    if (filter === 'correct') return isCorrect;
    if (filter === 'incorrect') return !isUnanswered && !isCorrect;
    if (filter === 'unanswered') return isUnanswered;
    return true;
  });

  const linkedPeriodTitle =
    attempt.periodTitle ||
    examPeriods.find((p) => p.id === attempt.examPeriodId)?.title ||
    exam?.periodTitle ||
    examPeriods.find((p) => p.id === exam?.periodId)?.title ||
    '';
  const isMockExam = exam?.id?.startsWith('mock_') || attempt.examId?.startsWith('mock_');
  const audienceDisplay = exam?.audienceLabel || exam?.targetAudience?.replace(/^[+\-]\s*/, '') || '';
  const subjectDisplay = exam?.subjectTitle || exam?.title || attempt.examTitle;

  return (
    <div className="w-full min-w-0 max-w-5xl mx-auto px-4 py-8 space-y-8 animate-fadeIn">
      {/* Top Summary Card */}
      <HeroBanner
        badge={
          linkedPeriodTitle ? (
            <span className="inline-block bg-white/20 text-white text-xs font-bold px-2.5 py-1 rounded-md">
              {linkedPeriodTitle}
            </span>
          ) : undefined
        }
        subtitle={isMockExam && audienceDisplay ? `Đối tượng: ${audienceDisplay}` : undefined}
        title={
          <>
            <span className="block text-sm md:text-base font-bold text-red-100 mb-1">
              Nghiệp vụ:
            </span>
            <span className="block">{subjectDisplay}</span>
          </>
        }
        actions={
          <div className="bg-[#b22222] border border-white/25 rounded-2xl p-6 text-center shrink-0 text-white shadow-lg flex flex-col items-center justify-center">
            <div className="text-xs uppercase font-bold text-red-50 mb-1">Kết quả kiểm tra</div>
            <div className="text-sm font-bold text-emerald-200 mb-0.5">{attempt.correctCount} / {attempt.totalQuestions} câu đúng</div>
            <div className="text-4xl md:text-5xl font-black tracking-tight mb-1">
              {attempt.score}
              <span className="text-lg md:text-xl font-bold text-red-100 ml-1">điểm</span>
            </div>
            <div className={`inline-flex items-center space-x-1 px-3 py-0.5 rounded-full text-xs font-bold ${
              attempt.passed ? 'bg-white text-[#006837]' : 'bg-white text-[#b22222]'
            }`}>
              {attempt.passed ? 'ĐẠT YÊU CẦU ✅' : 'CHƯA ĐẠT'}
            </div>
          </div>
        }
      />

      {/* Stats Grid */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <div className="min-w-0 bg-white rounded-xl shadow-sm border border-gray-200 p-4 text-center">
          <div className="text-xs text-gray-500 font-bold mb-1">Số câu đúng</div>
          <div className="aq-quiz-stat-correct text-2xl font-black text-[#006837]">{attempt.correctCount} / {attempt.totalQuestions}</div>
        </div>
        <div className="min-w-0 bg-white rounded-xl shadow-sm border border-gray-200 p-4 text-center">
          <div className="text-xs text-gray-500 font-bold mb-1">Số câu sai</div>
          <div className="aq-quiz-stat-incorrect text-2xl font-black text-[#b22222]">{attempt.incorrectCount}</div>
        </div>
        <div className="min-w-0 bg-white rounded-xl shadow-sm border border-gray-200 p-4 text-center">
          <div className="text-xs text-gray-500 font-bold mb-1">Bỏ qua</div>
          <div className="aq-quiz-stat-unanswered text-2xl font-black text-amber-600">{attempt.unansweredCount}</div>
        </div>
        <div className="min-w-0 bg-white rounded-xl shadow-sm border border-gray-200 p-4 text-center">
          <div className="text-xs text-gray-500 font-bold mb-1">Thời gian làm bài</div>
          <div className="text-lg font-black text-gray-800 pt-1">{formatTime(attempt.timeSpentSeconds)}</div>
        </div>
      </div>

      {/* Action / Filter bar */}
      <div className="min-w-0 bg-white rounded-xl shadow-sm border border-red-100 p-4 flex flex-col md:flex-row justify-between items-stretch md:items-center gap-3 md:gap-4">
        <div className="min-w-0 flex flex-col sm:flex-row sm:items-center gap-2 w-full md:w-auto">
          <span className="text-xs font-bold text-gray-700 shrink-0">Lọc câu hỏi:</span>
          <div className="grid grid-cols-2 sm:flex sm:flex-wrap items-center gap-1.5 w-full sm:w-auto min-w-0">
            <button
              onClick={() => setFilter('all')}
              className={`min-w-0 sm:flex-none whitespace-nowrap px-2.5 sm:px-3 py-1.5 rounded-lg text-xs font-bold transition-colors text-center ${
                filter === 'all' ? 'bg-[#b22222] text-white' : 'bg-gray-100 text-gray-600 hover:bg-gray-200'
              }`}
            >
              Tất cả ({examQuestions.length})
            </button>
            <button
              onClick={() => setFilter('correct')}
              className={`min-w-0 sm:flex-none whitespace-nowrap px-2.5 sm:px-3 py-1.5 rounded-lg text-xs font-bold transition-colors text-center ${
                filter === 'correct' ? 'aq-quiz-btn-correct-active bg-[#006837] text-white' : 'bg-gray-100 text-gray-600 hover:bg-gray-200'
              }`}
            >
              Đúng ({attempt.correctCount})
            </button>
            <button
              onClick={() => setFilter('incorrect')}
              className={`min-w-0 sm:flex-none whitespace-nowrap px-2.5 sm:px-3 py-1.5 rounded-lg text-xs font-bold transition-colors text-center ${
                filter === 'incorrect' ? 'aq-quiz-btn-incorrect-active bg-[#b22222] text-white' : 'bg-gray-100 text-gray-600 hover:bg-gray-200'
              }`}
            >
              Sai ({attempt.incorrectCount})
            </button>
            <button
              onClick={() => setFilter('unanswered')}
              className={`min-w-0 sm:flex-none whitespace-nowrap px-2.5 sm:px-3 py-1.5 rounded-lg text-xs font-bold transition-colors text-center ${
                filter === 'unanswered' ? 'aq-quiz-btn-unanswered-active bg-amber-600 text-white' : 'bg-gray-100 text-gray-600 hover:bg-gray-200'
              }`}
            >
              Bỏ qua ({unansweredInPoolCount})
            </button>
          </div>
        </div>

        <button
          onClick={onBackToHome}
          className="bg-gray-100 hover:bg-gray-200 text-gray-800 font-bold px-4 py-2 rounded-xl text-xs flex items-center justify-center space-x-2 transition-colors shrink-0 self-end md:self-auto"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>Về trang chủ</span>
        </button>
      </div>

      {/* Review Questions List */}
      <div className="space-y-6">
        <h2 className="text-lg font-black text-gray-800">Chi tiết đáp án</h2>

        {filteredQuestions.map((q, idx) => {
          const userAns = attempt.answers[q.id];
          const isCorrect = userAns === q.correctAnswer;
          const isUnanswered = userAns === undefined || userAns === null;

          return (
            <div
              key={q.id}
              className={`min-w-0 bg-white rounded-2xl shadow-sm border p-4 sm:p-6 space-y-4 ${
                isCorrect ? 'aq-quiz-card-correct border-emerald-200' : isUnanswered ? 'aq-quiz-card-unanswered border-amber-200' : 'aq-quiz-card-incorrect border-red-200'
              }`}
            >
              <div className="flex justify-between items-start gap-2 flex-wrap">
                <span className="text-xs font-black text-gray-500 uppercase">
                  Câu hỏi {examQuestions.indexOf(q) + 1}
                </span>
                <span className={`px-2.5 py-1 rounded-md text-xs font-bold flex items-center space-x-1 ${
                  isCorrect
                    ? 'aq-quiz-status-correct bg-emerald-50 text-[#006837] border border-emerald-300'
                    : isUnanswered
                    ? 'aq-quiz-status-unanswered bg-amber-50 text-amber-700 border border-amber-300'
                    : 'aq-quiz-status-incorrect bg-red-50 text-[#b22222] border border-red-300'
                }`}>
                  {isCorrect ? (
                    <>
                      <CheckCircle2 className="w-3.5 h-3.5" />
                      <span>Trả lời đúng</span>
                    </>
                  ) : isUnanswered ? (
                    <>
                      <AlertCircle className="w-3.5 h-3.5" />
                      <span>Chưa trả lời</span>
                    </>
                  ) : (
                    <>
                      <XCircle className="w-3.5 h-3.5" />
                      <span>Trả lời sai</span>
                    </>
                  )}
                </span>
              </div>

              <h3 className="text-base font-bold text-gray-900 leading-relaxed break-words [overflow-wrap:anywhere]">{q.question}</h3>

              {/* Options */}
              <div className="space-y-3">
                {q.options
                  .map((opt, optIdx) => ({ opt, optIdx }))
                  .filter((item) => item.opt && item.opt.trim() !== '')
                  .map(({ opt, optIdx }, displayIdx) => {
                    const optLetter = ['A', 'B', 'C', 'D'][displayIdx] || String(displayIdx + 1);
                    const isUserSelection = userAns === optIdx;
                    const isRightAnswer = optIdx === q.correctAnswer;

                    let optClass = 'bg-gray-50/50 border-gray-200 text-gray-800';
                    let badgeClass = 'bg-white border border-gray-300 text-gray-600';
                    if (isRightAnswer) {
                      optClass = 'aq-result-option-correct bg-emerald-50 border-emerald-400 text-[#006837] font-bold';
                      badgeClass = 'aq-correct-option-badge bg-[#006837] text-white';
                    } else if (isUserSelection && !isCorrect) {
                      optClass = 'aq-result-option-incorrect bg-red-50 border-red-300 text-[#b22222] font-bold';
                      badgeClass = 'aq-incorrect-option-badge bg-[#b22222] text-white';
                    }

                    return (
                      <div
                        key={optIdx}
                        className={`w-full min-w-0 text-left p-4 rounded-xl border flex items-start space-x-3.5 ${optClass}`}
                      >
                        <span className={`w-7 h-7 rounded-lg flex items-center justify-center font-bold text-xs shrink-0 ${badgeClass}`}>
                          {optLetter}
                        </span>
                        <span className="min-w-0 flex-1 text-sm font-medium leading-relaxed pt-0.5 break-words [overflow-wrap:anywhere]">{opt}</span>
                      </div>
                    );
                  })}
              </div>

              {/* Explanation / Source */}
              <div className="min-w-0 bg-gray-50 rounded-xl p-4 border border-gray-200 space-y-2 text-xs">
                <div className="font-bold text-gray-800 flex items-center space-x-1.5">
                  <HelpCircle className="w-4 h-4 text-[#b22222] shrink-0" />
                  <span>Trích dẫn nguồn:</span>
                </div>
                <p className="text-gray-600 leading-relaxed break-words [overflow-wrap:anywhere]">{q.explanation || 'Chưa có trích dẫn.'}</p>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
};
