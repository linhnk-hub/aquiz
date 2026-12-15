import React, { useState, useEffect } from 'react';
import { User, Exam, Question, TestAttempt } from './types';
import { INITIAL_USERS, INITIAL_EXAMS, INITIAL_QUESTIONS } from './data/initialData';
import { Navbar } from './components/Navbar';
import { AuthModal } from './components/AuthModal';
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
    return saved ? JSON.parse(saved) : null; // Default to null so visitors can browse freely before logging in
  });

  const [activeTab, setActiveTab] = useState<'home' | 'admin' | 'history'>('home');
  const [isAuthOpen, setIsAuthOpen] = useState(false);
  const [currentExam, setCurrentExam] = useState<Exam | null>(null);
  const [lastAttempt, setLastAttempt] = useState<TestAttempt | null>(null);
  const [pendingExam, setPendingExam] = useState<Exam | null>(null); // Exam to start after successful login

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

  // Sync with Firestore on mount
  useEffect(() => {
    async function fetchFirebaseData() {
      try {
        const examsSnap = await getDocs(collection(db, 'exams'));
        if (!examsSnap.empty) {
          const loadedExams = examsSnap.docs.map(d => d.data() as Exam);
          setExams(loadedExams);
        } else {
          for (const ex of INITIAL_EXAMS) {
            await setDoc(doc(db, 'exams', ex.id), ex);
          }
        }

        const questionsSnap = await getDocs(collection(db, 'questions'));
        if (!questionsSnap.empty) {
          const loadedQs = questionsSnap.docs.map(d => d.data() as Question);
          setQuestions(loadedQs);
        } else {
          for (const q of INITIAL_QUESTIONS) {
            await setDoc(doc(db, 'questions', q.id), q);
          }
        }

        const usersSnap = await getDocs(collection(db, 'users'));
        if (!usersSnap.empty) {
          const loadedUsrs = usersSnap.docs.map(d => d.data() as User);
          setUsers(loadedUsrs);
        } else {
          for (const u of INITIAL_USERS) {
            await setDoc(doc(db, 'users', u.id), u);
          }
        }

        const attemptsSnap = await getDocs(collection(db, 'attempts'));
        if (!attemptsSnap.empty) {
          const loadedAtts = attemptsSnap.docs.map(d => d.data() as TestAttempt);
          setAttempts(loadedAtts);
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

  const handleLogin = (user: User) => {
    setCurrentUser(user);
    setIsAuthOpen(false);
    setDoc(doc(db, 'users', user.id), user).catch(() => {});

    // If there is a pending exam user wanted to take before logging in, start it now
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
            onAddExam={handleAddExam}
            onUpdateQuestions={handleUpdateQuestions}
            onDeleteExam={handleDeleteExam}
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
      <footer className="bg-white border-t border-gray-200 py-6 text-center text-xs text-gray-500">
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
    </div>
  );
}
