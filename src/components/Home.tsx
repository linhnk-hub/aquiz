import React, { useState } from 'react';
import { Exam, User, Question, MockExamConfig, ExamPeriod, GeneralKnowledgeGroup } from '../types';
import { Search, Clock, Users, Play, FileText } from 'lucide-react';
import { HeroBanner } from './HeroBanner';

interface HomeProps {
  exams: Exam[];
  questions: Question[];
  currentUser: User | null;
  audienceOptions: string[];
  mockExamConfigs?: MockExamConfig[];
  examPeriods?: ExamPeriod[];
  generalGroups?: GeneralKnowledgeGroup[];
  onStartExam: (exam: Exam) => void;
  onStartMockConfig?: (config: MockExamConfig, specializedExamId: string) => void;
  onOpenAuth: () => void;
}

export const Home: React.FC<HomeProps> = ({
  exams,
  questions,
  currentUser,
  mockExamConfigs = [],
  examPeriods = [],
  generalGroups = [],
  onStartExam,
  onStartMockConfig,
  onOpenAuth,
}) => {
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedMockConfigForTest, setSelectedMockConfigForTest] = useState<MockExamConfig | null>(null);
  const [selectedSpecializedExamId, setSelectedSpecializedExamId] = useState<string>('');
  const [showStructureModal, setShowStructureModal] = useState<MockExamConfig | null>(null);

  const specializedExams = exams.filter((e) => !e.isGeneral && !e.isHiddenInMock && (!e.isHidden || currentUser?.role === 'admin'));

  const getMockSpecializedExamIds = (cfg: MockExamConfig): string[] => {
    const rawIds =
      cfg.specializedGroups && cfg.specializedGroups.length > 0
        ? cfg.specializedGroups.flatMap((g) => g.examIds || [])
        : cfg.examIds || [];
    const uniqueIds = Array.from(new Set(rawIds));
    return uniqueIds.filter((id) => {
      const ex = exams.find((e) => e.id === id);
      return Boolean(ex) && !ex?.isGeneral && !ex?.isHiddenInMock && (!ex?.isHidden || currentUser?.role === 'admin');
    });
  };

  const filteredExams = exams.filter((exam) => {
    if (exam.isHidden && currentUser?.role !== 'admin') return false;
    const term = searchTerm.toLowerCase();
    const matchesSearch =
      (exam.title || '').toLowerCase().includes(term) ||
      (exam.description || '').toLowerCase().includes(term);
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
              placeholder="Tìm kiếm ..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="w-full pl-10 pr-4 py-2.5 text-xs sm:text-sm bg-white/95 border border-white/40 rounded-xl text-gray-900 placeholder-gray-500 focus:outline-none focus:ring-2 focus:ring-white shadow-lg"
            />
          </div>
        }
      />

      {/* Mock Exam Section ("Thi thử") - only shown when configured in Admin */}
      {mockExamConfigs.length > 0 && (
        <div className="bg-gradient-to-br from-red-50 to-emerald-50 rounded-2xl p-6 md:p-8 border border-red-200 shadow-sm space-y-6">
          <div className="flex justify-between items-center">
            <div>
              <span className="bg-[#b22222] text-white text-xs font-bold px-3 py-1 rounded-full uppercase tracking-wider">THI THỬ</span>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {mockExamConfigs.map((cfg) => {
              const period = examPeriods.find((p) => p.id === cfg.periodId);
              const specIds = getMockSpecializedExamIds(cfg);
              const firstGroup = cfg.specializedGroups?.[0];
              const totalQ =
                firstGroup
                  ? (firstGroup.specializedQuestions || 0) + (firstGroup.generalQuestions || 0)
                  : (cfg.structureBreakdown?.specializedQuestions || 75) + (cfg.structureBreakdown?.generalQuestions || 25);
              return (
                <div key={cfg.id} className="bg-white rounded-2xl p-6 shadow-sm border border-red-100 flex flex-col justify-between space-y-4 hover:shadow-md transition-shadow">
                  <div className="space-y-3">
                    {period && (
                      <div className="mb-2">
                        <span className="bg-red-100 text-[#b22222] font-bold text-xs px-2.5 py-1 rounded-md">
                          {period.title}
                        </span>
                      </div>
                    )}
                    <h3 className="text-base font-black text-gray-900">{cfg.title || `Thi thử: ${(cfg.targetAudience || '').replace(/^[+\-]\s*/, '')}`}</h3>
                    <div className="bg-gray-50 p-3.5 rounded-xl text-xs space-y-2 text-gray-700">
                      <p>• Tổng số câu: <b>{totalQ} câu trắc nghiệm</b></p>
                      <p>• Thời gian làm bài: <b>{cfg.timeLimitMinutes || 45} phút</b></p>
                      <p>• Điểm đạt: <b>Từ {cfg.passingScore ?? 50}% trở lên</b></p>
                    </div>
                  </div>

                  <div className="flex gap-2 pt-2 border-t border-gray-100">
                    <button
                      onClick={() => setShowStructureModal(cfg)}
                      className="flex-1 bg-white hover:bg-gray-100 text-gray-700 font-bold py-2 rounded-xl text-xs border border-gray-300 transition-colors"
                    >
                      Cơ cấu đề thi
                    </button>
                    <button
                      onClick={() => {
                        if (!currentUser) {
                          onOpenAuth();
                        } else {
                          setSelectedMockConfigForTest(cfg);
                          setSelectedSpecializedExamId(specIds[0] || specializedExams[0]?.id || '');
                        }
                      }}
                      className="flex-1 bg-[#b22222] hover:bg-[#991b1b] text-white font-bold py-2 rounded-xl text-xs shadow-md transition-all flex items-center justify-center space-x-1.5"
                    >
                      <Play className="w-3.5 h-3.5 fill-current" />
                      <span>Vào thi</span>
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
            Danh sách nghiệp vụ ({filteredExams.length})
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
              const linkedPeriod = examPeriods.find((p) => p.id === exam.periodId);
              return (
                <div
                  key={exam.id}
                  className="bg-white hover:bg-red-50/50 rounded-2xl shadow-sm hover:shadow-md border border-red-100 overflow-hidden transition-all flex flex-col justify-between group"
                >
                  <div className="p-6 space-y-4">
                    <div className="flex justify-between items-start">
                      {linkedPeriod && (
                        <span className="bg-red-50 text-[#b22222] font-bold text-xs px-2.5 py-1 rounded-md border border-red-200">
                          {linkedPeriod.title}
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
                          {(exam.targetAudience || '').includes('\n')
                            ? 'Chức vụ & Chuyên môn'
                            : (exam.targetAudience || '').replace(/^[+\-]\s*/, '')}
                        </span>
                      </div>
                      <div className="flex justify-between pt-1 border-t border-gray-200/60">
                        <span className="flex items-center space-x-1 text-gray-600">
                          <Clock className="w-3.5 h-3.5 text-red-600" />
                          <span>{exam.timeLimitMinutes ? `${exam.timeLimitMinutes} phút` : 'Không giới hạn'}</span>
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
                      <span>Ôn tập</span>
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* Select Specialized Exam Modal for Mock Test */}
      {selectedMockConfigForTest && (() => {
        const selectableIds = getMockSpecializedExamIds(selectedMockConfigForTest);
        return (
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-xs p-4 animate-fadeIn">
            <div className="bg-white rounded-2xl shadow-2xl max-w-lg w-full overflow-hidden border border-red-100 p-6 space-y-5">
              <div className="space-y-2">
                <div className="text-xs font-bold text-gray-700 space-y-1">
                  <p>• Kỳ thi: <b>{examPeriods.find(p => p.id === selectedMockConfigForTest.periodId)?.title || 'Kỳ thi'}</b></p>
                  <p>• Đối tượng: <b>{selectedMockConfigForTest.title || (selectedMockConfigForTest.targetAudience || '').replace(/^[+\-]\s*/, '')}</b></p>
                </div>
              </div>

              <div className="space-y-2">
                <label className="block text-xs font-bold text-gray-700">Chọn nghiệp vụ</label>
                <select
                  value={selectedSpecializedExamId}
                  onChange={(e) => setSelectedSpecializedExamId(e.target.value)}
                  className="w-full bg-white border border-gray-300 text-gray-800 text-sm rounded-xl px-4 py-2.5 outline-none font-semibold focus:ring-2 focus:ring-[#b22222]"
                >
                  {selectableIds.length === 0 ? (
                    <option value="">Chưa có môn nghiệp vụ trong thiết lập này</option>
                  ) : (
                    selectableIds.map((exId) => {
                      const ex = exams.find((e) => e.id === exId);
                      return (
                        <option key={exId} value={exId}>
                          {ex ? ex.title : exId}
                        </option>
                      );
                    })
                  )}
                </select>
              </div>

              <div className="flex space-x-3 pt-2">
                <button
                  type="button"
                  onClick={() => setSelectedMockConfigForTest(null)}
                  className="flex-1 bg-white hover:bg-gray-100 text-gray-700 border border-gray-300 font-bold py-2.5 rounded-xl text-xs"
                >
                  Hủy
                </button>
                <button
                  type="button"
                  disabled={!selectedSpecializedExamId}
                  onClick={() => {
                    const cfg = selectedMockConfigForTest;
                    const specId = selectedSpecializedExamId;
                    setSelectedMockConfigForTest(null);
                    if (onStartMockConfig) {
                      onStartMockConfig(cfg, specId);
                    }
                  }}
                  className="flex-1 bg-[#b22222] hover:bg-[#991b1b] disabled:opacity-50 text-white font-bold py-2.5 rounded-xl text-xs shadow-md"
                >
                  <Play className="w-3.5 h-3.5 fill-current" />
                  Bắt đầu thi
                </button>
              </div>
            </div>
          </div>
        );
      })()}

      {/* Structure Modal */}
      {showStructureModal && (() => {
        const subGroups = showStructureModal.specializedGroups && showStructureModal.specializedGroups.length > 0
          ? showStructureModal.specializedGroups
          : null;
        return (
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-xs p-4 animate-fadeIn">
            <div className="bg-white rounded-2xl shadow-2xl max-w-xl w-full overflow-hidden border border-red-100 p-6 space-y-4 max-h-[90vh] overflow-y-auto">
              <h3 className="text-lg font-black text-gray-900">
                Cơ cấu đề thi: {showStructureModal.title || (showStructureModal.targetAudience || '').replace(/^[+\-]\s*/, '')}
              </h3>
              <div className="bg-gray-50 p-4 rounded-xl text-xs space-y-3 text-gray-700 border border-gray-200">
                <div className="space-y-1.5">
                  <p>• Tổng số câu: <b>{(subGroups?.[0]?.specializedQuestions ?? showStructureModal.structureBreakdown?.specializedQuestions ?? 75) + (subGroups?.[0]?.generalQuestions ?? showStructureModal.structureBreakdown?.generalQuestions ?? 25)} câu trắc nghiệm</b></p>
                  <p>• Thời gian làm bài: <b>{showStructureModal.timeLimitMinutes || 45} phút</b></p>
                  <p>• Điểm đạt: <b>Từ {showStructureModal.passingScore ?? 50}% trở lên</b></p>
                </div>

                {subGroups && subGroups.length > 1 ? (
                  <div className="space-y-3 pt-2 border-t border-gray-200">
                    {subGroups.map((grp, idx) => {
                      const liveGroup = generalGroups.find((g) => g.id === grp.generalGroupId);
                      const grpName = liveGroup?.name || grp.generalGroupName || `Nhóm ${idx + 1}`;
                      const breakdown = liveGroup?.topicsBreakdown || grp.generalTopicsBreakdown || {};
                      const genCount = liveGroup?.generalQuestions ?? grp.generalQuestions ?? 25;
                      const subjectNames = (grp.examIds || [])
                        .map((id) => exams.find((e) => e.id === id)?.title)
                        .filter(Boolean)
                        .join(', ');
                      return (
                        <div key={grp.id || idx} className="bg-white p-3 rounded-lg border border-gray-200 space-y-1.5">
                          <p className="font-black text-[#b22222]">{grpName}</p>
                          {subjectNames && (
                            <p className="text-[11px] text-gray-600">
                              Nghiệp vụ áp dụng: <b>{subjectNames}</b>
                            </p>
                          )}
                          <p className="font-bold text-[#006837]">• {grp.specializedQuestions || 75} câu hỏi Chuyên môn nghiệp vụ</p>
                          <p className="font-bold text-[#006837]">• {genCount} câu hỏi Kiến thức chung theo cơ cấu:</p>
                          <ul className="list-disc pl-5 space-y-0.5 text-gray-600">
                            {Object.entries(breakdown).map(([topic, count], tIdx) => (
                              <li key={tIdx}><b>{count} câu</b> về {topic}</li>
                            ))}
                          </ul>
                        </div>
                      );
                    })}
                  </div>
                ) : (() => {
                  const singleGrp = subGroups?.[0];
                  const liveGroup = singleGrp ? generalGroups.find((g) => g.id === singleGrp.generalGroupId) : undefined;
                  const specCount = singleGrp?.specializedQuestions ?? showStructureModal.structureBreakdown?.specializedQuestions ?? 75;
                  const genCount = liveGroup?.generalQuestions ?? singleGrp?.generalQuestions ?? showStructureModal.structureBreakdown?.generalQuestions ?? 25;
                  const breakdown = liveGroup?.topicsBreakdown || singleGrp?.generalTopicsBreakdown || showStructureModal.structureBreakdown?.generalTopicsBreakdown;
                  return (
                    <div className="pt-2 border-t border-gray-200 space-y-1">
                      <p className="font-bold text-[#006837]">• {specCount} câu hỏi Chuyên môn nghiệp vụ</p>
                      <p className="font-bold text-[#006837]">• {genCount} câu hỏi Kiến thức chung theo cơ cấu:</p>
                      <ul className="list-disc pl-5 space-y-1 text-gray-600">
                        {breakdown && Object.keys(breakdown).length > 0 ? (
                          Object.entries(breakdown).map(([topic, count], idx) => (
                            <li key={idx}><b>{count} câu</b> về {topic}</li>
                          ))
                        ) : (
                          <>
                            <li>03 câu về mô hình tổ chức, điều lệ, văn hóa</li>
                            <li>04 câu về sản phẩm dịch vụ</li>
                            <li>03 câu về nội quy lao động</li>
                            <li>04 câu về pháp luật liên quan đến hoạt động ngân hàng</li>
                            <li>05 câu về kỹ năng giao tiếp, chăm sóc và phát triển khách hàng</li>
                            <li>03 câu về chuyển đổi số</li>
                          </>
                        )}
                      </ul>
                    </div>
                  );
                })()}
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
        );
      })()}
    </div>
  );
};
