import { Exam, Question } from '../types';

export const normalizeGeneralTopicLabel = (text: string): string => {
  return (text || '')
    .toLowerCase()
    .replace(/^kiến\s+thức\s+chung\s*[-–—:/]*\s*/i, '')
    .replace(/\s+/g, ' ')
    .trim();
};

export const findMatchingExamByTopic = (topic: string, candidateExams: Exam[]): Exam | undefined => {
  const topicNorm = normalizeGeneralTopicLabel(topic);
  if (!topicNorm) return undefined;

  const exactMatch = candidateExams.find(
    (ex) => normalizeGeneralTopicLabel(ex.title) === topicNorm
  );
  if (exactMatch) return exactMatch;

  const partialMatches = candidateExams
    .map((ex) => ({
      exam: ex,
      norm: normalizeGeneralTopicLabel(ex.title),
    }))
    .filter(({ norm }) => norm && (norm.includes(topicNorm) || topicNorm.includes(norm)))
    .sort((a, b) => Math.abs(a.norm.length - topicNorm.length) - Math.abs(b.norm.length - topicNorm.length));

  return partialMatches[0]?.exam;
};

export interface TopicLinkCheckResult {
  topic: string;
  requestedCount: number;
  matchedGeneralExam?: Exam;
  matchedNonGeneralExam?: Exam;
  availableQuestions: number;
  status: 'ok' | 'insufficient' | 'not_general' | 'missing';
}

export const checkGeneralTopicLink = (
  topic: string,
  requestedCount: number,
  exams: Exam[],
  questions: Question[]
): TopicLinkCheckResult => {
  const generalExams = exams.filter((e) => Boolean(e.isGeneral));
  const matchedGeneralExam = findMatchingExamByTopic(topic, generalExams);

  if (matchedGeneralExam) {
    const availableQuestions = questions.filter((q) => q.examId === matchedGeneralExam.id).length;
    const status = availableQuestions >= requestedCount && availableQuestions > 0 ? 'ok' : 'insufficient';
    return {
      topic,
      requestedCount,
      matchedGeneralExam,
      availableQuestions,
      status,
    };
  }

  const nonGeneralExams = exams.filter((e) => !e.isGeneral);
  const matchedNonGeneralExam = findMatchingExamByTopic(topic, nonGeneralExams);

  if (matchedNonGeneralExam) {
    const availableQuestions = questions.filter((q) => q.examId === matchedNonGeneralExam.id).length;
    return {
      topic,
      requestedCount,
      matchedNonGeneralExam,
      availableQuestions,
      status: 'not_general',
    };
  }

  return {
    topic,
    requestedCount,
    availableQuestions: 0,
    status: 'missing',
  };
};
