import { Exam, ExamPeriod, Question } from '../types';

const extractTimestampFromId = (id?: string): number => {
  if (!id) return 0;
  // Matches period_1766148000000, q_import_1766148000000_0, q_1766148000000_0_1_abcd
  const match = id.match(/^(?:period|q_import|q)_(\d{10,15})(?:_|$)/);
  if (!match) return 0;
  const num = Number(match[1]);
  return Number.isFinite(num) ? num : 0;
};

/**
 * Computes the most recent activity timestamp (ms) for an ExamPeriod without requiring schema changes.
 * Uses:
 *  - period ID creation timestamp (period_<ms>)
 *  - latest question imported or copied into the period (q_import_<ms>_* / q_<ms>_*)
 */
export const getPeriodRecencyTimestamp = (
  period: ExamPeriod,
  questions: Question[] = []
): number => {
  let latest = extractTimestampFromId(period.id);

  if (period.startDate) {
    const parsed = Date.parse(period.startDate);
    if (Number.isFinite(parsed) && parsed > latest && latest === 0) {
      latest = parsed;
    }
  }

  for (let i = 0; i < questions.length; i++) {
    const q = questions[i];
    if (q.examPeriodId === period.id) {
      const qTs = extractTimestampFromId(q.id);
      if (qTs > latest) {
        latest = qTs;
      }
    }
  }

  return latest;
};

/**
 * Sorts exam periods with the most recently added or updated period first.
 */
export const sortExamPeriodsByLatest = (
  examPeriods: ExamPeriod[],
  questions: Question[] = []
): ExamPeriod[] => {
  if (!examPeriods || examPeriods.length <= 1) return [...(examPeriods || [])];

  const recencyMap = new Map<string, number>();
  for (const p of examPeriods) {
    recencyMap.set(p.id, getPeriodRecencyTimestamp(p, questions));
  }

  return [...examPeriods].sort((a, b) => {
    const aHasOrder = typeof a.order === 'number' && Number.isFinite(a.order);
    const bHasOrder = typeof b.order === 'number' && Number.isFinite(b.order);
    if (aHasOrder && bHasOrder && a.order !== b.order) {
      return a.order! - b.order!;
    }
    if (aHasOrder !== bHasOrder) {
      return aHasOrder ? -1 : 1;
    }

    const tsDiff = (recencyMap.get(b.id) || 0) - (recencyMap.get(a.id) || 0);
    if (tsDiff !== 0) return tsDiff;

    const yearDiff = (b.year || 0) - (a.year || 0);
    if (yearDiff !== 0) return yearDiff;

    const numDiff = (b.periodNumber || 0) - (a.periodNumber || 0);
    if (numDiff !== 0) return numDiff;

    return (b.title || '').localeCompare(a.title || '', 'vi', { numeric: true });
  });
};

/**
 * Picks the best default active exam period for the user-facing review catalog.
 * Prioritizes the most recently added or updated period within the same status.
 */
export const getDefaultActivePeriodId = (
  examPeriods: ExamPeriod[],
  questions: Question[] = []
): string => {
  if (!examPeriods || examPeriods.length === 0) return '';

  const sortedAll = sortExamPeriodsByLatest(examPeriods, questions);

  const active = sortedAll.filter((p) => p.status === 'active');
  if (active.length > 0) return active[0].id;

  const upcoming = sortedAll.filter((p) => p.status === 'upcoming');
  if (upcoming.length > 0) return upcoming[0].id;

  return sortedAll[0]?.id || '';
};

/**
 * Determines whether a subject (Exam) is visible in a given ExamPeriod.
 * Backward compatible: legacy exams only have `periodId` and `applyToAllPeriods === undefined`,
 * so they remain visible across all periods unless explicitly restricted via `applyToAllPeriods: false` + `periodIds`.
 */
export const isExamVisibleInPeriod = (
  exam: Pick<Exam, 'applyToAllPeriods' | 'periodIds' | 'hiddenPeriodIds'>,
  periodId?: string
): boolean => {
  if (!periodId) return true;
  if (exam.applyToAllPeriods === false) {
    return Array.isArray(exam.periodIds) && exam.periodIds.includes(periodId);
  }
  if (Array.isArray(exam.hiddenPeriodIds) && exam.hiddenPeriodIds.includes(periodId)) {
    return false;
  }
  return true;
};

/**
 * Resolves the legacy owner period ID for questions created before `examPeriodId` was explicitly stamped.
 */
export const resolveLegacyOwnerPeriodId = (
  exam: Pick<Exam, 'id' | 'periodId'> | undefined,
  examPeriods: ExamPeriod[] = []
): string | undefined => {
  if (!exam) return undefined;
  return (
    exam.periodId ||
    examPeriods.find((p) => p.examId === exam.id)?.id ||
    examPeriods[0]?.id
  );
};

/**
 * Filters questions strictly for a (exam, periodId) pair while remaining safe with legacy questions.
 */
export const getQuestionsForPeriodExam = (
  questions: Question[],
  exam: Pick<Exam, 'id' | 'periodId'> | undefined,
  periodId: string | undefined,
  examPeriods: ExamPeriod[] = []
): Question[] => {
  if (!exam) return [];
  if (!periodId) {
    return questions.filter((q) => q.examId === exam.id);
  }

  const legacyOwnerPeriodId = resolveLegacyOwnerPeriodId(exam, examPeriods);

  return questions.filter((q) => {
    if (q.examId !== exam.id) return false;
    if (q.examPeriodId) {
      return q.examPeriodId === periodId;
    }
    return legacyOwnerPeriodId === periodId;
  });
};

/**
 * Resolves the question pool for a subject inside a Mock Exam config.
 * Uses explicit `sourcePeriodId` when set; otherwise picks the active/latest period with available questions.
 */
export const getQuestionsForMockPool = (
  questions: Question[],
  exam: Exam | undefined,
  sourcePeriodId: string | undefined,
  examPeriods: ExamPeriod[] = []
): Question[] => {
  if (!exam) return [];
  if (sourcePeriodId) {
    return getQuestionsForPeriodExam(questions, exam, sourcePeriodId, examPeriods);
  }

  const prioritizedPeriods = [...examPeriods].sort((a, b) => {
    if (a.status === 'active' && b.status !== 'active') return -1;
    if (b.status === 'active' && a.status !== 'active') return 1;
    return (b.year || 0) - (a.year || 0);
  });

  for (const period of prioritizedPeriods) {
    const periodQuestions = getQuestionsForPeriodExam(questions, exam, period.id, examPeriods);
    if (periodQuestions.length > 0) {
      return periodQuestions;
    }
  }

  return questions.filter((q) => q.examId === exam.id);
};
