import React, { useState, useEffect } from 'react';
import { User, Feedback } from '../types';
import { MessageSquare, X, Send, QrCode, CheckCircle } from 'lucide-react';

interface FeedbackModalProps {
  isOpen: boolean;
  onClose: () => void;
  currentUser: User;
  onAddFeedback: (fb: Feedback) => void;
  donateQrUrl?: string;
}

const MAX_FEEDBACK_WORDS = 200;

const countWords = (text: string): number => {
  const trimmed = text.trim();
  return trimmed ? trimmed.split(/\s+/).length : 0;
};

const limitToMaxWords = (text: string, maxWords: number): string => {
  let words = 0;
  const regex = /\S+/g;
  let match: RegExpExecArray | null;
  while ((match = regex.exec(text)) !== null) {
    words += 1;
    if (words === maxWords) {
      return text.slice(0, match.index + match[0].length);
    }
  }
  return text;
};

export const FeedbackModal: React.FC<FeedbackModalProps> = ({
  isOpen,
  onClose,
  currentUser,
  onAddFeedback,
  donateQrUrl = '',
}) => {
  const [content, setContent] = useState('');
  const [type, setType] = useState<'bug' | 'suggestion' | 'donate'>('bug');
  const [success, setSuccess] = useState(false);

  useEffect(() => {
    if (!success) return;
    const timer = setTimeout(() => {
      setSuccess(false);
    }, 20000);
    return () => clearTimeout(timer);
  }, [success]);

  if (!isOpen) return null;

  const isDonate = type === 'donate';
  const wordCount = countWords(content);
  const remainingWords = Math.max(0, MAX_FEEDBACK_WORDS - wordCount);

  const handleContentChange = (e: React.ChangeEvent<HTMLTextAreaElement>) => {
    const nextValue = e.target.value;
    if (countWords(nextValue) <= MAX_FEEDBACK_WORDS) {
      setContent(nextValue);
    } else {
      setContent(limitToMaxWords(nextValue, MAX_FEEDBACK_WORDS));
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const safeContent = limitToMaxWords(content.trim(), MAX_FEEDBACK_WORDS);
    if (isDonate || !safeContent) return;

    const newFb: Feedback = {
      id: `fb_${Date.now()}`,
      userId: currentUser.id,
      userEmail: currentUser.email,
      userName: currentUser.fullName,
      content: safeContent,
      type,
      createdAt: new Date().toISOString().split('T')[0],
      status: 'pending',
    };

    onAddFeedback(newFb);

    setSuccess(true);
    setTimeout(() => {
      setSuccess(false);
      setContent('');
      onClose();
    }, 1200);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-xs p-4 animate-fadeIn">
      <div className="bg-white rounded-2xl shadow-2xl max-w-md w-full overflow-hidden border border-red-100">
        <div className="aq-modal-header bg-gradient-to-r from-[#b22222] to-[#8b0000] text-white p-6 relative">
          <button
            type="button"
            onClick={onClose}
            aria-label="Đóng hộp thoại"
            className="aq-modal-close-btn absolute top-4 right-4 text-white/80 hover:text-white bg-black/10 hover:bg-black/20 p-1.5 rounded-full transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
          <h2 className="text-xl font-black pt-2 flex items-center space-x-2">
            <MessageSquare className="w-5 h-5" />
            <span>Liên hệ</span>
          </h2>
        </div>

        <form onSubmit={handleSubmit} className="p-6 space-y-4">
          {success && (
            <div className="bg-emerald-50 border border-emerald-200 text-[#006837] px-3.5 py-2.5 rounded-lg text-xs font-bold flex items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <CheckCircle className="w-4 h-4 shrink-0 text-[#006837]" />
                <span>Đã gửi thành công. Xin cảm ơn!</span>
              </div>
              <button
                type="button"
                onClick={() => setSuccess(false)}
                aria-label="Đóng thông báo"
                title="Đóng thông báo"
                className="text-emerald-700/70 hover:text-emerald-950 hover:bg-emerald-100 p-0.5 rounded transition-colors shrink-0"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            </div>
          )}

          <div>
            <label className="block text-xs font-bold text-gray-700 mb-1">Tiêu đề</label>
            <select
              value={type}
              onChange={(e) => setType(e.target.value as 'bug' | 'suggestion' | 'donate')}
              className="w-full bg-white border border-gray-300 text-gray-800 text-sm rounded-lg px-3 py-2 outline-none focus:ring-2 focus:ring-[#b22222]"
            >
              <option value="bug">Báo lỗi</option>
              <option value="suggestion">Góp ý</option>
              <option value="donate">Ủng hộ</option>
            </select>
          </div>

          <div>
            <label className="block text-xs font-bold text-gray-700 mb-1">Nội dung</label>
            {isDonate ? (
              <div className="w-full p-4 border border-gray-300 rounded-lg bg-gray-50 flex flex-col items-center justify-center min-h-[220px]">
                {donateQrUrl ? (
                  <>
                    <img
                      src={donateQrUrl}
                      alt="Mã QR chuyển khoản Donate"
                      className="max-h-72 w-auto max-w-full rounded-lg object-contain bg-white p-2 border border-gray-200 shadow-xs"
                    />
                    <p className="mt-3 text-xs font-semibold text-gray-600 text-center">
                      Ủng hộ AQuiz có thêm kinh phí vận hành. <br />Trân trọng cảm ơn!
                    </p>
                  </>
                ) : (
                  <div className="text-center py-6 space-y-2">
                    <QrCode className="w-10 h-10 text-gray-300 mx-auto" />
                    <p className="text-xs font-semibold text-gray-500">
                      Chưa có ảnh mã QR chuyển khoản.
                    </p>
                  </div>
                )}
              </div>
            ) : (
              <div className="w-full rounded-lg border border-gray-300 bg-white focus-within:ring-2 focus-within:ring-[#b22222] focus-within:border-[#b22222] overflow-hidden transition-shadow">
                <textarea
                  required
                  rows={5}
                  value={content}
                  onChange={handleContentChange}
                  className="w-full px-3 pt-3 pb-1 text-sm bg-transparent border-0 outline-none resize-y block"
                />
                <div className="flex justify-end px-3 pb-2 pt-0.5 select-none pointer-events-none">
                  <span
                    className={`text-[11px] font-semibold tabular-nums ${
                      remainingWords === 0 ? 'text-[#b22222]' : 'text-gray-400'
                    }`}
                    aria-live="polite"
                  >
                    {remainingWords}/{MAX_FEEDBACK_WORDS}
                  </span>
                </div>
              </div>
            )}
          </div>

          {!isDonate && (
            <div className="flex space-x-3 pt-2">
              <button
                type="button"
                onClick={onClose}
                className="flex-1 bg-white hover:bg-gray-100 text-gray-700 border border-gray-300 font-bold py-2.5 rounded-xl text-xs"
              >
                Hủy
              </button>
              <button
                type="submit"
                className="flex-1 bg-[#b22222] hover:bg-[#991b1b] text-white font-bold py-2.5 rounded-xl text-xs shadow-md flex items-center justify-center space-x-1.5"
              >
                <Send className="w-3.5 h-3.5" />
                <span>Gửi</span>
              </button>
            </div>
          )}
        </form>
      </div>
    </div>
  );
};
