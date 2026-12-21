import React, { useState } from 'react';
import { Exam, Question, ExamPeriod } from '../types';
import { Play, X, Lock } from 'lucide-react';
import { getQuestionsForPeriodExam } from '../utils/examPeriodHelper';

interface ExamConfigModalProps {
  exam: Exam;
  allQuestions: Question[];
  examPeriods?: ExamPeriod[];
  selectedPeriodId?: string;
  onStartConfiguredExam: (configuredQuestions: Question[], timeLimitMinutes: number, showCorrectOnSelect: boolean) => void;
  onClose: () => void;
}

export const ExamConfigModal: React.FC<ExamConfigModalProps> = ({
  exam,
  allQuestions,
  examPeriods = [],
  selectedPeriodId,
  onStartConfiguredExam,
  onClose,
}) => {
  const effectivePeriodId = selectedPeriodId || exam.periodId;
  const linkedPeriod = examPeriods.find((p) => p.id === effectivePeriodId);
  const isPeriodClosed = linkedPeriod?.status === 'closed';
  const periodLabel = linkedPeriod?.title || exam.periodTitle || 'Ôn tập thi nghiệp vụ';
  const examPool = getQuestionsForPeriodExam(allQuestions, exam, effectivePeriodId, examPeriods);
  const totalAvailable = examPool.length > 0 ? examPool.length : (exam.totalQuestions || 100);

  const [shuffleQuestions, setShuffleQuestions] = useState(false);
  const [shuffleAnswers, setShuffleAnswers] = useState(false);
  const [showCorrectOnSelect, setShowCorrectOnSelect] = useState(false);
  const [questionCountMode, setQuestionCountMode] = useState<'all' | 'custom'>('all');
  const [customCount, setCustomCount] = useState<number>(Math.min(50, totalAvailable));
  const [timeMode, setTimeMode] = useState<'unlimited' | 'custom'>('unlimited');
  const [customMinutes, setCustomMinutes] = useState<number>(exam.timeLimitMinutes > 0 ? exam.timeLimitMinutes : 45);

  const handleConfirm = () => {
    if (isPeriodClosed) return;
    let pool = examPool.length > 0 
      ? JSON.parse(JSON.stringify(examPool)) 
      : Array.from({ length: totalAvailable }, (_, i) => ({
          id: `sample_${i}`,
          examId: exam.id,
          ...(effectivePeriodId ? { examPeriodId: effectivePeriodId } : {}),
          question: `Câu hỏi ôn tập số ${i + 1} cho môn thi ${exam.title}?`,
          options: ['Đáp án A đúng', 'Đáp án B sai', 'Đáp án C sai', 'Đáp án D sai'],
          correctAnswer: 0,
          explanation: 'Theo quy định nghiệp vụ ngân hàng hiện hành.',
          category: 'Nghiệp vụ chuyên sâu',
          stt: i + 1
        }));

    // 1. Shuffle questions if requested
    if (shuffleQuestions) {
      for (let i = pool.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        [pool[i], pool[j]] = [pool[j], pool[i]];
      }
    }

    // 2. Shuffle answers if requested (keep empty options packed at the end)
    if (shuffleAnswers) {
      pool = pool.map((q: Question) => {
        const nonEmpty = q.options
          .map((opt, idx) => ({ opt, isCorrect: idx === q.correctAnswer }))
          .filter((item) => item.opt && item.opt.trim() !== '');
        for (let i = nonEmpty.length - 1; i > 0; i--) {
          const j = Math.floor(Math.random() * (i + 1));
          [nonEmpty[i], nonEmpty[j]] = [nonEmpty[j], nonEmpty[i]];
        }
        const padded: [string, string, string, string] = [
          nonEmpty[0]?.opt ?? '',
          nonEmpty[1]?.opt ?? '',
          nonEmpty[2]?.opt ?? '',
          nonEmpty[3]?.opt ?? '',
        ];
        const newCorrectAnswer = nonEmpty.findIndex((item) => item.isCorrect);
        return {
          ...q,
          options: padded,
          correctAnswer: newCorrectAnswer >= 0 ? newCorrectAnswer : q.correctAnswer
        };
      });
    }

    // 3. Select question count
    const targetCount = questionCountMode === 'all' 
      ? pool.length 
      : Math.max(1, Math.min(Number(customCount) || pool.length, pool.length));

    const finalQuestions = pool.slice(0, targetCount);
    
    const timeLimit =
      timeMode === 'unlimited'
        ? 0
        : Math.max(1, Number(customMinutes) || 1);

    onStartConfiguredExam(finalQuestions, timeLimit, showCorrectOnSelect);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-xs p-4 animate-fadeIn">
      <div className="bg-white rounded-2xl shadow-2xl border border-red-100 max-w-lg w-full overflow-hidden max-h-[92vh] overflow-y-auto">
        <div className="aq-modal-header bg-gradient-to-r from-[#8b0000] via-[#b22222] to-[#991b1b] p-6 text-white flex justify-between items-center relative">
          <div className="space-y-1">
            <span className="aq-modal-header-badge bg-white/20 px-2.5 py-0.5 rounded text-xs font-bold tracking-wider">{periodLabel}</span>
            <h2 className="text-lg font-black">Nghiệp vụ: {exam.title}</h2>
          </div>
          <button
            onClick={onClose}
            className="aq-modal-close-btn text-white/80 hover:text-white bg-black/10 hover:bg-black/20 p-1.5 rounded-full transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-5 space-y-3">
          {/* Section 1: Question & Answer Shuffling */}
          <div className="space-y-1.5">
            <label className="block text-xs font-black text-gray-800 tracking-wider">TÙY CHỌN HIỂN THỊ</label>
            <div className="space-y-2 bg-gray-50 p-3 rounded-xl border border-gray-200">
              <label className="flex items-center space-x-3 text-xs font-bold text-gray-700 cursor-pointer">
                <input
                  type="checkbox"
                  checked={!shuffleQuestions && !shuffleAnswers}
                  onChange={(e) => {
                    if (e.target.checked) {
                      setShuffleQuestions(false);
                      setShuffleAnswers(false);
                    }
                  }}
                  className="rounded text-[#b22222] focus:ring-[#b22222] w-4 h-4"
                />
                <span>Theo thứ tự mặc định</span>
              </label>

              <label className="flex items-center space-x-3 text-xs font-bold text-gray-700 cursor-pointer">
                <input
                  type="checkbox"
                  checked={shuffleQuestions}
                  onChange={(e) => setShuffleQuestions(e.target.checked)}
                  className="rounded text-[#b22222] focus:ring-[#b22222] w-4 h-4"
                />
                <span>Đảo câu hỏi</span>
              </label>

              <label className="flex items-center space-x-3 text-xs font-bold text-gray-700 cursor-pointer">
                <input
                  type="checkbox"
                  checked={shuffleAnswers}
                  onChange={(e) => setShuffleAnswers(e.target.checked)}
                  className="rounded text-[#b22222] focus:ring-[#b22222] w-4 h-4"
                />
                <span>Đảo câu trả lời</span>
              </label>

              <label className="flex items-center space-x-3 text-xs font-bold text-gray-700 cursor-pointer">
                <input
                  type="checkbox"
                  checked={showCorrectOnSelect}
                  onChange={(e) => setShowCorrectOnSelect(e.target.checked)}
                  className="rounded text-[#b22222] focus:ring-[#b22222] w-4 h-4"
                />
                <span>Đổi màu nếu chọn đúng đáp án</span>
              </label>
            </div>
          </div>

          {/* Section 2: Question Count */}
          <div className="space-y-1.5">
            <label className="block text-xs font-black text-gray-800 uppercase tracking-wider">Số lượng câu hỏi</label>
            <div className="space-y-2 bg-gray-50 p-3 rounded-xl border border-gray-200">
              <label className="flex items-center space-x-3 text-xs font-bold text-gray-700 cursor-pointer">
                <input
                  type="radio"
                  name="qCountMode"
                  checked={questionCountMode === 'all'}
                  onChange={() => setQuestionCountMode('all')}
                  className="text-[#b22222] focus:ring-[#b22222] w-4 h-4"
                />
                <span>Thi toàn bộ ({totalAvailable} câu)</span>
              </label>

              <label className="flex items-center space-x-3 text-xs font-bold text-gray-700 cursor-pointer">
                <input
                  type="radio"
                  name="qCountMode"
                  checked={questionCountMode === 'custom'}
                  onChange={() => setQuestionCountMode('custom')}
                  className="text-[#b22222] focus:ring-[#b22222] w-4 h-4"
                />
                <span>Thi theo số câu tùy chọn</span>
              </label>

              {questionCountMode === 'custom' && (
                <div className="pl-7 pt-0.5 flex items-center space-x-2">
                  <input
                    type="number"
                    min={1}
                    max={totalAvailable}
                    value={customCount}
                    onChange={(e) => setCustomCount(Number(e.target.value))}
                    className="w-28 px-3 py-1.5 text-xs border border-gray-300 rounded-lg outline-none font-bold text-gray-800 focus:ring-2 focus:ring-[#b22222]"
                  />
                  <span className="text-xs text-gray-500 font-medium">câu</span>
                </div>
              )}
            </div>
          </div>

          {/* Section 3: Time Limit */}
          <div className="space-y-1.5">
            <label className="block text-xs font-black text-gray-800 uppercase tracking-wider">THỜI GIAN LÀM BÀI</label>
            <div className="space-y-2 bg-gray-50 p-3 rounded-xl border border-gray-200">
              <label className="flex items-center space-x-3 text-xs font-bold text-gray-700 cursor-pointer">
                <input
                  type="radio"
                  name="timeLimitMode"
                  checked={timeMode === 'unlimited'}
                  onChange={() => setTimeMode('unlimited')}
                  className="text-[#b22222] focus:ring-[#b22222] w-4 h-4"
                />
                <span>Không giới hạn</span>
              </label>

              <label className="flex items-center space-x-3 text-xs font-bold text-gray-700 cursor-pointer">
                <input
                  type="radio"
                  name="timeLimitMode"
                  checked={timeMode === 'custom'}
                  onChange={() => setTimeMode('custom')}
                  className="text-[#b22222] focus:ring-[#b22222] w-4 h-4"
                />
                <span>Theo thời gian tùy chọn</span>
              </label>

              {timeMode === 'custom' && (
                <div className="pl-7 pt-0.5 flex items-center space-x-2">
                  <input
                    type="number"
                    min={1}
                    max={300}
                    value={customMinutes}
                    onChange={(e) => setCustomMinutes(Number(e.target.value))}
                    className="w-28 px-3 py-1.5 text-xs border border-gray-300 rounded-lg outline-none font-bold text-gray-800 focus:ring-2 focus:ring-[#b22222]"
                  />
                  <span className="text-xs text-gray-500 font-medium">phút</span>
                </div>
              )}
            </div>
          </div>

          {isPeriodClosed && (
            <div className="bg-gray-100 border border-gray-300 text-gray-700 rounded-xl px-3.5 py-2.5 text-xs font-semibold flex items-center gap-2">
              <Lock className="w-4 h-4 text-gray-500 shrink-0" />
              <span>Đợt ôn thi này hiện đang ở trạng thái Đã đóng nên không thể vào ôn tập.</span>
            </div>
          )}

          {/* Actions */}
          <div className="flex space-x-3 pt-1">
            <button
              type="button"
              onClick={onClose}
              className="flex-1 bg-white hover:bg-gray-100 text-gray-700 border border-gray-300 font-bold py-2.5 rounded-xl text-xs transition-colors"
            >
              Hủy
            </button>
            <button
              type="button"
              disabled={isPeriodClosed}
              onClick={handleConfirm}
              className="flex-1 bg-[#b22222] hover:bg-[#991b1b] disabled:bg-gray-300 disabled:text-gray-500 disabled:cursor-not-allowed disabled:shadow-none text-white font-bold py-2.5 rounded-xl text-xs shadow-md transition-all flex items-center justify-center space-x-2"
            >
              {isPeriodClosed ? <Lock className="w-4 h-4" /> : <Play className="w-4 h-4 fill-current" />}
              <span>{isPeriodClosed ? 'Đợt đã đóng' : 'Bắt đầu ôn tập'}</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
