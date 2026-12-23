import React, { useState, useEffect, useRef } from 'react';
import { User, Exam, Question, TestAttempt, Feedback, ExamPeriod, MockExamConfig, MockExamsPerRow, GeneralKnowledgeGroup, ExamDraft, AqSkin } from './types';
import { AlertTriangle, PlayCircle, X, MessageSquare } from 'lucide-react';
import {
  INITIAL_EXAMS,
  INITIAL_QUESTIONS,
  TARGET_AUDIENCE_SINGLE,
  TARGET_AUDIENCE_GROUP_ITEMS,
  DEFAULT_GENERAL_GROUPS,
} from './data/initialData';
import { Navbar } from './components/Navbar';
import { AuthModal, LoginMetaOptions } from './components/AuthModal';
import { ActivationModal } from './components/ActivationModal';
import { ProfileModal } from './components/ProfileModal';
import { FeedbackModal } from './components/FeedbackModal';
import { Home } from './components/Home';
import { ExamPeriodsView } from './components/ExamPeriodsView';
import { ExamRoom } from './components/ExamRoom';
import { ExamConfigModal } from './components/ExamConfigModal';
import { ExamResult } from './components/ExamResult';
import { AdminPanel } from './components/AdminPanel';
import { HistoryView } from './components/HistoryView';
import { DialogProvider, useDialog } from './components/DialogModal';
import { findMatchingExamByTopic } from './utils/generalTopicMatcher';
import { getDefaultActivePeriodId, getQuestionsForMockPool, sortExamPeriodsByLatest } from './utils/examPeriodHelper';
import {
  DEFAULT_SKIN,
  DEFAULT_SKIN_ID,
  applySkinToDocument,
  getOrderedSkins,
  hasCustomSkinOverrides,
  normalizeSkinsList,
} from './utils/skinHelper';
import { SkinDemoStudio } from './components/SkinDemoStudio';
import { apiUrl } from './utils/api';
import { db, auth } from './firebase/firebase';
import {
  signOut,
  EmailAuthProvider,
  reauthenticateWithCredential,
  updatePassword,
} from 'firebase/auth';
import {
  OperationType,
  buildFirestoreErrorInfo,
  handleFirestoreError,
  isOfflineError,
  isPermissionDeniedError,
  testFirestoreConnection,
} from './firebase/errorHandler';
import {
  collection,
  doc,
  getDoc,
  getDocFromServer,
  getDocs,
  setDoc,
  updateDoc,
  deleteDoc,
  deleteField,
  onSnapshot,
  writeBatch,
  increment,
} from 'firebase/firestore';
import {
  safeGetStorageItem,
  safeSetStorageItem,
  safeRemoveStorageItem,
  safeGetStorageJson,
  safeSetStorageJson,
} from './utils/storage';

const normalizeExam = (raw: Partial<Exam> & Record<string, any>): Exam => {
  const timeLimit = Number.isFinite(Number(raw.timeLimitMinutes)) ? Math.max(0, Number(raw.timeLimitMinutes)) : 0;
  const passing = Number.isFinite(Number(raw.passingScore)) ? Number(raw.passingScore) : 50;
  const totalQ = Number.isFinite(Number(raw.totalQuestions)) ? Number(raw.totalQuestions) : 0;
  return {
    ...raw,
    id: String(raw.id || ''),
    title: String(raw.title || ''),
    code: String(raw.code || ''),
    description: String(raw.description || ''),
    category: String(raw.category || ''),
    targetAudience: String(raw.targetAudience || ''),
    timeLimitMinutes: timeLimit,
    passingScore: passing,
    totalQuestions: totalQ,
    createdAt: String(raw.createdAt || ''),
    applyToAllPeriods: typeof raw.applyToAllPeriods === 'boolean' ? raw.applyToAllPeriods : undefined,
    periodIds: Array.isArray(raw.periodIds) ? raw.periodIds.map((id) => String(id)) : undefined,
    hiddenPeriodIds: Array.isArray(raw.hiddenPeriodIds) ? raw.hiddenPeriodIds.map((id) => String(id)) : undefined,
    structure: raw.structure && typeof raw.structure === 'object'
      ? {
          ...raw.structure,
          targetAudience: String(raw.structure.targetAudience || raw.targetAudience || ''),
          format: String(raw.structure.format || ''),
          totalQuestions: Number.isFinite(Number(raw.structure.totalQuestions)) ? Number(raw.structure.totalQuestions) : totalQ,
          timeLimitMinutes: Number.isFinite(Number(raw.structure.timeLimitMinutes)) ? Number(raw.structure.timeLimitMinutes) : timeLimit,
          passingScore: Number.isFinite(Number(raw.structure.passingScore)) ? Number(raw.structure.passingScore) : passing,
        }
      : {
          targetAudience: String(raw.targetAudience || ''),
          format: '',
          totalQuestions: totalQ,
          timeLimitMinutes: timeLimit,
          passingScore: passing,
        },
  } as Exam;
};

const normalizeQuestion = (raw: Partial<Question> & Record<string, any>): Question => {
  const opts = Array.isArray(raw.options) ? raw.options : ['', '', '', ''];
  const paddedOpts: [string, string, string, string] = [
    String(opts[0] ?? ''),
    String(opts[1] ?? ''),
    String(opts[2] ?? ''),
    String(opts[3] ?? ''),
  ];
  return {
    ...raw,
    id: String(raw.id || ''),
    examId: String(raw.examId || ''),
    question: String(raw.question || ''),
    options: paddedOpts,
    correctAnswer: Number.isFinite(Number(raw.correctAnswer)) ? Number(raw.correctAnswer) : 0,
    explanation: String(raw.explanation || ''),
    category: String(raw.category || ''),
  } as Question;
};

const ROOT_ADMIN_EMAIL = 'admin@agribank.com.vn';

const isUserUnactivated = (user: User | null | undefined): boolean => {
  if (!user) return false;
  if ((user.email || '').toLowerCase() === ROOT_ADMIN_EMAIL) return false;
  return user.isActivated === false;
};

const normalizeUser = (raw: Partial<User> & Record<string, any>): User => {
  const normalizedEmail = String(raw.email || '').trim().toLowerCase();
  const isRootAdmin = normalizedEmail === ROOT_ADMIN_EMAIL;
  return {
    ...raw,
    id: String(raw.id || ''),
    email: String(raw.email || ''),
    fullName: String(raw.fullName || ''),
    phone: raw.phone ? String(raw.phone) : '',
    branch: raw.branch ? String(raw.branch) : '',
    role: isRootAdmin ? 'admin' : 'user',
    createdAt: String(raw.createdAt || ''),
    isActivated: isRootAdmin
      ? true
      : typeof raw.isActivated === 'boolean'
      ? raw.isActivated
      : undefined,
    activatedAt: typeof raw.activatedAt === 'string' ? raw.activatedAt : undefined,
  };
};

const normalizeAttempt = (raw: Partial<TestAttempt> & Record<string, any>): TestAttempt => ({
  ...raw,
  id: String(raw.id || ''),
  userId: String(raw.userId || ''),
  userEmail: String(raw.userEmail || ''),
  userName: String(raw.userName || ''),
  examId: String(raw.examId || ''),
  examTitle: String(raw.examTitle || ''),
  examPeriodId: raw.examPeriodId ? String(raw.examPeriodId) : undefined,
  periodTitle: typeof raw.periodTitle === 'string' ? raw.periodTitle : undefined,
  score: Number.isFinite(Number(raw.score)) ? Number(raw.score) : 0,
  totalQuestions: Number.isFinite(Number(raw.totalQuestions)) ? Number(raw.totalQuestions) : 0,
  correctCount: Number.isFinite(Number(raw.correctCount)) ? Number(raw.correctCount) : 0,
  incorrectCount: Number.isFinite(Number(raw.incorrectCount)) ? Number(raw.incorrectCount) : 0,
  unansweredCount: Number.isFinite(Number(raw.unansweredCount)) ? Number(raw.unansweredCount) : 0,
  passed: Boolean(raw.passed),
  timeSpentSeconds: Number.isFinite(Number(raw.timeSpentSeconds)) ? Number(raw.timeSpentSeconds) : 0,
  answers: raw.answers && typeof raw.answers === 'object' ? raw.answers : {},
  startedAt: raw.startedAt ? String(raw.startedAt) : undefined,
  submittedAt: String(raw.submittedAt || ''),
});

const normalizeMockConfig = (raw: Partial<MockExamConfig> & Record<string, any>): MockExamConfig => ({
  ...raw,
  id: String(raw.id || ''),
  title: raw.title ? String(raw.title) : undefined,
  targetAudience: String(raw.targetAudience || ''),
  periodId: String(raw.periodId || ''),
  periodTitle: typeof raw.periodTitle === 'string' ? raw.periodTitle : undefined,
  sourcePeriodId: raw.sourcePeriodId ? String(raw.sourcePeriodId) : undefined,
  examIds: Array.isArray(raw.examIds) ? raw.examIds.map((id) => String(id)) : [],
  generalExamIds: Array.isArray(raw.generalExamIds) ? raw.generalExamIds.map((id) => String(id)) : undefined,
  questionCounts: raw.questionCounts && typeof raw.questionCounts === 'object' ? raw.questionCounts : {},
  specializedGroups: Array.isArray(raw.specializedGroups)
    ? raw.specializedGroups.filter((g) => g && typeof g === 'object')
    : undefined,
  timeLimitMinutes: Number.isFinite(Number(raw.timeLimitMinutes)) ? Number(raw.timeLimitMinutes) : 45,
  passingScore: Number.isFinite(Number(raw.passingScore)) ? Number(raw.passingScore) : 50,
  isHidden: Boolean(raw.isHidden),
  status: raw.status === 'closed' || raw.status === 'upcoming' || raw.status === 'active' ? raw.status : 'active',
});

const getDraftStorageKey = (userId: string) => `aquiz_exam_draft_${userId}`;
const getDraftDeletedKey = (userId: string) => `aquiz_exam_draft_deleted_${userId}`;

const normalizeExamDraft = (raw: unknown): ExamDraft | null => {
  if (!raw || typeof raw !== 'object') return null;
  const r = raw as Record<string, any>;
  if (!r.userId || !r.exam || typeof r.exam !== 'object' || !Array.isArray(r.questions) || r.questions.length === 0) {
    return null;
  }
  const normalizedQuestions = r.questions.map((q: any) => normalizeQuestion(q));
  return {
    id: String(r.id || r.userId),
    userId: String(r.userId),
    mode: r.mode === 'mock' ? 'mock' : 'practice',
    exam: normalizeExam(r.exam),
    selectedPeriodId: r.selectedPeriodId ? String(r.selectedPeriodId) : undefined,
    periodTitle: typeof r.periodTitle === 'string' ? r.periodTitle : undefined,
    questions: normalizedQuestions,
    customTimeLimit: Number.isFinite(Number(r.customTimeLimit)) ? Number(r.customTimeLimit) : undefined,
    showCorrectOnSelect: Boolean(r.showCorrectOnSelect),
    answers: r.answers && typeof r.answers === 'object' ? r.answers : {},
    flagged: r.flagged && typeof r.flagged === 'object' ? r.flagged : {},
    currentIndex: Number.isFinite(Number(r.currentIndex)) ? Math.max(0, Number(r.currentIndex)) : 0,
    elapsedSeconds: Number.isFinite(Number(r.elapsedSeconds)) ? Math.max(0, Number(r.elapsedSeconds)) : 0,
    timeLeftSeconds: Number.isFinite(Number(r.timeLeftSeconds)) ? Math.max(0, Number(r.timeLeftSeconds)) : 0,
    startedAt: String(r.startedAt || new Date().toISOString()),
    updatedAt: String(r.updatedAt || new Date().toISOString()),
  };
};

function AppContent() {
  const { showAlert, showConfirm } = useDialog();
  const [currentUser, setCurrentUser] = useState<User | null>(() => {
    const saved = safeGetStorageJson<User | null>('aquiz_current_user', null);
    return saved && typeof saved === 'object' && saved.id ? normalizeUser(saved) : null;
  });

  const [activeTab, setActiveTab] = useState<'home' | 'periods' | 'admin' | 'history'>('home');
  const [isAuthOpen, setIsAuthOpen] = useState(false);
  const [isProfileOpen, setIsProfileOpen] = useState(false);
  const [isFeedbackOpen, setIsFeedbackOpen] = useState(false);
  const [isActivationModalOpen, setIsActivationModalOpen] = useState(false);
  const [activationNotice, setActivationNotice] = useState('');
  const [activationPreviewUrl, setActivationPreviewUrl] = useState('');
  const serverAuthTokenRef = useRef<string | null>(null);
  const hasShownInitialActivationRef = useRef<boolean>(false);

  const lastLocalReorderRef = useRef<number>(0);
  const lastLocalPeriodReorderRef = useRef<number>(0);
  const lastLocalMockUpdateRef = useRef<number>(0);

  const [currentExam, setCurrentExam] = useState<Exam | null>(null);
  const [lastAttempt, setLastAttempt] = useState<TestAttempt | null>(null);
  const [lastCompletedExam, setLastCompletedExam] = useState<Exam | null>(null);
  const [pendingExam, setPendingExam] = useState<Exam | null>(null);
  const [pendingPeriodId, setPendingPeriodId] = useState<string | undefined>(undefined);
  const [configExam, setConfigExam] = useState<Exam | null>(null);
  const [activePracticePeriodId, setActivePracticePeriodId] = useState<string | undefined>(undefined);
  const [activeCustomQuestions, setActiveCustomQuestions] = useState<Question[] | undefined>(undefined);
  const [activeCustomTimeLimit, setActiveCustomTimeLimit] = useState<number | undefined>(undefined);
  const [activeShowCorrectOnSelect, setActiveShowCorrectOnSelect] = useState<boolean>(false);
  const [pendingDraft, setPendingDraft] = useState<ExamDraft | null>(null);
  const [resumedDraft, setResumedDraft] = useState<ExamDraft | null>(null);

  const draftSyncTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const pendingCloudDraftRef = useRef<ExamDraft | null>(null);
  const currentExamRef = useRef<Exam | null>(null);
  currentExamRef.current = currentExam;

  const [exams, setExams] = useState<Exam[]>(() => {
    const parsed = safeGetStorageJson<Exam[]>('aquiz_exams', INITIAL_EXAMS).map(normalizeExam);
    if (!safeGetStorageItem('aquiz_default_exams_cleared_v1')) {
      safeSetStorageItem('aquiz_default_exams_cleared_v1', '1');
      return parsed.filter((e) => e.id !== 'exam_1' && e.id !== 'exam_2');
    }
    return parsed;
  });

  const [questions, setQuestions] = useState<Question[]>(() => {
    const parsed = safeGetStorageJson<Question[]>('aquiz_questions', INITIAL_QUESTIONS).map(normalizeQuestion);
    if (!safeGetStorageItem('aquiz_default_questions_cleared_v1')) {
      safeSetStorageItem('aquiz_default_questions_cleared_v1', '1');
      return parsed.filter((q) => q.examId !== 'exam_1' && q.examId !== 'exam_2');
    }
    return parsed;
  });

  const [users, setUsers] = useState<User[]>(() => {
    return safeGetStorageJson<User[]>('aquiz_users', []).map(normalizeUser);
  });

  const [deletedAttemptIds, setDeletedAttemptIds] = useState<string[]>(() => {
    return safeGetStorageJson<string[]>('aquiz_deleted_attempt_ids', []);
  });

  const [attempts, setAttempts] = useState<TestAttempt[]>(() => {
    const parsed = safeGetStorageJson<TestAttempt[]>('aquiz_attempts', []).map(normalizeAttempt);
    const delIds = safeGetStorageJson<string[]>('aquiz_deleted_attempt_ids', []);
    return parsed.filter((att) => !delIds.includes(att.id));
  });

  const [feedbacks, setFeedbacks] = useState<Feedback[]>(() => {
    return safeGetStorageJson<Feedback[]>('aquiz_feedbacks', []);
  });

  const [examPeriods, setExamPeriods] = useState<ExamPeriod[]>(() => {
    return sortExamPeriodsByLatest(safeGetStorageJson<ExamPeriod[]>('aquiz_exam_periods', []));
  });

  const [audienceOptions, setAudienceOptions] = useState<string[]>(() => {
    const parsed = safeGetStorageJson<unknown>('aquiz_audiences', null);
    if (Array.isArray(parsed)) {
      return parsed.filter((item): item is string => typeof item === 'string');
    }
    return [TARGET_AUDIENCE_SINGLE, ...TARGET_AUDIENCE_GROUP_ITEMS];
  });

  const normalizeMockPerRow = (value: unknown): MockExamsPerRow => {
    const num = Number(value);
    if (num === 1 || num === 2 || num === 3 || num === 4) return num;
    return 3;
  };

  const [mockExamConfigs, setMockExamConfigs] = useState<MockExamConfig[]>(() => {
    return safeGetStorageJson<MockExamConfig[]>('aquiz_mock_configs', []).map(normalizeMockConfig);
  });

  const [mockExamsPerRow, setMockExamsPerRow] = useState<MockExamsPerRow>(() => {
    return normalizeMockPerRow(safeGetStorageItem('aquiz_mock_per_row'));
  });

  const [practiceExamsPerRow, setPracticeExamsPerRow] = useState<MockExamsPerRow>(() => {
    return normalizeMockPerRow(safeGetStorageItem('aquiz_practice_per_row'));
  });

  const [generalGroups, setGeneralGroups] = useState<GeneralKnowledgeGroup[]>(() => {
    const parsed = safeGetStorageJson<unknown>('aquiz_general_groups', null);
    if (Array.isArray(parsed) && parsed.length > 0) {
      return parsed.filter((item): item is GeneralKnowledgeGroup => Boolean(item && typeof item === 'object'));
    }
    return DEFAULT_GENERAL_GROUPS;
  });

  const [cloudUsersReady, setCloudUsersReady] = useState(false);
  const [cloudSyncError, setCloudSyncError] = useState<string | null>(null);
  const [visitCount, setVisitCount] = useState<number | null>(null);

  const [skins, setSkins] = useState<AqSkin[]>(() => {
    const parsed = safeGetStorageJson<unknown>('aquiz_skins', []);
    return normalizeSkinsList(parsed);
  });
  const [activeSkinId, setActiveSkinId] = useState<string>(() => {
    return safeGetStorageItem('aquiz_active_skin_id') || DEFAULT_SKIN_ID;
  });
  const [skinSyncLocalOnly, setSkinSyncLocalOnly] = useState(false);
  const [demoSkin, setDemoSkin] = useState<AqSkin | null>(null);

  const [donateQrUrl, setDonateQrUrl] = useState<string>(() => {
    return safeGetStorageItem('aquiz_donate_qr') || '';
  });
  const [donateSyncLocalOnly, setDonateSyncLocalOnly] = useState(false);

  const [newFeedbackToast, setNewFeedbackToast] = useState<Feedback | null>(null);
  const [adminRequestedTab, setAdminRequestedTab] = useState<'feedbacks' | null>(null);
  const seenFeedbackIdsRef = useRef<Set<string> | null>(null);
  const currentUserRoleRef = useRef<string | undefined>(currentUser?.role);

  useEffect(() => {
    currentUserRoleRef.current = currentUser?.role;
    if (currentUser?.role !== 'admin') {
      setNewFeedbackToast(null);
      setDemoSkin(null);
      setActiveTab((prev) => (prev === 'admin' ? 'home' : prev));
    }
  }, [currentUser?.role]);

  useEffect(() => {
    if (!newFeedbackToast) return;
    const timer = setTimeout(() => setNewFeedbackToast(null), 20000);
    return () => clearTimeout(timer);
  }, [newFeedbackToast]);

  const unreadFeedbackCount = feedbacks.filter((f) => f.status !== 'resolved').length;

  const userSelectedSkinId = (currentUser?.selectedSkinId || '').trim();
  const isUserSelectedSkinValid =
    Boolean(userSelectedSkinId) &&
    (userSelectedSkinId === DEFAULT_SKIN_ID || skins.some((s) => s.id === userSelectedSkinId));
  const effectiveSkinId = isUserSelectedSkinValid ? userSelectedSkinId : activeSkinId;

  // Apply effective skin CSS variables immediately (demoSkin overrides everything during live preview)
  useEffect(() => {
    if (demoSkin && currentUser?.role === 'admin') {
      applySkinToDocument(demoSkin, { forceApply: true });
    } else {
      const chosen =
        skins.find((s) => s.id === effectiveSkinId) ||
        (effectiveSkinId === DEFAULT_SKIN_ID ? DEFAULT_SKIN : DEFAULT_SKIN);
      applySkinToDocument(chosen);
    }
    safeSetStorageJson('aquiz_skins', skins);
    safeSetStorageItem('aquiz_active_skin_id', activeSkinId);
  }, [skins, activeSkinId, effectiveSkinId, demoSkin, currentUser?.role]);

  // Seed initial data once (only if never seeded before and collections are empty) + subscribe in real-time
  useEffect(() => {
    let isMounted = true;
    let unsubscribes: Array<() => void> = [];
    let retryTimer: ReturnType<typeof setTimeout> | null = null;
    let hasSubscribed = false;

    const cleanupSubscriptions = () => {
      unsubscribes.forEach((unsub) => unsub());
      unsubscribes = [];
      hasSubscribed = false;
    };

    const reportSyncFailure = (err: unknown, op: OperationType, path: string) => {
      if (isOfflineError(err)) {
        console.warn(`Firestore temporarily offline (${op} ${path}); using local cache.`);
        return;
      }
      const info = buildFirestoreErrorInfo(err, op, path);
      console.error('Firestore Error: ', JSON.stringify(info));
      if (isMounted && isPermissionDeniedError(err)) {
        setCloudSyncError(
          'Firestore chưa cấp quyền đọc/ghi cho project aquiz26. Vui lòng dán nội dung file firestore.rules lên Firebase Console để bật đồng bộ dữ liệu và nạp câu hỏi mới.'
        );
      }
    };

    async function seedIfNeeded() {
      if (!isMounted || safeGetStorageItem('aquiz_cloud_seeded_v1') === '1') {
        return;
      }

      try {
        const seedRef = doc(db, 'system_meta', 'seed_v1');
        const seedSnap = await getDoc(seedRef);

        if (!seedSnap.exists()) {
          const [examsSnap, questionsSnap] = await Promise.all([
            getDocs(collection(db, 'exams')),
            getDocs(collection(db, 'questions')),
          ]);

          const batch = writeBatch(db);
          let hasWrites = false;

          if (examsSnap.empty) {
            INITIAL_EXAMS.forEach((ex, idx) => batch.set(doc(db, 'exams', ex.id), { ...ex, order: idx }));
            if (INITIAL_EXAMS.length > 0) hasWrites = true;
          }
          if (questionsSnap.empty) {
            INITIAL_QUESTIONS.forEach((q) => batch.set(doc(db, 'questions', q.id), q));
            if (INITIAL_QUESTIONS.length > 0) hasWrites = true;
          }

          batch.set(seedRef, { seededAt: new Date().toISOString() });
          if (hasWrites || !seedSnap.exists()) {
            await batch.commit();
          }
        }
        safeSetStorageItem('aquiz_cloud_seeded_v1', '1');
        if (isMounted) setCloudSyncError(null);
      } catch (err) {
        reportSyncFailure(err, OperationType.GET, 'system_meta/seed_v1');
      }
    }

    async function initAndSubscribe() {
      if (!isMounted || hasSubscribed) return;

      const conn = await testFirestoreConnection();
      if (!isMounted || hasSubscribed) return;

      if (conn.permissionDenied) {
        setCloudSyncError(
          'Firestore chưa cấp quyền đọc/ghi cho project aquiz26. Vui lòng dán nội dung file firestore.rules lên Firebase Console để bật đồng bộ dữ liệu và nạp câu hỏi mới.'
        );
        return;
      }

      if (conn.offline) {
        if (retryTimer) clearTimeout(retryTimer);
        retryTimer = setTimeout(() => {
          retryTimer = null;
          if (isMounted && !hasSubscribed) {
            void initAndSubscribe();
          }
        }, 20000);
        return;
      }

      hasSubscribed = true;
      void seedIfNeeded();

      unsubscribes.push(
        onSnapshot(
          collection(db, 'exams'),
          (snap) => {
            if (Date.now() - lastLocalReorderRef.current < 2000) return;
            if (snap.metadata.fromCache && snap.empty) return;
            if (isMounted) setCloudSyncError(null);
            setExams(
              snap.docs
                .map((d) => normalizeExam({ id: d.id, ...(d.data() as Record<string, any>) }))
                .filter((e) => e.id !== 'exam_1' && e.id !== 'exam_2')
                .sort((a, b) => (a.order ?? 0) - (b.order ?? 0))
            );
          },
          (err) => reportSyncFailure(err, OperationType.LIST, 'exams')
        )
      );

      unsubscribes.push(
        onSnapshot(
          collection(db, 'questions'),
          (snap) => {
            if (snap.metadata.fromCache && snap.empty) return;
            setQuestions(
              snap.docs
                .map((d) => normalizeQuestion({ id: d.id, ...(d.data() as Record<string, any>) }))
                .filter((q) => q.examId !== 'exam_1' && q.examId !== 'exam_2')
                .sort((a, b) => (a.stt ?? 0) - (b.stt ?? 0))
            );
          },
          (err) => reportSyncFailure(err, OperationType.LIST, 'questions')
        )
      );

      unsubscribes.push(
        onSnapshot(
          collection(db, 'users'),
          (snap) => {
            if (snap.metadata.fromCache && snap.empty) return;
            const cloudUsers = snap.docs.map((d) => {
              const raw = d.data() as Record<string, any>;
              const normalized = normalizeUser({ id: d.id, ...raw });
              if (
                raw.role === 'admin' &&
                normalized.email.trim().toLowerCase() !== ROOT_ADMIN_EMAIL
              ) {
                updateDoc(doc(db, 'users', d.id), { role: 'user' }).catch(() => {});
              }
              return normalized;
            });
            if (cloudUsers.length > 0) {
              setUsers(cloudUsers);
              setCloudUsersReady(true);
            }
          },
          (err) => reportSyncFailure(err, OperationType.LIST, 'users')
        )
      );

      unsubscribes.push(
        onSnapshot(
          collection(db, 'attempts'),
          (snap) => {
            if (snap.metadata.fromCache && snap.empty) return;
            const delIds = safeGetStorageJson<string[]>('aquiz_deleted_attempt_ids', []);
            const list = snap.docs
              .map((d) => normalizeAttempt({ id: d.id, ...(d.data() as Record<string, any>) }))
              .filter((att) => !delIds.includes(att.id))
              .sort((a, b) => (b.submittedAt || '').localeCompare(a.submittedAt || ''));
            setAttempts(list);
          },
          (err) => reportSyncFailure(err, OperationType.LIST, 'attempts')
        )
      );

      unsubscribes.push(
        onSnapshot(
          collection(db, 'feedbacks'),
          (snap) => {
            if (snap.metadata.fromCache && snap.empty) return;
            const list = snap.docs
              .map((d) => ({ ...d.data(), id: d.id } as Feedback))
              .sort((a, b) => {
                const dateCmp = (b.createdAt || '').localeCompare(a.createdAt || '');
                if (dateCmp !== 0) return dateCmp;
                return (b.id || '').localeCompare(a.id || '');
              });

            const nextIds = new Set(list.map((f) => f.id));
            if (seenFeedbackIdsRef.current === null) {
              if (!snap.metadata.fromCache || list.length > 0) {
                seenFeedbackIdsRef.current = nextIds;
              }
            } else {
              const newlyArrived = list.find(
                (f) => !seenFeedbackIdsRef.current!.has(f.id) && f.status !== 'resolved'
              );
              seenFeedbackIdsRef.current = nextIds;
              if (newlyArrived && currentUserRoleRef.current === 'admin') {
                setNewFeedbackToast(newlyArrived);
              }
            }

            setFeedbacks(list);
          },
          (err) => reportSyncFailure(err, OperationType.LIST, 'feedbacks')
        )
      );

      unsubscribes.push(
        onSnapshot(
          collection(db, 'exam_periods'),
          (snap) => {
            if (Date.now() - lastLocalPeriodReorderRef.current < 2000) return;
            if (snap.metadata.fromCache && snap.empty) return;
            setExamPeriods(sortExamPeriodsByLatest(snap.docs.map((d) => d.data() as ExamPeriod)));
          },
          (err) => reportSyncFailure(err, OperationType.LIST, 'exam_periods')
        )
      );

      unsubscribes.push(
        onSnapshot(
          doc(db, 'system_meta', 'mock_exams'),
          (snap) => {
            if (Date.now() - lastLocalMockUpdateRef.current < 2000) return;
            if (snap.metadata.fromCache && !snap.exists()) return;
            if (snap.exists()) {
              const data = snap.data() as {
                items?: unknown;
                itemsPerRow?: unknown;
                practiceItemsPerRow?: unknown;
              };
              if (Array.isArray(data?.items)) {
                setMockExamConfigs(
                  data.items
                    .filter((item): item is Record<string, any> => Boolean(item && typeof item === 'object'))
                    .map(normalizeMockConfig)
                );
              }
              if (data?.itemsPerRow !== undefined) {
                setMockExamsPerRow(normalizeMockPerRow(data.itemsPerRow));
              }
              if (data?.practiceItemsPerRow !== undefined) {
                setPracticeExamsPerRow(normalizeMockPerRow(data.practiceItemsPerRow));
              }
            }
          },
          (err) => reportSyncFailure(err, OperationType.GET, 'system_meta/mock_exams')
        )
      );

      unsubscribes.push(
        onSnapshot(
          doc(db, 'system_meta', 'audiences'),
          (snap) => {
            if (snap.metadata.fromCache && !snap.exists()) return;
            if (snap.exists()) {
              const data = snap.data() as { items?: unknown };
              if (Array.isArray(data?.items)) {
                setAudienceOptions(data.items.filter((item): item is string => typeof item === 'string'));
              }
            }
          },
          (err) => reportSyncFailure(err, OperationType.GET, 'system_meta/audiences')
        )
      );

      unsubscribes.push(
        onSnapshot(
          doc(db, 'system_meta', 'general_groups'),
          (snap) => {
            if (snap.metadata.fromCache && !snap.exists()) return;
            if (snap.exists()) {
              const data = snap.data() as { items?: unknown };
              if (Array.isArray(data?.items) && data.items.length > 0) {
                setGeneralGroups(
                  data.items.filter((item): item is GeneralKnowledgeGroup => Boolean(item && typeof item === 'object'))
                );
              }
            }
          },
          (err) => reportSyncFailure(err, OperationType.GET, 'system_meta/general_groups')
        )
      );

      const skinsRef = doc(db, 'system_meta', 'skins');
      const applyRemoteSkins = (data: { activeSkinId?: unknown; items?: unknown } | undefined) => {
        if (!isMounted) return;
        setSkinSyncLocalOnly(false);
        if (!data) {
          setSkins([]);
          setActiveSkinId(DEFAULT_SKIN_ID);
          return;
        }
        if (Array.isArray(data.items)) {
          setSkins(normalizeSkinsList(data.items));
        }
        if (typeof data.activeSkinId === 'string' && data.activeSkinId.trim()) {
          setActiveSkinId(data.activeSkinId.trim());
        }
      };

      // Fast initial fetch so all visitors (guests, users, admins) get the active global skin immediately
      getDoc(skinsRef)
        .then((snap) => {
          if (snap.exists()) {
            applyRemoteSkins(snap.data() as { activeSkinId?: unknown; items?: unknown });
          }
        })
        .catch((err) => {
          if (isPermissionDeniedError(err) && isMounted) {
            setSkinSyncLocalOnly(true);
          }
        });

      unsubscribes.push(
        onSnapshot(
          skinsRef,
          (snap) => {
            if (snap.metadata.fromCache && !snap.exists()) return;
            applyRemoteSkins(
              snap.exists()
                ? (snap.data() as { activeSkinId?: unknown; items?: unknown })
                : undefined
            );
          },
          (err) => {
            if (isPermissionDeniedError(err) && isMounted) {
              setSkinSyncLocalOnly(true);
            }
          }
        )
      );

      const donateRef = doc(db, 'system_meta', 'donate');
      const applyRemoteDonate = (data: { qrImageDataUrl?: unknown } | undefined) => {
        if (!isMounted) return;
        setDonateSyncLocalOnly(false);
        const nextUrl = typeof data?.qrImageDataUrl === 'string' ? data.qrImageDataUrl : '';
        setDonateQrUrl(nextUrl);
        safeSetStorageItem('aquiz_donate_qr', nextUrl);
      };

      getDoc(donateRef)
        .then((snap) => {
          if (snap.exists()) {
            applyRemoteDonate(snap.data() as { qrImageDataUrl?: unknown });
          }
        })
        .catch((err) => {
          if (isPermissionDeniedError(err) && isMounted) {
            setDonateSyncLocalOnly(true);
          }
        });

      unsubscribes.push(
        onSnapshot(
          donateRef,
          (snap) => {
            if (snap.metadata.fromCache && !snap.exists()) return;
            applyRemoteDonate(
              snap.exists() ? (snap.data() as { qrImageDataUrl?: unknown }) : undefined
            );
          },
          (err) => {
            if (isPermissionDeniedError(err) && isMounted) {
              setDonateSyncLocalOnly(true);
            }
          }
        )
      );

      // Real-time visit counter synced with Firestore
      const visitRef = doc(db, 'system_meta', 'visit_stats');
      const applyVisitCount = (rawValue: unknown) => {
        if (!isMounted) return false;
        const rawCount = Number(rawValue);
        if (Number.isFinite(rawCount) && rawCount >= 0) {
          const count = Math.floor(rawCount);
          setVisitCount(count);
          safeSetStorageItem('aquiz_visit_count', String(count));
          return true;
        }
        return false;
      };
      const applyCachedVisitFallback = () => {
        if (!isMounted) return;
        const cached = Number(safeGetStorageItem('aquiz_visit_count') || '0');
        if (Number.isFinite(cached) && cached > 0) {
          setVisitCount((prev) => (prev === null ? Math.floor(cached) : prev));
        }
      };
      const fetchServerVisitCount = () => {
        getDocFromServer(visitRef)
          .then((snap) => {
            if (snap.exists()) {
              applyVisitCount((snap.data() as { count?: unknown })?.count);
            }
          })
          .catch((err) => {
            if (!isOfflineError(err) && !isPermissionDeniedError(err)) {
              console.warn('Could not read visit_stats from server:', err);
            }
            applyCachedVisitFallback();
          });
      };

      unsubscribes.push(
        onSnapshot(
          visitRef,
          { includeMetadataChanges: true },
          (snap) => {
            if (snap.metadata.fromCache || snap.metadata.hasPendingWrites) {
              return;
            }
            if (snap.exists()) {
              applyVisitCount((snap.data() as { count?: unknown })?.count);
            }
          },
          (err) => {
            if (!isOfflineError(err) && !isPermissionDeniedError(err)) {
              console.warn('Could not subscribe to visit_stats:', err);
            }
            applyCachedVisitFallback();
          }
        )
      );

      // Increment visit count once per browser session
      let alreadyCounted = false;
      try {
        alreadyCounted = window.sessionStorage.getItem('aquiz_visit_counted_v1') === '1';
      } catch {
        alreadyCounted = false;
      }
      if (!alreadyCounted) {
        try {
          window.sessionStorage.setItem('aquiz_visit_counted_v1', '1');
        } catch {
          // ignore storage errors
        }
        setDoc(
          visitRef,
          { count: increment(1), updatedAt: new Date().toISOString() },
          { merge: true }
        )
          .then(() => {
            fetchServerVisitCount();
          })
          .catch((err) => {
            if (!isOfflineError(err) && !isPermissionDeniedError(err)) {
              console.warn('Could not increment visit_stats:', err);
            }
            fetchServerVisitCount();
          });
      } else {
        fetchServerVisitCount();
      }
    }

    const handleOnline = () => {
      if (isMounted && !hasSubscribed) {
        void initAndSubscribe();
      }
    };
    window.addEventListener('online', handleOnline);
    void initAndSubscribe();

    return () => {
      isMounted = false;
      if (retryTimer) {
        clearTimeout(retryTimer);
        retryTimer = null;
      }
      window.removeEventListener('online', handleOnline);
      cleanupSubscriptions();
    };
  }, []);

  const getCallerAuthToken = async (): Promise<string | null> => {
    const firebaseUser = auth.currentUser;
    if (
      firebaseUser &&
      (!currentUser?.email ||
        (firebaseUser.email || '').toLowerCase() === currentUser.email.toLowerCase())
    ) {
      try {
        return await firebaseUser.getIdToken();
      } catch {
        // Fallback to server token in memory if available
      }
    }
    return serverAuthTokenRef.current;
  };

  // Sync unactivated status with backend and warn once on initial restored session
  useEffect(() => {
    if (!currentUser) {
      hasShownInitialActivationRef.current = false;
      setIsActivationModalOpen(false);
      return;
    }
    if (isUserUnactivated(currentUser)) {
      if (!hasShownInitialActivationRef.current) {
        hasShownInitialActivationRef.current = true;
        setActivationNotice(
          'Tài khoản của bạn chưa được kích hoạt. Vui lòng nhập mã kích hoạt đã gửi đến email.'
        );
        setIsActivationModalOpen(true);
      }

      let cancelled = false;
      (async () => {
        const token = await getCallerAuthToken();
        if (!token || cancelled) return;
        try {
          const resp = await fetch(apiUrl('/api/auth/activation-status'), {
            headers: { Authorization: `Bearer ${token}` },
          });
          if (!resp.ok || cancelled) return;
          const data = (await resp.json()) as { isActivated?: boolean | null; activatedAt?: string };
          if (data.isActivated === true && !cancelled) {
            const activatedAt = data.activatedAt || new Date().toISOString();
            setCurrentUser((prev) =>
              prev && prev.id === currentUser.id ? { ...prev, isActivated: true, activatedAt } : prev
            );
            setUsers((prev) =>
              prev.map((u) =>
                u.id === currentUser.id ? { ...u, isActivated: true, activatedAt } : u
              )
            );
            setIsActivationModalOpen(false);
          }
        } catch {
          // ignore network errors during background sync
        }
      })();
      return () => {
        cancelled = true;
      };
    }
  }, [currentUser?.id, currentUser?.isActivated]);

  // Keep currentUser always synced with latest cloud user profile (name, phone, branch, role)
  useEffect(() => {
    if (!cloudUsersReady || !currentUser) return;
    const currentEmail = (currentUser.email || '').toLowerCase();
    const matched =
      users.find((u) => u.id === currentUser.id) ||
      users.find((u) => (u.email || '').toLowerCase() === currentEmail);

    if (matched) {
      // Preserve explicit local activation state if older Firestore rules prevented syncing those fields
      const mergedMatched: User =
        matched.isActivated === undefined && currentUser.isActivated !== undefined
          ? {
              ...matched,
              isActivated: currentUser.isActivated,
              activatedAt: currentUser.activatedAt,
            }
          : matched;
      if (JSON.stringify(mergedMatched) !== JSON.stringify(currentUser)) {
        setCurrentUser(mergedMatched);
      }
    } else if (currentEmail !== ROOT_ADMIN_EMAIL) {
      // Account was deleted by admin on another device
      setCurrentUser(null);
      setActiveTab('home');
    }
  }, [users, cloudUsersReady, currentUser]);

  useEffect(() => {
    if (currentUser) {
      safeSetStorageJson('aquiz_current_user', currentUser);
    } else {
      safeRemoveStorageItem('aquiz_current_user');
    }
  }, [currentUser]);

  useEffect(() => {
    safeSetStorageJson('aquiz_exams', exams);
  }, [exams]);

  useEffect(() => {
    safeSetStorageJson('aquiz_questions', questions);
  }, [questions]);

  useEffect(() => {
    safeSetStorageJson('aquiz_users', users);
  }, [users]);

  useEffect(() => {
    safeSetStorageJson('aquiz_attempts', attempts);
  }, [attempts]);

  useEffect(() => {
    safeSetStorageJson('aquiz_feedbacks', feedbacks);
  }, [feedbacks]);

  useEffect(() => {
    safeSetStorageJson('aquiz_exam_periods', examPeriods);
  }, [examPeriods]);

  useEffect(() => {
    safeSetStorageJson('aquiz_audiences', audienceOptions);
  }, [audienceOptions]);

  useEffect(() => {
    safeSetStorageJson('aquiz_mock_configs', mockExamConfigs);
  }, [mockExamConfigs]);

  useEffect(() => {
    safeSetStorageItem('aquiz_mock_per_row', String(mockExamsPerRow));
  }, [mockExamsPerRow]);

  useEffect(() => {
    safeSetStorageItem('aquiz_practice_per_row', String(practiceExamsPerRow));
  }, [practiceExamsPerRow]);

  useEffect(() => {
    safeSetStorageJson('aquiz_general_groups', generalGroups);
  }, [generalGroups]);

  const logAndFlagWriteError = (err: unknown, op: OperationType, path: string) => {
    const info = buildFirestoreErrorInfo(err, op, path);
    console.error('Firestore Error: ', JSON.stringify(info));
    if (isPermissionDeniedError(err)) {
      setCloudSyncError(
        'Không thể đồng bộ lên Firestore (thiếu quyền ghi dữ liệu). Vui lòng cập nhật file firestore.rules trên Firebase Console cho project aquiz26.'
      );
    }
  };

  const stripUndefined = <T extends Record<string, any>>(obj: T): T => {
    return Object.fromEntries(Object.entries(obj).filter(([, v]) => v !== undefined)) as T;
  };

  const writeUserToFirestoreSafe = async (user: User, merge: boolean, op: OperationType) => {
    const cleanUser = stripUndefined(user);
    const saveDoc = (data: Record<string, any>) =>
      merge
        ? setDoc(doc(db, 'users', user.id), data, { merge: true })
        : setDoc(doc(db, 'users', user.id), data);
    try {
      await saveDoc(cleanUser);
      setCloudSyncError(null);
    } catch (err) {
      if (isPermissionDeniedError(err) && (user.isActivated !== undefined || user.activatedAt !== undefined)) {
        const { isActivated: _ia, activatedAt: _aa, ...legacyUser } = cleanUser;
        try {
          await saveDoc(legacyUser);
          return;
        } catch (retryErr) {
          logAndFlagWriteError(retryErr, op, `users/${user.id}`);
          return;
        }
      }
      logAndFlagWriteError(err, op, `users/${user.id}`);
    }
  };

  const handleLogin = (user: User, isNewUser = false, options?: LoginMetaOptions) => {
    if (options?.serverToken) {
      serverAuthTokenRef.current = options.serverToken;
    } else {
      serverAuthTokenRef.current = null;
    }

    const normalizedLoginUser = normalizeUser(user);
    setCurrentUser(normalizedLoginUser);
    setIsAuthOpen(false);
    if (isNewUser) {
      void writeUserToFirestoreSafe(normalizedLoginUser, false, OperationType.CREATE);
    }

    if (isUserUnactivated(normalizedLoginUser)) {
      hasShownInitialActivationRef.current = true;
      setPendingExam(null);
      setPendingPeriodId(undefined);
      setActivationNotice(
        options?.activationNotice ||
          'Tài khoản của bạn chưa được kích hoạt. Vui lòng nhập mã kích hoạt.'
      );
      setActivationPreviewUrl(options?.activationPreviewUrl || '');
      setIsActivationModalOpen(true);
      return;
    }

    setIsActivationModalOpen(false);
    setActivationNotice('');
    setActivationPreviewUrl('');

    if (pendingExam) {
      const targetPeriodId = pendingPeriodId ?? getDefaultActivePeriodId(examPeriods);
      const targetPeriod = examPeriods.find((p) => p.id === targetPeriodId);
      if (targetPeriod?.status === 'closed') {
        void showAlert({
          title: 'Đợt ôn thi đã đóng',
          message: 'Đợt ôn thi này hiện đang ở trạng thái Đã đóng nên không thể vào ôn tập.',
          tone: 'warning',
        });
      } else {
        setConfigExam(pendingExam);
        setActivePracticePeriodId(targetPeriodId);
      }
      setPendingExam(null);
      setPendingPeriodId(undefined);
    }
  };

  const performLogout = () => {
    if (draftSyncTimerRef.current) {
      clearTimeout(draftSyncTimerRef.current);
      draftSyncTimerRef.current = null;
    }
    pendingCloudDraftRef.current = null;
    serverAuthTokenRef.current = null;
    hasShownInitialActivationRef.current = false;
    signOut(auth).catch(() => {});
    setIsActivationModalOpen(false);
    setActivationNotice('');
    setActivationPreviewUrl('');
    setCurrentUser(null);
    setCurrentExam(null);
    setLastAttempt(null);
    setPendingDraft(null);
    setResumedDraft(null);
    setActiveTab('home');
  };

  const handleLogout = async () => {
    const confirmed = await showConfirm({
      title: 'Xác nhận đăng xuất',
      message: currentExam
        ? 'Bạn đang làm dở bài và tiến độ đã được tự động lưu. Bạn có chắc chắn muốn đăng xuất không?'
        : 'Bạn có chắc chắn muốn đăng xuất khỏi tài khoản hiện tại?',
      confirmLabel: 'Đăng xuất',
      cancelLabel: 'Ở lại',
      tone: 'warning',
    });
    if (!confirmed) return;
    performLogout();
  };

  const handleRegister = (newUser: User) => {
    const normalizedNewUser = normalizeUser(newUser);
    setUsers((prev) => {
      if (prev.some((u) => u.id === normalizedNewUser.id || u.email.toLowerCase() === normalizedNewUser.email.toLowerCase())) {
        return prev;
      }
      return [...prev, normalizedNewUser];
    });
    void writeUserToFirestoreSafe(normalizedNewUser, false, OperationType.CREATE);
  };

  const handleUpdateUser = async (updatedUser: User) => {
    const normalizedUser: User =
      updatedUser.email.toLowerCase() === ROOT_ADMIN_EMAIL
        ? { ...updatedUser, role: 'admin', isActivated: true }
        : updatedUser;
    setCurrentUser(normalizedUser);
    setUsers((prev) => prev.map((u) => (u.id === normalizedUser.id ? normalizedUser : u)));
    await writeUserToFirestoreSafe(normalizedUser, true, OperationType.UPDATE);
  };

  const handleUpdateUsers = (newUsers: User[]) => {
    const oldById = new Map<string, User>(users.map((u) => [u.id, u]));
    const sanitizedUsers = newUsers.map((u) =>
      u.email.toLowerCase() === ROOT_ADMIN_EMAIL ? { ...u, role: 'admin' as const, isActivated: true } : u
    );
    setUsers(sanitizedUsers);
    sanitizedUsers.forEach((u) => {
      const prev = oldById.get(u.id);
      if (!prev || JSON.stringify(prev) !== JSON.stringify(u)) {
        void writeUserToFirestoreSafe(u, true, OperationType.UPDATE);
      }
    });
  };

  const handleToggleUserActivation = async (targetUser: User, activated: boolean) => {
    const now = new Date().toISOString();
    const updated: User = {
      ...targetUser,
      isActivated: activated,
      ...(activated ? { activatedAt: now } : { activatedAt: undefined }),
    };
    setUsers((prev) => prev.map((u) => (u.id === targetUser.id ? updated : u)));
    await writeUserToFirestoreSafe(updated, true, OperationType.UPDATE);
    try {
      const token = await getCallerAuthToken();
      if (token) {
        await fetch(apiUrl('/api/auth/admin-activate'), {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${token}`,
          },
          body: JSON.stringify({ email: targetUser.email, isActivated: activated }),
        });
      }
    } catch {
      // Best-effort sync to server auth store
    }
  };

  const handleAdminResetUserPassword = async (
    targetUser: User,
    newPassword: string,
    confirmPassword: string
  ): Promise<{ ok: boolean; error?: string }> => {
    try {
      const token = await getCallerAuthToken();
      if (!token) {
        return {
          ok: false,
          error: 'Phiên đăng nhập quản trị không hợp lệ. Vui lòng đăng nhập lại.',
        };
      }
      const resp = await fetch(apiUrl('/api/auth/admin-reset-password'), {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          email: targetUser.email,
          newPassword,
          confirmPassword,
        }),
      });
      const rawText = await resp.text().catch(() => '');
      let data: Record<string, any> = {};
      try {
        data = rawText ? JSON.parse(rawText) : {};
      } catch {
        data = {};
      }
      if (!resp.ok) {
        if (resp.status === 405 || resp.status === 404) {
          return {
            ok: false,
            error:
              'Máy chủ hiện tại chưa hỗ trợ API đặt lại mật khẩu. Vui lòng cập nhật/xuất bản lại backend Node.js.',
          };
        }
        return {
          ok: false,
          error:
            typeof data?.error === 'string' && data.error.trim()
              ? data.error
              : `Không thể đặt lại mật khẩu (HTTP ${resp.status}).`,
        };
      }
      return { ok: true };
    } catch {
      return {
        ok: false,
        error: 'Không thể kết nối tới máy chủ để đặt lại mật khẩu. Vui lòng thử lại.',
      };
    }
  };

  const handleChangePassword = async (
    currentPassword: string,
    newPassword: string,
    confirmPassword: string
  ): Promise<{ ok: boolean; error?: string }> => {
    if (!currentUser) {
      return { ok: false, error: 'Vui lòng đăng nhập lại trước khi đổi mật khẩu.' };
    }
    if (!currentPassword) {
      return { ok: false, error: 'Vui lòng nhập mật khẩu cũ.' };
    }
    if (newPassword === currentPassword) {
      return { ok: false, error: 'Mật khẩu mới không được giống mật khẩu cũ.' };
    }
    if (newPassword.length < 6 || newPassword.length > 30) {
      return { ok: false, error: 'Mật khẩu mới phải có từ 6 đến 30 ký tự.' };
    }
    if (newPassword !== confirmPassword) {
      return { ok: false, error: 'Xác nhận mật khẩu mới không khớp.' };
    }

    const fbUser = auth.currentUser;
    const hasMatchingFbUser = Boolean(
      fbUser && (fbUser.email || '').toLowerCase() === currentUser.email.toLowerCase()
    );

    const updateViaFirebaseClient = async (): Promise<{ ok: boolean; error?: string }> => {
      if (!fbUser || !hasMatchingFbUser) {
        return {
          ok: false,
          error: 'Phiên xác thực đã hết hạn. Vui lòng đăng xuất và đăng nhập lại.',
        };
      }
      try {
        const credential = EmailAuthProvider.credential(currentUser.email, currentPassword);
        await reauthenticateWithCredential(fbUser, credential);
        await updatePassword(fbUser, newPassword);
        return { ok: true };
      } catch (err: any) {
        const code = String(err?.code || '');
        if (code === 'auth/wrong-password' || code === 'auth/invalid-credential') {
          return { ok: false, error: 'Mật khẩu cũ không chính xác.' };
        }
        if (code === 'auth/weak-password') {
          return { ok: false, error: 'Mật khẩu mới phải có từ 6 đến 30 ký tự.' };
        }
        if (code === 'auth/too-many-requests') {
          return { ok: false, error: 'Bạn đã thử quá nhiều lần. Vui lòng đợi ít phút rồi thử lại.' };
        }
        if (code === 'auth/requires-recent-login') {
          return { ok: false, error: 'Vui lòng đăng xuất và đăng nhập lại để đổi mật khẩu.' };
        }
        return { ok: false, error: 'Không thể cập nhật mật khẩu. Vui lòng thử lại.' };
      }
    };

    try {
      const token = await getCallerAuthToken();
      if (token) {
        const resp = await fetch(apiUrl('/api/auth/change-password'), {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${token}`,
          },
          body: JSON.stringify({
            currentPassword,
            newPassword,
            confirmPassword,
          }),
        });
        if (resp.status !== 404 && resp.status !== 405) {
          const rawText = await resp.text().catch(() => '');
          let data: Record<string, any> = {};
          try {
            data = rawText ? JSON.parse(rawText) : {};
          } catch {
            data = {};
          }
          if (!resp.ok) {
            return {
              ok: false,
              error:
                typeof data?.error === 'string' && data.error.trim()
                  ? data.error
                  : 'Không thể đổi mật khẩu. Vui lòng thử lại.',
            };
          }
          if (data?.mode === 'server') {
            return { ok: true };
          }
        }
      }
    } catch {
      // Fall back to direct Firebase client password update when backend is unavailable
    }

    return updateViaFirebaseClient();
  };

  const handleVerifyCurrentPassword = async (
    currentPassword: string
  ): Promise<{ valid: boolean | null; error?: string }> => {
    if (!currentUser || !currentPassword) {
      return { valid: null };
    }

    const fbUser = auth.currentUser;
    const hasMatchingFbUser = Boolean(
      fbUser && (fbUser.email || '').toLowerCase() === currentUser.email.toLowerCase()
    );

    const verifyViaFirebaseClient = async (): Promise<{ valid: boolean | null; error?: string }> => {
      if (!fbUser || !hasMatchingFbUser) {
        return { valid: null };
      }
      try {
        const credential = EmailAuthProvider.credential(currentUser.email, currentPassword);
        await reauthenticateWithCredential(fbUser, credential);
        return { valid: true };
      } catch (err: any) {
        const code = String(err?.code || '');
        if (code === 'auth/wrong-password' || code === 'auth/invalid-credential') {
          return { valid: false };
        }
        if (code === 'auth/too-many-requests') {
          return { valid: null, error: 'Bạn đã thử quá nhiều lần. Vui lòng đợi ít phút.' };
        }
        return { valid: null };
      }
    };

    try {
      const token = await getCallerAuthToken();
      if (token) {
        const resp = await fetch(apiUrl('/api/auth/verify-current-password'), {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${token}`,
          },
          body: JSON.stringify({ currentPassword }),
        });
        if (resp.status !== 404 && resp.status !== 405) {
          const data = await resp.json().catch(() => ({}));
          if (resp.status === 429) {
            return {
              valid: null,
              error:
                typeof data?.error === 'string' && data.error.trim()
                  ? data.error
                  : 'Bạn đã thử quá nhiều lần. Vui lòng đợi ít phút.',
            };
          }
          if (resp.ok && data?.mode === 'server') {
            return { valid: Boolean(data.valid) };
          }
        }
      }
    } catch {
      // Fall back to direct Firebase Auth check
    }

    return verifyViaFirebaseClient();
  };

  const handleAddFeedback = (newFb: Feedback) => {
    setFeedbacks((prev) => [newFb, ...prev]);
    setDoc(doc(db, 'feedbacks', newFb.id), newFb).catch((err) =>
      logAndFlagWriteError(err, OperationType.CREATE, `feedbacks/${newFb.id}`)
    );
  };

  const syncDraftToFirestore = async (draft: ExamDraft) => {
    const payload = stripUndefined({
      ...draft,
      exam: stripUndefined(draft.exam),
      questions: draft.questions.map((q) => stripUndefined(q)),
    });
    try {
      await setDoc(doc(db, 'exam_drafts', draft.userId), payload);
      if (pendingCloudDraftRef.current?.updatedAt === draft.updatedAt) {
        pendingCloudDraftRef.current = null;
      }
    } catch (err) {
      if (isOfflineError(err)) {
        pendingCloudDraftRef.current = draft;
        console.warn('Firestore offline: draft saved locally and will sync when online.');
        return;
      }
      if (isPermissionDeniedError(err)) {
        console.warn('Firestore missing rule for exam_drafts; draft kept in local cache.');
        return;
      }
      console.error('Failed to sync exam draft:', err);
    }
  };

  const handleSaveDraft = (draft: ExamDraft, flushImmediate = false) => {
    safeRemoveStorageItem(getDraftDeletedKey(draft.userId));
    safeSetStorageJson(getDraftStorageKey(draft.userId), draft);
    pendingCloudDraftRef.current = draft;

    if (flushImmediate) {
      if (draftSyncTimerRef.current) {
        clearTimeout(draftSyncTimerRef.current);
        draftSyncTimerRef.current = null;
      }
      void syncDraftToFirestore(draft);
      return;
    }

    if (draftSyncTimerRef.current) {
      clearTimeout(draftSyncTimerRef.current);
    }
    draftSyncTimerRef.current = setTimeout(() => {
      draftSyncTimerRef.current = null;
      if (pendingCloudDraftRef.current) {
        void syncDraftToFirestore(pendingCloudDraftRef.current);
      }
    }, 1500);
  };

  const clearExamDraft = (userId: string) => {
    if (draftSyncTimerRef.current) {
      clearTimeout(draftSyncTimerRef.current);
      draftSyncTimerRef.current = null;
    }
    pendingCloudDraftRef.current = null;
    safeRemoveStorageItem(getDraftStorageKey(userId));
    safeSetStorageItem(getDraftDeletedKey(userId), new Date().toISOString());
    setPendingDraft(null);
    setResumedDraft(null);
    deleteDoc(doc(db, 'exam_drafts', userId))
      .then(() => {
        safeRemoveStorageItem(getDraftDeletedKey(userId));
      })
      .catch((err) => {
        if (!isOfflineError(err) && !isPermissionDeniedError(err)) {
          console.warn('Failed to clear cloud exam draft:', err);
        }
      });
  };

  // Load & reconcile unfinished exam draft from localStorage and Firestore on login/return, plus online flush
  useEffect(() => {
    const userId = currentUser?.id;
    if (!userId) {
      setPendingDraft(null);
      setResumedDraft(null);
      return;
    }

    let isMounted = true;

    const loadDraftForUser = async () => {
      const deletedAt = safeGetStorageItem(getDraftDeletedKey(userId)) || '';
      const rawLocal = safeGetStorageJson<unknown>(getDraftStorageKey(userId), null);
      let localDraft = normalizeExamDraft(rawLocal);
      if (localDraft && deletedAt && localDraft.updatedAt <= deletedAt) {
        localDraft = null;
      }

      if (localDraft && isMounted && !currentExamRef.current) {
        setPendingDraft(localDraft);
      }

      try {
        const snap = await getDoc(doc(db, 'exam_drafts', userId));
        if (!isMounted) return;
        let cloudDraft = snap.exists() ? normalizeExamDraft(snap.data()) : null;
        if (cloudDraft && deletedAt && cloudDraft.updatedAt <= deletedAt) {
          cloudDraft = null;
          // Retry cleaning up old cloud draft once connected
          deleteDoc(doc(db, 'exam_drafts', userId))
            .then(() => safeRemoveStorageItem(getDraftDeletedKey(userId)))
            .catch(() => {});
        }

        let chosen: ExamDraft | null = null;
        if (localDraft && cloudDraft) {
          if (localDraft.updatedAt > cloudDraft.updatedAt) {
            chosen = localDraft;
            void syncDraftToFirestore(localDraft);
          } else {
            chosen = cloudDraft;
            safeSetStorageJson(getDraftStorageKey(userId), cloudDraft);
          }
        } else if (localDraft) {
          chosen = localDraft;
          void syncDraftToFirestore(localDraft);
        } else if (cloudDraft) {
          chosen = cloudDraft;
          safeSetStorageJson(getDraftStorageKey(userId), cloudDraft);
        }

        if (isMounted && !currentExamRef.current) {
          setPendingDraft(chosen);
        }
      } catch (err) {
        if (!isOfflineError(err) && !isPermissionDeniedError(err)) {
          console.warn('Could not load cloud exam draft:', err);
        }
      }
    };

    void loadDraftForUser();

    const handleOnline = () => {
      const pendingLocal = pendingCloudDraftRef.current || normalizeExamDraft(safeGetStorageJson<unknown>(getDraftStorageKey(userId), null));
      const deletedAt = safeGetStorageItem(getDraftDeletedKey(userId));
      if (pendingLocal && (!deletedAt || pendingLocal.updatedAt > deletedAt)) {
        void syncDraftToFirestore(pendingLocal);
      } else if (deletedAt) {
        deleteDoc(doc(db, 'exam_drafts', userId))
          .then(() => safeRemoveStorageItem(getDraftDeletedKey(userId)))
          .catch(() => {});
      }
    };

    window.addEventListener('online', handleOnline);
    return () => {
      isMounted = false;
      window.removeEventListener('online', handleOnline);
    };
  }, [currentUser?.id]);

  const handleUpdateExamPeriods = async (newPeriods: ExamPeriod[]) => {
    lastLocalPeriodReorderRef.current = Date.now();
    const normalizedPeriods = newPeriods.map((p) =>
      stripUndefined({
        ...p,
        startDate: p.startDate ?? '',
        endDate: p.endDate ?? '',
      })
    );
    const oldById = new Map<string, ExamPeriod>(examPeriods.map((p) => [p.id, p]));
    const newIds = new Set(normalizedPeriods.map((p) => p.id));
    const removedIds = examPeriods.filter((p) => !newIds.has(p.id)).map((p) => p.id);
    const changedPeriods = normalizedPeriods.filter((p) => {
      const prev = oldById.get(p.id);
      return !prev || JSON.stringify(prev) !== JSON.stringify(p);
    });

    setExamPeriods(sortExamPeriodsByLatest(normalizedPeriods, questions));

    try {
      const batch = writeBatch(db);
      changedPeriods.forEach((p) => batch.set(doc(db, 'exam_periods', p.id), stripUndefined(p)));
      removedIds.forEach((id) => batch.delete(doc(db, 'exam_periods', id)));
      await batch.commit();
      setCloudSyncError(null);
    } catch (err) {
      logAndFlagWriteError(err, OperationType.WRITE, 'exam_periods');
    }
  };

  const handleReorderExamPeriods = async (newPeriods: ExamPeriod[]) => {
    lastLocalPeriodReorderRef.current = Date.now();
    const orderedPeriods = newPeriods.map((p, idx) =>
      stripUndefined({
        ...p,
        startDate: p.startDate ?? '',
        endDate: p.endDate ?? '',
        order: idx,
      })
    );
    setExamPeriods(orderedPeriods);
    safeSetStorageJson('aquiz_exam_periods', orderedPeriods);
    try {
      const batch = writeBatch(db);
      orderedPeriods.forEach((p) => {
        batch.set(doc(db, 'exam_periods', p.id), stripUndefined(p));
      });
      await batch.commit();
      setCloudSyncError(null);
    } catch (err) {
      logAndFlagWriteError(err, OperationType.UPDATE, 'exam_periods/reorder');
    }
  };

  const handleStartExam = (exam: Exam, periodId?: string) => {
    if (isUserUnactivated(currentUser)) {
      setActivationNotice(
        'Tài khoản của bạn chưa được kích hoạt. Vui lòng nhập mã kích hoạt đã gửi đến email.'
      );
      setIsActivationModalOpen(true);
      return;
    }
    const resolvedPeriodId = periodId || exam.periodId || getDefaultActivePeriodId(examPeriods) || undefined;
    const targetPeriod = examPeriods.find((p) => p.id === resolvedPeriodId);
    if (targetPeriod?.status === 'closed') {
      void showAlert({
        title: 'Đợt ôn thi đã đóng',
        message: 'Đợt ôn thi này hiện đang ở trạng thái Đã đóng nên không thể vào ôn tập.',
        tone: 'warning',
      });
      return;
    }
    if (!currentUser) {
      setPendingExam(exam);
      setPendingPeriodId(resolvedPeriodId);
      setIsAuthOpen(true);
      return;
    }
    setActivePracticePeriodId(resolvedPeriodId);
    setConfigExam(exam);
    setLastAttempt(null);
  };

  const handleUpdateMockExamConfigs = async (newConfigs: MockExamConfig[]) => {
    const cleanConfigs = JSON.parse(JSON.stringify(newConfigs)) as MockExamConfig[];
    lastLocalMockUpdateRef.current = Date.now();
    setMockExamConfigs(cleanConfigs);
    try {
      await setDoc(
        doc(db, 'system_meta', 'mock_exams'),
        {
          items: cleanConfigs,
          itemsPerRow: mockExamsPerRow,
          updatedAt: new Date().toISOString(),
        },
        { merge: true }
      );
      setCloudSyncError(null);
    } catch (err) {
      logAndFlagWriteError(err, OperationType.WRITE, 'system_meta/mock_exams');
    }
  };

  const handleUpdateMockExamsPerRow = async (perRow: MockExamsPerRow) => {
    const cleanPerRow = normalizeMockPerRow(perRow);
    const cleanConfigs = JSON.parse(JSON.stringify(mockExamConfigs)) as MockExamConfig[];
    lastLocalMockUpdateRef.current = Date.now();
    setMockExamsPerRow(cleanPerRow);
    try {
      await setDoc(
        doc(db, 'system_meta', 'mock_exams'),
        {
          items: cleanConfigs,
          itemsPerRow: cleanPerRow,
          practiceItemsPerRow: practiceExamsPerRow,
          updatedAt: new Date().toISOString(),
        },
        { merge: true }
      );
      setCloudSyncError(null);
    } catch (err) {
      logAndFlagWriteError(err, OperationType.WRITE, 'system_meta/mock_exams');
    }
  };

  const handleUpdatePracticeExamsPerRow = async (perRow: MockExamsPerRow) => {
    const cleanPerRow = normalizeMockPerRow(perRow);
    const cleanConfigs = JSON.parse(JSON.stringify(mockExamConfigs)) as MockExamConfig[];
    lastLocalMockUpdateRef.current = Date.now();
    setPracticeExamsPerRow(cleanPerRow);
    try {
      await setDoc(
        doc(db, 'system_meta', 'mock_exams'),
        {
          items: cleanConfigs,
          itemsPerRow: mockExamsPerRow,
          practiceItemsPerRow: cleanPerRow,
          updatedAt: new Date().toISOString(),
        },
        { merge: true }
      );
      setCloudSyncError(null);
    } catch (err) {
      logAndFlagWriteError(err, OperationType.WRITE, 'system_meta/mock_exams');
    }
  };

  const handleUpdateGeneralGroups = async (newGroups: GeneralKnowledgeGroup[]) => {
    const cleanGroups = JSON.parse(JSON.stringify(newGroups)) as GeneralKnowledgeGroup[];
    setGeneralGroups(cleanGroups);
    try {
      await setDoc(doc(db, 'system_meta', 'general_groups'), {
        items: cleanGroups,
        updatedAt: new Date().toISOString(),
      });
      setCloudSyncError(null);
    } catch (err) {
      logAndFlagWriteError(err, OperationType.WRITE, 'system_meta/general_groups');
    }
  };

  const handleSelectUserSkin = async (skinId: string | null) => {
    if (!currentUser) return;
    if (!skinId) {
      const { selectedSkinId: _removed, ...rest } = currentUser;
      const updatedUser: User = { ...rest };
      setCurrentUser(updatedUser);
      setUsers((prev) =>
        prev.map((u) => {
          if (u.id !== currentUser.id) return u;
          const { selectedSkinId: _uRemoved, ...uRest } = u;
          return { ...uRest };
        })
      );
      try {
        await updateDoc(doc(db, 'users', currentUser.id), {
          selectedSkinId: deleteField(),
        });
        setCloudSyncError(null);
      } catch (err) {
        logAndFlagWriteError(err, OperationType.UPDATE, `users/${currentUser.id}`);
      }
      return;
    }

    const targetId =
      skinId === DEFAULT_SKIN_ID || skins.some((s) => s.id === skinId)
        ? skinId
        : DEFAULT_SKIN_ID;
    const updatedUser: User = { ...currentUser, selectedSkinId: targetId };
    setCurrentUser(updatedUser);
    setUsers((prev) =>
      prev.map((u) => (u.id === currentUser.id ? { ...u, selectedSkinId: targetId } : u))
    );
    try {
      await updateDoc(doc(db, 'users', currentUser.id), {
        selectedSkinId: targetId,
      });
      setCloudSyncError(null);
    } catch (err) {
      logAndFlagWriteError(err, OperationType.UPDATE, `users/${currentUser.id}`);
    }
  };

  const handleUpdateSkins = async (nextSkins: AqSkin[], nextActiveId: string): Promise<boolean> => {
    const cleanSkins = normalizeSkinsList(nextSkins);
    const safeActiveId = nextActiveId || DEFAULT_SKIN_ID;
    setSkins(cleanSkins);
    setActiveSkinId(safeActiveId);
    const firestoreItems = cleanSkins.map((s) => {
      if (s.id === DEFAULT_SKIN_ID && !hasCustomSkinOverrides(s)) {
        return { id: DEFAULT_SKIN_ID, name: s.name || DEFAULT_SKIN.name, isBuiltIn: true };
      }
      return s;
    });
    try {
      await setDoc(doc(db, 'system_meta', 'skins'), {
        activeSkinId: safeActiveId,
        items: firestoreItems,
        updatedAt: new Date().toISOString(),
      });
      setSkinSyncLocalOnly(false);
      return true;
    } catch (err) {
      if (isPermissionDeniedError(err)) {
        setSkinSyncLocalOnly(true);
      } else {
        logAndFlagWriteError(err, OperationType.WRITE, 'system_meta/skins');
      }
      return false;
    }
  };

  const handleSaveDemoSkin = async (
    updatedSkin: AqSkin,
    setAsSystemDefault: boolean
  ): Promise<boolean> => {
    const ordered = getOrderedSkins(skins);
    const exists = ordered.some((s) => s.id === updatedSkin.id);
    const nextSkins = exists
      ? ordered.map((s) => (s.id === updatedSkin.id ? updatedSkin : s))
      : [...ordered, updatedSkin];
    const nextActiveId = setAsSystemDefault ? updatedSkin.id : activeSkinId;
    const synced = await handleUpdateSkins(nextSkins, nextActiveId);
    setDemoSkin(updatedSkin);
    return synced;
  };

  const handleUpdateDonateQr = async (dataUrl: string): Promise<boolean> => {
    const cleanUrl = dataUrl || '';
    setDonateQrUrl(cleanUrl);
    safeSetStorageItem('aquiz_donate_qr', cleanUrl);
    try {
      await setDoc(doc(db, 'system_meta', 'donate'), {
        qrImageDataUrl: cleanUrl,
        updatedAt: new Date().toISOString(),
      });
      setDonateSyncLocalOnly(false);
      return true;
    } catch (err) {
      if (isPermissionDeniedError(err)) {
        setDonateSyncLocalOnly(true);
      } else {
        logAndFlagWriteError(err, OperationType.WRITE, 'system_meta/donate');
      }
      return false;
    }
  };

  const handleStartMockConfig = (config: MockExamConfig, specializedExamId?: string) => {
    if (isUserUnactivated(currentUser)) {
      setActivationNotice(
        'Tài khoản của bạn chưa được kích hoạt. Vui lòng nhập mã kích hoạt đã gửi đến email.'
      );
      setIsActivationModalOpen(true);
      return;
    }
    if ((config.status || 'active') === 'closed') {
      void showAlert({
        title: 'Kỳ thi thử đã đóng',
        message: 'Kỳ thi thử này hiện đang ở trạng thái Đã đóng nên không thể vào thi.',
        tone: 'warning',
      });
      return;
    }
    if (!currentUser) {
      setIsAuthOpen(true);
      return;
    }

    const specExamId =
      specializedExamId ||
      config.examIds?.[0] ||
      config.specializedGroups?.[0]?.examIds?.[0];

    const matchedGroup =
      config.specializedGroups?.find((g) => (g.examIds || []).includes(specExamId || '')) ||
      config.specializedGroups?.[0];

    const liveGeneralGroup = matchedGroup
      ? generalGroups.find((g) => g.id === matchedGroup.generalGroupId)
      : undefined;

    const specTargetCount =
      matchedGroup?.specializedQuestions ??
      config.structureBreakdown?.specializedQuestions ??
      75;

    const genTargetCount =
      liveGeneralGroup?.generalQuestions ??
      matchedGroup?.generalQuestions ??
      config.structureBreakdown?.generalQuestions ??
      25;

    const topicsBreakdown =
      liveGeneralGroup?.topicsBreakdown ??
      matchedGroup?.generalTopicsBreakdown ??
      config.structureBreakdown?.generalTopicsBreakdown;

    const specExamObj = specExamId ? exams.find((e) => e.id === specExamId) : undefined;
    const specQuestions = specExamObj
      ? getQuestionsForMockPool(questions, specExamObj, config.sourcePeriodId, examPeriods)
      : [];
    const shuffledSpec = [...specQuestions].sort(() => 0.5 - Math.random());
    const pickedSpec = shuffledSpec.slice(0, specTargetCount);

    const generalExamIds =
      config.generalExamIds && config.generalExamIds.length > 0
        ? config.generalExamIds
        : exams.filter((e) => e.isGeneral).map((e) => e.id);
    const generalExamsPool = exams.filter((e) => generalExamIds.includes(e.id));
    const generalQuestions = generalExamsPool.flatMap((gEx) =>
      getQuestionsForMockPool(questions, gEx, config.sourcePeriodId, examPeriods)
    );

    const pickedGen: Question[] = [];
    const usedGenIds = new Set<string>();

    if (topicsBreakdown && Object.keys(topicsBreakdown).length > 0) {
      Object.entries(topicsBreakdown).forEach(([topic, count]) => {
        if (pickedGen.length >= genTargetCount || !count || count <= 0) return;
        const matchedGeneralExam = findMatchingExamByTopic(topic, generalExamsPool);
        let matchingPool: Question[] = [];

        if (matchedGeneralExam) {
          matchingPool = generalQuestions
            .filter((q) => !usedGenIds.has(q.id) && q.examId === matchedGeneralExam.id)
            .sort(() => 0.5 - Math.random());
        } else {
          const normTopic = topic.toLowerCase().trim();
          matchingPool = generalQuestions
            .filter((q) => !usedGenIds.has(q.id))
            .filter((q) => {
              const cat = (q.category || '').toLowerCase().trim();
              return cat && (cat === normTopic || cat.includes(normTopic) || normTopic.includes(cat));
            })
            .sort(() => 0.5 - Math.random());
        }

        const take = Math.min(count, genTargetCount - pickedGen.length, matchingPool.length);
        for (let i = 0; i < take; i++) {
          pickedGen.push(matchingPool[i]);
          usedGenIds.add(matchingPool[i].id);
        }
      });
    }

    if (pickedGen.length < genTargetCount) {
      const remainingPool = generalQuestions
        .filter((q) => !usedGenIds.has(q.id))
        .sort(() => 0.5 - Math.random());
      const needed = genTargetCount - pickedGen.length;
      pickedGen.push(...remainingPool.slice(0, needed));
    }

    const combinedQuestions = [...pickedSpec, ...pickedGen].sort(() => 0.5 - Math.random());

    const timeLimit = config.timeLimitMinutes && config.timeLimitMinutes > 0 ? config.timeLimitMinutes : 45;
    const passingScore = config.passingScore ?? 50;
    const cleanAudience = (config.targetAudience || '').replace(/^[+\-]\s*/, '');
    const specializedExamObj = exams.find((e) => e.id === specExamId);
    const baseTitle = config.title || `Thi thử: ${cleanAudience}`;
    const title = specializedExamObj ? `${baseTitle} (${specializedExamObj.title})` : baseTitle;

    const mockPeriodTitle =
      config.periodTitle !== undefined
        ? config.periodTitle || examPeriods.find((p) => p.id === config.periodId)?.title || ''
        : examPeriods.find((p) => p.id === config.periodId)?.title || '';

    const mockExamObj: Exam = {
      id: `mock_${config.id}_${Date.now()}`,
      title,
      code: `TT_${config.id.substring(Math.max(0, config.id.length - 4))}`,
      description: `Kỳ thi thử trực tuyến dành cho ${cleanAudience}`,
      category: 'Thi thử',
      targetAudience: config.targetAudience,
      audienceLabel: config.title || cleanAudience,
      subjectTitle: specializedExamObj?.title || baseTitle,
      timeLimitMinutes: timeLimit,
      passingScore,
      totalQuestions: combinedQuestions.length,
      createdAt: new Date().toISOString().split('T')[0],
      periodId: config.periodId,
      periodTitle: mockPeriodTitle,
      structure: {
        targetAudience: config.targetAudience,
        format: `Thi thử trực tuyến (${timeLimit} phút / ${combinedQuestions.length} câu)`,
        totalQuestions: combinedQuestions.length,
        timeLimitMinutes: timeLimit,
        passingScore,
        breakdown: {
          specializedQuestions: pickedSpec.length,
          generalQuestions: pickedGen.length,
        },
      },
    };

    if (currentUser) {
      clearExamDraft(currentUser.id);
    }
    setActivePracticePeriodId(undefined);
    setActiveCustomQuestions(combinedQuestions);
    setActiveCustomTimeLimit(timeLimit);
    setActiveShowCorrectOnSelect(false);
    setCurrentExam(mockExamObj);
    setLastCompletedExam(null);
    setLastAttempt(null);
  };

  const handleFinishExam = (attempt: TestAttempt) => {
    clearExamDraft(attempt.userId);
    setAttempts((prev) => [attempt, ...prev]);
    setLastCompletedExam(currentExam);
    setLastAttempt(attempt);
    setCurrentExam(null);
    setDoc(doc(db, 'attempts', attempt.id), attempt).catch((err) =>
      logAndFlagWriteError(err, OperationType.CREATE, `attempts/${attempt.id}`)
    );
  };

  const handleAddExam = async (newExam: Exam) => {
    const cleanExam = stripUndefined({ ...newExam, order: 0 });
    const updatedExams = [cleanExam, ...exams.map((e, idx) => ({ ...e, order: idx + 1 }))];
    setExams(updatedExams);
    try {
      await setDoc(doc(db, 'exams', cleanExam.id), cleanExam);
      if (updatedExams.length > 1) {
        const batch = writeBatch(db);
        updatedExams.slice(1).forEach((ex) => {
          const sanitizedTime = Number.isFinite(Number(ex.timeLimitMinutes)) ? Math.max(0, Number(ex.timeLimitMinutes)) : 0;
          const sanitized = stripUndefined({
            ...ex,
            timeLimitMinutes: sanitizedTime,
            structure: {
              ...ex.structure,
              timeLimitMinutes: Number.isFinite(Number(ex.structure?.timeLimitMinutes))
                ? Math.max(0, Number(ex.structure.timeLimitMinutes))
                : sanitizedTime,
            },
          });
          batch.set(doc(db, 'exams', ex.id), sanitized);
        });
        await batch.commit();
      }
      setCloudSyncError(null);
    } catch (err) {
      logAndFlagWriteError(err, OperationType.CREATE, `exams/${cleanExam.id}`);
    }
  };

  const handleReorderExams = async (newExams: Exam[]) => {
    lastLocalReorderRef.current = Date.now();
    const orderedExams = newExams.map((ex, idx) => ({ ...ex, order: idx }));
    setExams(orderedExams);
    safeSetStorageJson('aquiz_exams', orderedExams);
    try {
      const batch = writeBatch(db);
      orderedExams.forEach((ex) => {
        batch.set(doc(db, 'exams', ex.id), stripUndefined(ex));
      });
      await batch.commit();
      setCloudSyncError(null);
    } catch (err) {
      logAndFlagWriteError(err, OperationType.UPDATE, 'exams/reorder');
    }
  };

  const handleUpdateExam = async (updatedExam: Exam) => {
    const cleanExam = stripUndefined(updatedExam);
    setExams((prev) => prev.map((e) => (e.id === cleanExam.id ? cleanExam : e)));
    try {
      await setDoc(doc(db, 'exams', cleanExam.id), cleanExam);
      setCloudSyncError(null);
    } catch (err) {
      logAndFlagWriteError(err, OperationType.UPDATE, `exams/${cleanExam.id}`);
    }
  };

  const handleUpdateAudiences = async (newAudiences: string[]) => {
    setAudienceOptions(newAudiences);
    try {
      await setDoc(doc(db, 'system_meta', 'audiences'), {
        items: newAudiences,
        updatedAt: new Date().toISOString(),
      });
      setCloudSyncError(null);
    } catch (err) {
      logAndFlagWriteError(err, OperationType.WRITE, 'system_meta/audiences');
    }
  };

  const handleDeleteExam = async (examId: string) => {
    const removedQuestionIds = questions.filter((q) => q.examId === examId).map((q) => q.id);
    setExams((prev) => prev.filter((e) => e.id !== examId));
    setQuestions((prev) => prev.filter((q) => q.examId !== examId));

    try {
      await deleteDoc(doc(db, 'exams', examId));
      for (let i = 0; i < removedQuestionIds.length; i += 450) {
        const batch = writeBatch(db);
        removedQuestionIds.slice(i, i + 450).forEach((qId) => {
          batch.delete(doc(db, 'questions', qId));
        });
        await batch.commit();
      }
      setCloudSyncError(null);
    } catch (err) {
      logAndFlagWriteError(err, OperationType.DELETE, `exams/${examId}`);
    }
  };

  const handleDeleteAttempt = async (attemptId: string) => {
    const confirmed = await showConfirm({
      title: 'Xác nhận xóa kết quả thi',
      message: 'Bạn có chắc chắn muốn xóa dữ liệu kết quả thi này?',
      confirmLabel: 'Xóa',
      tone: 'danger',
    });
    if (confirmed) {
      const delIds = safeGetStorageJson<string[]>('aquiz_deleted_attempt_ids', []);
      const nextDeleted = [...delIds, attemptId];
      safeSetStorageJson('aquiz_deleted_attempt_ids', nextDeleted);
      setDeletedAttemptIds(nextDeleted);

      const updated = attempts.filter((att) => att.id !== attemptId);
      setAttempts(updated);
      safeSetStorageJson('aquiz_attempts', updated);
      try {
        await deleteDoc(doc(db, 'attempts', attemptId));
      } catch (err) {
        logAndFlagWriteError(err, OperationType.DELETE, `attempts/${attemptId}`);
      }
    }
  };

  const handleDeleteUser = async (userId: string) => {
    const target = users.find((u) => u.id === userId);
    if (target?.email.toLowerCase() === ROOT_ADMIN_EMAIL) {
      await showAlert({
        title: 'Không thể xóa',
        message: 'Không thể xóa tài khoản Quản trị viên gốc hệ thống!',
        tone: 'warning',
      });
      return;
    }
    if (currentUser?.id === userId) {
      await showAlert({
        title: 'Không thể xóa',
        message: 'Bạn không thể xóa chính tài khoản đang đăng nhập của mình!',
        tone: 'warning',
      });
      return;
    }
    const confirmed = await showConfirm({
      title: 'Xác nhận xóa tài khoản',
      message: `Bạn có chắc chắn muốn xóa tài khoản "${target?.fullName || target?.email || userId}"?`,
      confirmLabel: 'Xóa',
      tone: 'danger',
    });
    if (confirmed) {
      setUsers((prev) => prev.filter((u) => u.id !== userId));
      deleteDoc(doc(db, 'users', userId)).catch((err) =>
        logAndFlagWriteError(err, OperationType.DELETE, `users/${userId}`)
      );

      if (target?.email) {
        try {
          const token = await getCallerAuthToken();
          if (token) {
            const resp = await fetch(apiUrl('/api/auth/admin-delete-user'), {
              method: 'POST',
              headers: {
                'Content-Type': 'application/json',
                Authorization: `Bearer ${token}`,
              },
              body: JSON.stringify({ email: target.email }),
            });
            const data = (await resp.json().catch(() => null)) as {
              success?: boolean;
              authDeleted?: boolean;
              authDeleteReason?: 'missing_credentials' | 'not_found' | 'failed';
            } | null;

            if (resp.ok && data?.success && data.authDeleted === false) {
              if (data.authDeleteReason === 'missing_credentials') {
                await showAlert({
                  title: 'Đã xóa khỏi danh sách tài khoản',
                  message: `Hồ sơ "${target.email}" đã được xóa khỏi hệ thống nhưng máy chủ chưa được cấu hình khóa FIREBASE_SERVICE_ACCOUNT_JSON nên chưa thể tự xóa trong Firebase Authentication. Nếu muốn đăng ký lại bằng email này, vui lòng xóa thêm "${target.email}" trong Firebase Console → Authentication → Users (hoặc cấu hình FIREBASE_SERVICE_ACCOUNT_JSON trên máy chủ để xóa tự động).`,
                  tone: 'warning',
                });
              } else if (data.authDeleteReason === 'failed') {
                await showAlert({
                  title: 'Chưa xóa được trong Authentication',
                  message: `Hồ sơ "${target.email}" đã bị xóa khỏi danh sách nhưng việc xóa trong Firebase Authentication thất bại. Vui lòng kiểm tra và xóa thủ công email này trong Firebase Console → Authentication → Users.`,
                  tone: 'warning',
                });
              }
            }
          }
        } catch {
          await showAlert({
            title: 'Đã xóa khỏi danh sách tài khoản',
            message: `Hồ sơ "${target.email}" đã được xóa khỏi danh sách nhưng không kết nối được máy chủ để xóa trong Firebase Authentication. Vui lòng xóa thêm trong Firebase Console → Authentication → Users nếu cần đăng ký lại email này.`,
            tone: 'warning',
          });
        }
      }
    }
  };

  const handleMarkFeedbackRead = async (feedbackId: string) => {
    setFeedbacks((prev) =>
      prev.map((f) => (f.id === feedbackId ? { ...f, status: 'resolved' } : f))
    );
    setNewFeedbackToast((prev) => (prev?.id === feedbackId ? null : prev));
    try {
      await updateDoc(doc(db, 'feedbacks', feedbackId), {
        status: 'resolved',
      });
      setCloudSyncError(null);
    } catch (err) {
      logAndFlagWriteError(err, OperationType.UPDATE, `feedbacks/${feedbackId}`);
    }
  };

  const handleDeleteFeedback = async (feedbackId: string) => {
    const confirmed = await showConfirm({
      title: 'Xác nhận xóa góp ý',
      message: 'Bạn có chắc chắn muốn xóa tin nhắn này?',
      confirmLabel: 'Xóa',
      tone: 'danger',
    });
    if (confirmed) {
      setFeedbacks((prev) => prev.filter((f) => f.id !== feedbackId));
      setNewFeedbackToast((prev) => (prev?.id === feedbackId ? null : prev));
      deleteDoc(doc(db, 'feedbacks', feedbackId)).catch((err) =>
        logAndFlagWriteError(err, OperationType.DELETE, `feedbacks/${feedbackId}`)
      );
    }
  };

  const handleUpdateQuestions = async (newQuestions: Question[]) => {
    const oldById = new Map<string, Question>(questions.map((q) => [q.id, q]));
    const newIds = new Set(newQuestions.map((q) => q.id));
    const removedIds = questions.filter((q) => !newIds.has(q.id)).map((q) => q.id);
    const changedQuestions = newQuestions.filter((q) => {
      const prev = oldById.get(q.id);
      return !prev || JSON.stringify(prev) !== JSON.stringify(q);
    });

    setQuestions(newQuestions);

    try {
      const ops: Array<{ type: 'set'; q: Question } | { type: 'delete'; id: string }> = [
        ...removedIds.map((id) => ({ type: 'delete' as const, id })),
        ...changedQuestions.map((q) => ({ type: 'set' as const, q })),
      ];

      for (let i = 0; i < ops.length; i += 450) {
        const batch = writeBatch(db);
        ops.slice(i, i + 450).forEach((op) => {
          if (op.type === 'delete') {
            batch.delete(doc(db, 'questions', op.id));
          } else {
            batch.set(doc(db, 'questions', op.q.id), op.q);
          }
        });
        await batch.commit();
      }
      setCloudSyncError(null);
    } catch (err) {
      logAndFlagWriteError(err, OperationType.WRITE, 'questions');
      handleFirestoreError(err, OperationType.WRITE, 'questions');
    }
  };

  return (
    <div className="min-h-screen w-full bg-gray-50 text-gray-900 flex flex-col font-sans selection:bg-[#b22222] selection:text-white">
      <Navbar
        currentUser={currentUser}
        activeTab={activeTab}
        setActiveTab={(tab) => {
          const hadActiveExam = Boolean(currentExam);
          setActiveTab(tab);
          setCurrentExam(null);
          setResumedDraft(null);
          setLastAttempt(null);
          setLastCompletedExam(null);
          setActivePracticePeriodId(undefined);
          setActiveCustomQuestions(undefined);
          setActiveCustomTimeLimit(undefined);
          setActiveShowCorrectOnSelect(false);
          if (hadActiveExam && currentUser) {
            const latestLocal = normalizeExamDraft(
              safeGetStorageJson<unknown>(getDraftStorageKey(currentUser.id), null)
            );
            if (latestLocal) {
              setPendingDraft(latestLocal);
            }
          }
        }}
        skins={skins}
        systemSkinId={activeSkinId}
        userSelectedSkinId={userSelectedSkinId}
        demoSkin={currentUser?.role === 'admin' ? demoSkin : null}
        onSelectSkin={handleSelectUserSkin}
        onOpenAuth={() => setIsAuthOpen(true)}
        onOpenProfile={() => setIsProfileOpen(true)}
        onOpenFeedback={() => setIsFeedbackOpen(true)}
        onLogout={handleLogout}
        unreadFeedbackCount={currentUser?.role === 'admin' ? unreadFeedbackCount : 0}
      />

      <main className="flex-grow w-full min-w-0 overflow-x-clip">
        {isUserUnactivated(currentUser) && (
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-4">
            <div className="bg-amber-50 border border-amber-300 text-amber-950 rounded-xl px-4 py-3 text-xs sm:text-sm flex flex-col sm:flex-row sm:items-center justify-between gap-3 shadow-xs">
              <div className="flex items-start sm:items-center gap-2.5">
                <AlertTriangle className="w-4 h-4 text-amber-600 shrink-0 mt-0.5 sm:mt-0" />
                <span>
                  Tài khoản <b>{currentUser?.email}</b> hiện <b>chưa kích hoạt</b> nên chưa thể truy cập các nội dung học tập, ôn thi.
                </span>
              </div>
              <button
                type="button"
                onClick={() => setIsActivationModalOpen(true)}
                className="bg-[#b22222] hover:bg-[#991b1b] text-white font-bold px-3.5 py-1.5 rounded-lg text-xs shrink-0 self-start sm:self-auto transition-colors"
              >
                Kích hoạt tài khoản
              </button>
            </div>
          </div>
        )}
        {cloudSyncError && (
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-4">
            <div className="bg-amber-50 border border-amber-300 text-amber-900 rounded-xl px-4 py-3 text-xs flex items-center justify-between gap-3">
              <span>{cloudSyncError}</span>
              <button
                type="button"
                onClick={() => setCloudSyncError(null)}
                className="text-amber-800 hover:text-amber-950 font-bold shrink-0 px-2 py-1"
              >
                Đóng
              </button>
            </div>
          </div>
        )}
        {currentExam && currentUser && !isUserUnactivated(currentUser) ? (
          <ExamRoom
            key={resumedDraft ? `resume_${resumedDraft.updatedAt}` : currentExam.id}
            exam={currentExam}
            questions={questions}
            currentUser={currentUser}
            examPeriods={examPeriods}
            selectedPeriodId={activePracticePeriodId}
            initialDraft={resumedDraft}
            onSaveDraft={currentExam.id === '__demo_practice__' ? undefined : handleSaveDraft}
            onFinishExam={handleFinishExam}
            onCancel={() => {
              if (currentExam.id !== '__demo_practice__') {
                clearExamDraft(currentUser.id);
              }
              setCurrentExam(null);
              setActivePracticePeriodId(undefined);
              setActiveCustomQuestions(undefined);
              setActiveCustomTimeLimit(undefined);
              setActiveShowCorrectOnSelect(false);
            }}
            customQuestions={activeCustomQuestions}
            customTimeLimit={activeCustomTimeLimit}
            showCorrectOnSelect={activeShowCorrectOnSelect}
          />
        ) : lastAttempt && currentUser ? (
          <ExamResult
            attempt={lastAttempt}
            exam={lastCompletedExam || exams.find((e) => e.id === lastAttempt.examId) || exams[0]}
            questions={questions}
            customQuestions={activeCustomQuestions}
            examPeriods={examPeriods}
            currentUser={currentUser}
            onBackToHome={() => {
              setLastAttempt(null);
              setLastCompletedExam(null);
              setActivePracticePeriodId(undefined);
              setActiveCustomQuestions(undefined);
              setActiveCustomTimeLimit(undefined);
              setActiveShowCorrectOnSelect(false);
            }}
          />
        ) : activeTab === 'admin' && currentUser?.role === 'admin' && !isUserUnactivated(currentUser) ? (
          <AdminPanel
            exams={exams}
            questions={questions}
            users={users}
            attempts={attempts}
            feedbacks={feedbacks}
            examPeriods={examPeriods}
            audienceOptions={audienceOptions}
            mockExamConfigs={mockExamConfigs}
            generalGroups={generalGroups}
            onAddExam={handleAddExam}
            onUpdateExam={handleUpdateExam}
            onUpdateQuestions={handleUpdateQuestions}
            onDeleteExam={handleDeleteExam}
            onUpdateUsers={handleUpdateUsers}
            onDeleteUser={handleDeleteUser}
            onToggleUserActivation={handleToggleUserActivation}
            onAdminResetUserPassword={handleAdminResetUserPassword}
            onDeleteFeedback={handleDeleteFeedback}
            onMarkFeedbackRead={handleMarkFeedbackRead}
            requestedTab={adminRequestedTab}
            onClearRequestedTab={() => setAdminRequestedTab(null)}
            onUpdateExamPeriods={handleUpdateExamPeriods}
            onReorderExamPeriods={handleReorderExamPeriods}
            onUpdateAudiences={handleUpdateAudiences}
            onReorderExams={handleReorderExams}
            onUpdateMockExamConfigs={handleUpdateMockExamConfigs}
            mockExamsPerRow={mockExamsPerRow}
            onUpdateMockExamsPerRow={handleUpdateMockExamsPerRow}
            practiceExamsPerRow={practiceExamsPerRow}
            onUpdatePracticeExamsPerRow={handleUpdatePracticeExamsPerRow}
            onUpdateGeneralGroups={handleUpdateGeneralGroups}
            onDeleteAttempt={handleDeleteAttempt}
            skins={skins}
            activeSkinId={activeSkinId}
            onUpdateSkins={handleUpdateSkins}
            onStartSkinDemo={(skin) => setDemoSkin(skin)}
            skinSyncLocalOnly={skinSyncLocalOnly}
            donateQrUrl={donateQrUrl}
            onUpdateDonateQr={handleUpdateDonateQr}
            donateSyncLocalOnly={donateSyncLocalOnly}
          />
        ) : (activeTab === 'periods' || activeTab === 'history') && isUserUnactivated(currentUser) ? (
          <div className="max-w-xl mx-auto px-4 py-14">
            <div className="bg-white rounded-2xl border border-amber-200 shadow-sm p-8 text-center space-y-4">
              <div className="w-12 h-12 rounded-2xl bg-amber-100 text-amber-700 flex items-center justify-center mx-auto">
                <AlertTriangle className="w-6 h-6" />
              </div>
              <h2 className="text-lg font-black text-gray-900">Tài khoản chưa được kích hoạt</h2>
              <p className="text-sm text-gray-600 leading-relaxed">
                Bạn cần nhập mã kích hoạt đã gửi đến email <b>{currentUser?.email}</b>.
              </p>
              <div className="flex items-center justify-center gap-3 pt-2">
                <button
                  type="button"
                  onClick={() => setActiveTab('home')}
                  className="px-4 py-2 rounded-xl border border-gray-300 text-gray-700 font-bold text-xs hover:bg-gray-50 transition-colors"
                >
                  Về trang chủ
                </button>
                <button
                  type="button"
                  onClick={() => setIsActivationModalOpen(true)}
                  className="px-5 py-2 rounded-xl bg-[#b22222] hover:bg-[#991b1b] text-white font-bold text-xs shadow-sm transition-colors"
                >
                  Nhập mã kích hoạt
                </button>
              </div>
            </div>
          </div>
        ) : activeTab === 'periods' ? (
          <ExamPeriodsView
            examPeriods={examPeriods}
            exams={exams}
            currentUser={currentUser}
            mockExamConfigs={mockExamConfigs}
            generalGroups={generalGroups}
            onStartExam={handleStartExam}
            onStartMockConfig={handleStartMockConfig}
            onOpenAuth={() => setIsAuthOpen(true)}
            onBackToHome={() => setActiveTab('home')}
          />
        ) : activeTab === 'history' && currentUser ? (
          <HistoryView
            attempts={attempts}
            currentUser={currentUser}
            onBackToHome={() => setActiveTab('home')}
            exams={exams}
            examPeriods={examPeriods}
            mockExamConfigs={mockExamConfigs}
            onDeleteAttempt={handleDeleteAttempt}
          />
        ) : (
          <Home
            exams={exams}
            questions={questions}
            currentUser={currentUser}
            audienceOptions={audienceOptions}
            mockExamConfigs={mockExamConfigs}
            mockExamsPerRow={mockExamsPerRow}
            practiceExamsPerRow={practiceExamsPerRow}
            examPeriods={examPeriods}
            generalGroups={generalGroups}
            isAccountUnactivated={isUserUnactivated(currentUser)}
            onRequireActivation={() => setIsActivationModalOpen(true)}
            onStartExam={handleStartExam}
            onStartMockConfig={handleStartMockConfig}
            onOpenAuth={() => setIsAuthOpen(true)}
          />
        )}
      </main>

      {/* Footer */}
      <footer className="bg-white border-t border-gray-200 py-3 text-center text-xs text-gray-500">
        <div className="flex flex-col sm:flex-row items-center justify-center gap-1 sm:gap-3">
          <p>© 2026 AQuiz.online</p>
          <span className="hidden sm:inline text-gray-300">•</span>
          <p>
            Lượt truy cập:{' '}
            <span className="font-bold text-gray-700">
              {visitCount !== null ? visitCount.toLocaleString('vi-VN') : ''}
            </span>
          </p>
        </div>
      </footer>

      {configExam && (
        <ExamConfigModal
          exam={configExam}
          allQuestions={questions}
          examPeriods={examPeriods}
          selectedPeriodId={activePracticePeriodId}
          onStartConfiguredExam={(cfgQuestions, timeLimit, showCorrect) => {
            if (currentUser) {
              clearExamDraft(currentUser.id);
            }
            setActiveCustomQuestions(cfgQuestions);
            setActiveCustomTimeLimit(timeLimit);
            setActiveShowCorrectOnSelect(showCorrect);
            setCurrentExam(configExam);
            setConfigExam(null);
            setLastAttempt(null);
          }}
          onClose={() => {
            setConfigExam(null);
            setActivePracticePeriodId(undefined);
          }}
        />
      )}

      {currentUser && !isUserUnactivated(currentUser) && pendingDraft && !currentExam && !lastAttempt && !configExam && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm flex items-center justify-center p-4 animate-fadeIn">
          <div className="bg-white rounded-2xl max-w-md w-full p-6 shadow-2xl border border-amber-200 space-y-4">
            <div className="flex items-center gap-3">
              <div className="w-11 h-11 rounded-xl bg-amber-100 text-amber-600 flex items-center justify-center shrink-0">
                <AlertTriangle className="w-6 h-6" />
              </div>
              <h3 className="text-base font-bold text-gray-900 leading-snug">
                {pendingDraft.mode === 'mock'
                  ? 'Bạn có bài thi chưa hoàn thành'
                  : 'Bạn có bài ôn tập chưa hoàn thành'}
              </h3>
            </div>

            <div className="bg-gray-50 border border-gray-200 rounded-xl p-3.5 text-xs text-gray-700 space-y-1">
              {pendingDraft.periodTitle && (
                <div className="font-bold text-[#b22222] uppercase tracking-wide">
                  {pendingDraft.periodTitle}
                </div>
              )}
              <div className="font-semibold text-gray-900">
                Nghiệp vụ: {pendingDraft.exam.subjectTitle || pendingDraft.exam.title}
              </div>
              <div className="text-gray-600">
                Đã trả lời: <span className="font-bold text-emerald-700">{Object.keys(pendingDraft.answers || {}).length}</span> / {pendingDraft.questions.length} câu
              </div>
            </div>

            <div className="flex items-center gap-3 pt-1">
              <button
                type="button"
                onClick={() => clearExamDraft(currentUser.id)}
                className="flex-1 py-2.5 px-4 bg-gray-100 hover:bg-gray-200 text-gray-700 rounded-xl text-sm font-bold flex items-center justify-center gap-1.5 transition"
              >
                <X className="w-4 h-4" />
                Hủy
              </button>
              <button
                type="button"
                onClick={() => {
                  const draft = pendingDraft;
                  if (draft.mode === 'practice' && draft.selectedPeriodId) {
                    const draftPeriod = examPeriods.find((p) => p.id === draft.selectedPeriodId);
                    if (draftPeriod?.status === 'closed') {
                      void showAlert({
                        title: 'Đợt ôn thi đã đóng',
                        message: 'Đợt ôn thi của bài ôn tập này hiện đã đóng nên không thể tiếp tục ôn tập.',
                        tone: 'warning',
                      });
                      return;
                    }
                  }
                  setResumedDraft(draft);
                  setPendingDraft(null);
                  setActivePracticePeriodId(draft.mode === 'practice' ? draft.selectedPeriodId : undefined);
                  setActiveCustomQuestions(draft.questions);
                  setActiveCustomTimeLimit(draft.customTimeLimit);
                  setActiveShowCorrectOnSelect(Boolean(draft.showCorrectOnSelect));
                  setCurrentExam(draft.exam);
                  setLastAttempt(null);
                  setLastCompletedExam(null);
                }}
                className="flex-1 py-2.5 px-4 bg-emerald-700 hover:bg-emerald-800 text-white rounded-xl text-sm font-bold shadow-md flex items-center justify-center gap-1.5 transition"
              >
                <PlayCircle className="w-4 h-4" />
                Tiếp tục
              </button>
            </div>
          </div>
        </div>
      )}

      <AuthModal
        isOpen={isAuthOpen}
        onClose={() => {
          setIsAuthOpen(false);
          setPendingExam(null);
          setPendingPeriodId(undefined);
        }}
        onLogin={handleLogin}
        users={users}
        onRegister={handleRegister}
      />

      {currentUser && (
        <>
          <ActivationModal
            isOpen={isActivationModalOpen && isUserUnactivated(currentUser)}
            currentUser={currentUser}
            getAuthToken={getCallerAuthToken}
            initialNotice={activationNotice}
            initialPreviewUrl={activationPreviewUrl}
            onActivated={async (activatedAt) => {
              const updatedUser: User = {
                ...currentUser,
                isActivated: true,
                activatedAt,
              };
              setActivationNotice('');
              setActivationPreviewUrl('');
              await handleUpdateUser(updatedUser);
              void showAlert({
                title: 'AQuiz xin chào!',
                message: 'Tài khoản của bạn đã được kích hoạt thành công.\nChúc bạn có trải nghiệm ôn tập hiệu quả và đạt được số điểm thi như ý.',
                tone: 'success',
              });
            }}
            onLogout={performLogout}
            onClose={() => setIsActivationModalOpen(false)}
          />
          <ProfileModal
            isOpen={isProfileOpen}
            onClose={() => setIsProfileOpen(false)}
            currentUser={currentUser}
            onUpdateUser={handleUpdateUser}
            onChangePassword={handleChangePassword}
            onVerifyCurrentPassword={handleVerifyCurrentPassword}
          />
          <FeedbackModal
            isOpen={isFeedbackOpen}
            onClose={() => setIsFeedbackOpen(false)}
            currentUser={currentUser}
            onAddFeedback={handleAddFeedback}
            donateQrUrl={donateQrUrl}
          />
        </>
      )}

      {currentUser?.role === 'admin' && newFeedbackToast && (
        <div
          role="status"
          aria-live="polite"
          className="fixed bottom-5 right-5 z-50 w-[calc(100vw-2.5rem)] max-w-sm bg-white border border-red-200 rounded-2xl shadow-2xl p-4 space-y-2.5 animate-fadeIn"
        >
          <div className="flex items-start justify-between gap-2">
            <div className="flex items-center gap-2 min-w-0">
              <span className="w-8 h-8 rounded-full bg-red-50 text-[#b22222] flex items-center justify-center shrink-0">
                <MessageSquare className="w-4 h-4" />
              </span>
              <div className="min-w-0">
                <p className="text-xs font-black text-gray-900">Có tin nhắn liên hệ mới</p>
                <p className="text-[11px] text-gray-500 truncate">
                  {newFeedbackToast.type === 'bug' ? 'Báo lỗi' : 'Góp ý'} • {newFeedbackToast.userName}
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={() => setNewFeedbackToast(null)}
              className="text-gray-400 hover:text-gray-700 p-1 rounded-full transition-colors shrink-0"
              aria-label="Đóng thông báo"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
          <p className="text-xs text-gray-700 line-clamp-2 bg-gray-50 rounded-lg px-2.5 py-2 border border-gray-100">
            {newFeedbackToast.content}
          </p>
          <div className="flex justify-end gap-2">
            <button
              type="button"
              onClick={() => setNewFeedbackToast(null)}
              className="px-3 py-1.5 rounded-lg text-xs font-semibold text-gray-600 hover:bg-gray-100 transition-colors"
            >
              Để sau
            </button>
            <button
              type="button"
              onClick={() => {
                setNewFeedbackToast(null);
                setCurrentExam(null);
                setResumedDraft(null);
                setLastAttempt(null);
                setLastCompletedExam(null);
                setActiveTab('admin');
                setAdminRequestedTab('feedbacks');
              }}
              className="px-3 py-1.5 rounded-lg text-xs font-bold bg-[#b22222] hover:bg-[#991b1b] text-white shadow-xs transition-colors"
            >
              Xem ngay
            </button>
          </div>
        </div>
      )}

      {currentUser?.role === 'admin' && demoSkin && (
        <SkinDemoStudio
          skin={demoSkin}
          activeSystemSkinId={activeSkinId}
          currentPageTab={currentExam ? 'practice' : activeTab}
          onNavigatePage={(tab) => {
            if (tab === 'practice') {
              const sampleExam = exams.find((e) => !e.isHidden) || exams[0];
              const matchingQuestions = sampleExam
                ? questions.filter((q) => q.examId === sampleExam.id).slice(0, 5)
                : [];
              const demoQuestions: Question[] =
                matchingQuestions.length > 0
                  ? matchingQuestions
                  : questions.length > 0
                  ? questions.slice(0, 5)
                  : [
                      {
                        id: '__demo_q_1__',
                        examId: '__demo_practice__',
                        question:
                          'Câu hỏi minh họa chế độ Ôn tập: Khi bật tự động đổi màu đáp án đúng, đáp án đúng sẽ hiển thị màu gì?',
                        options: [
                          'Đáp án chưa chọn',
                          'Đáp án đúng đang được tô màu nổi bật (Xem thử & chỉnh sửa màu bên phải)',
                          'Đáp án nhiễu',
                          'Đáp án khác',
                        ],
                        correctAnswer: 1,
                        explanation: 'Đây là đáp án minh họa cho chế độ tự động đổi màu đáp án đúng.',
                        category: 'Demo',
                        stt: 1,
                      },
                    ];
              setResumedDraft(null);
              setLastAttempt(null);
              setLastCompletedExam(null);
              setActivePracticePeriodId(undefined);
              setActiveCustomTimeLimit(0);
              setActiveShowCorrectOnSelect(true);
              setActiveCustomQuestions(demoQuestions);
              setCurrentExam({
                id: '__demo_practice__',
                title: sampleExam?.title || 'Ôn tập kiến thức nghiệp vụ (Demo)',
                code: 'DEMO ÔN TẬP',
                description: 'Xem thử chế độ tự động đổi màu đáp án đúng',
                category: sampleExam?.category || 'Demo',
                targetAudience: sampleExam?.targetAudience || '',
                timeLimitMinutes: 0,
                passingScore: 50,
                totalQuestions: demoQuestions.length,
                structure: sampleExam?.structure || {
                  targetAudience: '',
                  format: 'Trắc nghiệm',
                  totalQuestions: demoQuestions.length,
                  timeLimitMinutes: 0,
                  passingScore: 50,
                  breakdown: { specializedQuestions: demoQuestions.length, generalQuestions: 0 },
                },
                createdAt: new Date().toISOString(),
                isGeneral: false,
              });
              setActiveTab('home');
              return;
            }
            setCurrentExam(null);
            setResumedDraft(null);
            setLastAttempt(null);
            setLastCompletedExam(null);
            setActiveCustomQuestions(undefined);
            setActiveCustomTimeLimit(undefined);
            setActiveShowCorrectOnSelect(false);
            setActiveTab(tab);
          }}
          onPreviewChange={(draft) => setDemoSkin(draft)}
          onSaveSkin={handleSaveDemoSkin}
          onClose={() => {
            if (currentExam?.id === '__demo_practice__') {
              setCurrentExam(null);
              setActiveCustomQuestions(undefined);
              setActiveCustomTimeLimit(undefined);
              setActiveShowCorrectOnSelect(false);
            }
            setDemoSkin(null);
          }}
        />
      )}
    </div>
  );
}

export default function App() {
  return (
    <DialogProvider>
      <AppContent />
    </DialogProvider>
  );
}
