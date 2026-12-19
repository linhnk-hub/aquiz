import { Exam, ExamPeriod, Question } from '../types';

/**
 * Picks the best default active exam period for the user-facing review catalog.
 */
export const getDefaultActivePeriodId = (examPeriods: ExamPeriod[]): string => {
  if (!examPeriods || examPeriods.length === 0) return '';

  const active = examPeriods
    .filter((p) => p.status === 'active')
    .sort((a, b) => (b.year || 0) - (a.year || 0));
  if (active.length > 0) return active[0].id;

  const upcoming = examPeriods
    .filter((p) => p.status === 'upcoming')
    .sort((a, b) => (b.year || 0) - (a.year || 0));
  if (upcoming.length > 0) return upcoming[0].id;

  const sortedAll = [...examPeriods].sort((a, b) => (b.year || 0) - (a.year || 0));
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
