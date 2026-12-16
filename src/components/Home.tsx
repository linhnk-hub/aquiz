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
  onStartMockPreset?: (presetType: 'manager' | 'specialist', specializedExamId: string) => void;
  onOpenAuth: () => void;
}

export const Home: React.FC<HomeProps> = ({
  exams,
  questions,
  currentUser,
  mockExamConfigs = [],
  examPeriods = [],
  onStartExam,
  onStartMockPreset,
  onOpenAuth,
}) => {
  const [searchTerm, setSearchTerm] = useState('');
  const [activeMockPreset, setActiveMockPreset] = useState<'manager' | 'specialist' | null>(null);
  const [selectedSpecializedExamId, setSelectedSpecializedExamId] = useState<string>(
    exams.filter((e) => !e.isGeneral)[0]?.id || exams[0]?.id || ''
  );
  const [showStructureModal, setShowStructureModal] = useState<'manager' | 'specialist' | null>(null);

  const specializedExams = exams.filter((e) => !e.isGeneral && !e.isHiddenInMock && (!e.isHidden || currentUser?.role === 'admin'));

  const filteredExams = exams.filter((exam) => {
    if (exam.isHidden && currentUser?.role !== 'admin') return false;
    const matchesSearch =
      exam.title.toLowerCase().includes(searchTerm.toLowerCase()) ||
      exam.description.toLowerCase().includes(searchTerm.toLowerCase());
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
      <div className="bg-gradient-to-br from-red-50 to-emerald-50 rounded-2xl p-6 md:p-8 border border-red-200 shadow-sm space-y-6">
        <div className="flex justify-between items-center">
          <div>
            <span className="bg-[#b22222] text-white text-xs font-bold px-3 py-1 rounded-full uppercase tracking-wider">Kỳ thi thử trực tuyến</span>
            <h2 className="text-xl font-black text-gray-900 mt-2">Phòng Thi Thử</h2>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {/* Card 1: Manager */}
          <div className="bg-white rounded-2xl p-6 shadow-sm border border-red-100 flex flex-col justify-between space-y-4 hover:shadow-md transition-shadow">
            <div className="space-y-3">
              <span className="bg-red-100 text-[#b22222] font-bold text-xs px-2.5 py-1 rounded-md">
                Thi thử chuẩn 100 câu
              </span>
              <h3 className="text-base font-black text-gray-900">Lao động giữ chức danh chức vụ</h3>
              <div className="bg-gray-50 p-3 rounded-xl text-xs space-y-1 text-gray-700">
                <p>• Cơ cấu: <b>75 câu Chuyên môn + 25 câu Kiến thức chung</b></p>
                <p>• Thời gian: <b>60 phút</b> • Điểm đạt: <b>50%</b></p>
              </div>
            </div>

            <div className="flex gap-2 pt-2 border-t border-gray-100">
              <button
                onClick={() => setShowStructureModal('manager')}
                className="flex-1 bg-white hover:bg-gray-100 text-gray-700 font-bold py-2 rounded-xl text-xs border border-gray-300 transition-colors"
              >
                Cơ cấu đề thi
              </button>
              <button
                onClick={() => {
                  if (!currentUser) {
                    onOpenAuth();
                  } else {
                    setActiveMockPreset('manager');
                  }
                }}
                className="flex-1 bg-[#b22222] hover:bg-[#991b1b] text-white font-bold py-2 rounded-xl text-xs shadow-md transition-all flex items-center justify-center space-x-1.5"
              >
                <Play className="w-3.5 h-3.5 fill-current" />
                <span>Vào thi thử</span>
              </button>
            </div>
          </div>

          {/* Card 2: Specialist */}
          <div className="bg-white rounded-2xl p-6 shadow-sm border border-red-100 flex flex-col justify-between space-y-4 hover:shadow-md transition-shadow">
            <div className="space-y-3">
              <span className="bg-emerald-100 text-[#006837] font-bold text-xs px-2.5 py-1 rounded-md">
                Thi thử chuẩn 100 câu
              </span>
              <h3 className="text-base font-black text-gray-900">Lao động chuyên môn nghiệp vụ</h3>
              <div className="bg-gray-50 p-3 rounded-xl text-xs space-y-1 text-gray-700">
                <p>• Cơ cấu: <b>75 câu Chuyên môn + 25 câu Kiến thức chung</b></p>
                <p>• Thời gian: <b>60 phút</b> • Điểm đạt: <b>50%</b></p>
              </div>
            </div>

            <div className="flex gap-2 pt-2 border-t border-gray-100">
              <button
                onClick={() => setShowStructureModal('specialist')}
                className="flex-1 bg-white hover:bg-gray-100 text-gray-700 font-bold py-2 rounded-xl text-xs border border-gray-300 transition-colors"
              >
                Cơ cấu đề thi
              </button>
              <button
                onClick={() => {
                  if (!currentUser) {
                    onOpenAuth();
                  } else {
                    setActiveMockPreset('specialist');
                  }
                }}
                className="flex-1 bg-[#b22222] hover:bg-[#991b1b] text-white font-bold py-2 rounded-xl text-xs shadow-md transition-all flex items-center justify-center space-x-1.5"
              >
                <Play className="w-3.5 h-3.5 fill-current" />
                <span>Vào thi thử</span>
              </button>
            </div>
          </div>
        </div>
      </div>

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
                      {exam.category && exam.category !== 'Nghiệp vụ chuyên sâu' && (
                        <span className="bg-red-50 text-[#b22222] font-bold text-xs px-2.5 py-1 rounded-md border border-red-200">
                          {exam.category}
                        </span>
                      )}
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

      {/* Select Specialized Exam Modal for Mock Test */}
      {activeMockPreset && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-xs p-4 animate-fadeIn">
          <div className="bg-white rounded-2xl shadow-2xl max-w-lg w-full overflow-hidden border border-red-100 p-6 space-y-5">
            <h3 className="text-lg font-black text-gray-900">
              Chọn môn nghiệp vụ cho kỳ thi thử ({activeMockPreset === 'manager' ? 'Lao động giữ chức danh' : 'Lao động chuyên môn'})
            </h3>
            <p className="text-xs text-gray-600">
              Hệ thống sẽ lấy ngẫu nhiên 75 câu hỏi từ môn nghiệp vụ bạn chọn và kết hợp 25 câu hỏi kiến thức chung theo cơ cấu quy định.
            </p>

            <div className="space-y-2">
              <label className="block text-xs font-bold text-gray-700">Môn thi nghiệp vụ</label>
              <select
                value={selectedSpecializedExamId}
                onChange={(e) => setSelectedSpecializedExamId(e.target.value)}
                className="w-full bg-white border border-gray-300 text-gray-800 text-sm rounded-xl px-4 py-2.5 outline-none font-semibold focus:ring-2 focus:ring-[#b22222]"
              >
                {specializedExams.length === 0 ? (
                  <option value="">Chưa có môn nghiệp vụ nào</option>
                ) : (
                  specializedExams.map((ex) => (
                    <option key={ex.id} value={ex.id}>
                      {ex.title}
                    </option>
                  ))
                )}
              </select>
            </div>

            <div className="flex space-x-3 pt-2">
              <button
                type="button"
                onClick={() => setActiveMockPreset(null)}
                className="flex-1 bg-white hover:bg-gray-100 text-gray-700 border border-gray-300 font-bold py-2.5 rounded-xl text-xs"
              >
                Hủy
              </button>
              <button
                type="button"
                onClick={() => {
                  const preset = activeMockPreset;
                  setActiveMockPreset(null);
                  if (onStartMockPreset) {
                    onStartMockPreset(preset, selectedSpecializedExamId);
                  }
                }}
                className="flex-1 bg-[#b22222] hover:bg-[#991b1b] text-white font-bold py-2.5 rounded-xl text-xs shadow-md"
              >
                Bắt đầu thi thử ngay
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Structure Modal */}
      {showStructureModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-xs p-4 animate-fadeIn">
          <div className="bg-white rounded-2xl shadow-2xl max-w-xl w-full overflow-hidden border border-red-100 p-6 space-y-4 max-h-[90vh] overflow-y-auto">
            <h3 className="text-lg font-black text-gray-900">
              Cơ cấu đề thi thử: {showStructureModal === 'manager' ? 'Lao động giữ chức danh chức vụ' : 'Lao động chuyên môn nghiệp vụ'}
            </h3>
            <div className="bg-gray-50 p-4 rounded-xl text-xs space-y-2 text-gray-700 border border-gray-200">
              <p>• Tổng số câu: <b>100 câu trắc nghiệm</b></p>
              <p>• Thời gian làm bài: <b>60 phút</b></p>
              <p>• Điểm đạt: <b>Từ 50% trở lên</b></p>
              <div className="pt-2 border-t border-gray-200 space-y-1">
                <p className="font-bold text-[#006837]">• 75 câu hỏi Chuyên môn nghiệp vụ (lấy ngẫu nhiên từ môn nghiệp vụ)</p>
                <p className="font-bold text-[#006837]">• 25 câu hỏi Kiến thức chung theo cơ cấu:</p>
                {showStructureModal === 'manager' ? (
                  <ul className="list-disc pl-5 space-y-1 text-gray-600">
                    <li>03 câu về mô hình tổ chức, điều lệ, văn hóa</li>
                    <li>04 câu về sản phẩm dịch vụ</li>
                    <li>02 câu về nội quy lao động</li>
                    <li>05 câu về kỹ năng quản lý lãnh đạo</li>
                    <li>04 câu về pháp luật liên quan đến dịch vụ ngân hàng</li>
                    <li>04 câu về kỹ năng giao tiếp, chăm sóc và phát triển khách hàng</li>
                    <li>03 câu về chuyển đổi số</li>
                  </ul>
                ) : (
                  <ul className="list-disc pl-5 space-y-1 text-gray-600">
                    <li>03 câu về mô hình tổ chức, điều lệ văn hóa</li>
                    <li>04 câu về sản phẩm dịch vụ</li>
                    <li>03 câu về nội quy lao động</li>
                    <li>04 câu về pháp luật liên quan đến hoạt động ngân hàng</li>
                    <li>05 câu về kỹ năng giao tiếp, chăm sóc và phát triển khách hàng</li>
                    <li>03 câu về tiêu chuẩn phong cách giao dịch</li>
                    <li>03 câu về chuyển đổi số</li>
                  </ul>
                )}
              </div>
            </div>
            <div className="flex justify-end pt-2">
              <button
                type="button"
                onClick={() => setShowStructureModal(null)}
                className="bg-gray-200 hover:bg-gray-300 text-gray-800 font-bold px-5 py-2 rounded-xl text-xs"
              >
                Đóng
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
