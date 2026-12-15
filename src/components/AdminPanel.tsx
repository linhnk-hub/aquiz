import React, { useState } from 'react';
import { Exam, Question, User, TestAttempt, Feedback, ExamPeriod } from '../types';
import { parseExcelToQuestions } from '../utils/excelHelper';
import {
  TARGET_AUDIENCE_SINGLE,
  TARGET_AUDIENCE_GROUP_LABEL,
  TARGET_AUDIENCE_GROUP_ITEMS,
} from '../data/initialData';
import { Upload, Plus, Trash2, Users, FileText, CheckCircle, BarChart3, AlertCircle, MessageSquare, Calendar } from 'lucide-react';
import { HeroBanner } from './HeroBanner';

interface AdminPanelProps {
  exams: Exam[];
  questions: Question[];
  users: User[];
  attempts: TestAttempt[];
  feedbacks: Feedback[];
  examPeriods: ExamPeriod[];
  onAddExam: (exam: Exam) => void;
  onUpdateQuestions: (newQuestions: Question[]) => Promise<void> | void;
  onDeleteExam: (examId: string) => void;
  onUpdateUsers: (newUsers: User[]) => void;
  onDeleteUser: (userId: string) => void;
  onDeleteFeedback: (feedbackId: string) => void;
  onUpdateExamPeriods: (periods: ExamPeriod[]) => void;
}

export const AdminPanel: React.FC<AdminPanelProps> = ({
  exams,
  questions,
  users,
  attempts,
  feedbacks,
  examPeriods,
  onAddExam,
  onUpdateQuestions,
  onDeleteExam,
  onUpdateUsers,
  onDeleteUser,
  onDeleteFeedback,
  onUpdateExamPeriods,
}) => {
  const [activeTab, setActiveTab] = useState<'questions' | 'periods' | 'users' | 'attempts' | 'feedbacks'>('questions');
  const [selectedPeriodId, setSelectedPeriodId] = useState<string>(examPeriods[0]?.id || '');
  const [selectedExamId, setSelectedExamId] = useState<string>(exams[0]?.id || '');
  const [importing, setImporting] = useState(false);
  const [importMessage, setImportMessage] = useState<{ type: 'success' | 'error' | 'warning'; text: string } | null>(null);

  // New Subject/Exam Modal state
  const [showNewExamModal, setShowNewExamModal] = useState(false);
  const [newTitle, setNewTitle] = useState('');
  const [newCode, setNewCode] = useState('');
  const [newDesc, setNewDesc] = useState('');
  const [newPeriodId, setNewPeriodId] = useState(examPeriods[0]?.id || '');
  const [newAudience, setNewAudience] = useState(TARGET_AUDIENCE_SINGLE);
  const [newTime, setNewTime] = useState(45);
  const [newPass, setNewPass] = useState(50);

  // New Exam Period Modal state
  const [showNewPeriodModal, setShowNewPeriodModal] = useState(false);
  const [pTitle, setPTitle] = useState('');
  const [pType, setPType] = useState<'periodic' | 'individual'>('periodic');
  const [pYear, setPYear] = useState(new Date().getFullYear());
  const [pPeriodNum, setPPeriodNum] = useState<number>(1);
  const [pStartDate, setPStartDate] = useState('');
  const [pEndDate, setPEndDate] = useState('');
  const [pNotes, setPNotes] = useState('');

  const examsForSelectedPeriod = exams.filter((ex) => !ex.periodId || ex.periodId === selectedPeriodId);
  const effectiveExamId =
    examsForSelectedPeriod.find((ex) => ex.id === selectedExamId)?.id ||
    examsForSelectedPeriod[0]?.id ||
    exams[0]?.id ||
    '';

  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (!selectedPeriodId) {
      alert('Vui lòng chọn kỳ thi trước khi upload câu hỏi.');
      e.target.value = '';
      return;
    }

    if (!effectiveExamId) {
      alert('Vui lòng tạo hoặc chọn môn thi trước khi upload câu hỏi.');
      e.target.value = '';
      return;
    }

    const targetExamId = effectiveExamId;

    setImporting(true);
    setImportMessage(null);
    try {
      const result = await parseExcelToQuestions(file, targetExamId, selectedPeriodId);
      const { questions: parsed, extractedTitle } = result;

      // Cross check file name with extracted title or exam title
      const fileNameNorm = file.name.toLowerCase().replace(/[^a-z0-9]/g, '');
      const titleNorm = extractedTitle.toLowerCase().replace(/[^a-z0-9]/g, '');
      const examTitleNorm = (exams.find(e => e.id === targetExamId)?.title || '').toLowerCase().replace(/[^a-z0-9]/g, '');

      let warningMsg = '';
      if (!fileNameNorm.includes(titleNorm.substring(0, 5)) && !fileNameNorm.includes(examTitleNorm.substring(0, 5))) {
        warningMsg = ` ⚠️ Cảnh báo: Tiêu đề môn thi trong file ("${extractedTitle}") có vẻ không khớp hoàn toàn với tên file upload ("${file.name}"). Vui lòng kiểm tra lại tránh nhầm lẫn!`;
      }

      // Replace only questions matching both this period and target subject
      const updated = [
        ...questions.filter((q) => !(q.examPeriodId === selectedPeriodId && q.examId === targetExamId)),
        ...parsed,
      ];
      await onUpdateQuestions(updated);

      if (warningMsg) {
        setImportMessage({ type: 'warning', text: `Đã nạp ${parsed.length} câu hỏi thành công nhưng có cảnh báo:${warningMsg}` });
      } else {
        setImportMessage({ type: 'success', text: `Nhập thành công ${parsed.length} câu hỏi từ file Excel vào kỳ thi!` });
      }
    } catch (err: any) {
      const msg = String(err?.message || '');
      if (msg.toLowerCase().includes('permission-denied') || msg.toLowerCase().includes('missing or insufficient permissions')) {
        setImportMessage({
          type: 'error',
          text: 'Lỗi đồng bộ lên Firestore: Thiếu quyền ghi dữ liệu (permission-denied). Vui lòng cập nhật Rules trong file firestore.rules lên Firebase Console cho project aquiz26.',
        });
      } else {
        setImportMessage({ type: 'error', text: `Lỗi nạp dữ liệu: ${msg || 'Định dạng không hợp lệ'}` });
      }
    } finally {
      setImporting(false);
      e.target.value = '';
    }
  };

  const handleCreateExam = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newTitle || !newCode) {
      alert('Vui lòng điền tên và mã môn thi.');
      return;
    }

    const exam: Exam = {
      id: `exam_${Date.now()}`,
      title: newTitle,
      code: newCode.toUpperCase(),
      description: newDesc || 'Môn thi kiểm tra nghiệp vụ ngân hàng.',
      category: 'Nghiệp vụ chuyên sâu',
      targetAudience: newAudience,
      timeLimitMinutes: Number(newTime),
      passingScore: Number(newPass),
      totalQuestions: 100,
      status: 'active',
      createdAt: new Date().toISOString().split('T')[0],
      periodId: newPeriodId || undefined,
      structure: {
        targetAudience: newAudience,
        format: `Trắc nghiệm trực tuyến trên hệ thống AQuiz (${newTime} phút / 100 câu hỏi)`,
        totalQuestions: 100,
        timeLimitMinutes: Number(newTime),
        passingScore: Number(newPass),
        breakdown: {
          specializedQuestions: 75,
          generalQuestions: 25,
          generalTopics: ['Mô hình tổ chức', 'Văn hóa doanh nghiệp', 'Pháp luật ngân hàng', 'Chuyển đổi số'],
        },
      },
    };

    onAddExam(exam);
    if (newPeriodId) {
      setSelectedPeriodId(newPeriodId);
    }
    setSelectedExamId(exam.id);
    setShowNewExamModal(false);
    setNewTitle('');
    setNewCode('');
    setNewDesc('');
  };

  const handleCreatePeriod = (e: React.FormEvent) => {
    e.preventDefault();
    if (!pTitle || !pStartDate || !pEndDate) {
      alert('Vui lòng điền đầy đủ thông tin kỳ thi.');
      return;
    }

    const newPeriod: ExamPeriod = {
      id: `period_${Date.now()}`,
      title: pTitle,
      type: pType,
      year: Number(pYear),
      periodNumber: pType === 'periodic' ? Number(pPeriodNum) : undefined,
      startDate: pStartDate,
      endDate: pEndDate,
      status: 'upcoming',
      notes: pNotes,
    };

    onUpdateExamPeriods([...examPeriods, newPeriod]);
    setSelectedPeriodId(newPeriod.id);
    setNewPeriodId(newPeriod.id);
    setShowNewPeriodModal(false);
    setPTitle('');
    setPNotes('');
  };

  const currentPeriod = examPeriods.find(p => p.id === selectedPeriodId);
  const currentPeriodQuestions = questions.filter(
    (q) =>
      (q.examPeriodId === selectedPeriodId || (!q.examPeriodId && currentPeriod?.examId === q.examId)) &&
      (!effectiveExamId || q.examId === effectiveExamId)
  );

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-8 animate-fadeIn">
      <HeroBanner
        title="Quản trị hệ thống"
        actions={
          <>
            <button
              onClick={() => setShowNewPeriodModal(true)}
              className="bg-[#006837] hover:bg-[#00522b] text-white font-bold px-4 py-2.5 rounded-xl text-xs shadow-lg transition-all flex items-center space-x-1.5 shrink-0"
            >
              <Calendar className="w-4 h-4" />
              <span>Tạo kỳ thi mới</span>
            </button>
            <button
              onClick={() => {
                setNewPeriodId(selectedPeriodId || examPeriods[0]?.id || '');
                setShowNewExamModal(true);
              }}
              className="bg-white text-[#b22222] hover:bg-red-50 border border-red-200 font-bold px-4 py-2.5 rounded-xl text-xs shadow-lg transition-all flex items-center space-x-1.5 shrink-0"
            >
              <Plus className="w-4 h-4" />
              <span>Tạo môn thi mới</span>
            </button>
          </>
        }
      />

      {/* Tabs */}
      <div className="flex border-b border-gray-200 space-x-6 overflow-x-auto">
        <button
          onClick={() => setActiveTab('questions')}
          className={`pb-3 font-bold text-sm border-b-2 transition-colors flex items-center space-x-2 whitespace-nowrap ${
            activeTab === 'questions' ? 'border-[#b22222] text-[#b22222]' : 'border-transparent text-gray-500 hover:text-gray-800'
          }`}
        >
          <Upload className="w-4 h-4" />
          <span>Dữ liệu câu hỏi</span>
        </button>
        <button
          onClick={() => setActiveTab('periods')}
          className={`pb-3 font-bold text-sm border-b-2 transition-colors flex items-center space-x-2 whitespace-nowrap ${
            activeTab === 'periods' ? 'border-[#b22222] text-[#b22222]' : 'border-transparent text-gray-500 hover:text-gray-800'
          }`}
        >
          <Calendar className="w-4 h-4" />
          <span>Quản lý kỳ thi ({examPeriods.length})</span>
        </button>
        <button
          onClick={() => setActiveTab('users')}
          className={`pb-3 font-bold text-sm border-b-2 transition-colors flex items-center space-x-2 whitespace-nowrap ${
            activeTab === 'users' ? 'border-[#b22222] text-[#b22222]' : 'border-transparent text-gray-500 hover:text-gray-800'
          }`}
        >
          <Users className="w-4 h-4" />
          <span>Người dùng ({users.length})</span>
        </button>
        <button
          onClick={() => setActiveTab('attempts')}
          className={`pb-3 font-bold text-sm border-b-2 transition-colors flex items-center space-x-2 whitespace-nowrap ${
            activeTab === 'attempts' ? 'border-[#b22222] text-[#b22222]' : 'border-transparent text-gray-500 hover:text-gray-800'
          }`}
        >
          <BarChart3 className="w-4 h-4" />
          <span>Quá trình thi ({attempts.length})</span>
        </button>
        <button
          onClick={() => setActiveTab('feedbacks')}
          className={`pb-3 font-bold text-sm border-b-2 transition-colors flex items-center space-x-2 whitespace-nowrap ${
            activeTab === 'feedbacks' ? 'border-[#b22222] text-[#b22222]' : 'border-transparent text-gray-500 hover:text-gray-800'
          }`}
        >
          <MessageSquare className="w-4 h-4" />
          <span>Báo lỗi / Góp ý ({feedbacks.length})</span>
        </button>
      </div>

      {/* TAB 1: QUESTIONS & EXCEL UPLOAD BY EXAM PERIOD */}
      {activeTab === 'questions' && (
        <div className="bg-white rounded-2xl shadow-sm border border-red-100 p-6 md:p-8 space-y-6">
          <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4 pb-6 border-b border-gray-100">
            <div>
              <h2 className="text-lg font-black text-gray-900">Nạp dữ liệu câu hỏi</h2>
              <p className="text-xs text-gray-500 mt-0.5">
                Chọn kỳ thi (hoặc tạo mới nếu chưa có) và upload file Excel chứa ngân hàng câu hỏi cập nhật kiến thức mới nhất.
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-3 w-full md:w-auto">
              <select
                value={selectedPeriodId}
                onChange={(e) => setSelectedPeriodId(e.target.value)}
                className="bg-white border border-gray-300 text-gray-800 text-sm rounded-xl px-4 py-2 outline-none font-semibold focus:ring-2 focus:ring-[#b22222]"
              >
                {examPeriods.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.title} ({p.year})
                  </option>
                ))}
              </select>

              <select
                value={effectiveExamId}
                onChange={(e) => setSelectedExamId(e.target.value)}
                className="bg-white border border-gray-300 text-gray-800 text-sm rounded-xl px-4 py-2 outline-none font-semibold focus:ring-2 focus:ring-[#b22222]"
              >
                {examsForSelectedPeriod.length === 0 ? (
                  <option value="">Chưa có môn thi</option>
                ) : (
                  examsForSelectedPeriod.map((ex) => (
                    <option key={ex.id} value={ex.id}>
                      {ex.code} - {ex.title}
                    </option>
                  ))
                )}
              </select>

              {effectiveExamId && (
                <button
                  type="button"
                  onClick={() => {
                    const target = exams.find((ex) => ex.id === effectiveExamId);
                    if (target && confirm(`Xóa môn thi "${target.code} - ${target.title}"?`)) {
                      onDeleteExam(target.id);
                    }
                  }}
                  title="Xóa môn thi đang chọn"
                  className="text-gray-400 hover:text-red-600 p-2 rounded-xl border border-gray-200 bg-white"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              )}

              <button
                onClick={() => setShowNewPeriodModal(true)}
                className="bg-emerald-50 text-[#006837] border border-emerald-300 px-3 py-2 rounded-xl text-xs font-bold hover:bg-emerald-100 whitespace-nowrap"
              >
                + Tạo kỳ thi mới
              </button>

              <button
                onClick={() => {
                  setNewPeriodId(selectedPeriodId || examPeriods[0]?.id || '');
                  setShowNewExamModal(true);
                }}
                className="bg-red-50 text-[#b22222] border border-red-200 px-3 py-2 rounded-xl text-xs font-bold hover:bg-red-100 whitespace-nowrap"
              >
                + Tạo môn thi mới
              </button>
            </div>
          </div>

          <div className="bg-gray-50 p-6 rounded-2xl border border-gray-200 flex flex-col md:flex-row justify-between items-center gap-4">
            <div className="space-y-1 text-center md:text-left">
              <div className="text-sm font-bold text-gray-800">Upload file Excel ngân hàng câu hỏi</div>
              <p className="text-xs text-gray-500">Hệ thống sẽ tự động trích xuất tiêu đề môn thi và đối chiếu với tên file.</p>
            </div>

            <div className="flex flex-wrap gap-3">
              <label className="bg-[#b22222] hover:bg-[#991b1b] text-white font-bold px-5 py-2.5 rounded-xl text-xs cursor-pointer shadow-md flex items-center space-x-2 transition-all">
                <Upload className="w-4 h-4" />
                <span>{importing ? 'Đang phân tích file...' : 'Upload file'}</span>
                <input type="file" accept=".xlsx, .xls" onChange={handleFileUpload} className="hidden" />
              </label>
            </div>
          </div>

          {importMessage && (
            <div className={`p-4 rounded-xl text-xs flex items-center space-x-2 ${
              importMessage.type === 'success' ? 'bg-emerald-50 border border-emerald-200 text-[#006837]' :
              importMessage.type === 'warning' ? 'bg-amber-50 border border-amber-300 text-amber-800' :
              'bg-red-50 border border-red-200 text-[#b22222]'
            }`}>
              {importMessage.type === 'success' ? <CheckCircle className="w-4 h-4 shrink-0" /> :
               importMessage.type === 'warning' ? <AlertCircle className="w-4 h-4 shrink-0" /> :
               <AlertCircle className="w-4 h-4 shrink-0" />}
              <span>{importMessage.text}</span>
            </div>
          )}

          <div>
            <div className="flex justify-between items-center mb-4">
              <h3 className="font-bold text-gray-800 text-sm">
                Danh sách câu hỏi trong kỳ thi: <b className="text-[#b22222]">{currentPeriod?.title}</b> ({currentPeriodQuestions.length} câu)
              </h3>
            </div>

            {currentPeriodQuestions.length === 0 ? (
              <div className="text-center py-12 bg-gray-50 rounded-xl border border-dashed border-gray-300">
                <FileText className="w-10 h-10 text-gray-300 mx-auto mb-2" />
                <p className="text-sm font-semibold text-gray-600">Chưa có câu hỏi nào trong kỳ thi này.</p>
                <p className="text-xs text-gray-400 mt-1">Hãy upload file Excel để nạp bộ câu hỏi cập nhật mới nhất cho kỳ thi.</p>
              </div>
            ) : (
              <div className="space-y-4 max-h-[600px] overflow-y-auto pr-2">
                {currentPeriodQuestions.map((q, idx) => (
                  <div key={q.id} className="bg-white border border-gray-200 rounded-xl p-4 space-y-3">
                    <div className="flex justify-between items-start">
                      <span className="text-xs font-bold text-[#b22222]">Câu {idx + 1} (STT: {q.stt || idx + 1})</span>
                      <button
                        onClick={() => {
                          const updated = questions.filter((item) => item.id !== q.id);
                          Promise.resolve(onUpdateQuestions(updated)).catch((err: any) => {
                            const msg = String(err?.message || '');
                            setImportMessage({
                              type: 'error',
                              text: msg.toLowerCase().includes('permission-denied')
                                ? 'Không thể xóa câu hỏi trên Firestore: Thiếu quyền ghi dữ liệu (permission-denied).'
                                : `Lỗi xóa câu hỏi: ${msg || 'Không thể đồng bộ'}`,
                            });
                          });
                        }}
                        className="text-gray-400 hover:text-red-600 p-1"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                    <p className="text-sm font-bold text-gray-900">{q.question}</p>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-2 text-xs">
                      {q.options.map((opt, oIdx) => (
                        <div
                          key={oIdx}
                          className={`p-2 rounded-lg border ${
                            oIdx === q.correctAnswer
                              ? 'bg-emerald-50 border-emerald-300 text-[#006837] font-bold'
                              : 'bg-gray-50 border-gray-200 text-gray-700'
                          }`}
                        >
                          <span className="font-bold mr-1.5">{['A', 'B', 'C', 'D'][oIdx]}.</span> {opt}
                        </div>
                      ))}
                    </div>
                    <div className="text-xs text-gray-500 bg-gray-50 p-2.5 rounded-lg border border-gray-200">
                      <b>Trích dẫn nguồn / Giải thích:</b> {q.explanation}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}

      {/* TAB 2: EXAM PERIODS */}
      {activeTab === 'periods' && (
        <div className="bg-white rounded-2xl shadow-sm border border-red-100 p-6 md:p-8 space-y-6">
          <div className="flex justify-between items-center pb-6 border-b border-gray-100">
            <div>
              <h2 className="text-lg font-black text-gray-900">Quản lý kỳ thi</h2>
            </div>
            <button
              onClick={() => setShowNewPeriodModal(true)}
              className="bg-[#006837] hover:bg-[#00522b] text-white font-bold px-4 py-2 rounded-xl text-xs shadow-md flex items-center space-x-1.5"
            >
              <Plus className="w-4 h-4" />
              <span>Tạo kỳ thi mới</span>
            </button>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {examPeriods.map((period) => {
              const linkedExams = exams.filter(
                (e) => e.periodId === period.id || (period.examId && e.id === period.examId)
              );
              return (
                <div key={period.id} className="bg-gray-50 border border-gray-200 rounded-2xl p-6 space-y-4 flex flex-col justify-between">
                  <div className="space-y-2">
                    <div className="flex justify-between items-start">
                      <span className={`px-2.5 py-1 rounded text-xs font-bold ${
                        period.type === 'periodic' ? 'bg-red-100 text-[#b22222]' : 'bg-emerald-100 text-[#006837]'
                      }`}>
                        {period.type === 'periodic' ? `Định kỳ năm ${period.year} (Đợt ${period.periodNumber})` : 'Kỳ thi riêng lẻ'}
                      </span>
                      <button
                        onClick={() => {
                          if (confirm(`Xóa kỳ thi "${period.title}"?`)) {
                            onUpdateExamPeriods(examPeriods.filter((p) => p.id !== period.id));
                          }
                        }}
                        className="text-gray-400 hover:text-red-600 p-1"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>

                    <h3 className="text-base font-black text-gray-900">{period.title}</h3>
                    <p className="text-xs text-gray-600">
                      Môn thi liên kết:{' '}
                      <b>{linkedExams.length > 0 ? linkedExams.map((e) => e.title).join(', ') : 'Chưa tạo môn thi'}</b>
                    </p>

                    <div className="bg-white p-3 rounded-xl border border-gray-200 text-xs space-y-1 text-gray-700">
                      <p>• Thời gian: <b>{period.startDate}</b> đến <b>{period.endDate}</b></p>
                      {period.notes && <p>• Ghi chú: {period.notes}</p>}
                    </div>
                  </div>

                  <div className="pt-2">
                    <span className={`inline-block px-2.5 py-1 rounded-full text-xs font-bold ${
                      period.status === 'active' ? 'bg-emerald-100 text-[#006837]' : 'bg-amber-100 text-amber-800'
                    }`}>
                      {period.status === 'active' ? 'Đang mở' : 'Sắp diễn ra'}
                    </span>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* TAB 4: USERS */}
      {activeTab === 'users' && (
        <div className="bg-white rounded-2xl shadow-sm border border-red-100 p-6 md:p-8 space-y-6">
          <h2 className="text-lg font-black text-gray-900">Quản lý Người dùng Hệ thống ({users.length})</h2>
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="bg-gray-50 text-gray-700 uppercase text-xs">
                <tr>
                  <th className="p-3.5 rounded-l-xl">Họ và tên</th>
                  <th className="p-3.5">Email nội bộ</th>
                  <th className="p-3.5">Số điện thoại</th>
                  <th className="p-3.5">Mã IPCAS / Chi nhánh</th>
                  <th className="p-3.5">Vai trò</th>
                  <th className="p-3.5 rounded-r-xl">Thao tác</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100 font-medium">
                {users.map((u) => (
                  <tr key={u.id} className="hover:bg-gray-50">
                    <td className="p-3.5 font-bold text-gray-900">{u.fullName}</td>
                    <td className="p-3.5 text-[#006837] font-mono text-xs">{u.email}</td>
                    <td className="p-3.5 text-gray-600">{u.phone || 'Chưa cập nhật'}</td>
                    <td className="p-3.5 text-gray-600">{u.branch || 'Chưa cập nhật'}</td>
                    <td className="p-3.5">
                      <span className={`px-2.5 py-1 rounded-full text-xs font-bold ${
                        u.role === 'admin' ? 'bg-red-100 text-[#b22222]' : 'bg-emerald-100 text-[#006837]'
                      }`}>
                        {u.role === 'admin' ? 'Quản trị viên' : 'Thí sinh'}
                      </span>
                    </td>
                    <td className="p-3.5 flex items-center space-x-2">
                      {u.email.toLowerCase() !== 'linhnguyenkhanh3@agribank.com.vn' ? (
                        <>
                          <button
                            onClick={() => {
                              const newRole: 'admin' | 'user' = u.role === 'admin' ? 'user' : 'admin';
                              const updated = users.map(user => user.id === u.id ? { ...user, role: newRole } : user);
                              onUpdateUsers(updated);
                            }}
                            className="text-xs bg-gray-100 hover:bg-gray-200 text-gray-800 font-bold px-3 py-1.5 rounded-lg border border-gray-300"
                          >
                            Đổi quyền ({u.role === 'admin' ? 'Hạ xuống user' : 'Lên admin'})
                          </button>
                          <button
                            onClick={() => onDeleteUser(u.id)}
                            className="text-gray-400 hover:text-red-600 p-1.5"
                            title="Xóa người dùng"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </>
                      ) : (
                        <span className="text-xs text-gray-500 italic">Quản trị viên gốc</span>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* TAB 5: ATTEMPTS */}
      {activeTab === 'attempts' && (
        <div className="bg-white rounded-2xl shadow-sm border border-red-100 p-6 md:p-8 space-y-6">
          <h2 className="text-lg font-black text-gray-900">Lịch sử Kết quả Thi ({attempts.length})</h2>
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="bg-gray-50 text-gray-700 uppercase text-xs">
                <tr>
                  <th className="p-3.5 rounded-l-xl">Thí sinh</th>
                  <th className="p-3.5">Đề thi</th>
                  <th className="p-3.5">Điểm số</th>
                  <th className="p-3.5">Kết quả</th>
                  <th className="p-3.5">Thời gian nộp</th>
                  <th className="p-3.5 rounded-r-xl">Thời gian làm bài</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100 font-medium">
                {attempts.length === 0 ? (
                  <tr>
                    <td colSpan={6} className="text-center py-8 text-gray-500">Chưa có lượt thi nào trên hệ thống.</td>
                  </tr>
                ) : (
                  attempts.map((att) => (
                    <tr key={att.id} className="hover:bg-gray-50">
                      <td className="p-3.5">
                        <div className="font-bold text-gray-900">{att.userName}</div>
                        <div className="text-xs text-gray-500 font-mono">{att.userEmail}</div>
                      </td>
                      <td className="p-3.5 font-medium text-gray-800">{att.examTitle}</td>
                      <td className="p-3.5 font-black text-base text-[#b22222]">{att.score}%</td>
                      <td className="p-3.5">
                        <span className={`px-2.5 py-1 rounded-full text-xs font-bold ${
                          att.passed ? 'bg-emerald-100 text-[#006837]' : 'bg-red-100 text-[#b22222]'
                        }`}>
                          {att.passed ? 'ĐẠT' : 'CHƯA ĐẠT'}
                        </span>
                      </td>
                      <td className="p-3.5 text-xs text-gray-600">{new Date(att.submittedAt).toLocaleString('vi-VN')}</td>
                      <td className="p-3.5 text-xs text-gray-600">{Math.floor(att.timeSpentSeconds / 60)} phút {att.timeSpentSeconds % 60} giây</td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* TAB 6: FEEDBACKS */}
      {activeTab === 'feedbacks' && (
        <div className="bg-white rounded-2xl shadow-sm border border-red-100 p-6 md:p-8 space-y-6">
          <h2 className="text-lg font-black text-gray-900">Danh sách Báo lỗi & Góp ý ({feedbacks.length})</h2>
          <div className="space-y-4">
            {feedbacks.length === 0 ? (
              <div className="text-center py-12 bg-gray-50 rounded-xl border border-dashed border-gray-300">
                <MessageSquare className="w-10 h-10 text-gray-300 mx-auto mb-2" />
                <p className="text-sm font-semibold text-gray-600">Chưa có phản hồi hoặc báo lỗi nào.</p>
              </div>
            ) : (
              feedbacks.map((fb) => (
                <div key={fb.id} className="bg-gray-50 border border-gray-200 rounded-xl p-5 space-y-2">
                  <div className="flex justify-between items-center">
                    <div className="flex items-center space-x-2">
                      <span className={`px-2 py-0.5 rounded text-xs font-bold ${
                        fb.type === 'bug' ? 'bg-red-100 text-[#b22222]' : 'bg-emerald-100 text-[#006837]'
                      }`}>
                        {fb.type === 'bug' ? 'Báo lỗi' : 'Góp ý'}
                      </span>
                      <span className="text-xs font-bold text-gray-800">{fb.userName}</span>
                      <span className="text-xs text-gray-500 font-mono">({fb.userEmail})</span>
                    </div>
                    <div className="flex items-center space-x-3">
                      <span className="text-xs text-gray-500">{fb.createdAt}</span>
                      <button
                        onClick={() => onDeleteFeedback(fb.id)}
                        className="text-gray-400 hover:text-red-600 p-1"
                        title="Xóa góp ý"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </div>
                  <p className="text-sm text-gray-700 bg-white p-3 rounded-lg border border-gray-200 leading-relaxed">{fb.content}</p>
                </div>
              ))
            )}
          </div>
        </div>
      )}

      {/* New Subject Modal */}
      {showNewExamModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-xs p-4 animate-fadeIn">
          <div className="bg-white rounded-2xl shadow-2xl max-w-lg w-full overflow-hidden border border-red-100 p-6 space-y-4 max-h-[92vh] overflow-y-auto">
            <h3 className="text-lg font-black text-gray-900">Tạo môn thi mới</h3>
            <form onSubmit={handleCreateExam} className="space-y-4">
              <div>
                <label className="block text-xs font-bold text-gray-700 mb-1">Kỳ thi</label>
                <select
                  value={newPeriodId}
                  onChange={(e) => setNewPeriodId(e.target.value)}
                  className="w-full bg-white border border-gray-300 text-gray-800 text-sm rounded-lg px-3 py-2 outline-none focus:ring-2 focus:ring-[#b22222]"
                >
                  <option value="">-- Chọn kỳ thi --</option>
                  {examPeriods.map((p) => (
                    <option key={p.id} value={p.id}>
                      {p.title} ({p.year})
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-xs font-bold text-gray-700 mb-1">Tên môn thi *</label>
                <input
                  type="text"
                  required
                  value={newTitle}
                  onChange={(e) => setNewTitle(e.target.value)}
                  className="w-full px-4 py-2 text-sm border border-gray-300 rounded-lg outline-none focus:ring-2 focus:ring-[#b22222]"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-gray-700 mb-1">Mã môn thi *</label>
                <input
                  type="text"
                  required
                  value={newCode}
                  onChange={(e) => setNewCode(e.target.value)}
                  className="w-full px-4 py-2 text-sm border border-gray-300 rounded-lg outline-none focus:ring-2 focus:ring-[#b22222]"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-gray-700 mb-1">Đối tượng tham dự</label>
                <select
                  value={newAudience}
                  onChange={(e) => setNewAudience(e.target.value)}
                  className="w-full bg-white border border-gray-300 text-gray-800 text-sm rounded-lg px-3 py-2 outline-none focus:ring-2 focus:ring-[#b22222]"
                >
                  <option value={TARGET_AUDIENCE_SINGLE}>{TARGET_AUDIENCE_SINGLE}</option>
                  <optgroup label={TARGET_AUDIENCE_GROUP_LABEL}>
                    {TARGET_AUDIENCE_GROUP_ITEMS.map((item) => (
                      <option key={item} value={item}>
                        {item}
                      </option>
                    ))}
                  </optgroup>
                </select>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-bold text-gray-700 mb-1">Thời gian (phút)</label>
                  <input
                    type="number"
                    value={newTime}
                    onChange={(e) => setNewTime(Number(e.target.value))}
                    className="w-full px-4 py-2 text-sm border border-gray-300 rounded-lg outline-none focus:ring-2 focus:ring-[#b22222]"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-gray-700 mb-1">Điểm đạt (%)</label>
                  <input
                    type="number"
                    value={newPass}
                    onChange={(e) => setNewPass(Number(e.target.value))}
                    className="w-full px-4 py-2 text-sm border border-gray-300 rounded-lg outline-none focus:ring-2 focus:ring-[#b22222]"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold text-gray-700 mb-1">Mô tả chi tiết</label>
                <textarea
                  rows={2}
                  value={newDesc}
                  onChange={(e) => setNewDesc(e.target.value)}
                  className="w-full px-4 py-2 text-sm border border-gray-300 rounded-lg outline-none focus:ring-2 focus:ring-[#b22222]"
                />
              </div>

              <div className="flex space-x-3 pt-2">
                <button
                  type="button"
                  onClick={() => setShowNewExamModal(false)}
                  className="flex-1 bg-white hover:bg-gray-100 text-gray-700 border border-gray-300 font-bold py-2.5 rounded-xl text-xs"
                >
                  Hủy
                </button>
                <button
                  type="submit"
                  className="flex-1 bg-[#b22222] hover:bg-[#991b1b] text-white font-bold py-2.5 rounded-xl text-xs shadow-md"
                >
                  Tạo môn thi
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* New Exam Period Modal */}
      {showNewPeriodModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-xs p-4 animate-fadeIn">
          <div className="bg-white rounded-2xl shadow-2xl max-w-lg w-full overflow-hidden border border-red-100 p-6 space-y-4">
            <h3 className="text-lg font-black text-gray-900">Tạo kỳ thi mới</h3>
            <form onSubmit={handleCreatePeriod} className="space-y-4">
              <div>
                <label className="block text-xs font-bold text-gray-700 mb-1">Tên kỳ thi *</label>
                <input
                  type="text"
                  required
                  value={pTitle}
                  onChange={(e) => setPTitle(e.target.value)}
                  className="w-full px-4 py-2 text-sm border border-gray-300 rounded-lg outline-none focus:ring-2 focus:ring-[#006837]"
                />
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-bold text-gray-700 mb-1">Loại kỳ thi</label>
                  <select
                    value={pType}
                    onChange={(e) => setPType(e.target.value as any)}
                    className="w-full bg-white border border-gray-300 text-gray-800 text-sm rounded-lg px-3 py-2 outline-none focus:ring-2 focus:ring-[#006837]"
                  >
                    <option value="periodic">Định kỳ hàng năm</option>
                    <option value="individual">Kỳ thi riêng lẻ</option>
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-bold text-gray-700 mb-1">Năm</label>
                  <input
                    type="number"
                    value={pYear}
                    onChange={(e) => setPYear(Number(e.target.value))}
                    className="w-full px-4 py-2 text-sm border border-gray-300 rounded-lg outline-none focus:ring-2 focus:ring-[#006837]"
                  />
                </div>
              </div>

              {pType === 'periodic' && (
                <div>
                  <label className="block text-xs font-bold text-gray-700 mb-1">Đợt số (1 hoặc 2 trong năm)</label>
                  <select
                    value={pPeriodNum}
                    onChange={(e) => setPPeriodNum(Number(e.target.value))}
                    className="w-full bg-white border border-gray-300 text-gray-800 text-sm rounded-lg px-3 py-2 outline-none focus:ring-2 focus:ring-[#006837]"
                  >
                    <option value={1}>Đợt 1 (6 tháng đầu năm)</option>
                    <option value={2}>Đợt 2 (6 tháng cuối năm)</option>
                  </select>
                </div>
              )}

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-bold text-gray-700 mb-1">Từ ngày *</label>
                  <input
                    type="date"
                    required
                    value={pStartDate}
                    onChange={(e) => setPStartDate(e.target.value)}
                    className="w-full px-4 py-2 text-sm border border-gray-300 rounded-lg outline-none focus:ring-2 focus:ring-[#006837]"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-gray-700 mb-1">Đến ngày *</label>
                  <input
                    type="date"
                    required
                    value={pEndDate}
                    onChange={(e) => setPEndDate(e.target.value)}
                    className="w-full px-4 py-2 text-sm border border-gray-300 rounded-lg outline-none focus:ring-2 focus:ring-[#006837]"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold text-gray-700 mb-1">Ghi chú</label>
                <input
                  type="text"
                  value={pNotes}
                  onChange={(e) => setPNotes(e.target.value)}
                  className="w-full px-4 py-2 text-sm border border-gray-300 rounded-lg outline-none focus:ring-2 focus:ring-[#006837]"
                />
              </div>

              <div className="flex space-x-3 pt-2">
                <button
                  type="button"
                  onClick={() => setShowNewPeriodModal(false)}
                  className="flex-1 bg-white hover:bg-gray-100 text-gray-700 border border-gray-300 font-bold py-2.5 rounded-xl text-xs"
                >
                  Hủy
                </button>
                <button
                  type="submit"
                  className="flex-1 bg-[#006837] hover:bg-[#00522b] text-white font-bold py-2.5 rounded-xl text-xs shadow-md"
                >
                  Lưu kỳ thi
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
