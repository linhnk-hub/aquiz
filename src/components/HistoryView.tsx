import React from 'react';
import { TestAttempt, User } from '../types';
import { History, Award, CheckCircle2, XCircle, Clock, ArrowLeft } from 'lucide-react';

interface HistoryViewProps {
  attempts: TestAttempt[];
  currentUser: User;
  onBackToHome: () => void;
}

export const HistoryView: React.FC<HistoryViewProps> = ({
  attempts,
  currentUser,
  onBackToHome,
}) => {
  const userAttempts = attempts.filter((att) => att.userId === currentUser.id);

  return (
    <div className="max-w-5xl mx-auto px-4 py-8 space-y-6 animate-fadeIn">
      <div className="bg-gradient-to-r from-[#b22222] to-[#006837] text-white p-8 rounded-2xl shadow-xl flex justify-between items-center">
        <div>
          <div className="inline-flex items-center space-x-2 bg-white/10 px-3 py-1 rounded-full text-xs font-bold mb-2 border border-white/20">
            <History className="w-3.5 h-3.5" />
            <span>Lịch sử Ôn luyện & Thi trực tuyến</span>
          </div>
          <h1 className="text-2xl md:text-3xl font-black">Lịch sử Thi của {currentUser.fullName}</h1>
          <p className="text-red-100 text-xs mt-1">{currentUser.email} • {currentUser.branch}</p>
        </div>

        <button
          onClick={onBackToHome}
          className="bg-white text-[#b22222] hover:bg-red-50 font-bold px-4 py-2 rounded-xl text-xs flex items-center space-x-2 shadow-md transition-all"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>Về trang chủ</span>
        </button>
      </div>

      <div className="bg-white rounded-2xl shadow-sm border border-red-100 p-6 md:p-8 space-y-4">
        <h2 className="text-lg font-black text-gray-900">Danh sách các bài đã làm ({userAttempts.length})</h2>

        {userAttempts.length === 0 ? (
          <div className="text-center py-16 bg-gray-50 rounded-xl border border-dashed border-gray-300">
            <History className="w-12 h-12 text-gray-300 mx-auto mb-3" />
            <p className="text-base font-bold text-gray-700">Bạn chưa có lượt thi nào.</p>
            <p className="text-xs text-gray-500 mt-1">Hãy chọn đề thi từ trang chủ để bắt đầu làm bài ôn luyện.</p>
          </div>
        ) : (
          <div className="space-y-4">
            {userAttempts.map((att) => (
              <div
                key={att.id}
                className="bg-gray-50 border border-gray-200 rounded-xl p-5 flex flex-col md:flex-row justify-between items-start md:items-center gap-4 hover:border-red-200 transition-colors"
              >
                <div className="space-y-1">
                  <div className="flex items-center space-x-2">
                    <span className={`px-2.5 py-0.5 rounded-full text-xs font-bold ${
                      att.passed ? 'bg-emerald-100 text-[#006837]' : 'bg-red-100 text-[#b22222]'
                    }`}>
                      {att.passed ? 'ĐẠT' : 'CHƯA ĐẠT'}
                    </span>
                    <span className="text-xs text-gray-500">Nộp bài: {new Date(att.submittedAt).toLocaleString('vi-VN')}</span>
                  </div>
                  <h3 className="text-base font-bold text-gray-900">{att.examTitle}</h3>
                  <p className="text-xs text-gray-600">
                    Số câu đúng: <b className="text-[#006837]">{att.correctCount}</b> / {att.totalQuestions} • Thời gian: {Math.floor(att.timeSpentSeconds / 60)} phút {att.timeSpentSeconds % 60} giây
                  </p>
                </div>

                <div className="text-center md:text-right shrink-0">
                  <div className="text-xs text-gray-500 font-bold uppercase">Điểm số</div>
                  <div className="text-3xl font-black text-[#b22222]">{att.score}%</div>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};
