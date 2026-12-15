import React, { useState } from 'react';
import { User, Feedback } from '../types';
import { MessageSquare, X, Send } from 'lucide-react';
import { db } from '../firebase/firebase';
import { doc, setDoc } from 'firebase/firestore';

interface FeedbackModalProps {
  isOpen: boolean;
  onClose: () => void;
  currentUser: User;
  onAddFeedback: (fb: Feedback) => void;
}

export const FeedbackModal: React.FC<FeedbackModalProps> = ({
  isOpen,
  onClose,
  currentUser,
  onAddFeedback,
}) => {
  const [content, setContent] = useState('');
  const [type, setType] = useState<'bug' | 'suggestion' | 'other'>('bug');
  const [success, setSuccess] = useState(false);

  if (!isOpen) return null;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!content.trim()) return;

    const newFb: Feedback = {
      id: `fb_${Date.now()}`,
      userId: currentUser.id,
      userEmail: currentUser.email,
      userName: currentUser.fullName,
      content,
      type,
      createdAt: new Date().toISOString().split('T')[0],
      status: 'pending',
    };

    onAddFeedback(newFb);
    setDoc(doc(db, 'feedbacks', newFb.id), newFb).catch(() => {});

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
        <div className="bg-gradient-to-r from-[#006837] to-[#047857] text-white p-6 relative">
          <button
            onClick={onClose}
            className="absolute top-4 right-4 text-white/80 hover:text-white bg-black/10 hover:bg-black/20 p-1.5 rounded-full transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
          <h2 className="text-xl font-black pt-2 flex items-center space-x-2">
            <MessageSquare className="w-5 h-5" />
            <span>Gửi Báo lỗi & Góp ý</span>
          </h2>
          <p className="text-emerald-100 text-xs mt-1">Đóng góp ý kiến hoặc báo lỗi đề thi tới Quản trị viên</p>
        </div>

        <form onSubmit={handleSubmit} className="p-6 space-y-4">
          {success && (
            <div className="bg-emerald-50 border border-emerald-200 text-[#006837] px-4 py-3 rounded-lg text-xs font-bold text-center">
              Gửi góp ý/báo lỗi thành công! Cảm ơn bạn.
            </div>
          )}

          <div>
            <label className="block text-xs font-bold text-gray-700 mb-1">Loại phản hồi</label>
            <select
              value={type}
              onChange={(e) => setType(e.target.value as any)}
              className="w-full bg-white border border-gray-300 text-gray-800 text-sm rounded-lg px-3 py-2 outline-none focus:ring-2 focus:ring-[#006837]"
            >
              <option value="bug">Báo lỗi câu hỏi / Hệ thống</option>
              <option value="suggestion">Đóng góp ý kiến cải thiện</option>
              <option value="other">Ý kiến khác</option>
            </select>
          </div>

          <div>
            <label className="block text-xs font-bold text-gray-700 mb-1">Nội dung chi tiết *</label>
            <textarea
              required
              rows={4}
              value={content}
              onChange={(e) => setContent(e.target.value)}
              placeholder="Nhập nội dung báo lỗi hoặc góp ý của bạn..."
              className="w-full p-3 text-sm border border-gray-300 rounded-lg focus:ring-2 focus:ring-[#006837] outline-none"
            />
          </div>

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
              className="flex-1 bg-[#006837] hover:bg-[#00522b] text-white font-bold py-2.5 rounded-xl text-xs shadow-md flex items-center justify-center space-x-1.5"
            >
              <Send className="w-3.5 h-3.5" />
              <span>Gửi phản hồi</span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
