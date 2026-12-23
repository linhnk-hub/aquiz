import React, { useState, useEffect, useMemo } from 'react';
import { Exam, User, Question, MockExamConfig, MockExamsPerRow, ExamPeriod, GeneralKnowledgeGroup } from '../types';
import { Search, Play, FileText, X, BookOpen, HelpCircle, Lock } from 'lucide-react';
import { HeroBanner } from './HeroBanner';
import {
  sortExamPeriodsByLatest,
  isExamVisibleInPeriod,
  getQuestionsForPeriodExam,
} from '../utils/examPeriodHelper';

interface HomeProps {
  exams: Exam[];
  questions: Question[];
  currentUser: User | null;
  audienceOptions: string[];
  mockExamConfigs?: MockExamConfig[];
  mockExamsPerRow?: MockExamsPerRow;
  practiceExamsPerRow?: MockExamsPerRow;
  examPeriods?: ExamPeriod[];
  generalGroups?: GeneralKnowledgeGroup[];
  isAccountUnactivated?: boolean;
  onRequireActivation?: () => void;
  onStartExam: (exam: Exam, periodId?: string) => void;
  onStartMockConfig?: (config: MockExamConfig, specializedExamId: string) => void;
  onOpenAuth: () => void;
}

export const Home: React.FC<HomeProps> = ({
  exams,
  questions,
  currentUser,
  mockExamConfigs = [],
  mockExamsPerRow = 3,
  practiceExamsPerRow = 3,
  examPeriods = [],
  generalGroups = [],
  isAccountUnactivated = false,
  onRequireActivation,
  onStartExam,
  onStartMockConfig,
  onOpenAuth,
}) => {
  const sortedExamPeriods = useMemo(
    () => sortExamPeriodsByLatest(examPeriods, questions),
    [examPeriods, questions]
  );

  const [searchTerm, setSearchTerm] = useState('');
  const [hasUserPickedPeriod, setHasUserPickedPeriod] = useState(false);
  const [selectedPeriodId, setSelectedPeriodId] = useState<string>(() =>
    sortedExamPeriods[0]?.id || ''
  );
  const [selectedMockConfigForTest, setSelectedMockConfigForTest] = useState<MockExamConfig | null>(null);
  const [selectedSpecializedExamId, setSelectedSpecializedExamId] = useState<string>('');
  const [showStructureModal, setShowStructureModal] = useState<MockExamConfig | null>(null);

  useEffect(() => {
    if (sortedExamPeriods.length === 0) {
      if (selectedPeriodId) setSelectedPeriodId('');
      return;
    }
    const latestId = sortedExamPeriods[0]?.id || '';
    if (!hasUserPickedPeriod) {
      if (selectedPeriodId !== latestId) {
        setSelectedPeriodId(latestId);
      }
      return;
    }
    if (!selectedPeriodId || !sortedExamPeriods.some((p) => p.id === selectedPeriodId)) {
      setSelectedPeriodId(latestId);
    }
  }, [sortedExamPeriods, selectedPeriodId, hasUserPickedPeriod]);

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

  const activePeriod = examPeriods.find((p) => p.id === selectedPeriodId);
  const isSelectedPeriodClosed = activePeriod?.status === 'closed';

  const filteredExams = exams.filter((exam) => {
    if (exam.isHidden && currentUser?.role !== 'admin') return false;
    if (selectedPeriodId && !isExamVisibleInPeriod(exam, selectedPeriodId)) return false;
    const term = searchTerm.trim().toLowerCase();
    if (!term) return true;
    const matchesSearch =
      (exam.title || '').toLowerCase().includes(term) ||
      (exam.code || '').toLowerCase().includes(term) ||
      (exam.description || '').toLowerCase().includes(term);
    return matchesSearch;
  });

  const getQuestionCountForExam = (exam: Exam) => {
    return getQuestionsForPeriodExam(questions, exam, selectedPeriodId || undefined, examPeriods).length;
  };

  const totalSubjectsCount = exams.filter((e) => !e.isHidden).length;
  const totalQuestionsCount = questions.length;
  const totalSubjectsLabel =
    totalSubjectsCount > 0 ? `${totalSubjectsCount.toLocaleString('vi-VN')}+` : '0';
  const totalQuestionsLabel =
    totalQuestionsCount > 0 ? `${totalQuestionsCount.toLocaleString('vi-VN')}+` : '0';

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-8 animate-fadeIn">
      <HeroBanner
        title="Hỗ trợ ôn thi trắc nghiệm kiến thức nghiệp vụ"
        stats={
          <>
            <span
              className="aq-hero-stat inline-flex items-center justify-center gap-1.5 min-w-0 px-2 sm:px-3 py-1.5 rounded-lg border backdrop-blur-xs text-xs sm:text-sm font-bold shadow-xs tabular-nums whitespace-nowrap"
              style={{
                backgroundColor: 'var(--aq-hero-stats-bg, rgba(255, 255, 255, 0.15))',
                color: 'var(--aq-hero-stats-text, #ffffff)',
                borderColor: 'var(--aq-hero-stats-border, rgba(255, 255, 255, 0.25))',
              }}
            >
              <BookOpen className="w-3.5 h-3.5 shrink-0 opacity-90" />
              <span>{totalSubjectsLabel} nghiệp vụ</span>
            </span>
            <span
              className="aq-hero-stat inline-flex items-center justify-center gap-1.5 min-w-0 px-2 sm:px-3 py-1.5 rounded-lg border backdrop-blur-xs text-xs sm:text-sm font-bold shadow-xs tabular-nums whitespace-nowrap"
              style={{
                backgroundColor: 'var(--aq-hero-stats-bg, rgba(255, 255, 255, 0.15))',
                color: 'var(--aq-hero-stats-text, #ffffff)',
                borderColor: 'var(--aq-hero-stats-border, rgba(255, 255, 255, 0.25))',
              }}
            >
              <HelpCircle className="w-3.5 h-3.5 shrink-0 opacity-90" />
              <span>{totalQuestionsLabel} câu hỏi</span>
            </span>
          </>
        }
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

      {/* Mock Exam Section ("Thi thử") - only shown when visible configs exist */}
      {(() => {
        const visibleMockExamConfigs = mockExamConfigs.filter((cfg) => !cfg.isHidden);
        if (visibleMockExamConfigs.length === 0) return null;

        const gridClassByPerRow: Record<MockExamsPerRow, string> = {
          1: 'grid-cols-1 gap-5',
          2: 'grid-cols-1 md:grid-cols-2 gap-6',
          3: 'grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6',
          4: 'grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4 xl:gap-5',
        };

        const cardLayoutByPerRow: Record<MockExamsPerRow, string> = {
          1: 'p-6 flex-col lg:flex-row lg:items-center lg:justify-between gap-4 lg:gap-8',
          2: 'p-6 flex-col justify-between gap-4',
          3: 'p-6 flex-col justify-between gap-4',
          4: 'p-6 lg:p-4 xl:p-5 flex-col justify-between gap-4 lg:gap-3',
        };

        const titleClassByPerRow: Record<MockExamsPerRow, string> = {
          1: 'text-base lg:text-lg',
          2: 'text-base lg:text-[17px]',
          3: 'text-base',
          4: 'text-base lg:text-sm xl:text-[15px] leading-snug',
        };

        const infoBoxClassByPerRow: Record<MockExamsPerRow, string> = {
          1: 'p-3.5 text-xs space-y-2 lg:space-y-0 lg:flex lg:flex-wrap lg:items-center lg:gap-x-6 lg:gap-y-1.5 lg:px-4 lg:py-3 lg:text-[13px]',
          2: 'p-3.5 text-xs space-y-2 lg:space-y-0 lg:flex lg:flex-wrap lg:items-center lg:gap-x-5 lg:gap-y-1.5',
          3: 'p-3.5 text-xs space-y-2',
          4: 'p-3.5 lg:p-2.5 xl:p-3 text-xs lg:text-[11px] xl:text-xs space-y-2 lg:space-y-1.5',
        };

        const actionsWrapClassByPerRow: Record<MockExamsPerRow, string> = {
          1: 'flex gap-2 pt-2 border-t border-gray-100 lg:border-t-0 lg:pt-0 lg:shrink-0 lg:w-[270px] xl:w-[300px]',
          2: 'flex gap-2.5 pt-2 border-t border-gray-100',
          3: 'flex gap-2 pt-2 border-t border-gray-100',
          4: 'flex lg:flex-col xl:flex-row gap-2 lg:gap-1.5 xl:gap-2 pt-2 border-t border-gray-100',
        };

        const buttonSizeClassByPerRow: Record<MockExamsPerRow, string> = {
          1: 'py-2 lg:py-2.5 px-3 text-xs lg:text-[13px]',
          2: 'py-2 lg:py-2.5 px-3 text-xs',
          3: 'py-2 px-2 text-xs',
          4: 'py-2 lg:py-1.5 xl:py-2 px-2 lg:px-2 xl:px-2.5 text-xs lg:text-[11px] xl:text-xs',
        };

        const infoItemWrapClass = mockExamsPerRow === 4 ? 'break-words' : 'whitespace-nowrap';

        return (
          <div className="aq-mock-section relative overflow-hidden bg-gradient-to-br from-red-50 to-emerald-50 rounded-2xl border border-red-200 shadow-sm pb-6 md:pb-8 space-y-5">
            <div className="flex justify-start">
              <div className="aq-mock-badge-wrap relative w-[120px] h-9 pl-2 pr-6 flex items-center justify-center text-white text-base font-black uppercase tracking-wide whitespace-nowrap select-none">
                <span
                  aria-hidden="true"
                  className="aq-mock-badge absolute inset-y-0 -left-6 right-3 bg-[#b22222] rounded-br-2xl -skew-x-[32deg]"
                />
                <span className="relative z-10">THI THỬ</span>
              </div>
            </div>

            <div className={`grid ${gridClassByPerRow[mockExamsPerRow]} px-6 md:px-8`}>
              {visibleMockExamConfigs.map((cfg) => {
                const periodLabel = cfg.periodTitle || examPeriods.find((p) => p.id === cfg.periodId)?.title || '';
                const mockStatus = cfg.status || 'active';
                const isMockClosed = mockStatus === 'closed';
                const specIds = getMockSpecializedExamIds(cfg);
                const firstGroup = cfg.specializedGroups?.[0];
                const totalQ =
                  firstGroup
                    ? (firstGroup.specializedQuestions || 0) + (firstGroup.generalQuestions || 0)
                    : (cfg.structureBreakdown?.specializedQuestions || 75) + (cfg.structureBreakdown?.generalQuestions || 25);
                return (
                  <div
                    key={cfg.id}
                    className={`aq-mock-card group min-w-0 bg-white rounded-2xl shadow-sm border flex transition-all ${cardLayoutByPerRow[mockExamsPerRow]} ${
                      isMockClosed
                        ? 'border-gray-200 opacity-85'
                        : 'hover:bg-red-50/50 hover:shadow-md border-red-100 hover:border-red-300'
                    }`}
                  >
                    <div className={`min-w-0 space-y-3 ${mockExamsPerRow === 1 ? 'lg:flex-1' : ''}`}>
                      {periodLabel && (
                        <div className="mb-2">
                          <span className={`inline-block bg-red-100 text-[#b22222] font-bold px-2.5 py-1 rounded-md ${mockExamsPerRow === 4 ? 'text-xs lg:text-[11px] xl:text-xs' : 'text-xs'}`}>
                            {periodLabel}
                          </span>
                        </div>
                      )}
                      <h3 className={`font-black text-gray-900 transition-colors break-words ${titleClassByPerRow[mockExamsPerRow]} ${!isMockClosed ? 'group-hover:text-[#b22222]' : ''}`}>
                        {cfg.title || `Thi thử: ${(cfg.targetAudience || '').replace(/^[+\-]\s*/, '')}`}
                      </h3>
                      <div className={`bg-gray-50 rounded-xl text-gray-700 ${infoBoxClassByPerRow[mockExamsPerRow]}`}>
                        <p className={infoItemWrapClass}>• Số lượng câu hỏi: <b>{totalQ}</b></p>
                        <p className={infoItemWrapClass}>• Thời gian làm bài: <b>{cfg.timeLimitMinutes || 45} phút</b></p>
                        <p className={infoItemWrapClass}>• Điểm đạt: <b>Từ {cfg.passingScore ?? 50}% trở lên</b></p>
                      </div>
                    </div>

                    <div className={actionsWrapClassByPerRow[mockExamsPerRow]}>
                      <button
                        onClick={() => setShowStructureModal(cfg)}
                        className={`flex-1 whitespace-nowrap bg-white hover:bg-gray-100 text-gray-700 font-bold rounded-xl border border-gray-300 transition-colors ${buttonSizeClassByPerRow[mockExamsPerRow]}`}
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
                          } else if (isAccountUnactivated) {
                            onRequireActivation?.();
                          } else {
                            setSelectedMockConfigForTest(cfg);
                            setSelectedSpecializedExamId(specIds[0] || specializedExams[0]?.id || '');
                          }
                        }}
                        className={`flex-1 whitespace-nowrap font-bold rounded-xl transition-all flex items-center justify-center space-x-1.5 ${buttonSizeClassByPerRow[mockExamsPerRow]} ${
                          isMockClosed
                            ? 'bg-gray-200 text-gray-500 cursor-not-allowed'
                            : 'bg-[#b22222] hover:bg-[#991b1b] text-white shadow-md'
                        }`}
                      >
                        {isMockClosed ? (
                          <Lock className="w-3.5 h-3.5 shrink-0" />
                        ) : (
                          <Play className="w-3.5 h-3.5 fill-current shrink-0" />
                        )}
                        <span>{isMockClosed ? 'Đã đóng' : 'Vào thi'}</span>
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        );
      })()}

      {/* Exam Grid ("Ôn tập") */}
      <div className="aq-mock-section relative overflow-hidden bg-gradient-to-br from-red-50 to-emerald-50 rounded-2xl border border-red-200 shadow-sm pb-6 md:pb-8 space-y-5">
        <div className="flex flex-col sm:flex-row sm:items-start sm:justify-between gap-3">
          <div className="aq-mock-badge-wrap relative w-[120px] h-9 pl-2 pr-6 flex items-center justify-center text-white text-base font-black uppercase tracking-wide whitespace-nowrap select-none shrink-0">
            <span
              aria-hidden="true"
              className="aq-mock-badge absolute inset-y-0 -left-6 right-3 bg-[#b22222] rounded-br-2xl -skew-x-[32deg]"
            />
            <span className="relative z-10">ÔN TẬP</span>
          </div>
          {sortedExamPeriods.length > 0 && (
            <div className="flex flex-col items-stretch sm:flex-row sm:items-center gap-1.5 sm:gap-2 px-6 md:px-8 sm:pt-3 w-full sm:w-auto">
              <label htmlFor="home-period-select" className="text-xs font-bold text-gray-500 whitespace-nowrap">
                Chọn:
              </label>
              <select
                id="home-period-select"
                value={selectedPeriodId}
                onChange={(e) => {
                  setHasUserPickedPeriod(true);
                  setSelectedPeriodId(e.target.value);
                }}
                className="w-full sm:w-auto max-w-full bg-white border border-gray-300 text-gray-800 text-xs sm:text-sm rounded-xl px-3.5 py-2 outline-none font-bold focus:ring-2 focus:ring-[#b22222] shadow-xs"
              >
                {sortedExamPeriods.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.title}
                    {p.status === 'closed' ? ' (Đã đóng)' : p.status === 'upcoming' ? ' (Sắp diễn ra)' : ''}
                  </option>
                ))}
              </select>
            </div>
          )}
        </div>

        {isSelectedPeriodClosed && activePeriod && (
          <div className="px-6 md:px-8">
            <div className="bg-gray-100 border border-gray-300 text-gray-700 rounded-xl px-4 py-3 text-xs sm:text-sm font-semibold flex items-center gap-2.5">
              <Lock className="w-4 h-4 text-gray-500 shrink-0" />
              <span>
                <b>{activePeriod.title}</b> hiện đang ở trạng thái <b>Đã đóng</b> nên không thể vào ôn tập.
              </span>
            </div>
          </div>
        )}

        {filteredExams.length === 0 ? (
          <div className="px-6 md:px-8">
            <div className="bg-white rounded-xl p-12 text-center border border-gray-200">
              <FileText className="w-12 h-12 text-gray-300 mx-auto mb-3" />
              <h3 className="text-base font-bold text-gray-700">Không tìm thấy đề thi phù hợp</h3>
              <p className="text-xs text-gray-500 mt-1">Vui lòng thử lại với từ khóa hoặc đợt ôn thi khác.</p>
            </div>
          </div>
        ) : (() => {
          const practiceGridClassByPerRow: Record<MockExamsPerRow, string> = {
            1: 'grid-cols-1 gap-5',
            2: 'grid-cols-1 md:grid-cols-2 gap-6',
            3: 'grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6',
            4: 'grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4 xl:gap-5',
          };

          const practiceCardLayoutByPerRow: Record<MockExamsPerRow, string> = {
            1: 'flex-col lg:flex-row lg:items-stretch lg:justify-between',
            2: 'flex-col justify-between',
            3: 'flex-col justify-between',
            4: 'flex-col justify-between',
          };

          const practiceContentClassByPerRow: Record<MockExamsPerRow, string> = {
            1: 'p-6 pb-3 lg:pb-6 lg:pr-4 flex-1 min-w-0 flex flex-col justify-center gap-2.5',
            2: 'p-6 pb-3 flex-1 min-w-0 flex flex-col gap-3',
            3: 'p-6 pb-3 flex-1 min-w-0 flex flex-col gap-3',
            4: 'p-6 pb-3 lg:p-4 lg:pb-2 xl:p-5 xl:pb-2.5 flex-1 min-w-0 flex flex-col gap-3 lg:gap-2 xl:gap-2.5',
          };

          const practiceTitleClassByPerRow: Record<MockExamsPerRow, string> = {
            1: 'text-base lg:text-lg line-clamp-2',
            2: 'text-base lg:text-[17px] line-clamp-2',
            3: 'text-base line-clamp-2',
            4: 'text-base lg:text-sm xl:text-[15px] leading-snug line-clamp-2',
          };

          const practiceDescClassByPerRow: Record<MockExamsPerRow, string> = {
            1: 'text-xs lg:text-[13px] line-clamp-2 leading-relaxed',
            2: 'text-xs line-clamp-3 leading-relaxed',
            3: 'text-xs line-clamp-3 leading-relaxed',
            4: 'text-xs lg:text-[11px] xl:text-xs line-clamp-3 lg:line-clamp-2 xl:line-clamp-3 leading-relaxed',
          };

          const practiceRibbonSizeByPerRow: Record<MockExamsPerRow, string> = {
            1: 'w-[120px] lg:w-[132px] h-9 lg:h-10 pl-6 pr-2 text-xs lg:text-[13px]',
            2: 'w-[120px] h-9 pl-6 pr-2 text-xs',
            3: 'w-[120px] h-9 pl-6 pr-2 text-xs',
            4: 'w-[120px] lg:w-[98px] xl:w-[112px] h-9 lg:h-8 xl:h-9 pl-6 lg:pl-5 xl:pl-6 pr-2 text-xs lg:text-[11px] xl:text-xs',
          };

          return (
            <div className={`grid ${practiceGridClassByPerRow[practiceExamsPerRow]} px-6 md:px-8`}>
              {filteredExams.map((exam) => {
                const qCount = getQuestionCountForExam(exam);
                const linkedPeriod = activePeriod || examPeriods.find((p) => p.id === exam.periodId);
                const isPeriodClosed = linkedPeriod?.status === 'closed';
                const handleOpenExam = () => {
                  if (isPeriodClosed) return;
                  if (!currentUser) {
                    onOpenAuth();
                  } else if (isAccountUnactivated) {
                    onRequireActivation?.();
                  } else {
                    onStartExam(exam, activePeriod?.id || selectedPeriodId || undefined);
                  }
                };
                return (
                  <div
                    key={exam.id}
                    role="button"
                    tabIndex={isPeriodClosed ? -1 : 0}
                    aria-disabled={isPeriodClosed}
                    onClick={handleOpenExam}
                    onKeyDown={(e) => {
                      if (isPeriodClosed) return;
                      if (e.key === 'Enter' || e.key === ' ') {
                        e.preventDefault();
                        handleOpenExam();
                      }
                    }}
                    className={`aq-subject-card relative min-w-0 rounded-2xl shadow-sm border overflow-hidden transition-all flex ${practiceCardLayoutByPerRow[practiceExamsPerRow]} group focus:outline-none ${
                      isPeriodClosed
                        ? 'bg-gray-50 border-gray-200 opacity-75 cursor-not-allowed'
                        : 'bg-white hover:bg-red-50/50 active:scale-[0.99] hover:shadow-md border-red-100 hover:border-red-300 cursor-pointer focus:ring-2 focus:ring-[#b22222]'
                    }`}
                  >
                    <div className={practiceContentClassByPerRow[practiceExamsPerRow]}>
                      {linkedPeriod && (
                        <div className="flex justify-between items-start gap-2 flex-wrap">
                          <span className={`aq-subject-badge bg-red-50 text-[#b22222] font-bold px-2.5 py-1 rounded-md border border-red-200 ${practiceExamsPerRow === 4 ? 'text-xs lg:text-[11px] xl:text-xs' : 'text-xs'}`}>
                            {linkedPeriod.title}
                          </span>
                          {isPeriodClosed && (
                            <span className="inline-flex items-center gap-1 bg-gray-200 text-gray-700 font-bold text-[11px] px-2 py-0.5 rounded-full">
                              <Lock className="w-3 h-3" />
                              <span>Đã đóng</span>
                            </span>
                          )}
                        </div>
                      )}

                      <h3 className={`aq-subject-title font-black text-gray-900 transition-colors break-words ${practiceTitleClassByPerRow[practiceExamsPerRow]} ${!isPeriodClosed ? 'group-hover:text-[#b22222]' : ''}`}>
                        {exam.title}
                      </h3>

                      {exam.description && exam.description.trim() !== '' && (
                        <p className={`text-gray-600 break-words ${practiceDescClassByPerRow[practiceExamsPerRow]}`}>
                          {exam.description}
                        </p>
                      )}
                    </div>

                    <div className={`flex justify-end shrink-0 ${practiceExamsPerRow === 1 ? 'mt-auto pt-1 lg:mt-0 lg:pt-0 lg:self-end' : 'mt-auto pt-1'}`}>
                      <div className={`aq-subject-ribbon relative flex items-center justify-center text-white font-bold tabular-nums whitespace-nowrap select-none ${practiceRibbonSizeByPerRow[practiceExamsPerRow]}`}>
                        <span
                          aria-hidden="true"
                          className={`aq-subject-ribbon-bg absolute inset-y-0 -right-6 left-3 rounded-tl-2xl -skew-x-[32deg] transition-all ${
                            isPeriodClosed ? 'bg-gray-500' : 'bg-[#b22222] group-hover:brightness-90'
                          }`}
                        />
                        <span className="relative z-10">{qCount} câu</span>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          );
        })()}
      </div>

      {/* Select Specialized Exam Modal for Mock Test */}
      {selectedMockConfigForTest && (() => {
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
