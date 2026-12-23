import React, { useState } from 'react';
import { TestAttempt, User, Exam, ExamPeriod, MockExamConfig } from '../types';
import { History, Trash2, Award, Clock, Layers, TrendingUp, TrendingDown, Zap, Hourglass } from 'lucide-react';
import { HeroBanner } from './HeroBanner';
import { Pagination } from './Pagination';

const HISTORY_PAGE_SIZE = 5;

interface HistoryViewProps {
  attempts: TestAttempt[];
  currentUser: User;
  onBackToHome: () => void;
  exams: Exam[];
  examPeriods: ExamPeriod[];
  mockExamConfigs?: MockExamConfig[];
  onDeleteAttempt: (id: string) => void;
}

interface ResolvedAttemptDetails {
  isMock: boolean;
  periodTitle: string;
  subjectTitle: string;
  audienceLabel: string;
}

interface EnrichedAttempt {
  att: TestAttempt;
  details: ResolvedAttemptDetails;
}

const formatDuration = (seconds: number) => {
  const safe = Math.max(0, Math.floor(seconds || 0));
  const m = Math.floor(safe / 60);
  const s = safe % 60;
  return `${m} phút ${s} giây`;
};

const formatDateTime = (iso?: string) => {
  if (!iso) return '---';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return '---';
  return d.toLocaleString('vi-VN');
};

const computeSummaryStats = (items: EnrichedAttempt[]) => {
  const totalCount = items.length;
  if (totalCount === 0) {
    return {
      totalCount: 0,
      highest: null as EnrichedAttempt | null,
      lowest: null as EnrichedAttempt | null,
      fastest: null as EnrichedAttempt | null,
      longest: null as EnrichedAttempt | null,
      mostSubjectName: '',
      mostSubjectCount: 0,
    };
  }

  let highest = items[0];
  let lowest = items[0];
  let fastest = items[0];
  let longest = items[0];
  const subjectCounts = new Map<string, number>();

  items.forEach((item) => {
    if (item.att.score > highest.att.score) highest = item;
    if (item.att.score < lowest.att.score) lowest = item;
    if (item.att.timeSpentSeconds < fastest.att.timeSpentSeconds) fastest = item;
    if (item.att.timeSpentSeconds > longest.att.timeSpentSeconds) longest = item;

    const subjectKey = (item.details.subjectTitle || item.att.examTitle || 'Không xác định').trim();
    subjectCounts.set(subjectKey, (subjectCounts.get(subjectKey) || 0) + 1);
  });

  let mostSubjectCount = 0;
  let topSubjects: string[] = [];
  subjectCounts.forEach((count, name) => {
    if (count > mostSubjectCount) {
      mostSubjectCount = count;
      topSubjects = [name];
    } else if (count === mostSubjectCount) {
      topSubjects.push(name);
    }
  });

  return {
    totalCount,
    highest,
    lowest,
    fastest,
    longest,
    mostSubjectName: topSubjects.join(', '),
    mostSubjectCount,
  };
};

export const HistoryView: React.FC<HistoryViewProps> = ({
  attempts,
  currentUser,
  onBackToHome,
  exams,
  examPeriods,
  mockExamConfigs = [],
  onDeleteAttempt,
}) => {
  void onBackToHome;
  const [mockPage, setMockPage] = useState(1);
  const [practicePage, setPracticePage] = useState(1);
  const userAttempts = attempts.filter((att) => att.userId === currentUser.id);

  const resolveAttemptDetails = (att: TestAttempt): ResolvedAttemptDetails => {
    const exam = exams.find((e) => e.id === att.examId);
    const isMockById = att.examId.startsWith('mock_');

    const savedPeriodTitle =
      att.periodTitle ||
      (att.examPeriodId ? examPeriods.find((p) => p.id === att.examPeriodId)?.title : '') ||
      '';

    if (!isMockById && exam) {
      const period = examPeriods.find((p) => p.id === (att.examPeriodId || exam.periodId));
      return {
        isMock: false,
        periodTitle: savedPeriodTitle || period?.title || '',
        subjectTitle: exam.title || att.examTitle,
        audienceLabel: '',
      };
    }

    const titleMatch = (att.examTitle || '').match(/^(.+?)\s*\(([^()]+)\)\s*$/);
    const parsedAudience = titleMatch ? titleMatch[1].trim() : '';
    const parsedSubject = titleMatch ? titleMatch[2].trim() : att.examTitle;

    const matchedSubjectExam = exams.find(
      (e) => e.title.trim().toLowerCase() === parsedSubject.toLowerCase()
    );

    const matchedMockConfig =
      mockExamConfigs.find((cfg) => att.examId.startsWith(`mock_${cfg.id}_`)) ||
      mockExamConfigs.find((cfg) => {
        const cleanTarget = (cfg.targetAudience || '').replace(/^[+\-]\s*/, '').trim().toLowerCase();
        const cfgTitle = (cfg.title || '').trim().toLowerCase();
        const audLower = parsedAudience.toLowerCase();
        return (
          (cfgTitle && audLower === cfgTitle) ||
          (cleanTarget && audLower === cleanTarget) ||
          (matchedSubjectExam &&
            ((cfg.examIds || []).includes(matchedSubjectExam.id) ||
              (cfg.specializedGroups || []).some((g) => (g.examIds || []).includes(matchedSubjectExam.id))))
        );
      });

    if (!isMockById && !matchedMockConfig) {
      return {
        isMock: false,
        periodTitle: '',
        subjectTitle: att.examTitle,
        audienceLabel: '',
      };
    }

    const periodTitle =
      savedPeriodTitle ||
      (matchedMockConfig?.periodTitle !== undefined
        ? matchedMockConfig.periodTitle || examPeriods.find((p) => p.id === matchedMockConfig.periodId)?.title || ''
        : (
            examPeriods.find((p) => p.id === matchedMockConfig?.periodId) ||
            examPeriods.find((p) => p.type === 'periodic' && !p.title.toLowerCase().includes('ôn tập')) ||
            examPeriods.find((p) => p.id === matchedSubjectExam?.periodId)
          )?.title || '');

    const audienceLabel =
      matchedMockConfig?.title ||
      (matchedMockConfig?.targetAudience || '').replace(/^[+\-]\s*/, '') ||
      parsedAudience;

    return {
      isMock: true,
      periodTitle,
      subjectTitle: parsedSubject,
      audienceLabel,
    };
  };

  const enrichedAttempts: EnrichedAttempt[] = userAttempts.map((att) => ({
    att,
    details: resolveAttemptDetails(att),
  }));

  const mockAttempts = enrichedAttempts.filter((item) => item.details.isMock);
  const practiceAttempts = enrichedAttempts.filter((item) => !item.details.isMock);

  const mockStats = computeSummaryStats(mockAttempts);
  const practiceStats = computeSummaryStats(practiceAttempts);

  const renderAttemptCard = ({ att, details }: EnrichedAttempt) => (
    <div
      key={att.id}
      className="bg-gray-50 border border-gray-200 rounded-xl p-5 flex flex-col md:flex-row justify-between items-start md:items-center gap-4 hover:border-red-200 transition-colors"
    >
      <div className="space-y-1.5">
        <div>
          <span
            className={`inline-block px-2.5 py-0.5 rounded-full text-xs font-bold ${
              att.passed ? 'bg-emerald-100 text-[#006837]' : 'bg-red-100 text-[#b22222]'
            }`}
          >
            {att.passed ? 'ĐẠT' : 'CHƯA ĐẠT'}
          </span>
        </div>

        {details.periodTitle && (
          <div className="text-xs font-bold text-[#b22222] uppercase tracking-wider">
            {details.periodTitle}
          </div>
        )}

        {details.isMock ? (
          <>
            {details.audienceLabel && (
              <div className="text-xs font-bold text-gray-900">Đối tượng: {details.audienceLabel}</div>
            )}
            <h3 className="text-xs font-bold text-gray-900">Nghiệp vụ: {details.subjectTitle}</h3>
          </>
        ) : (
          <h3 className="text-xs font-bold text-gray-900">Nghiệp vụ: {details.subjectTitle}</h3>
        )}

        <p className="text-xs text-gray-500 flex flex-col sm:flex-row sm:flex-wrap sm:items-center sm:gap-x-1">
          <span>Bắt đầu: {formatDateTime(att.startedAt)}</span>
          <span className="hidden sm:inline">•</span>
          <span>Kết thúc: {formatDateTime(att.submittedAt)}</span>
        </p>

        <p className="text-xs text-gray-600">
          Thời gian: {formatDuration(att.timeSpentSeconds)}
        </p>

        <p className="text-xs text-gray-600">
          Số câu đúng: <b className="text-[#006837]">{att.correctCount}</b> / {att.totalQuestions}
        </p>
      </div>

      <div className="flex items-center space-x-4 shrink-0 self-end md:self-center">
        <div className="text-center md:text-right">
          <div className="text-xs text-gray-500 font-bold uppercase">Điểm số</div>
          <div className="text-3xl font-black text-[#b22222]">
            {att.score}
            <span className="text-sm font-bold text-gray-400">/100</span>
          </div>
        </div>
        <button
          type="button"
          onClick={() => onDeleteAttempt(att.id)}
          className="text-gray-400 hover:text-red-600 p-2 rounded-lg hover:bg-red-50 transition-colors"
          title="Xóa dữ liệu thi"
        >
          <Trash2 className="w-5 h-5" />
        </button>
      </div>
    </div>
  );

  const renderSection = ({
    mode,
    sectionTitle,
    totalLabel,
    fastestLabel,
    longestLabel,
    mostSubjectLabel,
    listTitle,
    emptyText,
    items,
    stats,
    currentPage,
    onPageChange,
  }: {
    mode: 'mock' | 'practice';
    sectionTitle: string;
    totalLabel: string;
    fastestLabel: string;
    longestLabel: string;
    mostSubjectLabel: string;
    listTitle: string;
    emptyText: string;
    items: EnrichedAttempt[];
    stats: ReturnType<typeof computeSummaryStats>;
    currentPage: number;
    onPageChange: (page: number) => void;
  }) => {
    const isMockSection = mode === 'mock';
    const accentText = isMockSection ? 'text-[#b22222]' : 'text-[#006837]';
    const accentBorder = isMockSection ? 'border-red-200' : 'border-emerald-200';
    const badgeBgClass = isMockSection ? 'aq-mock-badge bg-[#b22222]' : 'bg-[#006837]';
    const badgeWrapClass = isMockSection ? 'aq-mock-badge-wrap' : '';
    const totalPages = Math.max(1, Math.ceil(items.length / HISTORY_PAGE_SIZE));
    const safePage = Math.min(Math.max(1, currentPage), totalPages);
    const paginatedItems = items.slice(
      (safePage - 1) * HISTORY_PAGE_SIZE,
      safePage * HISTORY_PAGE_SIZE
    );

    return (
      <div className={`relative overflow-hidden bg-white rounded-2xl shadow-sm border ${accentBorder} pb-6 md:pb-8 space-y-6`}>
        <div className="flex items-start justify-between gap-3 flex-wrap">
          <div
            className={`${badgeWrapClass} relative min-w-[128px] h-9 pl-4 pr-8 flex items-center justify-center text-white text-base font-black uppercase tracking-wide whitespace-nowrap select-none`}
          >
            <span
              aria-hidden="true"
              className={`${badgeBgClass} absolute inset-y-0 -left-6 right-3 rounded-br-2xl -skew-x-[32deg]`}
            />
            <span className="relative z-10">{sectionTitle}</span>
          </div>
          <div className="text-sm font-bold text-gray-800 px-6 md:px-8 pt-2.5 sm:pt-2 ml-auto">
            {totalLabel}: <span className={`text-lg font-black ${accentText}`}>{stats.totalCount}</span>
          </div>
        </div>

        <div className="px-6 md:px-8 space-y-6">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5 text-xs">
          {/* Tổng số lần & Nghiệp vụ nhiều nhất */}
          <div className="bg-gray-50 border border-gray-200 rounded-xl p-4 space-y-1">
            <div className="flex items-center gap-1.5 font-bold text-gray-600">
              <Layers className={`w-4 h-4 ${accentText}`} />
              <span>{totalLabel}</span>
            </div>
            <div className={`text-xl font-black ${accentText}`}>{stats.totalCount} lần</div>
          </div>

          <div className="bg-gray-50 border border-gray-200 rounded-xl p-4 space-y-1">
            <div className="flex items-center gap-1.5 font-bold text-gray-600">
              <Award className={`w-4 h-4 ${accentText}`} />
              <span>{mostSubjectLabel}</span>
            </div>
            {stats.totalCount > 0 ? (
              <div className="text-sm font-bold text-gray-900">
                {stats.mostSubjectName}{' '}
                <span className={`font-black ${accentText}`}>({stats.mostSubjectCount} lần)</span>
              </div>
            ) : (
              <div className="text-gray-400">Chưa có dữ liệu</div>
            )}
          </div>

          {/* Điểm cao nhất */}
          <div className="bg-emerald-50/50 border border-emerald-200 rounded-xl p-4 space-y-1.5">
            <div className="flex items-center gap-1.5 font-bold text-[#006837]">
              <TrendingUp className="w-4 h-4" />
              <span>Điểm cao nhất</span>
            </div>
            {stats.highest ? (
              <div className="space-y-1 text-gray-700">
                <div className="flex flex-col sm:flex-row sm:flex-wrap sm:items-baseline sm:gap-x-1">
                  <span className="text-base font-black text-[#006837]">{stats.highest.att.score} điểm</span>
                  <span className="hidden sm:inline">•</span>
                  <span>
                    Nghiệp vụ: <b className="text-gray-900">{stats.highest.details.subjectTitle}</b>
                  </span>
                </div>
                <div>
                  Thời gian thi: <b>{formatDuration(stats.highest.att.timeSpentSeconds)}</b>
                </div>
                <div className="text-gray-500 flex flex-col sm:flex-row sm:flex-wrap sm:items-center sm:gap-x-1">
                  <span>Bắt đầu: {formatDateTime(stats.highest.att.startedAt)}</span>
                  <span className="hidden sm:inline">•</span>
                  <span>Kết thúc: {formatDateTime(stats.highest.att.submittedAt)}</span>
                </div>
              </div>
            ) : (
              <div className="text-gray-400">Chưa có dữ liệu</div>
            )}
          </div>

          {/* Điểm thấp nhất */}
          <div className="bg-red-50/50 border border-red-200 rounded-xl p-4 space-y-1.5">
            <div className="flex items-center gap-1.5 font-bold text-[#b22222]">
              <TrendingDown className="w-4 h-4" />
              <span>Điểm thấp nhất</span>
            </div>
            {stats.lowest ? (
              <div className="space-y-1 text-gray-700">
                <div className="flex flex-col sm:flex-row sm:flex-wrap sm:items-baseline sm:gap-x-1">
                  <span className="text-base font-black text-[#b22222]">{stats.lowest.att.score} điểm</span>
                  <span className="hidden sm:inline">•</span>
                  <span>
                    Nghiệp vụ: <b className="text-gray-900">{stats.lowest.details.subjectTitle}</b>
                  </span>
                </div>
                <div>
                  Thời gian thi: <b>{formatDuration(stats.lowest.att.timeSpentSeconds)}</b>
                </div>
                <div className="text-gray-500 flex flex-col sm:flex-row sm:flex-wrap sm:items-center sm:gap-x-1">
                  <span>Bắt đầu: {formatDateTime(stats.lowest.att.startedAt)}</span>
                  <span className="hidden sm:inline">•</span>
                  <span>Kết thúc: {formatDateTime(stats.lowest.att.submittedAt)}</span>
                </div>
              </div>
            ) : (
              <div className="text-gray-400">Chưa có dữ liệu</div>
            )}
          </div>

          {/* Nhanh nhất */}
          <div className="bg-gray-50 border border-gray-200 rounded-xl p-4 space-y-1.5">
            <div className="flex items-center gap-1.5 font-bold text-gray-700">
              <Zap className="w-4 h-4 text-amber-600" />
              <span>{fastestLabel}</span>
            </div>
            {stats.fastest ? (
              <div className="space-y-1 text-gray-700">
                <div className="flex flex-col sm:flex-row sm:flex-wrap sm:items-center sm:gap-x-1">
                  <span>
                    Thời gian thi: <b className="text-gray-900">{formatDuration(stats.fastest.att.timeSpentSeconds)}</b>
                  </span>
                  <span className="hidden sm:inline">•</span>
                  <span>
                    Nghiệp vụ: <b>{stats.fastest.details.subjectTitle}</b>
                  </span>
                </div>
                <div className="text-gray-500 flex flex-col sm:flex-row sm:flex-wrap sm:items-center sm:gap-x-1">
                  <span>Bắt đầu: {formatDateTime(stats.fastest.att.startedAt)}</span>
                  <span className="hidden sm:inline">•</span>
                  <span>Kết thúc: {formatDateTime(stats.fastest.att.submittedAt)}</span>
                </div>
              </div>
            ) : (
              <div className="text-gray-400">Chưa có dữ liệu</div>
            )}
          </div>

          {/* Lâu nhất */}
          <div className="bg-gray-50 border border-gray-200 rounded-xl p-4 space-y-1.5">
            <div className="flex items-center gap-1.5 font-bold text-gray-700">
              <Hourglass className="w-4 h-4 text-gray-600" />
              <span>{longestLabel}</span>
            </div>
            {stats.longest ? (
              <div className="space-y-1 text-gray-700">
                <div className="flex flex-col sm:flex-row sm:flex-wrap sm:items-center sm:gap-x-1">
                  <span>
                    Thời gian thi: <b className="text-gray-900">{formatDuration(stats.longest.att.timeSpentSeconds)}</b>
                  </span>
                  <span className="hidden sm:inline">•</span>
                  <span>
                    Nghiệp vụ: <b>{stats.longest.details.subjectTitle}</b>
                  </span>
                </div>
                <div className="text-gray-500 flex flex-col sm:flex-row sm:flex-wrap sm:items-center sm:gap-x-1">
                  <span>Bắt đầu: {formatDateTime(stats.longest.att.startedAt)}</span>
                  <span className="hidden sm:inline">•</span>
                  <span>Kết thúc: {formatDateTime(stats.longest.att.submittedAt)}</span>
                </div>
              </div>
            ) : (
              <div className="text-gray-400">Chưa có dữ liệu</div>
            )}
          </div>
        </div>

        <div className="space-y-3 pt-2">
          <h3 className="text-sm font-black text-gray-900 flex items-center gap-1.5">
            <Clock className={`w-4 h-4 ${accentText}`} />
            <span>
              {listTitle} ({items.length})
            </span>
          </h3>

          {items.length === 0 ? (
            <div className="text-center py-8 bg-gray-50 rounded-xl border border-dashed border-gray-300 text-xs text-gray-500">
              {emptyText}
            </div>
          ) : (
            <>
              <div className="space-y-3">{paginatedItems.map(renderAttemptCard)}</div>
              <Pagination
                currentPage={safePage}
                totalItems={items.length}
                pageSize={HISTORY_PAGE_SIZE}
                onPageChange={onPageChange}
                accent={isMockSection ? 'red' : 'green'}
              />
            </>
          )}
        </div>
        </div>
      </div>
    );
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-8 animate-fadeIn">
      <HeroBanner title="Thống kê" />

      {userAttempts.length === 0 ? (
        <div className="bg-white rounded-2xl shadow-sm border border-red-100 p-12 text-center">
          <History className="w-12 h-12 text-gray-300 mx-auto mb-3" />
          <p className="text-base font-bold text-gray-700">Bạn chưa có lượt thi nào.</p>
          <p className="text-xs text-gray-500 mt-1">Hãy chọn đề thi từ trang chủ hoặc mục Kỳ thi để bắt đầu.</p>
        </div>
      ) : (
        <div className="space-y-8">
          {renderSection({
            mode: 'mock',
            sectionTitle: 'Thi thử',
            totalLabel: 'Tổng số lần thi thử',
            fastestLabel: 'Lần thi nhanh nhất',
            longestLabel: 'Lần thi lâu nhất',
            mostSubjectLabel: 'Nghiệp vụ đã thi nhiều nhất',
            listTitle: 'Chi tiết danh sách lượt thi thử',
            emptyText: 'Bạn chưa có lượt thi thử nào.',
            items: mockAttempts,
            stats: mockStats,
            currentPage: mockPage,
            onPageChange: setMockPage,
          })}

          {renderSection({
            mode: 'practice',
            sectionTitle: 'Ôn tập',
            totalLabel: 'Tổng số lần ôn tập',
            fastestLabel: 'Lần ôn tập nhanh nhất',
            longestLabel: 'Lần ôn tập lâu nhất',
            mostSubjectLabel: 'Nghiệp vụ đã ôn tập nhiều nhất',
            listTitle: 'Chi tiết danh sách lượt ôn tập',
            emptyText: 'Bạn chưa có lượt ôn tập nào.',
            items: practiceAttempts,
            stats: practiceStats,
            currentPage: practicePage,
            onPageChange: setPracticePage,
          })}
        </div>
      )}
    </div>
  );
};
