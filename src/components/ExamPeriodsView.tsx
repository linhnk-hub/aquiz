import React, { useState } from 'react';
import { ExamPeriod, Exam, User, MockExamConfig, GeneralKnowledgeGroup } from '../types';
import { Calendar, Play, X, Lock } from 'lucide-react';
import { HeroBanner } from './HeroBanner';

interface ExamPeriodsViewProps {
  examPeriods: ExamPeriod[];
  exams: Exam[];
  currentUser: User | null;
  mockExamConfigs?: MockExamConfig[];
  generalGroups?: GeneralKnowledgeGroup[];
  onStartExam: (exam: Exam, periodId?: string) => void;
  onStartMockConfig?: (config: MockExamConfig, specializedExamId: string) => void;
  onOpenAuth: () => void;
  onBackToHome: () => void;
}

export const ExamPeriodsView: React.FC<ExamPeriodsViewProps> = ({
  examPeriods,
  exams,
  currentUser,
  mockExamConfigs = [],
  generalGroups = [],
  onStartMockConfig,
  onOpenAuth,
}) => {
  const [selectedMockConfigForTest, setSelectedMockConfigForTest] = useState<MockExamConfig | null>(null);
  const [selectedSpecializedExamId, setSelectedSpecializedExamId] = useState<string>('');
  const [showStructureModal, setShowStructureModal] = useState<MockExamConfig | null>(null);

  const specializedExams = exams.filter(
    (e) => !e.isGeneral && !e.isHiddenInMock && (!e.isHidden || currentUser?.role === 'admin')
  );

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

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-8 animate-fadeIn">
      <HeroBanner title="Kỳ thi" />

      <div className="space-y-4">
        <div className="flex justify-between items-center">
          <h2 className="text-xl font-black text-gray-800">
            Danh sách kỳ thi ({mockExamConfigs.length})
          </h2>
        </div>

        {mockExamConfigs.length === 0 ? (
          <div className="bg-white rounded-2xl p-12 text-center border border-gray-200">
            <Calendar className="w-12 h-12 text-gray-300 mx-auto mb-3" />
            <h3 className="text-base font-bold text-gray-700">Chưa có kỳ thi nào được thiết lập</h3>
            <p className="text-xs text-gray-500 mt-1">
              Danh sách các kỳ thi trong mục Thi thử của Hệ thống sẽ hiển thị tại đây.
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {mockExamConfigs.map((cfg) => {
              const periodLabel = cfg.periodTitle || examPeriods.find((p) => p.id === cfg.periodId)?.title || '';
              const mockStatus = cfg.status || 'active';
              const isMockClosed = mockStatus === 'closed';
              const specIds = getMockSpecializedExamIds(cfg);
              const firstGroup = cfg.specializedGroups?.[0];
              const totalQ = firstGroup
                ? (firstGroup.specializedQuestions || 0) + (firstGroup.generalQuestions || 0)
                : (cfg.structureBreakdown?.specializedQuestions || 75) +
                  (cfg.structureBreakdown?.generalQuestions || 25);

              return (
                <div
                  key={cfg.id}
                  className={`bg-white rounded-2xl p-6 shadow-sm border flex flex-col justify-between space-y-4 transition-shadow ${
                    isMockClosed ? 'border-gray-200 opacity-85' : 'border-red-100 hover:shadow-md'
                  }`}
                >
                  <div className="space-y-3">
                    <div className="flex items-center justify-between gap-2 flex-wrap">
                      {periodLabel ? (
                        <span className="bg-red-100 text-[#b22222] font-bold text-xs px-2.5 py-1 rounded-md">
                          {periodLabel}
                        </span>
                      ) : (
                        <span />
                      )}
                      <span
                        className={`px-2.5 py-1 rounded-full text-[11px] font-bold ${
                          mockStatus === 'active'
                            ? 'bg-emerald-100 text-[#006837]'
                            : mockStatus === 'closed'
                            ? 'bg-gray-200 text-gray-700'
                            : 'bg-amber-100 text-amber-800'
                        }`}
                      >
                        {mockStatus === 'active' ? 'Đang mở' : mockStatus === 'closed' ? 'Đã đóng' : 'Sắp diễn ra'}
                      </span>
                    </div>
                    <h3 className="text-base font-black text-gray-900">
                      {cfg.title || `Thi thử: ${(cfg.targetAudience || '').replace(/^[+\-]\s*/, '')}`}
                    </h3>
                    <div className="bg-gray-50 p-3.5 rounded-xl text-xs space-y-2 text-gray-700">
                      <p>
                        • Tổng số câu: <b>{totalQ} câu trắc nghiệm</b>
                      </p>
                      <p>
                        • Thời gian làm bài: <b>{cfg.timeLimitMinutes || 45} phút</b>
                      </p>
                      <p>
                        • Điểm đạt: <b>Từ {cfg.passingScore ?? 50}% trở lên</b>
                      </p>
                    </div>
                  </div>

                  <div className="flex gap-2 pt-2 border-t border-gray-100">
                    <button
                      type="button"
                      onClick={() => setShowStructureModal(cfg)}
                      className="flex-1 bg-white hover:bg-gray-100 text-gray-700 font-bold py-2 rounded-xl text-xs border border-gray-300 transition-colors"
                    >
                      Cơ cấu đề thi
                    </button>
                    <button
                      type="button"
                      disabled={isMockClosed}
                      onClick={() => {
                        if (isMockClosed) return;
                        if (!currentUser) {
                          onOpenAuth();
                        } else {
                          setSelectedMockConfigForTest(cfg);
                          setSelectedSpecializedExamId(specIds[0] || specializedExams[0]?.id || '');
                        }
                      }}
                      className={`flex-1 font-bold py-2 rounded-xl text-xs transition-all flex items-center justify-center space-x-1.5 ${
                        isMockClosed
                          ? 'bg-gray-200 text-gray-500 cursor-not-allowed'
                          : 'bg-[#b22222] hover:bg-[#991b1b] text-white shadow-md'
                      }`}
                    >
                      {isMockClosed ? (
                        <Lock className="w-3.5 h-3.5" />
                      ) : (
                        <Play className="w-3.5 h-3.5 fill-current" />
                      )}
                      <span>{isMockClosed ? 'Đã đóng' : 'Vào thi'}</span>
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* Select Specialized Exam Modal */}
      {selectedMockConfigForTest &&
        (() => {
          const selectableIds = getMockSpecializedExamIds(selectedMockConfigForTest);
          const modalPeriodLabel =
            selectedMockConfigForTest.periodTitle ||
            examPeriods.find((p) => p.id === selectedMockConfigForTest.periodId)?.title ||
            'Thi thử nghiệp vụ';
          const mockTitle =
            selectedMockConfigForTest.title ||
            (selectedMockConfigForTest.targetAudience || '').replace(/^[+\-]\s*/, '');
          return (
            <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-xs p-4 animate-fadeIn">
              <div className="bg-white rounded-2xl shadow-2xl border border-red-100 max-w-lg w-full overflow-hidden max-h-[92vh] overflow-y-auto">
                <div className="aq-modal-header bg-gradient-to-r from-[#8b0000] via-[#b22222] to-[#991b1b] p-6 text-white flex justify-between items-center relative">
                  <div className="space-y-1">
                    <span className="aq-modal-header-badge bg-white/20 px-2.5 py-0.5 rounded text-xs font-bold tracking-wider">
                      {modalPeriodLabel}
                    </span>
                    <h2 className="text-lg font-black">Đối tượng: {mockTitle}</h2>
                  </div>
                  <button
                    type="button"
                    onClick={() => setSelectedMockConfigForTest(null)}
                    className="aq-modal-close-btn text-white/80 hover:text-white bg-black/10 hover:bg-black/20 p-1.5 rounded-full transition-colors"
                  >
                    <X className="w-5 h-5" />
                  </button>
                </div>

                <div className="p-5 space-y-4">
                  <div className="space-y-1.5">
                    <label className="block text-xs font-black text-gray-800 uppercase tracking-wider">Chọn nghiệp vụ</label>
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

                  <div className="flex space-x-3 pt-1">
                    <button
                      type="button"
                      onClick={() => setSelectedMockConfigForTest(null)}
                      className="flex-1 bg-white hover:bg-gray-100 text-gray-700 border border-gray-300 font-bold py-2.5 rounded-xl text-xs transition-colors"
                    >
                      Hủy
                    </button>
                    <button
                      type="button"
                      disabled={!selectedSpecializedExamId || (selectedMockConfigForTest.status || 'active') === 'closed'}
                      onClick={() => {
                        const cfg = selectedMockConfigForTest;
                        if ((cfg.status || 'active') === 'closed') return;
                        const specId = selectedSpecializedExamId;
                        setSelectedMockConfigForTest(null);
                        if (onStartMockConfig) {
                          onStartMockConfig(cfg, specId);
                        }
                      }}
                      className="flex-1 bg-[#b22222] hover:bg-[#991b1b] disabled:opacity-50 text-white font-bold py-2.5 rounded-xl text-xs shadow-md transition-all flex items-center justify-center space-x-1.5"
                    >
                      <Play className="w-3.5 h-3.5 fill-current" />
                      <span>Bắt đầu thi</span>
                    </button>
                  </div>
                </div>
              </div>
            </div>
          );
        })()}

      {/* Structure Modal */}
      {showStructureModal &&
        (() => {
          const subGroups =
            showStructureModal.specializedGroups && showStructureModal.specializedGroups.length > 0
              ? showStructureModal.specializedGroups
              : null;
          return (
            <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-xs p-4 animate-fadeIn">
              <div className="bg-white rounded-2xl shadow-2xl max-w-xl w-full overflow-hidden border border-red-100 p-6 space-y-4 max-h-[90vh] overflow-y-auto">
                <h3 className="text-lg font-black text-gray-900">
                  Cơ cấu đề thi:{' '}
                  {showStructureModal.title || (showStructureModal.targetAudience || '').replace(/^[+\-]\s*/, '')}
                </h3>
                <div className="bg-gray-50 p-4 rounded-xl text-xs space-y-3 text-gray-700 border border-gray-200">
                  <div className="space-y-1.5">
                    <p>
                      • Tổng số câu:{' '}
                      <b>
                        {(subGroups?.[0]?.specializedQuestions ??
                          showStructureModal.structureBreakdown?.specializedQuestions ??
                          75) +
                          (subGroups?.[0]?.generalQuestions ??
                            showStructureModal.structureBreakdown?.generalQuestions ??
                            25)}{' '}
                        câu trắc nghiệm
                      </b>
                    </p>
                    <p>
                      • Thời gian làm bài: <b>{showStructureModal.timeLimitMinutes || 45} phút</b>
                    </p>
                    <p>
                      • Điểm đạt: <b>Từ {showStructureModal.passingScore ?? 50}% trở lên</b>
                    </p>
                  </div>

                  {subGroups && subGroups.length > 1 ? (
                    <div className="space-y-4 pt-3 border-t border-gray-200">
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
                          <div key={grp.id || idx} className={idx > 0 ? 'pt-3 border-t border-gray-200 space-y-1.5' : 'space-y-1.5'}>
                            <p className="font-black text-[#b22222]">{grpName}</p>
                            {subjectNames && (
                              <p className="text-[11px] text-gray-600">
                                Nghiệp vụ áp dụng: <b>{subjectNames}</b>
                              </p>
                            )}
                            <p className="font-bold text-[#006837]">
                              • {grp.specializedQuestions || 75} câu hỏi Chuyên môn nghiệp vụ
                            </p>
                            <p className="font-bold text-[#006837]">
                              • {genCount} câu hỏi Kiến thức chung theo cơ cấu:
                            </p>
                            <ul className="list-disc pl-5 space-y-0.5 text-gray-600">
                              {Object.entries(breakdown).map(([topic, count], tIdx) => (
                                <li key={tIdx}>
                                  <b>{count} câu</b> về {topic}
                                </li>
                              ))}
                            </ul>
                          </div>
                        );
                      })}
                    </div>
                  ) : (
                    (() => {
                      const singleGrp = subGroups?.[0];
                      const liveGroup = singleGrp
                        ? generalGroups.find((g) => g.id === singleGrp.generalGroupId)
                        : undefined;
                      const specCount =
                        singleGrp?.specializedQuestions ??
                        showStructureModal.structureBreakdown?.specializedQuestions ??
                        75;
                      const genCount =
                        liveGroup?.generalQuestions ??
                        singleGrp?.generalQuestions ??
                        showStructureModal.structureBreakdown?.generalQuestions ??
                        25;
                      const breakdown =
                        liveGroup?.topicsBreakdown ||
                        singleGrp?.generalTopicsBreakdown ||
                        showStructureModal.structureBreakdown?.generalTopicsBreakdown;
                      return (
                        <div className="pt-2 border-t border-gray-200 space-y-1">
                          <p className="font-bold text-[#006837]">
                            • {specCount} câu hỏi Chuyên môn nghiệp vụ
                          </p>
                          <p className="font-bold text-[#006837]">
                            • {genCount} câu hỏi Kiến thức chung theo cơ cấu:
                          </p>
                          <ul className="list-disc pl-5 space-y-1 text-gray-600">
                            {breakdown && Object.keys(breakdown).length > 0 ? (
                              Object.entries(breakdown).map(([topic, count], idx) => (
                                <li key={idx}>
                                  <b>{count} câu</b> về {topic}
                                </li>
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
                    })()
                  )}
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
