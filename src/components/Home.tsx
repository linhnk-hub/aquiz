import React, { useState } from 'react';
import { Exam, User, Question } from '../types';
import { Search, Clock, Award, Users, BookOpen, ChevronRight, Play, FileText, CheckCircle2 } from 'lucide-react';

interface HomeProps {
  exams: Exam[];
  questions: Question[];
  currentUser: User | null;
  onStartExam: (exam: Exam) => void;
  onOpenAuth: () => void;
}

export const Home: React.FC<HomeProps> = ({
  exams,
  questions,
  currentUser,
  onStartExam,
  onOpenAuth,
}) => {
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedAudience, setSelectedAudience] = useState('all');
  const [selectedExamDetail, setSelectedExamDetail] = useState<Exam | null>(null);

  const audiences = Array.from(new Set(exams.map((e) => e.targetAudience)));

  const filteredExams = exams.filter((exam) => {
    const matchesSearch =
      exam.title.toLowerCase().includes(searchTerm.toLowerCase()) ||
      exam.description.toLowerCase().includes(searchTerm.toLowerCase()) ||
      exam.code.toLowerCase().includes(searchTerm.toLowerCase());
    const matchesAudience = selectedAudience === 'all' || exam.targetAudience === selectedAudience;
    return matchesSearch && matchesAudience;
  });

  const getQuestionCountForExam = (examId: string) => {
    return questions.filter((q) => q.examId === examId).length;
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-8 animate-fadeIn">
      {/* Hero Banner */}
      <div className="bg-gradient-to-r from-[#b22222] via-[#a01818] to-[#006837] rounded-2xl shadow-xl text-white p-8 md:p-12 relative overflow-hidden">
        <div className="absolute right-0 bottom-0 opacity-10 transform translate-x-10 translate-y-10">
          <Award className="w-96 h-96" />
        </div>
        <div className="relative z-10 max-w-2xl">
          <div className="inline-flex items-center space-x-2 bg-white/10 backdrop-blur-md px-3 py-1 rounded-full text-xs font-semibold mb-4 border border-white/20">
            <span>🌾 aQuiz E-Learning & Exam Center</span>
          </div>
          <h1 className="text-3xl md:text-5xl font-black tracking-tight mb-4">
            aQuiz - Ôn thi nghiệp vụ
          </h1>
          <p className="text-red-100 text-sm md:text-base leading-relaxed mb-6">
            Hệ thống ôn luyện và kiểm tra trắc nghiệm trực tuyến chuyên nghiệp. Cấu trúc đề thi chuẩn, ngân hàng câu hỏi nghiệp vụ chuyên sâu và chấm điểm tự động.
          </p>
          {!currentUser && (
            <button
              onClick={onOpenAuth}
              className="bg-white text-[#b22222] hover:bg-red-50 font-bold px-6 py-3 rounded-xl shadow-lg transition-all text-sm flex items-center space-x-2"
            >
              <span>Đăng nhập ngay với email @agribank.com.vn</span>
              <ChevronRight className="w-4 h-4" />
            </button>
          )}
        </div>
      </div>

      {/* Filter & Search Bar */}
      <div className="bg-white rounded-xl shadow-sm border border-red-100 p-6 flex flex-col md:flex-row gap-4 justify-between items-center">
        <div className="relative w-full md:w-96">
          <Search className="absolute left-3.5 top-3 w-4 h-4 text-gray-400" />
          <input
            type="text"
            placeholder="Tìm kiếm theo tên đề thi, mã đề..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="w-full pl-10 pr-4 py-2 text-sm border border-gray-300 rounded-lg focus:ring-2 focus:ring-[#b22222] focus:border-[#b22222] outline-none"
          />
        </div>

        <div className="flex items-center space-x-3 w-full md:w-auto overflow-x-auto pb-2 md:pb-0">
          <span className="text-xs font-bold text-gray-600 whitespace-nowrap">Đối tượng:</span>
          <select
            value={selectedAudience}
            onChange={(e) => setSelectedAudience(e.target.value)}
            className="bg-white border border-gray-300 text-gray-700 text-sm rounded-lg px-3 py-2 outline-none focus:ring-2 focus:ring-[#b22222]"
          >
            <option value="all">Tất cả đối tượng</option>
            {audiences.map((aud) => (
              <option key={aud} value={aud}>
                {aud}
              </option>
            ))}
          </select>
        </div>
      </div>

      {/* Exam Grid */}
      <div>
        <div className="flex justify-between items-center mb-6">
          <h2 className="text-xl font-black text-gray-800 flex items-center space-x-2">
            <BookOpen className="w-5 h-5 text-[#b22222]" />
            <span>Danh sách Đề thi Nghiệp vụ ({filteredExams.length})</span>
          </h2>
        </div>

        {filteredExams.length === 0 ? (
          <div className="bg-white rounded-xl p-12 text-center border border-gray-200">
            <FileText className="w-12 h-12 text-gray-300 mx-auto mb-3" />
            <h3 className="text-base font-bold text-gray-700">Không tìm thấy đề thi phù hợp</h3>
            <p className="text-xs text-gray-500 mt-1">Vui lòng thử lại với từ khóa hoặc bộ lọc khác.</p>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {filteredExams.map((exam) => {
              const qCount = Math.max(getQuestionCountForExam(exam.id), exam.totalQuestions);
              return (
                <div
                  key={exam.id}
                  className="bg-white rounded-2xl shadow-sm hover:shadow-md border border-red-100 overflow-hidden transition-all flex flex-col justify-between group"
                >
                  <div className="p-6 space-y-4">
                    <div className="flex justify-between items-start">
                      <span className="bg-red-50 text-[#b22222] font-bold text-xs px-2.5 py-1 rounded-md border border-red-200">
                        {exam.code}
                      </span>
                      <span className="bg-emerald-50 text-[#006837] font-semibold text-xs px-2.5 py-1 rounded-md border border-emerald-200 flex items-center space-x-1">
                        <CheckCircle2 className="w-3 h-3" />
                        <span>Đang mở</span>
                      </span>
                    </div>

                    <h3 className="text-lg font-black text-gray-900 group-hover:text-[#b22222] transition-colors line-clamp-2">
                      {exam.title}
                    </h3>

                    <p className="text-xs text-gray-600 line-clamp-3 leading-relaxed">
                      {exam.description}
                    </p>

                    <div className="bg-gray-50 rounded-xl p-3 space-y-2 text-xs text-gray-700">
                      <div className="flex items-center space-x-2">
                        <Users className="w-4 h-4 text-[#006837] shrink-0" />
                        <span className="font-medium truncate">{exam.targetAudience}</span>
                      </div>
                      <div className="flex justify-between pt-1 border-t border-gray-200">
                        <span className="flex items-center space-x-1 text-gray-600">
                          <Clock className="w-3.5 h-3.5 text-red-600" />
                          <span>{exam.timeLimitMinutes} phút</span>
                        </span>
                        <span className="font-bold text-[#b22222]">{qCount} câu hỏi</span>
                        <span className="text-gray-600">Đạt: {exam.passingScore}%</span>
                      </div>
                    </div>
                  </div>

                  <div className="p-4 bg-gray-50 border-t border-gray-100 flex gap-2">
                    <button
                      onClick={() => setSelectedExamDetail(exam)}
                      className="flex-1 bg-white hover:bg-gray-100 text-gray-700 font-bold py-2 rounded-xl text-xs border border-gray-300 transition-colors"
                    >
                      Cơ cấu đề thi
                    </button>
                    <button
                      onClick={() => {
                        if (!currentUser) {
                          onOpenAuth();
                        } else {
                          onStartExam(exam);
                        }
                      }}
                      className="flex-1 bg-[#b22222] hover:bg-[#991b1b] text-white font-bold py-2 rounded-xl text-xs shadow-sm transition-all flex items-center justify-center space-x-1.5"
                    >
                      <Play className="w-3.5 h-3.5 fill-current" />
                      <span>Vào thi ngay</span>
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* Exam Structure / Detail Modal */}
      {selectedExamDetail && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-xs p-4 animate-fadeIn">
          <div className="bg-white rounded-2xl shadow-2xl max-w-2xl w-full overflow-hidden border border-red-100 max-h-[90vh] flex flex-col">
            <div className="bg-gradient-to-r from-[#b22222] to-[#8b0000] text-white p-6 relative">
              <button
                onClick={() => setSelectedExamDetail(null)}
                className="absolute top-4 right-4 text-white/80 hover:text-white bg-black/10 hover:bg-black/20 p-1.5 rounded-full transition-colors"
              >
                ✕
              </button>
              <div className="text-xs uppercase font-bold text-red-200 mb-1">{selectedExamDetail.code}</div>
              <h2 className="text-xl font-black">{selectedExamDetail.title}</h2>
            </div>

            <div className="p-6 overflow-y-auto space-y-6 text-sm text-gray-700">
              <div>
                <h4 className="font-bold text-[#b22222] text-xs uppercase tracking-wider mb-2">1. Đối tượng tham dự kiểm tra</h4>
                <div className="bg-red-50 p-3.5 rounded-xl border border-red-200 text-gray-800 font-medium">
                  {selectedExamDetail.structure.targetAudience}
                </div>
              </div>

              <div>
                <h4 className="font-bold text-[#b22222] text-xs uppercase tracking-wider mb-2">2. Hình thức và Thời gian làm bài</h4>
                <div className="bg-gray-50 p-3.5 rounded-xl border border-gray-200 space-y-1">
                  <p>• Hình thức: {selectedExamDetail.structure.format}</p>
                  <p>• Thời gian làm bài: <b>{selectedExamDetail.timeLimitMinutes} phút</b></p>
                  <p>• Tổng số câu hỏi: <b>{selectedExamDetail.structure.totalQuestions} câu hỏi trắc nghiệm khách quan (A, B, C, D)</b></p>
                  <p>• Điểm đạt yêu cầu: <b>Từ {selectedExamDetail.passingScore}% trở lên</b></p>
                </div>
              </div>

              <div>
                <h4 className="font-bold text-[#b22222] text-xs uppercase tracking-wider mb-2">3. Cơ cấu đề kiểm tra</h4>
                <div className="bg-emerald-50 p-4 rounded-xl border border-emerald-200 space-y-2">
                  <div className="flex justify-between font-bold text-[#006837]">
                    <span>Phần 1: Chuyên môn nghiệp vụ</span>
                    <span>{selectedExamDetail.structure.breakdown.specializedQuestions} câu</span>
                  </div>
                  <div className="flex justify-between font-bold text-[#006837]">
                    <span>Phần 2: Kiến thức chung</span>
                    <span>{selectedExamDetail.structure.breakdown.generalQuestions} câu</span>
                  </div>
                  {selectedExamDetail.structure.breakdown.generalTopics && (
                    <div className="pt-2 border-t border-emerald-200 text-xs space-y-1">
                      <p className="font-semibold text-gray-700">Các nội dung kiến thức chung gồm:</p>
                      <ul className="list-disc pl-5 space-y-0.5 text-gray-600">
                        {selectedExamDetail.structure.breakdown.generalTopics.map((topic, idx) => (
                          <li key={idx}>{topic}</li>
                        ))}
                      </ul>
                    </div>
                  )}
                </div>
              </div>
            </div>

            <div className="p-4 bg-gray-50 border-t border-gray-200 flex justify-end space-x-3">
              <button
                onClick={() => setSelectedExamDetail(null)}
                className="px-4 py-2 border border-gray-300 rounded-xl text-xs font-bold text-gray-700 hover:bg-gray-100"
              >
                Đóng
              </button>
              <button
                onClick={() => {
                  const exam = selectedExamDetail;
                  setSelectedExamDetail(null);
                  if (!currentUser) {
                    onOpenAuth();
                  } else {
                    onStartExam(exam);
                  }
                }}
                className="bg-[#b22222] hover:bg-[#991b1b] text-white px-6 py-2 rounded-xl text-xs font-bold shadow-md flex items-center space-x-2"
              >
                <Play className="w-3.5 h-3.5 fill-current" />
                <span>Bắt đầu vào thi</span>
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
