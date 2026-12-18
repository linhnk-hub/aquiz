import React, { useState, useEffect, useRef } from 'react';
import { User, Exam, Question, TestAttempt, Feedback, ExamPeriod, MockExamConfig, GeneralKnowledgeGroup } from './types';
import {
  INITIAL_USERS,
  INITIAL_EXAMS,
  INITIAL_QUESTIONS,
  INITIAL_FEEDBACK,
  INITIAL_EXAM_PERIODS,
  TARGET_AUDIENCE_SINGLE,
  TARGET_AUDIENCE_GROUP_ITEMS,
  DEFAULT_GENERAL_GROUPS,
} from './data/initialData';
import { Navbar } from './components/Navbar';
import { AuthModal } from './components/AuthModal';
import { ProfileModal } from './components/ProfileModal';
import { FeedbackModal } from './components/FeedbackModal';
import { Home } from './components/Home';
import { ExamPeriodsView } from './components/ExamPeriodsView';
import { ExamRoom } from './components/ExamRoom';
import { ExamConfigModal } from './components/ExamConfigModal';
import { ExamResult } from './components/ExamResult';
import { AdminPanel } from './components/AdminPanel';
import { HistoryView } from './components/HistoryView';
import { findMatchingExamByTopic } from './utils/generalTopicMatcher';
import { db, auth } from './firebase/firebase';
import { signOut } from 'firebase/auth';
import {
  OperationType,
  buildFirestoreErrorInfo,
  handleFirestoreError,
  isPermissionDeniedError,
  testFirestoreConnection,
} from './firebase/errorHandler';
import {
  collection,
  doc,
  getDoc,
  getDocs,
  setDoc,
  deleteDoc,
  onSnapshot,
  writeBatch,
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

const normalizeUser = (raw: Partial<User> & Record<string, any>): User => ({
  ...raw,
  id: String(raw.id || ''),
  email: String(raw.email || ''),
  fullName: String(raw.fullName || ''),
  phone: raw.phone ? String(raw.phone) : '',
  branch: raw.branch ? String(raw.branch) : '',
  role: raw.role === 'admin' ? 'admin' : 'user',
  createdAt: String(raw.createdAt || ''),
});

const normalizeAttempt = (raw: Partial<TestAttempt> & Record<string, any>): TestAttempt => ({
  ...raw,
  id: String(raw.id || ''),
  userId: String(raw.userId || ''),
  userEmail: String(raw.userEmail || ''),
  userName: String(raw.userName || ''),
  examId: String(raw.examId || ''),
  examTitle: String(raw.examTitle || ''),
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
  examIds: Array.isArray(raw.examIds) ? raw.examIds.map((id) => String(id)) : [],
  generalExamIds: Array.isArray(raw.generalExamIds) ? raw.generalExamIds.map((id) => String(id)) : undefined,
  questionCounts: raw.questionCounts && typeof raw.questionCounts === 'object' ? raw.questionCounts : {},
  specializedGroups: Array.isArray(raw.specializedGroups)
    ? raw.specializedGroups.filter((g) => g && typeof g === 'object')
    : undefined,
  timeLimitMinutes: Number.isFinite(Number(raw.timeLimitMinutes)) ? Number(raw.timeLimitMinutes) : 45,
  passingScore: Number.isFinite(Number(raw.passingScore)) ? Number(raw.passingScore) : 50,
});

export default function App() {
  const [currentUser, setCurrentUser] = useState<User | null>(() => {
    const saved = safeGetStorageJson<User | null>('aquiz_current_user', null);
    return saved && typeof saved === 'object' && saved.id ? normalizeUser(saved) : null;
  });

  const [activeTab, setActiveTab] = useState<'home' | 'periods' | 'admin' | 'history'>('home');
  const [isAuthOpen, setIsAuthOpen] = useState(false);
  const [isProfileOpen, setIsProfileOpen] = useState(false);
  const [isFeedbackOpen, setIsFeedbackOpen] = useState(false);

  const lastLocalReorderRef = useRef<number>(0);

  const [currentExam, setCurrentExam] = useState<Exam | null>(null);
  const [lastAttempt, setLastAttempt] = useState<TestAttempt | null>(null);
  const [lastCompletedExam, setLastCompletedExam] = useState<Exam | null>(null);
  const [pendingExam, setPendingExam] = useState<Exam | null>(null);
  const [configExam, setConfigExam] = useState<Exam | null>(null);
  const [activeCustomQuestions, setActiveCustomQuestions] = useState<Question[] | undefined>(undefined);
  const [activeCustomTimeLimit, setActiveCustomTimeLimit] = useState<number | undefined>(undefined);
  const [activeShowCorrectOnSelect, setActiveShowCorrectOnSelect] = useState<boolean>(false);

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
    return safeGetStorageJson<User[]>('aquiz_users', INITIAL_USERS).map(normalizeUser);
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
    return safeGetStorageJson<Feedback[]>('aquiz_feedbacks', INITIAL_FEEDBACK);
  });

  const [examPeriods, setExamPeriods] = useState<ExamPeriod[]>(() => {
    return safeGetStorageJson<ExamPeriod[]>('aquiz_exam_periods', INITIAL_EXAM_PERIODS);
  });

  const [audienceOptions, setAudienceOptions] = useState<string[]>(() => {
    const parsed = safeGetStorageJson<unknown>('aquiz_audiences', null);
    if (Array.isArray(parsed)) {
      return parsed.filter((item): item is string => typeof item === 'string');
    }
    return [TARGET_AUDIENCE_SINGLE, ...TARGET_AUDIENCE_GROUP_ITEMS];
  });

  const [mockExamConfigs, setMockExamConfigs] = useState<MockExamConfig[]>(() => {
    return safeGetStorageJson<MockExamConfig[]>('aquiz_mock_configs', []).map(normalizeMockConfig);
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

  // Seed initial data once (only if never seeded before and collections are empty) + subscribe in real-time
  useEffect(() => {
    let isMounted = true;
    const unsubscribes: Array<() => void> = [];

    const reportSyncFailure = (err: unknown, op: OperationType, path: string) => {
      const info = buildFirestoreErrorInfo(err, op, path);
      console.error('Firestore Error: ', JSON.stringify(info));
      if (isMounted && isPermissionDeniedError(err)) {
        setCloudSyncError(
          'Firestore chưa cấp quyền đọc/ghi cho project aquiz26. Vui lòng dán nội dung file firestore.rules lên Firebase Console để bật đồng bộ dữ liệu và nạp câu hỏi mới.'
        );
      }
    };

    async function initAndSubscribe() {
      const conn = await testFirestoreConnection();
      if (conn.permissionDenied && isMounted) {
        setCloudSyncError(
          'Firestore chưa cấp quyền đọc/ghi cho project aquiz26. Vui lòng dán nội dung file firestore.rules lên Firebase Console để bật đồng bộ dữ liệu và nạp câu hỏi mới.'
        );
      }

      try {
        const seedRef = doc(db, 'system_meta', 'seed_v1');
        const seedSnap = await getDoc(seedRef);

        if (!seedSnap.exists()) {
          const [examsSnap, questionsSnap, usersSnap, periodsSnap, fbSnap] = await Promise.all([
            getDocs(collection(db, 'exams')),
            getDocs(collection(db, 'questions')),
            getDocs(collection(db, 'users')),
            getDocs(collection(db, 'exam_periods')),
            getDocs(collection(db, 'feedbacks')),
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
          if (usersSnap.empty) {
            INITIAL_USERS.forEach((u) => batch.set(doc(db, 'users', u.id), u));
            hasWrites = true;
          }
          if (periodsSnap.empty) {
            INITIAL_EXAM_PERIODS.forEach((p) => batch.set(doc(db, 'exam_periods', p.id), p));
            hasWrites = true;
          }
          if (fbSnap.empty) {
            INITIAL_FEEDBACK.forEach((f) => batch.set(doc(db, 'feedbacks', f.id), f));
            hasWrites = true;
          }

          batch.set(seedRef, { seededAt: new Date().toISOString() });
          if (hasWrites || !seedSnap.exists()) {
            await batch.commit();
          }
        }
        if (isMounted) setCloudSyncError(null);
      } catch (err) {
        reportSyncFailure(err, OperationType.GET, 'system_meta/seed_v1');
      }

      if (!isMounted) return;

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
            const cloudUsers = snap.docs.map((d) => normalizeUser({ id: d.id, ...(d.data() as Record<string, any>) }));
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
              .map((d) => d.data() as Feedback)
              .sort((a, b) => (b.createdAt || '').localeCompare(a.createdAt || ''));
            setFeedbacks(list);
          },
          (err) => reportSyncFailure(err, OperationType.LIST, 'feedbacks')
        )
      );

      unsubscribes.push(
        onSnapshot(
          collection(db, 'exam_periods'),
          (snap) => {
            if (snap.metadata.fromCache && snap.empty) return;
            setExamPeriods(snap.docs.map((d) => d.data() as ExamPeriod));
          },
          (err) => reportSyncFailure(err, OperationType.LIST, 'exam_periods')
        )
      );

      unsubscribes.push(
        onSnapshot(
          doc(db, 'system_meta', 'mock_exams'),
          (snap) => {
            if (snap.metadata.fromCache && !snap.exists()) return;
            if (snap.exists()) {
              const data = snap.data() as { items?: unknown };
              if (Array.isArray(data?.items)) {
                setMockExamConfigs(
                  data.items
                    .filter((item): item is Record<string, any> => Boolean(item && typeof item === 'object'))
                    .map(normalizeMockConfig)
                );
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
    }

    initAndSubscribe();

    return () => {
      isMounted = false;
      unsubscribes.forEach((unsub) => unsub());
    };
  }, []);

  // Keep currentUser always synced with latest cloud user profile (name, phone, branch, role)
  useEffect(() => {
    if (!cloudUsersReady || !currentUser) return;
    const currentEmail = (currentUser.email || '').toLowerCase();
    const matched =
      users.find((u) => u.id === currentUser.id) ||
      users.find((u) => (u.email || '').toLowerCase() === currentEmail);

    if (matched) {
      if (JSON.stringify(matched) !== JSON.stringify(currentUser)) {
        setCurrentUser(matched);
      }
    } else if (currentEmail !== 'linhnguyenkhanh3@agribank.com.vn') {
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

  const handleLogin = (user: User, isNewUser = false) => {
    setCurrentUser(user);
    setIsAuthOpen(false);
    if (isNewUser) {
      setDoc(doc(db, 'users', user.id), user).catch((err) =>
        logAndFlagWriteError(err, OperationType.CREATE, `users/${user.id}`)
      );
    }

    if (pendingExam) {
      setConfigExam(pendingExam);
      setPendingExam(null);
    }
  };

  const handleLogout = () => {
    signOut(auth).catch(() => {});
    setCurrentUser(null);
    setCurrentExam(null);
    setLastAttempt(null);
    setActiveTab('home');
  };

  const handleRegister = (newUser: User) => {
    setUsers((prev) => {
      if (prev.some((u) => u.id === newUser.id || u.email.toLowerCase() === newUser.email.toLowerCase())) {
        return prev;
      }
      return [...prev, newUser];
    });
    setDoc(doc(db, 'users', newUser.id), newUser).catch((err) =>
      logAndFlagWriteError(err, OperationType.CREATE, `users/${newUser.id}`)
    );
  };

  const handleUpdateUser = async (updatedUser: User) => {
    const normalizedUser: User =
      updatedUser.email.toLowerCase() === 'linhnguyenkhanh3@agribank.com.vn'
        ? { ...updatedUser, role: 'admin' }
        : updatedUser;
    setCurrentUser(normalizedUser);
    setUsers((prev) => prev.map((u) => (u.id === normalizedUser.id ? normalizedUser : u)));
    try {
      await setDoc(doc(db, 'users', normalizedUser.id), normalizedUser, { merge: true });
      setCloudSyncError(null);
    } catch (err) {
      logAndFlagWriteError(err, OperationType.UPDATE, `users/${normalizedUser.id}`);
    }
  };

  const handleUpdateUsers = (newUsers: User[]) => {
    const oldById = new Map<string, User>(users.map((u) => [u.id, u]));
    const sanitizedUsers = newUsers.map((u) =>
      u.email.toLowerCase() === 'linhnguyenkhanh3@agribank.com.vn' ? { ...u, role: 'admin' as const } : u
    );
    setUsers(sanitizedUsers);
    sanitizedUsers.forEach((u) => {
      const prev = oldById.get(u.id);
      if (!prev || JSON.stringify(prev) !== JSON.stringify(u)) {
        setDoc(doc(db, 'users', u.id), u, { merge: true }).catch((err) =>
          logAndFlagWriteError(err, OperationType.UPDATE, `users/${u.id}`)
        );
      }
    });
  };

  const handleAddFeedback = (newFb: Feedback) => {
    setFeedbacks((prev) => [newFb, ...prev]);
    setDoc(doc(db, 'feedbacks', newFb.id), newFb).catch((err) =>
      logAndFlagWriteError(err, OperationType.CREATE, `feedbacks/${newFb.id}`)
    );
  };

  const stripUndefined = <T extends Record<string, any>>(obj: T): T => {
    return Object.fromEntries(Object.entries(obj).filter(([, v]) => v !== undefined)) as T;
  };

  const handleUpdateExamPeriods = async (newPeriods: ExamPeriod[]) => {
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

    setExamPeriods(normalizedPeriods);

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

  const handleStartExam = (exam: Exam) => {
    if (!currentUser) {
      setPendingExam(exam);
      setIsAuthOpen(true);
      return;
    }
    setConfigExam(exam);
    setLastAttempt(null);
  };

  const handleUpdateMockExamConfigs = async (newConfigs: MockExamConfig[]) => {
    const cleanConfigs = JSON.parse(JSON.stringify(newConfigs)) as MockExamConfig[];
    setMockExamConfigs(cleanConfigs);
    try {
      await setDoc(doc(db, 'system_meta', 'mock_exams'), {
        items: cleanConfigs,
        updatedAt: new Date().toISOString(),
      });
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

  const handleStartMockConfig = (config: MockExamConfig, specializedExamId?: string) => {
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

    const specQuestions = specExamId ? questions.filter((q) => q.examId === specExamId) : [];
    const shuffledSpec = [...specQuestions].sort(() => 0.5 - Math.random());
    const pickedSpec = shuffledSpec.slice(0, specTargetCount);

    const generalExamIds =
      config.generalExamIds && config.generalExamIds.length > 0
        ? config.generalExamIds
        : exams.filter((e) => e.isGeneral).map((e) => e.id);
    const generalExamsPool = exams.filter((e) => generalExamIds.includes(e.id));
    const generalQuestions = questions.filter((q) => generalExamIds.includes(q.examId));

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

    setActiveCustomQuestions(combinedQuestions);
    setActiveCustomTimeLimit(timeLimit);
    setActiveShowCorrectOnSelect(false);
    setCurrentExam(mockExamObj);
    setLastCompletedExam(null);
    setLastAttempt(null);
  };

  const handleFinishExam = (attempt: TestAttempt) => {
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
    if (confirm('Xóa dữ liệu kết quả thi này?')) {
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

  const handleDeleteUser = (userId: string) => {
    const target = users.find((u) => u.id === userId);
    if (target?.email.toLowerCase() === 'linhnguyenkhanh3@agribank.com.vn') {
      alert('Không thể xóa tài khoản Quản trị viên gốc hệ thống!');
      return;
    }
    if (currentUser?.id === userId) {
      alert('Bạn không thể xóa chính tài khoản đang đăng nhập của mình!');
      return;
    }
    if (confirm('Bạn có chắc chắn muốn xóa người dùng này?')) {
      setUsers((prev) => prev.filter((u) => u.id !== userId));
      deleteDoc(doc(db, 'users', userId)).catch((err) =>
        logAndFlagWriteError(err, OperationType.DELETE, `users/${userId}`)
      );
    }
  };

  const handleDeleteFeedback = (feedbackId: string) => {
    if (confirm('Bạn có chắc chắn muốn xóa góp ý/báo lỗi này?')) {
      setFeedbacks((prev) => prev.filter((f) => f.id !== feedbackId));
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
    <div className="min-h-screen bg-gray-50 text-gray-900 flex flex-col font-sans selection:bg-[#b22222] selection:text-white">
      <Navbar
        currentUser={currentUser}
        activeTab={activeTab}
        setActiveTab={(tab) => {
          setActiveTab(tab);
          setCurrentExam(null);
          setLastAttempt(null);
          setLastCompletedExam(null);
          setActiveCustomQuestions(undefined);
          setActiveCustomTimeLimit(undefined);
          setActiveShowCorrectOnSelect(false);
        }}
        onOpenAuth={() => setIsAuthOpen(true)}
        onOpenProfile={() => setIsProfileOpen(true)}
        onOpenFeedback={() => setIsFeedbackOpen(true)}
        onLogout={handleLogout}
      />

      <main className="flex-grow">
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
        {currentExam && currentUser ? (
          <ExamRoom
            exam={currentExam}
            questions={questions}
            currentUser={currentUser}
            examPeriods={examPeriods}
            onFinishExam={handleFinishExam}
            onCancel={() => {
              setCurrentExam(null);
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
              setActiveCustomQuestions(undefined);
              setActiveCustomTimeLimit(undefined);
              setActiveShowCorrectOnSelect(false);
            }}
          />
        ) : activeTab === 'admin' && currentUser?.role === 'admin' ? (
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
            onDeleteFeedback={handleDeleteFeedback}
            onUpdateExamPeriods={handleUpdateExamPeriods}
            onUpdateAudiences={handleUpdateAudiences}
            onReorderExams={handleReorderExams}
            onUpdateMockExamConfigs={handleUpdateMockExamConfigs}
            onUpdateGeneralGroups={handleUpdateGeneralGroups}
            onDeleteAttempt={handleDeleteAttempt}
          />
        ) : activeTab === 'periods' ? (
          <ExamPeriodsView
            examPeriods={examPeriods}
            exams={exams}
            currentUser={currentUser}
            onStartExam={handleStartExam}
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
            examPeriods={examPeriods}
            generalGroups={generalGroups}
            onStartExam={handleStartExam}
            onStartMockConfig={handleStartMockConfig}
            onOpenAuth={() => setIsAuthOpen(true)}
          />
        )}
      </main>

      {/* Footer */}
      <footer className="bg-white border-t border-gray-200 py-3 text-center text-xs text-gray-500">
        <p>© 2026 AQuiz</p>
      </footer>

      {configExam && (
        <ExamConfigModal
          exam={configExam}
          allQuestions={questions}
          examPeriods={examPeriods}
          onStartConfiguredExam={(cfgQuestions, timeLimit, showCorrect) => {
            setActiveCustomQuestions(cfgQuestions);
            setActiveCustomTimeLimit(timeLimit);
            setActiveShowCorrectOnSelect(showCorrect);
            setCurrentExam(configExam);
            setConfigExam(null);
            setLastAttempt(null);
          }}
          onClose={() => setConfigExam(null)}
        />
      )}

      <AuthModal
        isOpen={isAuthOpen}
        onClose={() => {
          setIsAuthOpen(false);
          setPendingExam(null);
        }}
        onLogin={handleLogin}
        users={users}
        onRegister={handleRegister}
      />

      {currentUser && (
        <>
          <ProfileModal
            isOpen={isProfileOpen}
            onClose={() => setIsProfileOpen(false)}
            currentUser={currentUser}
            onUpdateUser={handleUpdateUser}
          />
          <FeedbackModal
            isOpen={isFeedbackOpen}
            onClose={() => setIsFeedbackOpen(false)}
            currentUser={currentUser}
            onAddFeedback={handleAddFeedback}
          />
        </>
      )}
    </div>
  );
}
