import React, { useState, useEffect } from 'react';
import { User, Exam, Question, TestAttempt, Feedback } from './types';
import { INITIAL_USERS, INITIAL_EXAMS, INITIAL_QUESTIONS, INITIAL_FEEDBACK } from './data/initialData';
import { Navbar } from './components/Navbar';
import { AuthModal } from './components/AuthModal';
import { ProfileModal } from './components/ProfileModal';
import { FeedbackModal } from './components/FeedbackModal';
import { Home } from './components/Home';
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

  const [activeTab, setActiveTab] = useState<'home' | 'admin' | 'history'>('home');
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
            onAddExam={handleAddExam}
            onUpdateQuestions={handleUpdateQuestions}
            onDeleteExam={handleDeleteExam}
            onUpdateUsers={handleUpdateUsers}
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
