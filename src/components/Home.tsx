import React, { useState } from 'react';
import { Exam, User, Question, MockExamConfig, ExamPeriod } from '../types';
import { Search, Clock, Users, Play, FileText } from 'lucide-react';
import { HeroBanner } from './HeroBanner';

interface HomeProps {
  exams: Exam[];
  questions: Question[];
  currentUser: User | null;
  audienceOptions: string[];
  mockExamConfigs?: MockExamConfig[];
  examPeriods?: ExamPeriod[];
  onStartExam: (exam: Exam) => void;
  onStartMockExam?: (config: MockExamConfig) => void;
  onOpenAuth: () => void;
}

export const Home: React.FC<HomeProps> = ({
  exams,
  questions,
  currentUser,
  mockExamConfigs = [],
  examPeriods = [],
  onStartExam,
  onStartMockExam,
  onOpenAuth,
}) => {
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedExamDetail, setSelectedExamDetail] = useState<Exam | null>(null);
  const [selectedMockDetail, setSelectedMockDetail] = useState<MockExamConfig | null>(null);

  const filteredExams = exams.filter((exam) => {
    if (exam.isHidden && currentUser?.role !== 'admin') return false;
    const matchesSearch =
      exam.title.toLowerCase().includes(searchTerm.toLowerCase()) ||
      exam.description.toLowerCase().includes(searchTerm.toLowerCase()) ||
      exam.code.toLowerCase().includes(searchTerm.toLowerCase());
    return matchesSearch;
  });

  const getQuestionCountForExam = (examId: string) => {
    return questions.filter((q) => q.examId === examId).length;
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-8 animate-fadeIn">
      <HeroBanner
        title="Hỗ trợ ôn thi trắc nghiệm kiến thức nghiệp vụ"
        actions={
          <div className="relative w-full sm:w-72 md:w-80">
            <Search className="absolute left-3.5 top-3 w-4 h-4 text-gray-400" />
            <input
              type="text"
              placeholder="Tìm kiếm môn thi, nội dung..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="w-full pl-10 pr-4 py-2.5 text-xs sm:text-sm bg-white/90 backdrop-blur-md border border-white/30 rounded-xl text-gray-900 placeholder-gray-500 focus:outline-none focus:ring-2 focus:ring-white shadow-lg"
            />
          </div>
        }
      />

      {/* Mock Exam Section ("Thi thử") */}
      {mockExamConfigs.length > 0 && (
        <div className="bg-gradient-to-br from-red-50 to-emerald-50 rounded-2xl p-6 md:p-8 border border-red-200 shadow-sm space-y-6">
          <div className="flex justify-between items-center">
            <div>
              <span className="bg-[#b22222] text-white text-xs font-bold px-3 py-1 rounded-full uppercase tracking-wider">Kỳ thi thử trực tuyến</span>
              <h2 className="text-xl font-black text-gray-900 mt-2">Phòng Thi Thử</h2>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {mockExamConfigs.map((cfg) => {
              const period = examPeriods.find((p) => p.id === cfg.periodId);
              const totalQ = Object.values(cfg.questionCounts).reduce((a, b) => a + b, 0);
              return (
                <div key={cfg.id} className="bg-white rounded-2xl p-6 shadow-sm border border-red-100 flex flex-col justify-between space-y-4 hover:shadow-md transition-shadow">
                  <div className="space-y-3">
                    <span className="bg-red-100 text-[#b22222] font-bold text-xs px-2.5 py-1 rounded-md">
                      {period ? period.title : 'Thi thử tổng hợp'}
                    </span>
                    <h3 className="text-base font-black text-gray-900">Thi thử: {cfg.targetAudience}</h3>
                    <div className="bg-gray-50 p-3 rounded-xl text-xs space-y-1 text-gray-700">
                      <p>• Số môn thành phần: <b>{cfg.examIds.length} môn</b></p>
                      <p>• Thời gian: <b>{cfg.timeLimitMinutes} phút</b> • Tổng số câu: <b>{totalQ} câu</b></p>
                      <p>• Điểm đạt: <b>{cfg.passingScore}%</b></p>
                    </div>
                  </div>

                  <div className="flex gap-2 pt-2 border-t border-gray-100">
                    <button
                      onClick={() => setSelectedMockDetail(cfg)}
                      className="flex-1 bg-white hover:bg-gray-100 text-gray-700 font-bold py-2 rounded-xl text-xs border border-gray-300 transition-colors"
                    >
                      Cơ cấu đề thi
                    </button>
                    <button
                      onClick={() => {
                        if (!currentUser) {
                          onOpenAuth();
                        } else if (onStartMockExam) {
                          onStartMockExam(cfg);
                        }
                      }}
                      className="flex-1 bg-[#b22222] hover:bg-[#991b1b] text-white font-bold py-2 rounded-xl text-xs shadow-md transition-all flex items-center justify-center space-x-1.5"
                    >
                      <Play className="w-3.5 h-3.5 fill-current" />
                      <span>Vào thi thử</span>
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* Exam Grid */}
      <div>
        <div className="flex justify-between items-center mb-6">
          <h2 className="text-xl font-black text-gray-800">
            Danh sách môn thi ({filteredExams.length} môn)
          </h2>
        </div>

        {filteredExams.length === 0 ? (
          <div className="bg-white rounded-xl p-12 text-center border border-gray-200">
            <FileText className="w-12 h-12 text-gray-300 mx-auto mb-3" />
            <h3 className="text-base font-bold text-gray-700">Không tìm thấy đề thi phù hợp</h3>
            <p className="text-xs text-gray-500 mt-1">Vui lòng thử lại với từ khóa khác.</p>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {filteredExams.map((exam) => {
              const qCount = getQuestionCountForExam(exam.id);
              return (
                <div
                  key={exam.id}
                  className="bg-white hover:bg-red-50/50 rounded-2xl shadow-sm hover:shadow-md border border-red-100 overflow-hidden transition-all flex flex-col justify-between group"
                >
                  <div className="p-6 space-y-4">
                    <div className="flex justify-between items-start">
                      <span className="bg-red-50 text-[#b22222] font-bold text-xs px-2.5 py-1 rounded-md border border-red-200">
                        {exam.code}
                      </span>
                    </div>

                    <h3 className="text-lg font-black text-gray-900 group-hover:text-[#b22222] transition-colors line-clamp-2">
                      {exam.title}
                    </h3>

                    <p className="text-xs text-gray-600 line-clamp-3 leading-relaxed">
                      {exam.description}
                    </p>

                    <div className="bg-gray-50/80 group-hover:bg-white/60 rounded-xl p-3 space-y-2 text-xs text-gray-700 transition-colors">
                      <div className="flex items-center space-x-2">
                        <Users className="w-4 h-4 text-[#006837] shrink-0" />
                        <span className="font-medium truncate">
                          Đối tượng:{' '}
                          {exam.targetAudience.includes('\n')
                            ? 'Chức vụ & Chuyên môn'
                            : exam.targetAudience.replace(/^[+\-]\s*/, '')}
                        </span>
                      </div>
                      <div className="flex justify-between pt-1 border-t border-gray-200/60">
                        <span className="flex items-center space-x-1 text-gray-600">
                          <Clock className="w-3.5 h-3.5 text-red-600" />
                          <span>{exam.timeLimitMinutes} phút</span>
                        </span>
                        <span className="font-bold text-[#b22222]">{qCount} câu hỏi</span>
                        <span className="text-gray-600">Đạt: {exam.passingScore}%</span>
                      </div>
                    </div>
                  </div>

                  <div className="p-4 bg-gray-50/80 group-hover:bg-transparent border-t border-gray-100/80 flex transition-colors">
                    <button
                      onClick={() => {
                        if (!currentUser) {
                          onOpenAuth();
                        } else {
                          onStartExam(exam);
                        }
                      }}
                      className="w-full bg-[#b22222] hover:bg-[#991b1b] text-white font-bold py-2.5 rounded-xl text-xs shadow-md transition-all flex items-center justify-center space-x-1.5"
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

      {/* Mock Exam Structure / Detail Modal */}
      {selectedMockDetail && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-xs p-4 animate-fadeIn">
          <div className="bg-white rounded-2xl shadow-2xl max-w-xl w-full overflow-hidden border border-red-100 max-h-[90vh] flex flex-col">
            <div className="bg-gradient-to-r from-[#b22222] to-[#8b0000] text-white p-6 relative">
              <button
                onClick={() => setSelectedMockDetail(null)}
                className="absolute top-4 right-4 text-white/80 hover:text-white bg-black/10 hover:bg-black/20 p-1.5 rounded-full transition-colors"
              >
                ✕
              </button>
              <div className="text-xs uppercase font-bold text-red-200 mb-1">Thi thử tổng hợp</div>
              <h2 className="text-xl font-black">Cơ cấu đề thi: {selectedMockDetail.targetAudience}</h2>
            </div>

            <div className="p-6 overflow-y-auto space-y-4 text-sm text-gray-700">
              <div className="bg-gray-50 p-4 rounded-xl border border-gray-200 space-y-1 text-xs">
                <p>• Thời gian thi: <b>{selectedMockDetail.timeLimitMinutes} phút</b></p>
                <p>• Điểm đạt yêu cầu: <b>Từ {selectedMockDetail.passingScore}% trở lên</b></p>
                <p>• Tổng số câu hỏi: <b>{Object.values(selectedMockDetail.questionCounts).reduce((a, b) => a + b, 0)} câu</b></p>
              </div>

              <div>
                <h4 className="font-bold text-[#b22222] text-xs uppercase tracking-wider mb-2">Cơ cấu đề thi chi tiết</h4>
                {selectedMockDetail.structureBreakdown ? (
                  <div className="bg-emerald-50 p-4 rounded-xl border border-emerald-200 space-y-2 text-xs mb-4">
                    <div className="flex justify-between font-bold text-[#006837]">
                      <span>Phần 1: Chuyên môn nghiệp vụ</span>
                      <span>{selectedMockDetail.structureBreakdown.specializedQuestions} câu</span>
                    </div>
                    <div className="flex justify-between font-bold text-[#006837]">
                      <span>Phần 2: Kiến thức chung</span>
                      <span>{selectedMockDetail.structureBreakdown.generalQuestions} câu</span>
                    </div>
                    {selectedMockDetail.structureBreakdown.generalTopicsBreakdown && (
                      <div className="pt-2 border-t border-emerald-200 space-y-1">
                        <p className="font-semibold text-gray-700">Các nội dung kiến thức chung gồm:</p>
                        <ul className="space-y-1 text-gray-600">
                          {Object.entries(selectedMockDetail.structureBreakdown.generalTopicsBreakdown).map(([topic, count], idx) => (
                            <li key={idx} className="flex justify-between">
                              <span>• {topic}</span>
                              <span className="font-bold">{count} câu</span>
                            </li>
                          ))}
                        </ul>
                      </div>
                    )}
                  </div>
                ) : null}

                <h4 className="font-bold text-[#b22222] text-xs uppercase tracking-wider mb-2">Các môn thành phần cấu thành</h4>
                <div className="space-y-2">
                  {selectedMockDetail.examIds.map((exId) => {
                    const ex = exams.find((e) => e.id === exId);
                    const qCount = selectedMockDetail.questionCounts[exId] || 0;
                    return (
                      <div key={exId} className="flex justify-between items-center p-3 rounded-lg border border-gray-200 bg-white text-xs">
                        <span className="font-bold text-gray-800">{ex ? ex.title : exId}</span>
                        <span className="font-bold text-[#006837]">{qCount} câu</span>
                      </div>
                    );
                  })}
                </div>
              </div>
            </div>

            <div className="p-4 bg-gray-50 border-t border-gray-200 flex justify-end space-x-3">
              <button
                onClick={() => setSelectedMockDetail(null)}
                className="px-4 py-2 border border-gray-300 rounded-xl text-xs font-bold text-gray-700 hover:bg-gray-100"
              >
                Đóng
              </button>
              <button
                onClick={() => {
                  const cfg = selectedMockDetail;
                  setSelectedMockDetail(null);
                  if (!currentUser) {
                    onOpenAuth();
                  } else if (onStartMockExam) {
                    onStartMockExam(cfg);
                  }
                }}
                className="bg-[#b22222] hover:bg-[#991b1b] text-white px-6 py-2 rounded-xl text-xs font-bold shadow-md flex items-center space-x-2"
              >
                <Play className="w-3.5 h-3.5 fill-current" />
                <span>Bắt đầu thi thử</span>
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
