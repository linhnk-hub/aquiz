import React, { useState, useEffect } from 'react';
import { Exam, Question, User, TestAttempt, Feedback, ExamPeriod, MockExamConfig } from '../types';
import { parseExcelToQuestions } from '../utils/excelHelper';
import {
  TARGET_AUDIENCE_SINGLE,
} from '../data/initialData';
import { Upload, Plus, Trash2, Users, FileText, CheckCircle, BarChart3, AlertCircle, MessageSquare, Calendar, Pencil, GripVertical, Layers } from 'lucide-react';
import { HeroBanner } from './HeroBanner';
import { AudienceSelect } from './AudienceSelect';

interface AdminPanelProps {
  exams: Exam[];
  questions: Question[];
  users: User[];
  attempts: TestAttempt[];
  feedbacks: Feedback[];
  examPeriods: ExamPeriod[];
  audienceOptions: string[];
  mockExamConfigs: MockExamConfig[];
  onAddExam: (exam: Exam) => void;
  onUpdateExam: (exam: Exam) => void;
  onUpdateQuestions: (newQuestions: Question[]) => Promise<void> | void;
  onDeleteExam: (examId: string) => void;
  onUpdateUsers: (newUsers: User[]) => void;
  onDeleteUser: (userId: string) => void;
  onDeleteFeedback: (feedbackId: string) => void;
  onUpdateExamPeriods: (periods: ExamPeriod[]) => void;
  onUpdateAudiences: (audiences: string[]) => void;
  onReorderExams?: (exams: Exam[]) => void;
  onUpdateMockExamConfigs: (configs: MockExamConfig[]) => void;
}

export const AdminPanel: React.FC<AdminPanelProps> = ({
  exams,
  questions,
  users,
  attempts,
  feedbacks,
  examPeriods,
  audienceOptions,
  mockExamConfigs,
  onAddExam,
  onUpdateExam,
  onUpdateQuestions,
  onDeleteExam,
  onUpdateUsers,
  onDeleteUser,
  onDeleteFeedback,
  onUpdateExamPeriods,
  onUpdateAudiences,
  onReorderExams,
  onUpdateMockExamConfigs,
}) => {
  const [activeTab, setActiveTab] = useState<'questions' | 'periods' | 'subjects' | 'mock' | 'attempts' | 'feedbacks' | 'users'>('questions');
  const [selectedPeriodId, setSelectedPeriodId] = useState<string>(examPeriods[0]?.id || '');
  const [selectedExamId, setSelectedExamId] = useState<string>(exams[0]?.id || '');
  const [importing, setImporting] = useState(false);
  const [importMessage, setImportMessage] = useState<{ type: 'success' | 'error' | 'warning'; text: string } | null>(null);

  const TEMPLATE_A: {
    specializedQuestions: number;
    generalQuestions: number;
    generalTopicsBreakdown: Record<string, number>;
  } = {
    specializedQuestions: 75,
    generalQuestions: 25,
    generalTopicsBreakdown: {
      'Mô hình tổ chức, điều lệ, văn hóa': 3,
      'Sản phẩm dịch vụ': 4,
      'Nội quy lao động': 2,
      'Kỹ năng quản lý lãnh đạo': 5,
      'Pháp luật liên quan đến dịch vụ ngân hàng': 4,
      'Kỹ năng giao tiếp, chăm sóc và phát triển khách hàng': 4,
      'Chuyển đổi số': 3,
    },
  };

  const TEMPLATE_B: {
    specializedQuestions: number;
    generalQuestions: number;
    generalTopicsBreakdown: Record<string, number>;
  } = {
    specializedQuestions: 75,
    generalQuestions: 25,
    generalTopicsBreakdown: {
      'Mô hình tổ chức, điều lệ văn hóa': 3,
      'Sản phẩm dịch vụ': 4,
      'Nội quy lao động': 3,
      'Pháp luật liên quan đến hoạt động ngân hàng': 4,
      'Kỹ năng giao tiếp, chăm sóc và phát triển khách hàng': 5,
      'Tiêu chuẩn phong cách giao dịch': 3,
      'Chuyển đổi số': 3,
    },
  };

  const TEMPLATE_C: {
    specializedQuestions: number;
    generalQuestions: number;
    generalTopicsBreakdown: Record<string, number>;
  } = {
    specializedQuestions: 75,
    generalQuestions: 25,
    generalTopicsBreakdown: {
      'Mô hình tổ chức, điều lệ, văn hóa': 3,
      'Sản phẩm dịch vụ': 5,
      'Nội quy lao động': 3,
      'Pháp luật liên quan đến hoạt động ngân hàng': 4,
      'Kỹ năng giao tiếp, chăm sóc và phát triển khách hàng': 5,
      'Chuyển đổi số': 5,
    },
  };

  // General Knowledge Groups state
  const [generalGroups, setGeneralGroups] = useState<Array<{
    id: string;
    name: string;
    generalQuestions: number;
    topicsBreakdown: Record<string, number>;
  }>>([
    {
      id: 'group_a',
      name: 'Mẫu A - Quản lý / Lãnh đạo (25 câu)',
      generalQuestions: 25,
      topicsBreakdown: TEMPLATE_A.generalTopicsBreakdown,
    },
    {
      id: 'group_b',
      name: 'Mẫu B - Chuyên môn nghiệp vụ chuẩn (25 câu)',
      generalQuestions: 25,
      topicsBreakdown: TEMPLATE_B.generalTopicsBreakdown,
    },
    {
      id: 'group_c',
      name: 'Mẫu C - Chuyên môn nghiệp vụ nâng cao (25 câu)',
      generalQuestions: 25,
      topicsBreakdown: TEMPLATE_C.generalTopicsBreakdown,
    },
  ]);
  const [selectedGeneralGroupId, setSelectedGeneralGroupId] = useState<string>('group_b');
  const [showGeneralGroupModal, setShowGeneralGroupModal] = useState(false);

  // Mock Exam Setup state
  const [showMockModal, setShowMockModal] = useState(false);
  const [editingMockConfig, setEditingMockConfig] = useState<MockExamConfig | null>(null);
  const [mockPeriodId, setMockPeriodId] = useState(examPeriods[0]?.id || '');
  const [mockTitle, setMockTitle] = useState('');
  const [mockAudience, setMockAudience] = useState(audienceOptions[0] || TARGET_AUDIENCE_SINGLE);
  const [mockExamIds, setMockExamIds] = useState<string[]>([]); // Nhóm nghiệp vụ
  const [mockGeneralExamIds, setMockGeneralExamIds] = useState<string[]>([]); // Kiến thức chung
  const [mockQuestionCounts, setMockQuestionCounts] = useState<Record<string, number>>({});
  const [mockSpecialized, setMockSpecialized] = useState(75);
  const [mockGeneral, setMockGeneral] = useState(25);
  const [mockGeneralTopics, setMockGeneralTopics] = useState<Record<string, number>>(TEMPLATE_B.generalTopicsBreakdown);

  const applyTemplate = (tmpl: { specializedQuestions: number; generalQuestions: number; generalTopicsBreakdown: Record<string, number> }) => {
    setMockSpecialized(tmpl.specializedQuestions);
    setMockGeneral(tmpl.generalQuestions);
    setMockGeneralTopics({ ...tmpl.generalTopicsBreakdown });
  };

  const openCreateMockModal = () => {
    setEditingMockConfig(null);
    setMockPeriodId(examPeriods[0]?.id || '');
    setMockTitle('Thi thử trực tuyến');
    setMockAudience(audienceOptions[0] || TARGET_AUDIENCE_SINGLE);
    setMockExamIds(exams.filter((e) => !e.isGeneral).map((e) => e.id));
    setMockGeneralExamIds(exams.filter((e) => e.isGeneral).map((e) => e.id));
    setMockQuestionCounts({});
    applyTemplate(TEMPLATE_B);
    setShowMockModal(true);
  };

  const openEditMockModal = (cfg: MockExamConfig) => {
    setEditingMockConfig(cfg);
    setMockPeriodId(cfg.periodId);
    setMockTitle(cfg.title || cfg.targetAudience);
    setMockAudience(cfg.targetAudience);
    setMockExamIds(cfg.examIds || []);
    setMockGeneralExamIds(cfg.generalExamIds || exams.filter((e) => e.isGeneral).map((e) => e.id));
    setMockQuestionCounts(cfg.questionCounts || {});
    if (cfg.structureBreakdown) {
      setMockSpecialized(cfg.structureBreakdown.specializedQuestions);
      setMockGeneral(cfg.structureBreakdown.generalQuestions);
      setMockGeneralTopics(cfg.structureBreakdown.generalTopicsBreakdown || TEMPLATE_B.generalTopicsBreakdown);
    } else {
      applyTemplate(TEMPLATE_B);
    }
    setShowMockModal(true);
  };

  const handleSaveMockConfig = (e: React.FormEvent) => {
    e.preventDefault();
    if (mockExamIds.length === 0) {
      alert('Vui lòng chọn ít nhất 1 nhóm nghiệp vụ cho thiết lập thi thử.');
      return;
    }
    const newConfig: MockExamConfig = {
      id: editingMockConfig ? editingMockConfig.id : `mock_cfg_${Date.now()}`,
      periodId: mockPeriodId,
      title: mockTitle.trim() || `Thi thử: ${mockAudience}`,
      targetAudience: mockAudience,
      examIds: mockExamIds,
      generalExamIds: mockGeneralExamIds,
      questionCounts: mockQuestionCounts,
      timeLimitMinutes: 45,
      passingScore: 50,
      structureBreakdown: {
        specializedQuestions: Number(mockSpecialized),
        generalQuestions: Number(mockGeneral),
        generalTopicsBreakdown: mockGeneralTopics,
      },
      updatedAt: new Date().toISOString(),
    };

    if (editingMockConfig) {
      onUpdateMockExamConfigs(mockExamConfigs.map((c) => (c.id === editingMockConfig.id ? newConfig : c)));
    } else {
      onUpdateMockExamConfigs([...mockExamConfigs, newConfig]);
    }
    setShowMockModal(false);
  };

  useEffect(() => {
    if (importMessage) {
      const timer = setTimeout(() => {
        setImportMessage(null);
      }, 5000);
      return () => clearTimeout(timer);
    }
  }, [importMessage]);

  // Subject/Exam Modal state (create & edit)
  const [showNewExamModal, setShowNewExamModal] = useState(false);
  const [editingExam, setEditingExam] = useState<Exam | null>(null);
  const [newTitle, setNewTitle] = useState('');
  const [newCode, setNewCode] = useState('');
  const [newDesc, setNewDesc] = useState('');
  const [newPeriodId, setNewPeriodId] = useState(examPeriods[0]?.id || '');
  const [newAudience, setNewAudience] = useState(audienceOptions[0] || TARGET_AUDIENCE_SINGLE);
  const [newTime, setNewTime] = useState<number | ''>(45);
  const [newPass, setNewPass] = useState(50);
  const [newIsHidden, setNewIsHidden] = useState(false);
  const [newIsGeneral, setNewIsGeneral] = useState(false);
  const [newIsHiddenInMock, setNewIsHiddenInMock] = useState(false);

  // Target Audience Manager inside Subject Modal
  const [showAudienceManager, setShowAudienceManager] = useState(false);
  const [newAudienceText, setNewAudienceText] = useState('');
  const [newAudienceType, setNewAudienceType] = useState<'group' | 'single'>('group');

  // Exam Period Modal state (create & edit)
  const [showNewPeriodModal, setShowNewPeriodModal] = useState(false);
  const [editingPeriod, setEditingPeriod] = useState<ExamPeriod | null>(null);
  const [pTitle, setPTitle] = useState('');
  const [pYear, setPYear] = useState(new Date().getFullYear());
  const [pStartDate, setPStartDate] = useState('');
  const [pEndDate, setPEndDate] = useState('');
  const [pStatus, setPStatus] = useState<'active' | 'upcoming' | 'closed'>('upcoming');
  const [pNotes, setPNotes] = useState('');

  // Drag and drop reordering for subjects
  const [draggedExamId, setDraggedExamId] = useState<string | null>(null);
  const [dragOverExamId, setDragOverExamId] = useState<string | null>(null);

  const handleExamDragStart = (e: React.DragEvent, id: string) => {
    e.dataTransfer.setData('text/plain', id);
    setDraggedExamId(id);
  };

  const handleExamDragOver = (e: React.DragEvent, id: string) => {
    e.preventDefault();
    if (id !== dragOverExamId) {
      setDragOverExamId(id);
    }
  };

  const handleExamDrop = (e: React.DragEvent, targetId: string) => {
    e.preventDefault();
    const sourceId = draggedExamId || e.dataTransfer.getData('text/plain');
    if (sourceId && sourceId !== targetId && onReorderExams) {
      const oldIndex = exams.findIndex((ex) => ex.id === sourceId);
      const newIndex = exams.findIndex((ex) => ex.id === targetId);
      if (oldIndex !== -1 && newIndex !== -1) {
        const updated = [...exams];
        const [moved] = updated.splice(oldIndex, 1);
        updated.splice(newIndex, 0, moved);
        onReorderExams(updated);
      }
    }
    setDraggedExamId(null);
    setDragOverExamId(null);
  };

  // Drag and drop reordering for target audiences
  const [draggedAudienceItem, setDraggedAudienceItem] = useState<string | null>(null);
  const [dragOverAudienceItem, setDragOverAudienceItem] = useState<string | null>(null);

  const handleAudienceDragStart = (e: React.DragEvent, item: string) => {
    e.dataTransfer.setData('text/plain', item);
    setDraggedAudienceItem(item);
  };

  const handleAudienceDragOver = (e: React.DragEvent, item: string) => {
    e.preventDefault();
    if (item !== dragOverAudienceItem) {
      setDragOverAudienceItem(item);
    }
  };

  const handleAudienceDrop = (e: React.DragEvent, targetItem: string) => {
    e.preventDefault();
    const sourceItem = draggedAudienceItem || e.dataTransfer.getData('text/plain');
    if (sourceItem && sourceItem !== targetItem) {
      const oldIndex = audienceOptions.indexOf(sourceItem);
      const newIndex = audienceOptions.indexOf(targetItem);
      if (oldIndex !== -1 && newIndex !== -1) {
        const updated = [...audienceOptions];
        const [moved] = updated.splice(oldIndex, 1);
        updated.splice(newIndex, 0, moved);
        onUpdateAudiences(updated);
      }
    }
    setDraggedAudienceItem(null);
    setDragOverAudienceItem(null);
  };

  const [editingAudienceItem, setEditingAudienceItem] = useState<string | null>(null);
  const [editingAudienceText, setEditingAudienceText] = useState('');

  const handleStartEditAudience = (item: string) => {
    setEditingAudienceItem(item);
    setEditingAudienceText(item.replace(/^[+\-]\s*/, ''));
  };

  const handleSaveEditAudience = (oldItem: string) => {
    const cleaned = editingAudienceText.trim();
    if (!cleaned) {
      alert('Tên đối tượng không được để trống.');
      return;
    }
    const prefix = oldItem.startsWith('+') ? '+ ' : oldItem.startsWith('-') ? '- ' : '';
    const cleanName = cleaned.replace(/^[+\-]\s*/, '');
    const formatted = `${prefix}${cleanName}`;

    if (audienceOptions.some((a) => a.toLowerCase() === formatted.toLowerCase() && a !== oldItem)) {
      alert('Tên đối tượng này đã tồn tại trong danh sách.');
      return;
    }

    const updated = audienceOptions.map((a) => (a === oldItem ? formatted : a));
    onUpdateAudiences(updated);
    if (newAudience === oldItem) {
      setNewAudience(formatted);
    }
    setEditingAudienceItem(null);
    setEditingAudienceText('');
  };

  const handleImportSubjectsFromAudiences = () => {
    if (!audienceOptions || audienceOptions.length === 0) {
      alert('Danh sách đối tượng đang trống.');
      return;
    }

    let addedCount = 0;
    audienceOptions.forEach((aud) => {
      const exists = exams.some((ex) => ex.targetAudience === aud);
      if (!exists) {
        const cleanName = aud.replace(/^[+\-]\s*/, '');
        const codePrefix = cleanName
          .split(' ')
          .map((w) => w[0])
          .join('')
          .toUpperCase()
          .substring(0, 4);
        const code = `${codePrefix || 'TH'}_${Math.floor(100 + Math.random() * 900)}`;

        const newExam: Exam = {
          id: `exam_${Date.now()}_${Math.random().toString(36).substring(2, 6)}`,
          title: `Kiểm tra nghiệp vụ - ${cleanName}`,
          code,
          description: `Môn thi kiểm tra nghiệp vụ chuyên sâu dành cho ${cleanName}.`,
          category: 'Nghiệp vụ chuyên sâu',
          targetAudience: aud,
          timeLimitMinutes: 45,
          passingScore: 50,
          totalQuestions: 100,
          createdAt: new Date().toISOString().split('T')[0],
          periodId: examPeriods[0]?.id || undefined,
          structure: {
            targetAudience: aud,
            format: `Trắc nghiệm trực tuyến trên hệ thống AQuiz (45 phút / 100 câu hỏi)`,
            totalQuestions: 100,
            timeLimitMinutes: 45,
            passingScore: 50,
            breakdown: {
              specializedQuestions: 75,
              generalQuestions: 25,
              generalTopics: ['Mô hình tổ chức', 'Văn hóa doanh nghiệp', 'Pháp luật ngân hàng', 'Chuyển đổi số'],
            },
          },
        };
        onAddExam(newExam);
        addedCount++;
      }
    });

    if (addedCount > 0) {
      alert(`Đã import thành công ${addedCount} môn thi từ danh sách đối tượng!`);
    } else {
      alert('Tất cả đối tượng trong danh sách đã có môn thi tương ứng.');
    }
  };

  const openCreateExamModal = (defaultPeriodId?: string) => {
    setEditingExam(null);
    setNewTitle('');
    setNewCode('');
    setNewDesc('');
    setNewPeriodId(defaultPeriodId ?? (selectedPeriodId || examPeriods[0]?.id || ''));
    setNewAudience(audienceOptions[0] || TARGET_AUDIENCE_SINGLE);
    setNewTime('');
    setNewPass(50);
    setNewIsHidden(false);
    setNewIsGeneral(false);
    setNewIsHiddenInMock(false);
    setShowAudienceManager(false);
    setNewAudienceText('');
    setShowNewExamModal(true);
  };

  const openEditExamModal = (exam: Exam) => {
    setEditingExam(exam);
    setNewTitle(exam.title);
    setNewCode(exam.code);
    setNewDesc(exam.description);
    setNewPeriodId(exam.periodId || '');
    setNewAudience(exam.targetAudience || audienceOptions[0] || TARGET_AUDIENCE_SINGLE);
    setNewTime(exam.timeLimitMinutes ? exam.timeLimitMinutes : '');
    setNewPass(exam.passingScore);
    setNewIsHidden(Boolean(exam.isHidden));
    setNewIsGeneral(Boolean(exam.isGeneral));
    setNewIsHiddenInMock(Boolean(exam.isHiddenInMock));
    setShowAudienceManager(false);
    setNewAudienceText('');
    setShowNewExamModal(true);
  };

  const openCreatePeriodModal = () => {
    setEditingPeriod(null);
    setPTitle('');
    setPYear(new Date().getFullYear());
    setPStartDate('');
    setPEndDate('');
    setPStatus('upcoming');
    setPNotes('');
    setShowNewPeriodModal(true);
  };

  const openEditPeriodModal = (period: ExamPeriod) => {
    setEditingPeriod(period);
    setPTitle(period.title);
    setPYear(period.year);
    setPStartDate(period.startDate || '');
    setPEndDate(period.endDate || '');
    setPStatus(period.status);
    setPNotes(period.notes || '');
    setShowNewPeriodModal(true);
  };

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

  const handleSaveExam = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newTitle.trim() || !newCode.trim()) {
      alert('Vui lòng điền tên và mã môn thi.');
      return;
    }

    const cleanTitle = newTitle.trim();
    const cleanCode = newCode.trim().toUpperCase();
    const cleanDesc = editingExam ? newDesc.trim() : (newDesc.trim() || 'Môn thi kiểm tra nghiệp vụ ngân hàng.');

    const timeVal = newTime === '' ? 45 : Number(newTime);
    const passVal = Number(newPass) || 50;

    if (editingExam) {
      const updatedExam: Exam = {
        ...editingExam,
        title: cleanTitle,
        code: cleanCode,
        description: cleanDesc,
        targetAudience: newAudience,
        timeLimitMinutes: timeVal,
        passingScore: passVal,
        isHidden: newIsHidden,
        isHiddenInMock: newIsHiddenInMock,
        isGeneral: newIsGeneral,
        category: newIsGeneral ? 'Kiến thức chung' : 'Nghiệp vụ',
        ...(newPeriodId ? { periodId: newPeriodId } : {}),
        structure: {
          ...editingExam.structure,
          targetAudience: newAudience,
          format: `Trắc nghiệm trực tuyến trên hệ thống AQuiz (${newTime} phút / ${editingExam.structure?.totalQuestions || editingExam.totalQuestions || 100} câu hỏi)`,
          timeLimitMinutes: Number(newTime),
          passingScore: Number(newPass),
        },
      };
      if (!newPeriodId) {
        delete updatedExam.periodId;
      }
      onUpdateExam(updatedExam);
      if (newPeriodId) {
        setSelectedPeriodId(newPeriodId);
      }
      setSelectedExamId(updatedExam.id);
    } else {
      const exam: Exam = {
        id: `exam_${Date.now()}`,
        title: cleanTitle,
        code: cleanCode,
        description: cleanDesc,
        category: newIsGeneral ? 'Kiến thức chung' : 'Nghiệp vụ',
        targetAudience: newAudience,
        timeLimitMinutes: timeVal,
        passingScore: passVal,
        totalQuestions: 100,
        isHidden: newIsHidden,
        isHiddenInMock: newIsHiddenInMock,
        isGeneral: newIsGeneral,
        createdAt: new Date().toISOString().split('T')[0],
        ...(newPeriodId ? { periodId: newPeriodId } : {}),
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
    }

    setShowNewExamModal(false);
    setEditingExam(null);
    setNewTitle('');
    setNewCode('');
    setNewDesc('');
  };

  const handleSavePeriod = (e: React.FormEvent) => {
    e.preventDefault();
    if (!pTitle.trim()) {
      alert('Vui lòng nhập tên kỳ thi.');
      return;
    }

    if (editingPeriod) {
      const updatedPeriod: ExamPeriod = {
        id: editingPeriod.id,
        title: pTitle.trim(),
        type: 'periodic',
        year: Number(pYear),
        ...(editingPeriod.examId ? { examId: editingPeriod.examId } : {}),
        startDate: pStartDate || '',
        endDate: pEndDate || '',
        status: pStatus,
        notes: pNotes.trim(),
      };
      onUpdateExamPeriods(examPeriods.map((p) => (p.id === editingPeriod.id ? updatedPeriod : p)));
    } else {
      const newPeriod: ExamPeriod = {
        id: `period_${Date.now()}`,
        title: pTitle.trim(),
        type: 'periodic',
        year: Number(pYear),
        startDate: pStartDate || '',
        endDate: pEndDate || '',
        status: 'upcoming',
        notes: pNotes.trim(),
      };

      onUpdateExamPeriods([...examPeriods, newPeriod]);
      setSelectedPeriodId(newPeriod.id);
      setNewPeriodId(newPeriod.id);
    }

    setShowNewPeriodModal(false);
    setEditingPeriod(null);
    setPTitle('');
    setPStartDate('');
    setPEndDate('');
    setPNotes('');
  };

  const handleAddAudience = () => {
    const cleaned = newAudienceText.trim().replace(/^[+\-]\s*/, '');
    if (!cleaned) {
      alert('Vui lòng nhập tên đối tượng.');
      return;
    }
    const formatted = newAudienceType === 'single' ? `+ ${cleaned}` : `- ${cleaned}`;
    if (audienceOptions.some((a) => a.toLowerCase() === formatted.toLowerCase())) {
      alert('Đối tượng này đã tồn tại trong danh sách.');
      return;
    }
    const next = [...audienceOptions, formatted];
    onUpdateAudiences(next);
    setNewAudience(formatted);
    setNewAudienceText('');
  };

  const handleDeleteAudience = (item: string) => {
    if (audienceOptions.length <= 1) {
      alert('Cần giữ lại ít nhất 1 đối tượng thi.');
      return;
    }
    const next = audienceOptions.filter((a) => a !== item);
    onUpdateAudiences(next);
    if (newAudience === item) {
      setNewAudience(next[0]);
    }
  };

  const currentPeriod = examPeriods.find(p => p.id === selectedPeriodId);
  const currentPeriodQuestions = questions.filter(
    (q) =>
      (q.examPeriodId === selectedPeriodId || (!q.examPeriodId && currentPeriod?.examId === q.examId)) &&
      (!effectiveExamId || q.examId === effectiveExamId)
  ).sort((a, b) => (a.stt ?? 0) - (b.stt ?? 0));

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-8 animate-fadeIn">
      <HeroBanner
        title="Quản trị hệ thống"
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
          <span>Kỳ thi ({examPeriods.length})</span>
        </button>
        <button
          onClick={() => setActiveTab('subjects')}
          className={`pb-3 font-bold text-sm border-b-2 transition-colors flex items-center space-x-2 whitespace-nowrap ${
            activeTab === 'subjects' ? 'border-[#b22222] text-[#b22222]' : 'border-transparent text-gray-500 hover:text-gray-800'
          }`}
        >
          <FileText className="w-4 h-4" />
          <span>Kiến thức nghiệp vụ ({exams.length})</span>
        </button>
        <button
          onClick={() => setActiveTab('mock')}
          className={`pb-3 font-bold text-sm border-b-2 transition-colors flex items-center space-x-2 whitespace-nowrap ${
            activeTab === 'mock' ? 'border-[#b22222] text-[#b22222]' : 'border-transparent text-gray-500 hover:text-gray-800'
          }`}
        >
          <FileText className="w-4 h-4" />
          <span>Thi thử ({mockExamConfigs.length})</span>
        </button>
        <button
          onClick={() => setActiveTab('attempts')}
          className={`pb-3 font-bold text-sm border-b-2 transition-colors flex items-center space-x-2 whitespace-nowrap ${
            activeTab === 'attempts' ? 'border-[#b22222] text-[#b22222]' : 'border-transparent text-gray-500 hover:text-gray-800'
          }`}
        >
          <BarChart3 className="w-4 h-4" />
          <span>Kết quả thi ({attempts.length})</span>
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
        <button
          onClick={() => setActiveTab('users')}
          className={`pb-3 font-bold text-sm border-b-2 transition-colors flex items-center space-x-2 whitespace-nowrap ${
            activeTab === 'users' ? 'border-[#b22222] text-[#b22222]' : 'border-transparent text-gray-500 hover:text-gray-800'
          }`}
        >
          <Users className="w-4 h-4" />
          <span>Người dùng ({users.length})</span>
        </button>
      </div>

      {/* TAB 1: QUESTIONS & EXCEL UPLOAD BY EXAM PERIOD */}
      {activeTab === 'questions' && (
        <div className="bg-white rounded-2xl shadow-sm border border-red-100 p-6 md:p-8 space-y-6">
          <div className="pb-6 border-b border-gray-100">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              <select
                value={selectedPeriodId}
                onChange={(e) => setSelectedPeriodId(e.target.value)}
                className="w-full bg-white border border-gray-300 text-gray-800 text-sm rounded-xl px-4 py-2.5 outline-none font-semibold focus:ring-2 focus:ring-[#b22222]"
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
                className="w-full bg-white border border-gray-300 text-gray-800 text-sm rounded-xl px-4 py-2.5 outline-none font-semibold focus:ring-2 focus:ring-[#b22222]"
              >
                {examsForSelectedPeriod.length === 0 ? (
                  <option value="">Chưa có kiến thức nghiệp vụ</option>
                ) : (
                  examsForSelectedPeriod.map((ex) => (
                    <option key={ex.id} value={ex.id}>
                      {`Thi nghiệp vụ ${ex.title.replace(/^Kiểm tra nghiệp vụ\s*-\s*/i, '')}${currentPeriod ? ` - ${currentPeriod.title}` : ''}`}
                    </option>
                  ))
                )}
              </select>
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
                Danh sách câu hỏi: <b className="text-[#b22222]">{currentPeriod?.title}</b>{' '}
                {exams.find((e) => e.id === effectiveExamId) && (
                  <>— <b className="text-[#006837]">{`Thi nghiệp vụ ${exams.find((e) => e.id === effectiveExamId)?.title.replace(/^Kiểm tra nghiệp vụ\s*-\s*/i, '')}${currentPeriod ? ` - ${currentPeriod.title}` : ''}`}</b>{' '}</>
                )}
                ({currentPeriodQuestions.length} câu)
              </h3>
              {currentPeriodQuestions.length > 0 && (
                <button
                  type="button"
                  onClick={() => {
                    const targetExam = exams.find(e => e.id === effectiveExamId);
                    const confirmMsg = targetExam 
                      ? `Bạn có chắc chắn muốn xóa toàn bộ ${currentPeriodQuestions.length} câu hỏi của môn thi "${targetExam.code} - ${targetExam.title}" không?`
                      : `Bạn có chắc chắn muốn xóa toàn bộ ${currentPeriodQuestions.length} câu hỏi trong danh sách này không?`;
                    
                    if (confirm(confirmMsg)) {
                      const remainingQuestions = questions.filter(q => !currentPeriodQuestions.some(pq => pq.id === q.id));
                      Promise.resolve(onUpdateQuestions(remainingQuestions)).then(() => {
                        setImportMessage({ type: 'success', text: 'Đã xóa toàn bộ câu hỏi thành công!' });
                      }).catch((err: any) => {
                        setImportMessage({ type: 'error', text: `Lỗi xóa câu hỏi: ${err?.message || 'Không thể đồng bộ'}` });
                      });
                    }
                  }}
                  className="bg-red-50 text-[#b22222] hover:bg-red-100 border border-red-200 font-bold p-2 md:px-3 md:py-1.5 rounded-xl text-xs flex items-center space-x-1.5 transition-all shadow-sm"
                  title="Xóa toàn bộ câu hỏi"
                >
                  <Trash2 className="w-4 h-4" />
                  <span className="hidden md:inline">Xóa toàn bộ câu hỏi</span>
                </button>
              )}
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
              <h2 className="text-lg font-black text-gray-900">Danh sách Kỳ thi ({examPeriods.length})</h2>
            </div>
            <button
              onClick={openCreatePeriodModal}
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
                    <div className="flex justify-between items-start gap-2">
                      <span className="px-2.5 py-1 rounded text-xs font-bold bg-red-100 text-[#b22222]">
                        {`Kỳ thi năm ${period.year}`}
                      </span>
                      <div className="flex items-center space-x-1 shrink-0">
                        <button
                          type="button"
                          onClick={() => openEditPeriodModal(period)}
                          title="Chỉnh sửa kỳ thi"
                          className="text-gray-400 hover:text-[#006837] p-1"
                        >
                          <Pencil className="w-4 h-4" />
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            if (confirm(`Xóa kỳ thi "${period.title}"?`)) {
                              onUpdateExamPeriods(examPeriods.filter((p) => p.id !== period.id));
                            }
                          }}
                          title="Xóa kỳ thi"
                          className="text-gray-400 hover:text-red-600 p-1"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </div>

                    <h3 className="text-base font-black text-gray-900">{period.title}</h3>
                    <p className="text-xs text-gray-600">
                      Môn thi liên kết:{' '}
                      <b>{linkedExams.length > 0 ? linkedExams.map((e) => e.title).join(', ') : 'Chưa tạo môn thi'}</b>
                    </p>

                    <div className="bg-white p-3 rounded-xl border border-gray-200 text-xs space-y-1 text-gray-700">
                      <p>
                        • Thời gian:{' '}
                        {period.startDate && period.endDate ? (
                          <><b>{period.startDate}</b> đến <b>{period.endDate}</b></>
                        ) : period.startDate ? (
                          <>Từ <b>{period.startDate}</b></>
                        ) : period.endDate ? (
                          <>Đến <b>{period.endDate}</b></>
                        ) : (
                          <b>Không giới hạn thời gian</b>
                        )}
                      </p>
                      {period.notes && <p>• Ghi chú: {period.notes}</p>}
                    </div>
                  </div>

                  <div className="pt-2">
                    <span className={`inline-block px-2.5 py-1 rounded-full text-xs font-bold ${
                      period.status === 'active'
                        ? 'bg-emerald-100 text-[#006837]'
                        : period.status === 'closed'
                        ? 'bg-gray-200 text-gray-700'
                        : 'bg-amber-100 text-amber-800'
                    }`}>
                      {period.status === 'active' ? 'Đang mở' : period.status === 'closed' ? 'Đã đóng' : 'Sắp diễn ra'}
                    </span>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* TAB 3: SUBJECTS */}
      {activeTab === 'subjects' && (
        <div className="bg-white rounded-2xl shadow-sm border border-red-100 p-6 md:p-8 space-y-6">
          <div className="flex justify-between items-center pb-6 border-b border-gray-100">
            <div>
              <h2 className="text-lg font-black text-gray-900">Danh sách Kiến thức nghiệp vụ ({exams.length})</h2>
            </div>
            <div className="flex items-center space-x-2">
              <button
                onClick={handleImportSubjectsFromAudiences}
                className="bg-emerald-50 text-[#006837] hover:bg-emerald-100 border border-emerald-300 font-bold px-4 py-2 rounded-xl text-xs shadow-sm transition-all flex items-center space-x-1.5"
              >
                <Upload className="w-4 h-4" />
                <span>Import môn thi từ danh sách đối tượng</span>
              </button>
              <button
                onClick={() => openCreateExamModal()}
                className="bg-[#b22222] hover:bg-[#991b1b] text-white font-bold px-4 py-2 rounded-xl text-xs shadow-md flex items-center space-x-1.5"
              >
                <Plus className="w-4 h-4" />
                <span>Tạo môn thi mới</span>
              </button>
            </div>
          </div>

          {exams.length === 0 ? (
            <div className="text-center py-10 bg-gray-50 rounded-xl border border-dashed border-gray-300">
              <FileText className="w-10 h-10 text-gray-300 mx-auto mb-2" />
              <p className="text-sm font-semibold text-gray-600">Chưa có môn thi nào được tạo.</p>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {exams.map((ex) => {
                const linkedPeriod = examPeriods.find((p) => p.id === ex.periodId);
                return (
                  <div
                    key={ex.id}
                    draggable={true}
                    onDragStart={(e) => handleExamDragStart(e, ex.id)}
                    onDragOver={(e) => handleExamDragOver(e, ex.id)}
                    onDrop={(e) => handleExamDrop(e, ex.id)}
                    onDragEnd={() => { setDraggedExamId(null); setDragOverExamId(null); }}
                    className={`bg-gray-50 border border-gray-200 rounded-2xl p-6 space-y-3 flex flex-col justify-between transition-all duration-300 cursor-move ${
                      draggedExamId === ex.id ? 'opacity-40 scale-95 border-dashed border-2 border-[#b22222]' : ''
                    } ${
                      dragOverExamId === ex.id ? 'scale-[1.03] -translate-y-1 shadow-xl border-2 border-[#b22222] bg-red-50/50' : ''
                    }`}
                  >
                    <div className="space-y-2">
                      <div className="flex justify-between items-start gap-2">
                        <div className="flex items-center space-x-1.5 cursor-grab active:cursor-grabbing" title="Kéo để sắp xếp môn thi">
                          <GripVertical className="w-4 h-4 text-gray-400 shrink-0" />
                          <span className="bg-red-50 text-[#b22222] font-bold text-xs px-2.5 py-1 rounded border border-red-200">
                            {ex.code}
                          </span>
                        </div>
                        <div className="flex items-center space-x-1 shrink-0">
                          <button
                            type="button"
                            onClick={() => openEditExamModal(ex)}
                            title="Chỉnh sửa môn thi"
                            className="text-gray-400 hover:text-[#006837] p-1"
                          >
                            <Pencil className="w-4 h-4" />
                          </button>
                          <button
                            type="button"
                            onClick={() => {
                              if (confirm(`Xóa môn thi "${ex.code} - ${ex.title}"?`)) {
                                onDeleteExam(ex.id);
                              }
                            }}
                            title="Xóa môn thi"
                            className="text-gray-400 hover:text-red-600 p-1"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </div>
                      </div>

                      <h3 className="text-base font-black text-gray-900">{ex.title}</h3>
                      <p className="text-xs text-gray-600 line-clamp-2">{ex.description}</p>

                      <div className="bg-white p-3 rounded-xl border border-gray-200 text-xs space-y-1 text-gray-700">
                        <p>• Kỳ thi: <b>{linkedPeriod ? linkedPeriod.title : 'Chưa gắn kỳ thi'}</b></p>
                        <p>• Đối tượng: <b>{ex.targetAudience.replace(/^[+\-]\s*/, '')}</b></p>
                        <p>• Thời gian: <b>{ex.timeLimitMinutes ? `${ex.timeLimitMinutes} phút` : 'Không giới hạn'}</b> • Đạt: <b>{ex.passingScore}%</b></p>
                      </div>
                    </div>

                    <div className="pt-2 flex justify-between items-center">
                      <span className={`inline-block px-2.5 py-1 rounded-full text-xs font-bold ${
                        ex.isHidden ? 'bg-gray-200 text-gray-700' : 'bg-emerald-100 text-[#006837]'
                      }`}>
                        {ex.isHidden ? 'Đang ẩn' : 'Đang hoạt động'}
                      </span>
                      <button
                        type="button"
                        onClick={() => {
                          onUpdateExam({ ...ex, isHidden: !ex.isHidden });
                        }}
                        className="text-[11px] font-bold text-gray-600 hover:text-[#b22222] px-2.5 py-1 rounded-lg border border-gray-200 bg-white shadow-xs"
                      >
                        {ex.isHidden ? 'Bỏ ẩn' : 'Ẩn môn thi'}
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* TAB MOCK EXAM SETUPS */}
      {activeTab === 'mock' && (
        <div className="bg-white rounded-2xl shadow-sm border border-red-100 p-6 md:p-8 space-y-6">
          <div className="flex justify-between items-center pb-6 border-b border-gray-150 flex-wrap gap-4">
            <div>
              <h2 className="text-lg font-black text-gray-900">Thi thử ({mockExamConfigs.length})</h2>
            </div>
            <div className="flex items-center space-x-3">
              <button
                onClick={() => setShowGeneralGroupModal(true)}
                className="bg-emerald-600 hover:bg-emerald-700 text-white font-bold px-4 py-2 rounded-xl text-xs shadow-md flex items-center space-x-1.5"
              >
                <Layers className="w-4 h-4" />
                <span>Nhóm kiến thức chung</span>
              </button>
              <button
                onClick={openCreateMockModal}
                className="bg-[#b22222] hover:bg-[#991b1b] text-white font-bold px-4 py-2 rounded-xl text-xs shadow-md flex items-center space-x-1.5"
              >
                <Plus className="w-4 h-4" />
                <span>Tạo thiết lập thi thử</span>
              </button>
            </div>
          </div>

          {mockExamConfigs.length === 0 ? (
            <div className="text-center py-12 bg-gray-50 rounded-xl border border-dashed border-gray-300">
              <FileText className="w-10 h-10 text-gray-300 mx-auto mb-2" />
              <p className="text-sm font-semibold text-gray-600">Chưa có thiết lập thi thử nào.</p>
              <p className="text-xs text-gray-400 mt-1">Bấm "Tạo thiết lập thi thử" để cấu hình.</p>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {mockExamConfigs.map((cfg) => {
                const period = examPeriods.find((p) => p.id === cfg.periodId);
                const totalQ = Object.values(cfg.questionCounts).reduce((a, b) => a + b, 0);
                return (
                  <div key={cfg.id} className="bg-gray-50 border border-gray-200 rounded-2xl p-6 space-y-4 flex flex-col justify-between">
                    <div className="space-y-3">
                      <div className="flex justify-between items-start">
                        <span className="bg-red-100 text-[#b22222] font-bold text-xs px-2.5 py-1 rounded">
                          {period ? period.title : 'Kỳ thi'}
                        </span>
                        <div className="flex items-center space-x-1">
                          <button
                            type="button"
                            onClick={() => openEditMockModal(cfg)}
                            className="text-gray-400 hover:text-[#006837] p-1"
                            title="Chỉnh sửa"
                          >
                            <Pencil className="w-4 h-4" />
                          </button>
                          <button
                            type="button"
                            onClick={() => {
                              if (confirm('Xóa thiết lập thi thử này?')) {
                                onUpdateMockExamConfigs(mockExamConfigs.filter((c) => c.id !== cfg.id));
                              }
                            }}
                            className="text-gray-400 hover:text-red-600 p-1"
                            title="Xóa"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </div>
                      </div>

                      <h3 className="text-base font-black text-gray-900">Thi thử: {cfg.targetAudience}</h3>
                      <div className="bg-white p-3 rounded-xl border border-gray-200 text-xs space-y-1 text-gray-700">
                        <p>• Số môn thành phần: <b>{cfg.examIds.length} môn</b></p>
                        <p>• Thời gian: <b>{cfg.timeLimitMinutes} phút</b> • Tổng số câu: <b>{totalQ} câu</b></p>
                        <p>• Điểm đạt: <b>{cfg.passingScore}%</b></p>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* Mock Exam Config Modal */}
      {showMockModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-xs p-4 animate-fadeIn">
          <div className="bg-white rounded-2xl shadow-2xl max-w-3xl w-full overflow-hidden border border-red-100 p-6 space-y-4 max-h-[92vh] overflow-y-auto">
            <h3 className="text-lg font-black text-gray-900">
              {editingMockConfig ? 'Chỉnh sửa thiết lập thi thử' : 'Tạo thiết lập thi thử mới'}
            </h3>
            <form onSubmit={handleSaveMockConfig} className="space-y-4">
              <div>
                <label className="block text-xs font-bold text-gray-700 mb-1">Tiêu đề thiết lập thi thử *</label>
                <input
                  type="text"
                  required
                  value={mockTitle}
                  onChange={(e) => setMockTitle(e.target.value)}
                  className="w-full px-4 py-2 text-sm border border-gray-300 rounded-lg outline-none focus:ring-2 focus:ring-[#b22222]"
                  placeholder="Ví dụ: Thi thử Lao động giữ chức danh chức vụ"
                />
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-bold text-gray-700 mb-1">Kỳ thi</label>
                  <select
                    value={mockPeriodId}
                    onChange={(e) => setMockPeriodId(e.target.value)}
                    className="w-full bg-white border border-gray-300 text-gray-800 text-sm rounded-lg px-3 py-2 outline-none focus:ring-2 focus:ring-[#b22222]"
                  >
                    {examPeriods.map((p) => (
                      <option key={p.id} value={p.id}>
                        {p.title} ({p.year})
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-bold text-gray-700 mb-1">Đối tượng thi</label>
                  <select
                    value={mockAudience}
                    onChange={(e) => setMockAudience(e.target.value)}
                    className="w-full bg-white border border-gray-300 text-gray-800 text-sm rounded-lg px-3 py-2 outline-none focus:ring-2 focus:ring-[#b22222]"
                  >
                    {audienceOptions.map((aud, idx) => (
                      <option key={idx} value={aud}>
                        {aud}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold text-gray-700 mb-2">Nhóm nghiệp vụ (Chọn các môn nghiệp vụ áp dụng)</label>
                <div className="space-y-2 max-h-48 overflow-y-auto pr-2 bg-gray-50 p-3 rounded-xl border border-gray-200">
                  {exams.filter((ex) => !ex.isGeneral).length === 0 ? (
                    <div className="text-center py-4 text-xs text-gray-500">
                      Chưa có môn nghiệp vụ nào. Vui lòng tạo môn thi trong mục Kiến thức nghiệp vụ.
                    </div>
                  ) : (
                    exams.filter((ex) => !ex.isGeneral).map((ex) => {
                      const isChecked = mockExamIds.includes(ex.id);
                      return (
                        <div key={ex.id} className="bg-white p-2.5 rounded-lg border border-gray-200 flex items-center justify-between gap-3">
                          <label className="flex items-center space-x-2 text-xs font-bold text-gray-800 cursor-pointer flex-1">
                            <input
                              type="checkbox"
                              checked={isChecked}
                              onChange={(e) => {
                                if (e.target.checked) {
                                  setMockExamIds([...mockExamIds, ex.id]);
                                } else {
                                  setMockExamIds(mockExamIds.filter((id) => id !== ex.id));
                                }
                              }}
                              className="rounded text-[#b22222] focus:ring-[#b22222]"
                            />
                            <span className="truncate">{ex.title}</span>
                          </label>
                        </div>
                      );
                    })
                  )}
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold text-gray-700 mb-1">Nhóm kiến thức chung</label>
                <select
                  value={selectedGeneralGroupId}
                  onChange={(e) => {
                    setSelectedGeneralGroupId(e.target.value);
                    const grp = generalGroups.find(g => g.id === e.target.value);
                    if (grp) {
                      setMockGeneral(grp.generalQuestions);
                      setMockGeneralTopics(grp.topicsBreakdown);
                    }
                  }}
                  className="w-full bg-white border border-gray-300 text-gray-800 text-sm rounded-lg px-3 py-2 outline-none focus:ring-2 focus:ring-[#b22222]"
                >
                  {generalGroups.map((g) => (
                    <option key={g.id} value={g.id}>
                      {g.name} ({g.generalQuestions} câu)
                    </option>
                  ))}
                </select>
              </div>

              <div className="bg-gray-50 p-3.5 rounded-xl border border-gray-200 text-xs space-y-1.5 text-gray-700">
                <p className="font-bold text-gray-950 flex items-center justify-between">
                  <span>Ghi chú cơ cấu số câu kiến thức chung ({mockGeneral} câu):</span>
                  <button
                    type="button"
                    onClick={() => setShowGeneralGroupModal(true)}
                    className="text-[#b22222] hover:underline text-[11px]"
                  >
                    Quản lý nhóm kiến thức chung
                  </button>
                </p>
                <ul className="space-y-1 pl-4 list-disc text-gray-600">
                  {Object.entries(mockGeneralTopics).map(([topic, count], idx) => (
                    <li key={idx}>
                      {topic}: <b>{count} câu</b>
                    </li>
                  ))}
                </ul>
              </div>

              <div className="bg-emerald-50 border border-emerald-200 rounded-xl p-4 space-y-3">
                <div className="flex justify-between items-center">
                  <h4 className="font-bold text-[#006837] text-xs uppercase tracking-wider">Cơ cấu đề kiểm tra (75 Chuyên môn nghiệp vụ + 25 Kiến thức chung)</h4>
                </div>
                <div className="flex flex-wrap gap-2">
                  <button
                    type="button"
                    onClick={() => applyTemplate(TEMPLATE_A)}
                    className="bg-white hover:bg-emerald-100 text-[#006837] border border-emerald-300 font-bold px-2.5 py-1 rounded-lg text-xs shadow-xs"
                  >
                    Mẫu A (Cán bộ giữ chức danh)
                  </button>
                  <button
                    type="button"
                    onClick={() => applyTemplate(TEMPLATE_B)}
                    className="bg-white hover:bg-emerald-100 text-[#006837] border border-emerald-300 font-bold px-2.5 py-1 rounded-lg text-xs shadow-xs"
                  >
                    Mẫu B (Tín dụng/Thẩm định/Kế toán/TTQT/Xử lý nợ)
                  </button>
                  <button
                    type="button"
                    onClick={() => applyTemplate(TEMPLATE_C)}
                    className="bg-white hover:bg-emerald-100 text-[#006837] border border-emerald-300 font-bold px-2.5 py-1 rounded-lg text-xs shadow-xs"
                  >
                    Mẫu C (Rủi ro/CNTT/NS/Pháp chế/Hành chính/Kiểm ngân)
                  </button>
                </div>

                <div className="grid grid-cols-2 gap-3 text-xs pt-1">
                  <div>
                    <label className="block font-bold text-gray-700 mb-1">Số câu Chuyên môn nghiệp vụ</label>
                    <input
                      type="number"
                      value={mockSpecialized}
                      onChange={(e) => setMockSpecialized(Number(e.target.value))}
                      className="w-full px-3 py-1.5 bg-white border border-gray-300 rounded-lg outline-none font-bold"
                    />
                  </div>
                  <div>
                    <label className="block font-bold text-gray-700 mb-1">Tổng câu Kiến thức chung</label>
                    <input
                      type="number"
                      value={mockGeneral}
                      onChange={(e) => setMockGeneral(Number(e.target.value))}
                      className="w-full px-3 py-1.5 bg-white border border-gray-300 rounded-lg outline-none font-bold"
                    />
                  </div>
                </div>

                <div className="space-y-1.5 pt-2">
                  <div className="text-xs font-bold text-gray-700">Chi tiết các nội dung kiến thức chung:</div>
                  <div className="space-y-1.5 max-h-48 overflow-y-auto pr-1">
                    {Object.entries(mockGeneralTopics).map(([topic, count], idx) => (
                      <div key={idx} className="flex items-center justify-between bg-white p-2 rounded-lg border border-emerald-200 text-xs gap-2">
                        <span className="font-medium text-gray-800 flex-1">{topic}</span>
                        <input
                          type="number"
                          min={0}
                          value={count}
                          onChange={(e) => {
                            const val = Number(e.target.value) || 0;
                            setMockGeneralTopics({
                              ...mockGeneralTopics,
                              [topic]: val,
                            });
                          }}
                          className="w-16 px-2 py-1 text-xs border border-gray-300 rounded outline-none text-center font-bold"
                        />
                      </div>
                    ))}
                  </div>
                  <div className="text-right text-xs font-bold text-[#006837] pt-1">
                    Tổng số câu kiến thức chung hiện tại: {Object.values(mockGeneralTopics).reduce((a, b) => a + b, 0)} / {mockGeneral} câu
                  </div>
                </div>
              </div>

              <div className="flex space-x-3 pt-2">
                <button
                  type="button"
                  onClick={() => setShowMockModal(false)}
                  className="flex-1 bg-white hover:bg-gray-100 text-gray-700 border border-gray-300 font-bold py-2.5 rounded-xl text-xs"
                >
                  Hủy
                </button>
                <button
                  type="submit"
                  className="flex-1 bg-[#b22222] hover:bg-[#991b1b] text-white font-bold py-2.5 rounded-xl text-xs shadow-md"
                >
                  {editingMockConfig ? 'Lưu thay đổi' : 'Lưu thiết lập'}
                </button>
              </div>
            </form>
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
                  <th className="p-3.5 rounded-l-xl">Tên TK</th>
                  <th className="p-3.5">Email</th>
                  <th className="p-3.5">Số điện thoại</th>
                  <th className="p-3.5">Mã IPCAS</th>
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
                  <th className="p-3.5 rounded-l-xl">Tên tài khoản</th>
                  <th className="p-3.5">Đề thi</th>
                  <th className="p-3.5">Điểm số</th>
                  <th className="p-3.5">Kết quả</th>
                  <th className="p-3.5">Giờ bắt đầu</th>
                  <th className="p-3.5">Giờ kết thúc</th>
                  <th className="p-3.5 rounded-r-xl">Thời gian thi</th>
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
                      <td className="p-3.5 text-xs text-gray-600">{att.startedAt ? new Date(att.startedAt).toLocaleString('vi-VN') : '---'}</td>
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

      {/* Subject Modal (Create & Edit) */}
      {showNewExamModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-xs p-4 animate-fadeIn">
          <div className="bg-white rounded-2xl shadow-2xl max-w-lg w-full overflow-hidden border border-red-100 p-6 space-y-4 max-h-[92vh] overflow-y-auto">
            <h3 className="text-lg font-black text-gray-900">
              {editingExam ? 'Chỉnh sửa môn thi' : 'Tạo môn thi mới'}
            </h3>
            <form onSubmit={handleSaveExam} className="space-y-4">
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
                      {p.title}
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

              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <label className="block text-xs font-bold text-gray-700">Đối tượng tham dự</label>
                  <button
                    type="button"
                    onClick={() => setShowAudienceManager((prev) => !prev)}
                    className="text-xs font-bold text-[#006837] hover:underline"
                  >
                    {showAudienceManager ? 'Đóng quản lý đối tượng' : 'Thêm / Xóa đối tượng'}
                  </button>
                </div>
                <AudienceSelect
                  value={newAudience}
                  onChange={setNewAudience}
                  audienceOptions={audienceOptions}
                  className="w-full"
                />

                {showAudienceManager && (
                  <div className="bg-gray-50 border border-gray-200 rounded-xl p-3 space-y-3">
                    <div className="text-xs font-bold text-gray-700">Quản lý danh sách đối tượng thi</div>
                    <div className="flex flex-col sm:flex-row gap-2">
                      <input
                        type="text"
                        value={newAudienceText}
                        onChange={(e) => setNewAudienceText(e.target.value)}
                        className="flex-1 px-3 py-1.5 text-xs bg-white border border-gray-300 rounded-lg outline-none focus:ring-2 focus:ring-[#006837]"
                      />
                      <select
                        value={newAudienceType}
                        onChange={(e) => setNewAudienceType(e.target.value as 'group' | 'single')}
                        className="bg-white border border-gray-300 text-gray-700 text-xs rounded-lg px-2 py-1.5 outline-none"
                      >
                        <option value="group">Nhóm chuyên môn</option>
                        <option value="single">Độc lập</option>
                      </select>
                      <button
                        type="button"
                        onClick={handleAddAudience}
                        className="bg-[#006837] hover:bg-[#00522b] text-white font-bold px-3 py-1.5 rounded-lg text-xs shrink-0"
                      >
                        Thêm
                      </button>
                    </div>
                    <div className="max-h-36 overflow-y-auto space-y-1 pr-1">
                      {audienceOptions.map((item) => (
                        <div
                          key={item}
                          draggable={editingAudienceItem !== item}
                          onDragStart={(e) => handleAudienceDragStart(e, item)}
                          onDragOver={(e) => handleAudienceDragOver(e, item)}
                          onDrop={(e) => handleAudienceDrop(e, item)}
                          onDragEnd={() => { setDraggedAudienceItem(null); setDragOverAudienceItem(null); }}
                          className={`flex items-center justify-between bg-white border border-gray-200 rounded-lg px-2.5 py-1.5 text-xs text-gray-700 transition-all duration-300 ${
                            editingAudienceItem === item ? '' : 'cursor-move'
                          } ${
                            draggedAudienceItem === item ? 'opacity-40 scale-95 border-dashed border-[#b22222]' : ''
                          } ${
                            dragOverAudienceItem === item ? 'scale-[1.02] -translate-y-0.5 shadow-md border-[#b22222] bg-red-50/50' : ''
                          }`}
                        >
                          {editingAudienceItem === item ? (
                            <div className="flex items-center space-x-1.5 w-full pr-2">
                              <input
                                type="text"
                                value={editingAudienceText}
                                onChange={(e) => setEditingAudienceText(e.target.value)}
                                className="flex-1 px-2 py-1 text-xs border border-gray-300 rounded outline-none focus:ring-2 focus:ring-[#006837]"
                                autoFocus
                              />
                              <button
                                type="button"
                                onClick={() => handleSaveEditAudience(item)}
                                className="bg-[#006837] text-white px-2 py-1 rounded text-xs font-bold shrink-0"
                              >
                                Lưu
                              </button>
                              <button
                                type="button"
                                onClick={() => setEditingAudienceItem(null)}
                                className="bg-gray-200 text-gray-700 px-2 py-1 rounded text-xs shrink-0"
                              >
                                Hủy
                              </button>
                            </div>
                          ) : (
                            <>
                              <div className="flex items-center space-x-2 truncate pr-2 cursor-grab active:cursor-grabbing" title="Kéo để sắp xếp đối tượng">
                                <GripVertical className="w-3.5 h-3.5 text-gray-400 shrink-0" />
                                <span className="truncate">{item.replace(/^[+\-]\s*/, '')}</span>
                              </div>
                              <div className="flex items-center space-x-1 shrink-0">
                                <button
                                  type="button"
                                  onClick={() => handleStartEditAudience(item)}
                                  title="Chỉnh sửa tên đối tượng"
                                  className="text-gray-400 hover:text-[#006837] p-0.5"
                                >
                                  <Pencil className="w-3.5 h-3.5" />
                                </button>
                                <button
                                  type="button"
                                  onClick={() => handleDeleteAudience(item)}
                                  title="Xóa đối tượng"
                                  className="text-gray-400 hover:text-red-600 p-0.5"
                                >
                                  <Trash2 className="w-3.5 h-3.5" />
                                </button>
                              </div>
                            </>
                          )}
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-bold text-gray-700 mb-1">Thời gian (phút)</label>
                  <input
                    type="number"
                    value={newTime}
                    onChange={(e) => setNewTime(e.target.value === '' ? '' : Number(e.target.value))}
                    className="w-full px-4 py-2 text-sm border border-gray-300 rounded-lg outline-none focus:ring-2 focus:ring-[#b22222]"
                    placeholder="Mặc định 45 phút"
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
                <label className="flex items-center space-x-2.5 text-xs font-bold text-gray-700 cursor-pointer mb-2">
                  <input
                    type="checkbox"
                    checked={newIsHiddenInMock}
                    onChange={(e) => setNewIsHiddenInMock(e.target.checked)}
                    className="rounded text-[#b22222] focus:ring-[#b22222] w-4 h-4"
                  />
                  <span>Ẩn môn thi trong danh sách thi thử (Không hiển thị khi chọn môn chuyên môn thi thử)</span>
                </label>
                <label className="flex items-center space-x-2.5 text-xs font-bold text-gray-700 cursor-pointer mb-2">
                  <input
                    type="checkbox"
                    checked={newIsGeneral}
                    onChange={(e) => setNewIsGeneral(e.target.checked)}
                    className="rounded text-[#b22222] focus:ring-[#b22222] w-4 h-4"
                  />
                  <span>Môn Kiến thức chung (Dùng cho thiết lập thi thử)</span>
                </label>
                <label className="flex items-center space-x-2.5 text-xs font-bold text-gray-700 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={newIsHidden}
                    onChange={(e) => setNewIsHidden(e.target.checked)}
                    className="rounded text-[#b22222] focus:ring-[#b22222] w-4 h-4"
                  />
                  <span>Ẩn môn thi (Không hiển thị cho học viên)</span>
                </label>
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
                  onClick={() => {
                    setShowNewExamModal(false);
                    setEditingExam(null);
                  }}
                  className="flex-1 bg-white hover:bg-gray-100 text-gray-700 border border-gray-300 font-bold py-2.5 rounded-xl text-xs"
                >
                  Hủy
                </button>
                <button
                  type="submit"
                  className="flex-1 bg-[#b22222] hover:bg-[#991b1b] text-white font-bold py-2.5 rounded-xl text-xs shadow-md"
                >
                  {editingExam ? 'Lưu thay đổi' : 'Tạo môn thi'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Exam Period Modal (Create & Edit) */}
      {showNewPeriodModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-xs p-4 animate-fadeIn">
          <div className="bg-white rounded-2xl shadow-2xl max-w-lg w-full overflow-hidden border border-red-100 p-6 space-y-4 max-h-[92vh] overflow-y-auto">
            <h3 className="text-lg font-black text-gray-900">
              {editingPeriod ? 'Chỉnh sửa kỳ thi' : 'Tạo kỳ thi mới'}
            </h3>
            <form onSubmit={handleSavePeriod} className="space-y-4">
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

              <div>
                <label className="block text-xs font-bold text-gray-700 mb-1">Năm</label>
                <input
                  type="number"
                  value={pYear}
                  onChange={(e) => setPYear(Number(e.target.value))}
                  className="w-full px-4 py-2 text-sm border border-gray-300 rounded-lg outline-none focus:ring-2 focus:ring-[#006837]"
                />
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-bold text-gray-700 mb-1">Từ ngày</label>
                  <input
                    type="date"
                    value={pStartDate}
                    onChange={(e) => setPStartDate(e.target.value)}
                    className="w-full px-4 py-2 text-sm border border-gray-300 rounded-lg outline-none focus:ring-2 focus:ring-[#006837]"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-gray-700 mb-1">Đến ngày</label>
                  <input
                    type="date"
                    value={pEndDate}
                    onChange={(e) => setPEndDate(e.target.value)}
                    className="w-full px-4 py-2 text-sm border border-gray-300 rounded-lg outline-none focus:ring-2 focus:ring-[#006837]"
                  />
                </div>
              </div>

              {editingPeriod && (
                <div>
                  <label className="block text-xs font-bold text-gray-700 mb-1">Trạng thái</label>
                  <select
                    value={pStatus}
                    onChange={(e) => setPStatus(e.target.value as 'active' | 'upcoming' | 'closed')}
                    className="w-full bg-white border border-gray-300 text-gray-800 text-sm rounded-lg px-3 py-2 outline-none focus:ring-2 focus:ring-[#006837]"
                  >
                    <option value="active">Đang mở</option>
                    <option value="upcoming">Sắp diễn ra</option>
                    <option value="closed">Đã đóng</option>
                  </select>
                </div>
              )}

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
                  onClick={() => {
                    setShowNewPeriodModal(false);
                    setEditingPeriod(null);
                  }}
                  className="flex-1 bg-white hover:bg-gray-100 text-gray-700 border border-gray-300 font-bold py-2.5 rounded-xl text-xs"
                >
                  Hủy
                </button>
                <button
                  type="submit"
                  className="flex-1 bg-[#006837] hover:bg-[#00522b] text-white font-bold py-2.5 rounded-xl text-xs shadow-md"
                >
                  {editingPeriod ? 'Lưu thay đổi' : 'Lưu kỳ thi'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* General Knowledge Groups Modal */}
      {showGeneralGroupModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-xs p-4 animate-fadeIn">
          <div className="bg-white rounded-2xl shadow-2xl max-w-2xl w-full overflow-hidden border border-emerald-100 p-6 space-y-5 max-h-[92vh] overflow-y-auto">
            <div className="flex justify-between items-center pb-4 border-b border-gray-100">
              <h3 className="text-lg font-black text-gray-900 flex items-center space-x-2">
                <Layers className="w-5 h-5 text-emerald-600" />
                <span>Quản lý Nhóm kiến thức chung</span>
              </h3>
              <button
                type="button"
                onClick={() => setShowGeneralGroupModal(false)}
                className="text-gray-400 hover:text-gray-600 font-bold text-lg"
              >
                ✕
              </button>
            </div>

            <div className="space-y-4">
              <p className="text-xs text-gray-600">
                Cấu hình các nhóm Kiến thức chung (Mẫu A, B, C...) để gán cơ cấu số lượng câu hỏi và phân bổ chủ đề cho các thiết lập thi thử.
              </p>

              <div className="space-y-4">
                {generalGroups.map((grp) => (
                  <div key={grp.id} className="bg-gray-50 p-4 rounded-xl border border-gray-200 space-y-3">
                    <div className="flex justify-between items-center">
                      <input
                        type="text"
                        value={grp.name}
                        onChange={(e) => {
                          const val = e.target.value;
                          setGeneralGroups(generalGroups.map(g => g.id === grp.id ? { ...g, name: val } : g));
                        }}
                        className="font-bold text-sm bg-white px-3 py-1.5 border border-gray-300 rounded-lg w-2/3 outline-none focus:ring-2 focus:ring-emerald-600"
                      />
                      <div className="flex items-center space-x-2">
                        <span className="text-xs font-bold text-gray-700">Tổng số câu:</span>
                        <input
                          type="number"
                          value={grp.generalQuestions}
                          onChange={(e) => {
                            const val = Number(e.target.value) || 0;
                            setGeneralGroups(generalGroups.map(g => g.id === grp.id ? { ...g, generalQuestions: val } : g));
                          }}
                          className="w-16 px-2 py-1 text-xs border border-gray-300 rounded text-center font-bold bg-white"
                        />
                      </div>
                    </div>

                    <div className="space-y-2">
                      <p className="text-[11px] font-bold text-gray-600 uppercase">Phân bổ chủ đề & số câu:</p>
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                        {Object.entries(grp.topicsBreakdown).map(([topic, count], tIdx) => (
                          <div key={tIdx} className="bg-white p-2 rounded-lg border border-gray-200 flex items-center justify-between gap-2">
                            <span className="text-xs text-gray-800 truncate" title={topic}>{topic}</span>
                            <input
                              type="number"
                              value={count}
                              onChange={(e) => {
                                const newCount = Number(e.target.value) || 0;
                                const nextBreakdown = { ...grp.topicsBreakdown, [topic]: newCount };
                                setGeneralGroups(generalGroups.map(g => g.id === grp.id ? { ...g, topicsBreakdown: nextBreakdown } : g));
                              }}
                              className="w-14 px-1.5 py-1 text-xs border border-gray-300 rounded text-center font-bold"
                            />
                          </div>
                        ))}
                      </div>
                    </div>
                  </div>
                ))}
              </div>

              <div className="pt-2 flex justify-end space-x-3">
                <button
                  type="button"
                  onClick={() => setShowGeneralGroupModal(false)}
                  className="bg-emerald-600 hover:bg-emerald-700 text-white font-bold px-5 py-2.5 rounded-xl text-xs shadow-md"
                >
                  Xác nhận & Đóng
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
