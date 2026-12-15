import React, { useState } from 'react';
import { Exam, Question, User, TestAttempt, Feedback } from '../types';
import { exportQuestionsToExcel, downloadSampleExcel, parseExcelToQuestions } from '../utils/excelHelper';
import { Shield, Upload, Download, Sparkles, Plus, Trash2, Users, FileText, CheckCircle, BarChart3, AlertCircle, MessageSquare } from 'lucide-react';

interface AdminPanelProps {
  exams: Exam[];
  questions: Question[];
  users: User[];
  attempts: TestAttempt[];
  feedbacks: Feedback[];
  onAddExam: (exam: Exam) => void;
  onUpdateQuestions: (newQuestions: Question[]) => void;
  onDeleteExam: (examId: string) => void;
  onUpdateUsers: (newUsers: User[]) => void;
}

export const AdminPanel: React.FC<AdminPanelProps> = ({
  exams,
  questions,
  users,
  attempts,
  feedbacks,
  onAddExam,
  onUpdateQuestions,
  onDeleteExam,
  onUpdateUsers,
}) => {
  const [activeTab, setActiveTab] = useState<'exams' | 'questions' | 'ai' | 'users' | 'attempts' | 'feedbacks'>('exams');
  const [selectedExamId, setSelectedExamId] = useState<string>(exams[0]?.id || '');
  const [importing, setImporting] = useState(false);
  const [importMessage, setImportMessage] = useState<{ type: 'success' | 'error'; text: string } | null>(null);

  // AI Generator state
  const [aiTopic, AiTopic] = useState('Nghiệp vụ cho vay hộ sản xuất và doanh nghiệp nhỏ');
  const [aiCount, setAiCount] = useState(5);
  const [aiAudience, setAiAudience] = useState('Lao động chuyên môn nghiệp vụ');
  const [generating, setGenerating] = useState(false);

  // New Exam Modal state
  const [showNewExamModal, setShowNewExamModal] = useState(false);
  const [newTitle, setNewTitle] = useState('');
  const [newCode, setNewCode] = useState('');
  const [newDesc, setNewDesc] = useState('');
  const [newAudience, setNewAudience] = useState(`+ Lao động giữ chức danh chức vụ
+ Lao động chuyên môn nghiệp vụ
- Tín dụng KHDN
- Tín dụng KHCN
- Thẩm định
- Kế toán GDNB
- Kế toán GDKH
- TTQT & Tài trợ TM
- Xử lý nợ
- Kế hoạch & QLRR
- Kiểm tra giám sát nội bộ
- Công nghệ thông tin
- Nhân sự tiền lương
- Pháp chế
- Xây dựng cơ bản
- Quản trị hành chính
- Văn thư - Lễ tân
- Kiểm ngân`);
  const [newTime, setNewTime] = useState(45);
  const [newPass, setNewPass] = useState(50);

  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setImporting(true);
    setImportMessage(null);
    try {
      const parsed = await parseExcelToQuestions(file, selectedExamId);
      const updated = [...questions.filter((q) => q.examId !== selectedExamId), ...parsed];
      onUpdateQuestions(updated);
      setImportMessage({ type: 'success', text: `Nhập thành công ${parsed.length} câu hỏi từ file Excel vào đề thi!` });
    } catch (err: any) {
      setImportMessage({ type: 'error', text: `Lỗi đọc file Excel: ${err.message || 'Định dạng không hợp lệ'}` });
    } finally {
      setImporting(false);
      e.target.value = '';
    }
  };

  const handleGenerateAI = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedExamId) {
      alert('Vui lòng chọn đề thi để thêm câu hỏi AI.');
      return;
    }

    setGenerating(true);
    try {
      const res = await fetch('/api/generate-questions', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          topic: aiTopic,
          targetAudience: aiAudience,
          count: aiCount,
        }),
      });
      const data = await res.json();
      if (data.success && Array.isArray(data.questions)) {
        const newQs: Question[] = data.questions.map((q: any, idx: number) => ({
          id: `q_ai_${Date.now()}_${idx}`,
          examId: selectedExamId,
          stt: questions.filter((q) => q.examId === selectedExamId).length + idx + 1,
          question: q.question,
          options: q.options,
          correctAnswer: q.correctAnswer,
          explanation: q.explanation || 'Theo quy định nghiệp vụ',
          category: q.category || aiTopic,
          difficulty: q.difficulty || 'Trung bình',
        }));

        const updated = [...questions, ...newQs];
        onUpdateQuestions(updated);
        alert(`Đã tạo thành công ${newQs.length} câu hỏi bằng AI Gemini!`);
      } else {
        alert('Không thể tạo câu hỏi từ AI.');
      }
    } catch (err: any) {
      alert(`Lỗi kết nối AI: ${err.message}`);
    } finally {
      setGenerating(false);
    }
  };

  const handleCreateExam = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newTitle || !newCode) {
      alert('Vui lòng điền tên và mã đề thi.');
      return;
    }

    const exam: Exam = {
      id: `exam_${Date.now()}`,
      title: newTitle,
      code: newCode.toUpperCase(),
      description: newDesc || 'Đề kiểm tra nghiệp vụ ngân hàng.',
      category: 'Nghiệp vụ chuyên sâu',
      targetAudience: newAudience,
      timeLimitMinutes: Number(newTime),
      passingScore: Number(newPass),
      totalQuestions: 100,
      status: 'active',
      createdAt: new Date().toISOString().split('T')[0],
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
    setSelectedExamId(exam.id);
    setShowNewExamModal(false);
    setNewTitle('');
    setNewCode('');
    setNewDesc('');
  };

  const currentExamQuestions = questions.filter((q) => q.examId === selectedExamId);

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-8 animate-fadeIn">
      {/* Header */}
      <div className="bg-gradient-to-r from-[#b22222] to-[#8b0000] text-white p-8 rounded-2xl shadow-xl flex flex-col md:flex-row justify-between items-center gap-6">
        <div>
          <div className="inline-flex items-center space-x-2 bg-white/10 px-3 py-1 rounded-full text-xs font-bold mb-3 border border-white/20">
            <Shield className="w-3.5 h-3.5" />
            <span>Khu vực Quản trị Hệ thống (Admin)</span>
          </div>
          <h1 className="text-2xl md:text-3xl font-black">Quản trị Đề thi & Ngân hàng Câu hỏi</h1>
          <p className="text-red-100 text-xs md:text-sm mt-1">
            Toàn quyền quản lý đề thi, nhập dữ liệu Excel, tạo câu hỏi tự động bằng AI Gemini, quản lý người dùng và phản hồi.
          </p>
        </div>

        <button
          onClick={() => setShowNewExamModal(true)}
          className="bg-white text-[#b22222] hover:bg-red-50 font-bold px-5 py-2.5 rounded-xl text-sm shadow-lg transition-all flex items-center space-x-2 shrink-0"
        >
          <Plus className="w-4 h-4" />
          <span>Tạo đề thi mới</span>
        </button>
      </div>

      {/* Tabs */}
      <div className="flex border-b border-gray-200 space-x-6 overflow-x-auto">
        <button
          onClick={() => setActiveTab('exams')}
          className={`pb-3 font-bold text-sm border-b-2 transition-colors flex items-center space-x-2 whitespace-nowrap ${
            activeTab === 'exams' ? 'border-[#b22222] text-[#b22222]' : 'border-transparent text-gray-500 hover:text-gray-800'
          }`}
        >
          <FileText className="w-4 h-4" />
          <span>Quản lý Đề thi ({exams.length})</span>
        </button>
        <button
          onClick={() => setActiveTab('questions')}
          className={`pb-3 font-bold text-sm border-b-2 transition-colors flex items-center space-x-2 whitespace-nowrap ${
            activeTab === 'questions' ? 'border-[#b22222] text-[#b22222]' : 'border-transparent text-gray-500 hover:text-gray-800'
          }`}
        >
          <Upload className="w-4 h-4" />
          <span>Ngân hàng câu hỏi & Excel</span>
        </button>
        <button
          onClick={() => setActiveTab('ai')}
          className={`pb-3 font-bold text-sm border-b-2 transition-colors flex items-center space-x-2 whitespace-nowrap ${
            activeTab === 'ai' ? 'border-[#b22222] text-[#b22222]' : 'border-transparent text-gray-500 hover:text-gray-800'
          }`}
        >
          <Sparkles className="w-4 h-4" />
          <span>Tạo câu hỏi bằng AI Gemini</span>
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
          <span>Lịch sử thi ({attempts.length})</span>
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

      {/* TAB 1: EXAMS */}
      {activeTab === 'exams' && (
        <div className="space-y-6">
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {exams.map((exam) => {
              const qCount = questions.filter((q) => q.examId === exam.id).length;
              return (
                <div key={exam.id} className="bg-white rounded-2xl shadow-sm border border-red-100 p-6 space-y-4 flex flex-col justify-between">
                  <div className="space-y-2">
                    <div className="flex justify-between items-start">
                      <span className="bg-red-50 text-[#b22222] font-bold text-xs px-2.5 py-1 rounded-md border border-red-200">
                        {exam.code}
                      </span>
                      <button
                        onClick={() => {
                          if (confirm(`Bạn có chắc muốn xóa đề thi "${exam.title}"?`)) {
                            onDeleteExam(exam.id);
                          }
                        }}
                        className="text-gray-400 hover:text-red-600 p-1"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                    <h3 className="text-base font-black text-gray-900">{exam.title}</h3>
                    <p className="text-xs text-gray-600 line-clamp-2">{exam.description}</p>
                    <div className="bg-gray-50 p-3 rounded-xl text-xs space-y-1 text-gray-700">
                      <p>• Thời gian: <b>{exam.timeLimitMinutes} phút</b> | Đạt: <b>{exam.passingScore}%</b></p>
                      <p>• Số câu hỏi hiện có: <b className="text-[#006837]">{qCount} câu</b></p>
                    </div>
                  </div>

                  <div className="pt-4 border-t border-gray-100 flex gap-2">
                    <button
                      onClick={() => {
                        setSelectedExamId(exam.id);
                        setActiveTab('questions');
                      }}
                      className="flex-1 bg-red-50 hover:bg-red-100 text-[#b22222] font-bold py-2 rounded-xl text-xs transition-colors"
                    >
                      Quản lý câu hỏi
                    </button>
                    <button
                      onClick={() => exportQuestionsToExcel(questions.filter((q) => q.examId === exam.id), exam.title)}
                      className="bg-emerald-50 hover:bg-emerald-100 text-[#006837] font-bold px-3 py-2 rounded-xl text-xs transition-colors flex items-center space-x-1"
                    >
                      <Download className="w-3.5 h-3.5" />
                      <span>Xuất Excel</span>
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* TAB 2: QUESTIONS & EXCEL IMPORT */}
      {activeTab === 'questions' && (
        <div className="bg-white rounded-2xl shadow-sm border border-red-100 p-6 md:p-8 space-y-6">
          <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4 pb-6 border-b border-gray-100">
            <div>
              <h2 className="text-lg font-black text-gray-900">Quản lý Ngân hàng Câu hỏi & Nhập Excel</h2>
              <p className="text-xs text-gray-500 mt-0.5">
                Định dạng chuẩn Excel: <code className="bg-gray-100 px-1 py-0.5 rounded text-[#b22222]">STT | CÂU HỎI | ĐÁP ÁN 1 | ĐÁP ÁN 2 | ĐÁP ÁN 3 | ĐÁP ÁN 4 | ĐÁP ÁN ĐÚNG | TRÍCH DẪN NGUỒN CÂU HỎI</code>
              </p>
            </div>

            <div className="flex items-center space-x-3 w-full md:w-auto">
              <select
                value={selectedExamId}
                onChange={(e) => setSelectedExamId(e.target.value)}
                className="bg-white border border-gray-300 text-gray-800 text-sm rounded-xl px-4 py-2 outline-none font-semibold focus:ring-2 focus:ring-[#b22222]"
              >
                {exams.map((ex) => (
                  <option key={ex.id} value={ex.id}>
                    {ex.code} - {ex.title}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="bg-gray-50 p-6 rounded-2xl border border-gray-200 flex flex-col md:flex-row justify-between items-center gap-4">
            <div className="space-y-1 text-center md:text-left">
              <div className="text-sm font-bold text-gray-800">Tải file mẫu Excel hoặc Nạp dữ liệu câu hỏi</div>
              <p className="text-xs text-gray-500">Hỗ trợ định dạng .xlsx theo đúng mẫu tiêu chuẩn.</p>
            </div>

            <div className="flex flex-wrap gap-3">
              <button
                onClick={downloadSampleExcel}
                className="bg-white hover:bg-gray-100 text-gray-800 border border-gray-300 font-bold px-4 py-2.5 rounded-xl text-xs flex items-center space-x-2 shadow-sm"
              >
                <Download className="w-4 h-4 text-[#006837]" />
                <span>Tải file mẫu Excel</span>
              </button>

              <label className="bg-[#006837] hover:bg-[#00522b] text-white font-bold px-5 py-2.5 rounded-xl text-xs cursor-pointer shadow-md flex items-center space-x-2 transition-all">
                <Upload className="w-4 h-4" />
                <span>{importing ? 'Đang đọc file...' : 'Nhập dữ liệu từ Excel'}</span>
                <input type="file" accept=".xlsx, .xls" onChange={handleFileUpload} className="hidden" />
              </label>
            </div>
          </div>

          {importMessage && (
            <div className={`p-4 rounded-xl text-xs flex items-center space-x-2 ${
              importMessage.type === 'success' ? 'bg-emerald-50 border border-emerald-200 text-[#006837]' : 'bg-red-50 border border-red-200 text-[#b22222]'
            }`}>
              {importMessage.type === 'success' ? <CheckCircle className="w-4 h-4 shrink-0" /> : <AlertCircle className="w-4 h-4 shrink-0" />}
              <span>{importMessage.text}</span>
            </div>
          )}

          <div>
            <div className="flex justify-between items-center mb-4">
              <h3 className="font-bold text-gray-800 text-sm">
                Danh sách câu hỏi trong đề ({currentExamQuestions.length} câu)
              </h3>
            </div>

            {currentExamQuestions.length === 0 ? (
              <div className="text-center py-12 bg-gray-50 rounded-xl border border-dashed border-gray-300">
                <FileText className="w-10 h-10 text-gray-300 mx-auto mb-2" />
                <p className="text-sm font-semibold text-gray-600">Chưa có câu hỏi nào trong đề thi này.</p>
                <p className="text-xs text-gray-400 mt-1">Hãy nhập file Excel hoặc sử dụng trợ lý AI Gemini để tạo câu hỏi.</p>
              </div>
            ) : (
              <div className="space-y-4 max-h-[600px] overflow-y-auto pr-2">
                {currentExamQuestions.map((q, idx) => (
                  <div key={q.id} className="bg-white border border-gray-200 rounded-xl p-4 space-y-3">
                    <div className="flex justify-between items-start">
                      <span className="text-xs font-bold text-[#b22222]">Câu {idx + 1} (STT: {q.stt || idx + 1})</span>
                      <button
                        onClick={() => {
                          const updated = questions.filter((item) => item.id !== q.id);
                          onUpdateQuestions(updated);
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

      {/* TAB 3: AI GEMINI GENERATOR */}
      {activeTab === 'ai' && (
        <div className="bg-white rounded-2xl shadow-sm border border-red-100 p-6 md:p-8 space-y-6">
          <div className="flex items-center space-x-3 pb-6 border-b border-gray-100">
            <div className="w-12 h-12 rounded-xl bg-red-100 text-[#b22222] flex items-center justify-center font-bold text-xl">
              <Sparkles className="w-6 h-6" />
            </div>
            <div>
              <h2 className="text-lg font-black text-gray-900">Tạo câu hỏi trắc nghiệm thông minh bằng AI Gemini</h2>
              <p className="text-xs text-gray-500">Hệ thống AI tự động biên soạn câu hỏi nghiệp vụ ngân hàng.</p>
            </div>
          </div>

          <form onSubmit={handleGenerateAI} className="space-y-4 max-w-2xl">
            <div>
              <label className="block text-xs font-bold text-gray-700 mb-1">Chọn đề thi đích</label>
              <select
                value={selectedExamId}
                onChange={(e) => setSelectedExamId(e.target.value)}
                className="w-full bg-white border border-gray-300 text-gray-800 text-sm rounded-xl px-4 py-2.5 outline-none font-semibold focus:ring-2 focus:ring-[#b22222]"
              >
                {exams.map((ex) => (
                  <option key={ex.id} value={ex.id}>
                    {ex.code} - {ex.title}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-bold text-gray-700 mb-1">Chủ đề / Nội dung nghiệp vụ</label>
              <input
                type="text"
                required
                value={aiTopic}
                onChange={(e) => AiTopic(e.target.value)}
                placeholder="Ví dụ: Quy chế cho vay khách hàng doanh nghiệp, thẩm định tài sản bảo đảm..."
                className="w-full px-4 py-2.5 text-sm border border-gray-300 rounded-xl focus:ring-2 focus:ring-[#b22222] outline-none font-medium"
              />
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-bold text-gray-700 mb-1">Đối tượng mục tiêu</label>
                <input
                  type="text"
                  value={aiAudience}
                  onChange={(e) => setAiAudience(e.target.value)}
                  className="w-full px-4 py-2.5 text-sm border border-gray-300 rounded-xl focus:ring-2 focus:ring-[#b22222] outline-none font-medium"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-gray-700 mb-1">Số lượng câu hỏi muốn tạo</label>
                <select
                  value={aiCount}
                  onChange={(e) => setAiCount(Number(e.target.value))}
                  className="w-full bg-white border border-gray-300 text-gray-800 text-sm rounded-xl px-4 py-2.5 outline-none font-semibold focus:ring-2 focus:ring-[#b22222]"
                >
                  <option value={3}>3 câu hỏi</option>
                  <option value={5}>5 câu hỏi</option>
                  <option value={10}>10 câu hỏi</option>
                  <option value={15}>15 câu hỏi</option>
                </select>
              </div>
            </div>

            <button
              type="submit"
              disabled={generating}
              className="bg-[#b22222] hover:bg-[#991b1b] text-white font-bold px-6 py-3 rounded-xl text-sm shadow-md transition-all flex items-center space-x-2 disabled:opacity-50"
            >
              <Sparkles className="w-4 h-4" />
              <span>{generating ? 'AI Gemini đang biên soạn câu hỏi...' : 'Tạo câu hỏi ngay bằng AI'}</span>
            </button>
          </form>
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
                    <td className="p-3.5">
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
                    <span className="text-xs text-gray-500">{fb.createdAt}</span>
                  </div>
                  <p className="text-sm text-gray-700 bg-white p-3 rounded-lg border border-gray-200 leading-relaxed">{fb.content}</p>
                </div>
              ))
            )}
          </div>
        </div>
      )}

      {/* New Exam Modal */}
      {showNewExamModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-xs p-4 animate-fadeIn">
          <div className="bg-white rounded-2xl shadow-2xl max-w-lg w-full overflow-hidden border border-red-100 p-6 space-y-4">
            <h3 className="text-lg font-black text-gray-900">Tạo đề thi mới</h3>
            <form onSubmit={handleCreateExam} className="space-y-4">
              <div>
                <label className="block text-xs font-bold text-gray-700 mb-1">Tên đề thi *</label>
                <input
                  type="text"
                  required
                  placeholder="Ví dụ: Đề thi nghiệp vụ Tín dụng 2026"
                  value={newTitle}
                  onChange={(e) => setNewTitle(e.target.value)}
                  className="w-full px-4 py-2 text-sm border border-gray-300 rounded-lg outline-none focus:ring-2 focus:ring-[#b22222]"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-gray-700 mb-1">Mã đề thi *</label>
                <input
                  type="text"
                  required
                  placeholder="TD-2026"
                  value={newCode}
                  onChange={(e) => setNewCode(e.target.value)}
                  className="w-full px-4 py-2 text-sm border border-gray-300 rounded-lg outline-none focus:ring-2 focus:ring-[#b22222]"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-gray-700 mb-1">Đối tượng tham dự</label>
                <textarea
                  rows={3}
                  value={newAudience}
                  onChange={(e) => setNewAudience(e.target.value)}
                  className="w-full px-4 py-2 text-xs border border-gray-300 rounded-lg outline-none focus:ring-2 focus:ring-[#b22222]"
                />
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
                  placeholder="Mô tả cơ cấu đề thi..."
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
                  Tạo đề thi
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
