import React, { useState, useEffect } from 'react';
import { TestAttempt, Exam, Question, User } from '../types';
import { Award, CheckCircle2, XCircle, Clock, ArrowLeft, HelpCircle, Sparkles, AlertCircle } from 'lucide-react';
import confetti from 'canvas-confetti';

interface ExamResultProps {
  attempt: TestAttempt;
  exam: Exam;
  questions: Question[];
  onBackToHome: () => void;
  currentUser: User;
}

export const ExamResult: React.FC<ExamResultProps> = ({
  attempt,
  exam,
  questions,
  onBackToHome,
  currentUser,
}) => {
  const examQuestions = questions.filter((q) => q.examId === exam.id);
  const [filter, setFilter] = useState<'all' | 'correct' | 'incorrect' | 'unanswered'>('all');
  const [aiExplanations, setAiExplanations] = useState<Record<string, string>>({});
  const [loadingAiId, setLoadingAiId] = useState<string | null>(null);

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

  const handleAskAI = async (q: Question) => {
    if (aiExplanations[q.id]) return;
    setLoadingAiId(q.id);
    try {
      const res = await fetch('/api/explain-question', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          question: q.question,
          options: q.options,
          correctAnswer: q.correctAnswer,
        }),
      });
      const data = await res.json();
      if (data.success) {
        setAiExplanations((prev) => ({ ...prev, [q.id]: data.explanation }));
      } else {
        setAiExplanations((prev) => ({ ...prev, [q.id]: 'Không thể tải giải thích từ AI.' }));
      }
    } catch (err) {
      setAiExplanations((prev) => ({ ...prev, [q.id]: 'Lỗi kết nối tới AI server.' }));
    } finally {
      setLoadingAiId(null);
    }
  };

  const filteredQuestions = examQuestions.filter((q) => {
    const userAns = attempt.answers[q.id];
    const isCorrect = userAns === q.correctAnswer;
    const isUnanswered = userAns === undefined || userAns === null;

    if (filter === 'correct') return isCorrect;
    if (filter === 'incorrect') return !isUnanswered && !isCorrect;
    if (filter === 'unanswered') return isUnanswered;
    return true;
  });

  return (
    <div className="max-w-5xl mx-auto px-4 py-8 space-y-8 animate-fadeIn">
      {/* Top Summary Card */}
      <div className={`rounded-2xl shadow-xl p-8 text-white relative overflow-hidden ${
        attempt.passed
          ? 'bg-gradient-to-r from-[#006837] via-[#047857] to-[#065f46]'
          : 'bg-gradient-to-r from-[#b22222] via-[#991b1b] to-[#7f1d1d]'
      }`}>
        <div className="absolute right-0 bottom-0 opacity-10 transform translate-x-8 translate-y-8">
          <Award className="w-80 h-80" />
        </div>

        <div className="relative z-10 flex flex-col md:flex-row justify-between items-center gap-6">
          <div className="space-y-2 text-center md:text-left">
            <div className="inline-flex items-center space-x-2 bg-white/10 backdrop-blur-md px-3 py-1 rounded-full text-xs font-bold border border-white/20">
              <span>🌾 aQuiz Results</span>
            </div>
            <h1 className="text-2xl md:text-3xl font-black">{exam.title}</h1>
            <p className="text-sm text-gray-100">
              Thí sinh: <b className="text-white">{currentUser.fullName}</b> ({currentUser.email})
            </p>
          </div>

          <div className="bg-white/10 backdrop-blur-md border border-white/20 rounded-2xl p-6 text-center shrink-0">
            <div className="text-xs uppercase font-bold text-gray-200 mb-1">Kết quả kiểm tra</div>
            <div className="text-4xl md:text-5xl font-black tracking-tight mb-1">{attempt.score}%</div>
            <div className={`inline-flex items-center space-x-1 px-3 py-0.5 rounded-full text-xs font-bold ${
              attempt.passed ? 'bg-white text-[#006837]' : 'bg-white text-[#b22222]'
            }`}>
              {attempt.passed ? 'ĐẠT YÊU CẦU ✅' : 'CHƯA ĐẠT ❌'}
            </div>
          </div>
        </div>
      </div>

      {/* Stats Grid */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-4 text-center">
          <div className="text-xs text-gray-500 font-bold mb-1">Số câu đúng</div>
          <div className="text-2xl font-black text-[#006837]">{attempt.correctCount} / {attempt.totalQuestions}</div>
        </div>
        <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-4 text-center">
          <div className="text-xs text-gray-500 font-bold mb-1">Số câu sai</div>
          <div className="text-2xl font-black text-[#b22222]">{attempt.incorrectCount}</div>
        </div>
        <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-4 text-center">
          <div className="text-xs text-gray-500 font-bold mb-1">Bỏ qua</div>
          <div className="text-2xl font-black text-amber-600">{attempt.unansweredCount}</div>
        </div>
        <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-4 text-center">
          <div className="text-xs text-gray-500 font-bold mb-1">Thời gian làm bài</div>
          <div className="text-lg font-black text-gray-800 pt-1">{formatTime(attempt.timeSpentSeconds)}</div>
        </div>
      </div>

      {/* Action / Filter bar */}
      <div className="bg-white rounded-xl shadow-sm border border-red-100 p-4 flex flex-col md:flex-row justify-between items-center gap-4">
        <div className="flex items-center space-x-2 w-full md:w-auto">
          <span className="text-xs font-bold text-gray-700">Lọc câu hỏi:</span>
          <div className="flex space-x-1">
            <button
              onClick={() => setFilter('all')}
              className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-colors ${
                filter === 'all' ? 'bg-[#b22222] text-white' : 'bg-gray-100 text-gray-600 hover:bg-gray-200'
              }`}
            >
              Tất cả ({examQuestions.length})
            </button>
            <button
              onClick={() => setFilter('correct')}
              className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-colors ${
                filter === 'correct' ? 'bg-[#006837] text-white' : 'bg-gray-100 text-gray-600 hover:bg-gray-200'
              }`}
            >
              Đúng ({attempt.correctCount})
            </button>
            <button
              onClick={() => setFilter('incorrect')}
              className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-colors ${
                filter === 'incorrect' ? 'bg-[#b22222] text-white' : 'bg-gray-100 text-gray-600 hover:bg-gray-200'
              }`}
            >
              Sai ({attempt.incorrectCount})
            </button>
          </div>
        </div>

        <button
          onClick={onBackToHome}
          className="bg-gray-100 hover:bg-gray-200 text-gray-800 font-bold px-4 py-2 rounded-xl text-xs flex items-center space-x-2 transition-colors"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>Về trang chủ</span>
        </button>
      </div>

      {/* Review Questions List */}
      <div className="space-y-6">
        <h2 className="text-lg font-black text-gray-800">Chi tiết đáp án & Trích dẫn nguồn</h2>

        {filteredQuestions.map((q, idx) => {
          const userAns = attempt.answers[q.id];
          const isCorrect = userAns === q.correctAnswer;
          const isUnanswered = userAns === undefined || userAns === null;

          return (
            <div
              key={q.id}
              className={`bg-white rounded-2xl shadow-sm border p-6 space-y-4 ${
                isCorrect ? 'border-emerald-200' : isUnanswered ? 'border-amber-200' : 'border-red-200'
              }`}
            >
              <div className="flex justify-between items-start">
                <span className="text-xs font-black text-gray-500 uppercase">
                  Câu hỏi {q.stt || idx + 1}
                </span>
                <span className={`px-2.5 py-1 rounded-md text-xs font-bold flex items-center space-x-1 ${
                  isCorrect
                    ? 'bg-emerald-50 text-[#006837] border border-emerald-300'
                    : isUnanswered
                    ? 'bg-amber-50 text-amber-700 border border-amber-300'
                    : 'bg-red-50 text-[#b22222] border border-red-300'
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

              <h3 className="text-base font-bold text-gray-900 leading-relaxed">{q.question}</h3>

              {/* Options */}
              <div className="space-y-2">
                {q.options.map((opt, optIdx) => {
                  const optLetter = ['A', 'B', 'C', 'D'][optIdx];
                  const isUserSelection = userAns === optIdx;
                  const isRightAnswer = optIdx === q.correctAnswer;

                  let optClass = 'bg-gray-50 border-gray-200 text-gray-700';
                  if (isRightAnswer) {
                    optClass = 'bg-emerald-50 border-emerald-300 text-[#006837] font-bold';
                  } else if (isUserSelection && !isCorrect) {
                    optClass = 'bg-red-50 border-red-300 text-[#b22222] font-bold';
                  }

                  return (
                    <div
                      key={optIdx}
                      className={`p-3 rounded-xl border text-sm flex items-center justify-between ${optClass}`}
                    >
                      <div className="flex items-center space-x-3">
                        <span className="w-6 h-6 rounded bg-white border border-gray-300 flex items-center justify-center font-bold text-xs">
                          {optLetter}
                        </span>
                        <span>{opt}</span>
                      </div>
                      <div className="flex items-center space-x-2 text-xs font-semibold">
                        {isRightAnswer && <span className="text-[#006837]">Đáp án đúng</span>}
                        {isUserSelection && !isRightAnswer && <span className="text-[#b22222]">Bạn đã chọn</span>}
                      </div>
                    </div>
                  );
                })}
              </div>

              {/* Explanation / Source */}
              <div className="bg-gray-50 rounded-xl p-4 border border-gray-200 space-y-2 text-xs">
                <div className="font-bold text-gray-800 flex items-center space-x-1.5">
                  <HelpCircle className="w-4 h-4 text-[#b22222]" />
                  <span>Trích dẫn nguồn & Giải thích:</span>
                </div>
                <p className="text-gray-600 leading-relaxed">{q.explanation}</p>

                {/* AI Explanation Button */}
                <div className="pt-2">
                  {aiExplanations[q.id] ? (
                    <div className="bg-emerald-50 border border-emerald-200 p-3 rounded-lg text-emerald-900 space-y-1">
                      <div className="font-bold flex items-center space-x-1 text-[#006837]">
                        <Sparkles className="w-3.5 h-3.5" />
                        <span>Giải thích chi tiết từ AI Gemini:</span>
                      </div>
                      <p className="leading-relaxed">{aiExplanations[q.id]}</p>
                    </div>
                  ) : (
                    <button
                      type="button"
                      onClick={() => handleAskAI(q)}
                      disabled={loadingAiId === q.id}
                      className="inline-flex items-center space-x-1.5 text-xs font-bold text-[#b22222] bg-red-50 hover:bg-red-100 border border-red-200 px-3 py-1.5 rounded-lg transition-colors"
                    >
                      <Sparkles className="w-3.5 h-3.5" />
                      <span>{loadingAiId === q.id ? 'AI đang phân tích...' : 'Yêu cầu AI giải thích chi tiết nghiệp vụ'}</span>
                    </button>
                  )}
                </div>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
};
