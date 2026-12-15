import React, { useState, useEffect } from 'react';
import { User, Exam, Question, TestAttempt, Feedback, ExamPeriod } from './types';
import { INITIAL_USERS, INITIAL_EXAMS, INITIAL_QUESTIONS, INITIAL_FEEDBACK, INITIAL_EXAM_PERIODS } from './data/initialData';
import { Navbar } from './components/Navbar';
import { AuthModal } from './components/AuthModal';
import { ProfileModal } from './components/ProfileModal';
import { FeedbackModal } from './components/FeedbackModal';
import { Home } from './components/Home';
import { ExamPeriodsView } from './components/ExamPeriodsView';
import { ExamRoom } from './components/ExamRoom';
import { ExamResult } from './components/ExamResult';
import { AdminPanel } from './components/AdminPanel';
import { HistoryView } from './components/HistoryView';
import { db } from './firebase/firebase';
import { collection, getDocs, setDoc, doc } from 'firebase/firestore';

export default function App() {
  const [currentUser, setCurrentUser] = useState<User | null>(() => {
    const saved = localStorage.getItem('aquiz_current_user');
    return saved ? JSON.parse(saved) : null;
  });

  const [activeTab, setActiveTab] = useState<'home' | 'periods' | 'admin' | 'history'>('home');
  const [isAuthOpen, setIsAuthOpen] = useState(false);
  const [isProfileOpen, setIsProfileOpen] = useState(false);
  const [isFeedbackOpen, setIsFeedbackOpen] = useState(false);

  const [currentExam, setCurrentExam] = useState<Exam | null>(null);
  const [lastAttempt, setLastAttempt] = useState<TestAttempt | null>(null);
  const [pendingExam, setPendingExam] = useState<Exam | null>(null);

  const [exams, setExams] = useState<Exam[]>(() => {
    const saved = localStorage.getItem('aquiz_exams');
    return saved ? JSON.parse(saved) : INITIAL_EXAMS;
  });

  const [questions, setQuestions] = useState<Question[]>(() => {
    const saved = localStorage.getItem('aquiz_questions');
    return saved ? JSON.parse(saved) : INITIAL_QUESTIONS;
  });

  const [users, setUsers] = useState<User[]>(() => {
    const saved = localStorage.getItem('aquiz_users');
    return saved ? JSON.parse(saved) : INITIAL_USERS;
  });

  const [attempts, setAttempts] = useState<TestAttempt[]>(() => {
    const saved = localStorage.getItem('aquiz_attempts');
    return saved ? JSON.parse(saved) : [];
  });

  const [feedbacks, setFeedbacks] = useState<Feedback[]>(() => {
    const saved = localStorage.getItem('aquiz_feedbacks');
    return saved ? JSON.parse(saved) : INITIAL_FEEDBACK;
  });

  const [examPeriods, setExamPeriods] = useState<ExamPeriod[]>(() => {
    const saved = localStorage.getItem('aquiz_exam_periods');
    return saved ? JSON.parse(saved) : INITIAL_EXAM_PERIODS;
  });

  // Sync with Firestore on mount
  useEffect(() => {
    async function fetchFirebaseData() {
      try {
        const examsSnap = await getDocs(collection(db, 'exams'));
        if (!examsSnap.empty) {
          setExams(examsSnap.docs.map(d => d.data() as Exam));
        } else {
          for (const ex of INITIAL_EXAMS) {
            await setDoc(doc(db, 'exams', ex.id), ex);
          }
        }

        const questionsSnap = await getDocs(collection(db, 'questions'));
        if (!questionsSnap.empty) {
          setQuestions(questionsSnap.docs.map(d => d.data() as Question));
        } else {
          for (const q of INITIAL_QUESTIONS) {
            await setDoc(doc(db, 'questions', q.id), q);
          }
        }

        const usersSnap = await getDocs(collection(db, 'users'));
        if (!usersSnap.empty) {
          setUsers(usersSnap.docs.map(d => d.data() as User));
        } else {
          for (const u of INITIAL_USERS) {
            await setDoc(doc(db, 'users', u.id), u);
          }
        }

        const attemptsSnap = await getDocs(collection(db, 'attempts'));
        if (!attemptsSnap.empty) {
          setAttempts(attemptsSnap.docs.map(d => d.data() as TestAttempt));
        }

        const fbSnap = await getDocs(collection(db, 'feedbacks'));
        if (!fbSnap.empty) {
          setFeedbacks(fbSnap.docs.map(d => d.data() as Feedback));
        }

        const periodsSnap = await getDocs(collection(db, 'exam_periods'));
        if (!periodsSnap.empty) {
          setExamPeriods(periodsSnap.docs.map(d => d.data() as ExamPeriod));
        } else {
          for (const p of INITIAL_EXAM_PERIODS) {
            await setDoc(doc(db, 'exam_periods', p.id), p);
          }
        }
      } catch (err) {
        console.warn('Firebase offline mode or error syncing:', err);
      }
    }
    fetchFirebaseData();
  }, []);

  useEffect(() => {
    if (currentUser) {
      localStorage.setItem('aquiz_current_user', JSON.stringify(currentUser));
    } else {
      localStorage.removeItem('aquiz_current_user');
    }
  }, [currentUser]);

  useEffect(() => {
    localStorage.setItem('aquiz_exams', JSON.stringify(exams));
  }, [exams]);

  useEffect(() => {
    localStorage.setItem('aquiz_questions', JSON.stringify(questions));
  }, [questions]);

  useEffect(() => {
    localStorage.setItem('aquiz_users', JSON.stringify(users));
  }, [users]);

  useEffect(() => {
    localStorage.setItem('aquiz_attempts', JSON.stringify(attempts));
  }, [attempts]);

  useEffect(() => {
    localStorage.setItem('aquiz_feedbacks', JSON.stringify(feedbacks));
  }, [feedbacks]);

  useEffect(() => {
    localStorage.setItem('aquiz_exam_periods', JSON.stringify(examPeriods));
  }, [examPeriods]);

  const handleLogin = (user: User) => {
    setCurrentUser(user);
    setIsAuthOpen(false);
    setDoc(doc(db, 'users', user.id), user).catch(() => {});

    if (pendingExam) {
      setCurrentExam(pendingExam);
      setPendingExam(null);
    }
  };

  const handleLogout = () => {
    setCurrentUser(null);
    setCurrentExam(null);
    setLastAttempt(null);
    setActiveTab('home');
  };

  const handleRegister = (newUser: User) => {
    setUsers((prev) => [...prev, newUser]);
    setDoc(doc(db, 'users', newUser.id), newUser).catch(() => {});
  };

  const handleUpdateUser = (updatedUser: User) => {
    setCurrentUser(updatedUser);
    setUsers((prev) => prev.map((u) => (u.id === updatedUser.id ? updatedUser : u)));
    setDoc(doc(db, 'users', updatedUser.id), updatedUser).catch(() => {});
  };

  const handleUpdateUsers = (newUsers: User[]) => {
    setUsers(newUsers);
    newUsers.forEach((u) => {
      setDoc(doc(db, 'users', u.id), u).catch(() => {});
    });
  };

  const handleAddFeedback = (newFb: Feedback) => {
    setFeedbacks((prev) => [newFb, ...prev]);
  };

  const handleUpdateExamPeriods = (periods: ExamPeriod[]) => {
    setExamPeriods(periods);
    periods.forEach((p) => {
      setDoc(doc(db, 'exam_periods', p.id), p).catch(() => {});
    });
  };

  const handleStartExam = (exam: Exam) => {
    if (!currentUser) {
      setPendingExam(exam);
      setIsAuthOpen(true);
      return;
    }
    setCurrentExam(exam);
    setLastAttempt(null);
  };

  const handleFinishExam = (attempt: TestAttempt) => {
    setAttempts((prev) => [attempt, ...prev]);
    setLastAttempt(attempt);
    setCurrentExam(null);
    setDoc(doc(db, 'attempts', attempt.id), attempt).catch(() => {});
  };

  const handleAddExam = (newExam: Exam) => {
    setExams((prev) => [newExam, ...prev]);
    setDoc(doc(db, 'exams', newExam.id), newExam).catch(() => {});
  };

  const handleDeleteExam = (examId: string) => {
    setExams((prev) => prev.filter((e) => e.id !== examId));
    setQuestions((prev) => prev.filter((q) => q.examId !== examId));
  };

  const handleDeleteUser = (userId: string) => {
    const target = users.find(u => u.id === userId);
    if (target?.email === 'linhnguyenkhanh3@agribank.com.vn') {
      alert('Không thể xóa tài khoản Quản trị viên gốc hệ thống!');
      return;
    }
    if (currentUser?.id === userId) {
      alert('Bạn không thể xóa chính tài khoản đang đăng nhập của mình!');
      return;
    }
    if (confirm('Bạn có chắc chắn muốn xóa người dùng này?')) {
      setUsers((prev) => prev.filter(u => u.id !== userId));
    }
  };

  const handleDeleteFeedback = (feedbackId: string) => {
    if (confirm('Bạn có chắc chắn muốn xóa góp ý/báo lỗi này?')) {
      setFeedbacks((prev) => prev.filter(f => f.id !== feedbackId));
    }
  };

  const handleUpdateQuestions = (newQuestions: Question[]) => {
    setQuestions(newQuestions);
    newQuestions.forEach(q => {
      setDoc(doc(db, 'questions', q.id), q).catch(() => {});
    });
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
        }}
        onOpenAuth={() => setIsAuthOpen(true)}
        onOpenProfile={() => setIsProfileOpen(true)}
        onOpenFeedback={() => setIsFeedbackOpen(true)}
        onLogout={handleLogout}
      />

      <main className="flex-grow">
        {currentExam && currentUser ? (
          <ExamRoom
            exam={currentExam}
            questions={questions}
            currentUser={currentUser}
            onFinishExam={handleFinishExam}
            onCancel={() => setCurrentExam(null)}
          />
        ) : lastAttempt && currentUser ? (
          <ExamResult
            attempt={lastAttempt}
            exam={exams.find((e) => e.id === lastAttempt.examId) || exams[0]}
            questions={questions}
            currentUser={currentUser}
            onBackToHome={() => setLastAttempt(null)}
          />
        ) : activeTab === 'admin' && currentUser?.role === 'admin' ? (
          <AdminPanel
            exams={exams}
            questions={questions}
            users={users}
            attempts={attempts}
            feedbacks={feedbacks}
            examPeriods={examPeriods}
            onAddExam={handleAddExam}
            onUpdateQuestions={handleUpdateQuestions}
            onDeleteExam={handleDeleteExam}
            onUpdateUsers={handleUpdateUsers}
            onDeleteUser={handleDeleteUser}
            onDeleteFeedback={handleDeleteFeedback}
            onUpdateExamPeriods={handleUpdateExamPeriods}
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
          />
        ) : (
          <Home
            exams={exams}
            questions={questions}
            currentUser={currentUser}
            onStartExam={handleStartExam}
            onOpenAuth={() => setIsAuthOpen(true)}
          />
        )}
      </main>

      {/* Footer */}
      <footer className="bg-white border-t border-gray-200 py-3 text-center text-xs text-gray-500">
        <p>© 2026 AQuiz</p>
      </footer>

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
