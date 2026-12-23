import React, { useState, useEffect, useRef, useMemo } from 'react';
import {
  Exam,
  Question,
  User,
  TestAttempt,
  Feedback,
  ExamPeriod,
  MockExamConfig,
  MockExamsPerRow,
  MockSpecializedGroup,
  GeneralKnowledgeGroup,
} from '../types';
import { parseExcelToQuestions } from '../utils/excelHelper';
import { checkGeneralTopicLink, normalizeGeneralTopicLabel } from '../utils/generalTopicMatcher';
import {
  getDefaultActivePeriodId,
  isExamVisibleInPeriod,
  getQuestionsForPeriodExam,
  sortExamPeriodsByLatest,
} from '../utils/examPeriodHelper';
import {
  TARGET_AUDIENCE_SINGLE,
  TARGET_AUDIENCE_GROUP_LABEL,
} from '../data/initialData';
import { Upload, Plus, Trash2, Users, FileText, CheckCircle, AlertCircle, MessageSquare, Pencil, GripVertical, Layers, Search, X, ArrowUpDown, QrCode, Check, KeyRound, Lock } from 'lucide-react';
import { useDialog } from './DialogModal';
import { Pagination } from './Pagination';
import { SkinManagerTab } from './SkinManagerTab';
import { AqSkin } from '../types';
import { safeGetStorageJson, safeSetStorageJson } from '../utils/storage';

const ADMIN_PAGE_SIZE = 10;

type AdminTabId = 'questions' | 'periods' | 'subjects' | 'mock' | 'attempts' | 'feedbacks' | 'users' | 'skins';

const ADMIN_TAB_STORAGE_KEY = 'aquiz_admin_tab_order';

const DEFAULT_ADMIN_TAB_ORDER: AdminTabId[] = [
  'questions',
  'periods',
  'subjects',
  'mock',
  'attempts',
  'feedbacks',
  'users',
  'skins',
];

const ADMIN_TAB_LABELS: Record<AdminTabId, string> = {
  questions: 'Câu hỏi',
  periods: 'Ôn thi',
  subjects: 'Nghiệp vụ',
  mock: 'Thi thử',
  attempts: 'Dữ liệu thi',
  feedbacks: 'Tin nhắn',
  users: 'Tài khoản',
  skins: 'Giao diện',
};

const normalizeAdminTabOrder = (raw: unknown): AdminTabId[] => {
  if (!Array.isArray(raw)) return DEFAULT_ADMIN_TAB_ORDER;
  const validSet = new Set<AdminTabId>(DEFAULT_ADMIN_TAB_ORDER);
  const seen = new Set<AdminTabId>();
  const result: AdminTabId[] = [];
  raw.forEach((item) => {
    if (typeof item === 'string' && validSet.has(item as AdminTabId) && !seen.has(item as AdminTabId)) {
      seen.add(item as AdminTabId);
      result.push(item as AdminTabId);
    }
  });
  DEFAULT_ADMIN_TAB_ORDER.forEach((id) => {
    if (!seen.has(id)) {
      seen.add(id);
      result.push(id);
    }
  });
  return result;
};

interface AdminPanelProps {
  exams: Exam[];
  questions: Question[];
  users: User[];
  attempts: TestAttempt[];
  feedbacks: Feedback[];
  examPeriods: ExamPeriod[];
  audienceOptions: string[];
  mockExamConfigs: MockExamConfig[];
  generalGroups: GeneralKnowledgeGroup[];
  onAddExam: (exam: Exam) => void;
  onUpdateExam: (exam: Exam) => void;
  onUpdateQuestions: (newQuestions: Question[]) => Promise<void> | void;
  onDeleteExam: (examId: string) => void;
  onUpdateUsers: (newUsers: User[]) => void;
  onDeleteUser: (userId: string) => void;
  onToggleUserActivation?: (user: User, activated: boolean) => Promise<void> | void;
  onAdminResetUserPassword?: (
    user: User,
    newPassword: string,
    confirmPassword: string
  ) => Promise<{ ok: boolean; error?: string }>;
  onDeleteFeedback: (feedbackId: string) => void;
  onMarkFeedbackRead?: (feedbackId: string) => Promise<void> | void;
  requestedTab?: 'feedbacks' | null;
  onClearRequestedTab?: () => void;
  onUpdateExamPeriods: (periods: ExamPeriod[]) => void;
  onReorderExamPeriods?: (periods: ExamPeriod[]) => void;
  onUpdateAudiences: (audiences: string[]) => void;
  onReorderExams?: (exams: Exam[]) => void;
  onUpdateMockExamConfigs: (configs: MockExamConfig[]) => void;
  mockExamsPerRow?: MockExamsPerRow;
  onUpdateMockExamsPerRow?: (perRow: MockExamsPerRow) => void;
  practiceExamsPerRow?: MockExamsPerRow;
  onUpdatePracticeExamsPerRow?: (perRow: MockExamsPerRow) => void;
  onUpdateGeneralGroups: (groups: GeneralKnowledgeGroup[]) => void;
  onDeleteAttempt?: (id: string) => void;
  skins: AqSkin[];
  activeSkinId: string;
  onUpdateSkins: (nextSkins: AqSkin[], nextActiveId: string) => Promise<boolean> | void;
  onStartSkinDemo?: (skin: AqSkin) => void;
  skinSyncLocalOnly?: boolean;
  donateQrUrl?: string;
  onUpdateDonateQr?: (dataUrl: string) => Promise<boolean> | void;
  donateSyncLocalOnly?: boolean;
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
  generalGroups,
  onAddExam,
  onUpdateExam,
  onUpdateQuestions,
  onDeleteExam,
  onUpdateUsers,
  onDeleteUser,
  onToggleUserActivation,
  onAdminResetUserPassword,
  onDeleteFeedback,
  onMarkFeedbackRead,
  requestedTab = null,
  onClearRequestedTab,
  onUpdateExamPeriods,
  onReorderExamPeriods,
  onUpdateAudiences,
  onReorderExams,
  onUpdateMockExamConfigs,
  mockExamsPerRow = 3,
  onUpdateMockExamsPerRow,
  practiceExamsPerRow = 3,
  onUpdatePracticeExamsPerRow,
  onUpdateGeneralGroups,
  onDeleteAttempt,
  skins,
  activeSkinId,
  onUpdateSkins,
  onStartSkinDemo,
  skinSyncLocalOnly = false,
  donateQrUrl = '',
  onUpdateDonateQr,
  donateSyncLocalOnly = false,
}) => {
  const { showAlert, showConfirm } = useDialog();
  const donateQrInputRef = useRef<HTMLInputElement | null>(null);
  const [donateQrMessage, setDonateQrMessage] = useState<{
    type: 'success' | 'warning' | 'error';
    text: string;
  } | null>(null);
  const [isUpdatingDonateQr, setIsUpdatingDonateQr] = useState(false);
  const [resetPasswordTargetUser, setResetPasswordTargetUser] = useState<User | null>(null);
  const [adminResetNewPassword, setAdminResetNewPassword] = useState('');
  const [adminResetConfirmPassword, setAdminResetConfirmPassword] = useState('');
  const [adminResetSubmitting, setAdminResetSubmitting] = useState(false);
  const [adminResetError, setAdminResetError] = useState('');
  const [userTabNotice, setUserTabNotice] = useState<{
    type: 'success' | 'error';
    text: string;
  } | null>(null);

  useEffect(() => {
    if (!userTabNotice) return;
    const timer = setTimeout(() => {
      setUserTabNotice(null);
    }, 20000);
    return () => clearTimeout(timer);
  }, [userTabNotice]);

  const openAdminResetPasswordModal = (targetUser: User) => {
    setResetPasswordTargetUser(targetUser);
    setAdminResetNewPassword('');
    setAdminResetConfirmPassword('');
    setAdminResetError('');
  };

  const closeAdminResetPasswordModal = () => {
    if (adminResetSubmitting) return;
    setResetPasswordTargetUser(null);
    setAdminResetNewPassword('');
    setAdminResetConfirmPassword('');
    setAdminResetError('');
  };

  const handleConfirmAdminResetPassword = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!resetPasswordTargetUser || !onAdminResetUserPassword) return;
    if (adminResetNewPassword.length < 6 || adminResetNewPassword.length > 30) {
      setAdminResetError('Mật khẩu mới phải có từ 6 đến 30 ký tự.');
      return;
    }
    if (adminResetNewPassword !== adminResetConfirmPassword) {
      setAdminResetError('Mật khẩu nhập lại không khớp.');
      return;
    }
    setAdminResetError('');
    setAdminResetSubmitting(true);
    try {
      const result = await onAdminResetUserPassword(
        resetPasswordTargetUser,
        adminResetNewPassword,
        adminResetConfirmPassword
      );
      if (!result.ok) {
        setAdminResetError(result.error || 'Không thể đặt lại mật khẩu cho tài khoản này.');
        return;
      }
      const targetEmail = resetPasswordTargetUser.email;
      setResetPasswordTargetUser(null);
      setAdminResetNewPassword('');
      setAdminResetConfirmPassword('');
      setUserTabNotice({
        type: 'success',
        text: `Đã đặt lại mật khẩu thành công cho tài khoản ${targetEmail}.`,
      });
    } finally {
      setAdminResetSubmitting(false);
    }
  };
  const [adminTabOrder, setAdminTabOrder] = useState<AdminTabId[]>(() =>
    normalizeAdminTabOrder(safeGetStorageJson<unknown>(ADMIN_TAB_STORAGE_KEY, DEFAULT_ADMIN_TAB_ORDER))
  );
  const [draggedAdminTab, setDraggedAdminTab] = useState<AdminTabId | null>(null);
  const [dragOverAdminTab, setDragOverAdminTab] = useState<AdminTabId | null>(null);
  const [activeTab, setActiveTab] = useState<AdminTabId>(() => {
    const initialOrder = normalizeAdminTabOrder(
      safeGetStorageJson<unknown>(ADMIN_TAB_STORAGE_KEY, DEFAULT_ADMIN_TAB_ORDER)
    );
    return initialOrder[0] || 'questions';
  });

  const handleAdminTabDragStart = (e: React.DragEvent, tabId: AdminTabId) => {
    e.dataTransfer.effectAllowed = 'move';
    e.dataTransfer.setData('text/plain', tabId);
    setDraggedAdminTab(tabId);
  };

  const handleAdminTabDragOver = (e: React.DragEvent, tabId: AdminTabId) => {
    e.preventDefault();
    e.dataTransfer.dropEffect = 'move';
    if (tabId !== dragOverAdminTab) {
      setDragOverAdminTab(tabId);
    }
  };

  const handleAdminTabDrop = (e: React.DragEvent, targetTabId: AdminTabId) => {
    e.preventDefault();
    const sourceTabId = (draggedAdminTab || e.dataTransfer.getData('text/plain')) as AdminTabId;
    if (sourceTabId && sourceTabId !== targetTabId) {
      setAdminTabOrder((prev) => {
        const oldIdx = prev.indexOf(sourceTabId);
        const newIdx = prev.indexOf(targetTabId);
        if (oldIdx === -1 || newIdx === -1) return prev;
        const next = [...prev];
        const [moved] = next.splice(oldIdx, 1);
        next.splice(newIdx, 0, moved);
        safeSetStorageJson(ADMIN_TAB_STORAGE_KEY, next);
        return next;
      });
    }
    setDraggedAdminTab(null);
    setDragOverAdminTab(null);
  };
  const [selectedPeriodId, setSelectedPeriodId] = useState<string>(() => getDefaultActivePeriodId(examPeriods) || examPeriods[0]?.id || '');
  const [selectedExamId, setSelectedExamId] = useState<string>(exams[0]?.id || '');
  const [importing, setImporting] = useState(false);
  const [importMessage, setImportMessage] = useState<{ type: 'success' | 'error' | 'warning'; text: string } | null>(null);

  const unreadFeedbackCount = feedbacks.filter((f) => f.status !== 'resolved').length;

  useEffect(() => {
    if (requestedTab) {
      setActiveTab(requestedTab);
      onClearRequestedTab?.();
    }
  }, [requestedTab, onClearRequestedTab]);

  useEffect(() => {
    if (examPeriods.length === 0) return;
    if (!selectedPeriodId || !examPeriods.some((p) => p.id === selectedPeriodId)) {
      setSelectedPeriodId(getDefaultActivePeriodId(examPeriods) || examPeriods[0]?.id || '');
    }
  }, [examPeriods, selectedPeriodId]);

  const [showGeneralGroupModal, setShowGeneralGroupModal] = useState(false);
  const [newTopicNames, setNewTopicNames] = useState<Record<string, string>>({});
  const [showTopicCheckReport, setShowTopicCheckReport] = useState(false);
  const [editingTopicKey, setEditingTopicKey] = useState<string | null>(null);
  const [editingTopicValue, setEditingTopicValue] = useState('');

  const handleRenameGeneralTopic = (grpId: string, oldTopic: string, newTopicRaw: string) => {
    const cleanNew = newTopicRaw.trim();
    if (!cleanNew) {
      void showAlert({ message: 'Tên chủ đề không được để trống.' });
      return;
    }
    if (cleanNew === oldTopic) {
      setEditingTopicKey(null);
      setEditingTopicValue('');
      return;
    }
    onUpdateGeneralGroups(
      generalGroups.map((g) => {
        if (g.id !== grpId) return g;
        const entries = Object.entries(g.topicsBreakdown || {});
        const nextBreakdown: Record<string, number> = {};
        const hasDuplicateTarget = entries.some(([k]) => k !== oldTopic && k === cleanNew);
        entries.forEach(([k, val]) => {
          if (k === oldTopic) {
            nextBreakdown[cleanNew] = hasDuplicateTarget
              ? (nextBreakdown[cleanNew] || 0) + (Number(val) || 0)
              : Number(val) || 0;
          } else if (k === cleanNew && hasDuplicateTarget) {
            nextBreakdown[cleanNew] = (nextBreakdown[cleanNew] || 0) + (Number(val) || 0);
          } else {
            nextBreakdown[k] = Number(val) || 0;
          }
        });
        return { ...g, topicsBreakdown: nextBreakdown };
      })
    );
    setEditingTopicKey(null);
    setEditingTopicValue('');
  };

  // Search & table filter state
  const [subjectSearch, setSubjectSearch] = useState('');
  const [userSearch, setUserSearch] = useState('');
  const [attemptSearch, setAttemptSearch] = useState('');
  const [attemptColNameFilter, setAttemptColNameFilter] = useState('');
  const [attemptColExamFilter, setAttemptColExamFilter] = useState('');
  const [attemptColScoreFilter, setAttemptColScoreFilter] = useState<'all' | 'ge80' | '50to79' | 'lt50'>('all');
  const [attemptColResultFilter, setAttemptColResultFilter] = useState<'all' | 'passed' | 'failed'>('all');
  const [attemptSort, setAttemptSort] = useState<{ field: 'name' | 'exam' | 'score' | 'result' | null; dir: 'asc' | 'desc' }>({
    field: null,
    dir: 'asc',
  });
  const [usersPage, setUsersPage] = useState(1);
  const [attemptsPage, setAttemptsPage] = useState(1);
  const [feedbacksPage, setFeedbacksPage] = useState(1);

  useEffect(() => {
    setUsersPage(1);
  }, [userSearch]);

  useEffect(() => {
    setAttemptsPage(1);
  }, [
    attemptSearch,
    attemptColNameFilter,
    attemptColExamFilter,
    attemptColScoreFilter,
    attemptColResultFilter,
    attemptSort,
  ]);

  // Mock Exam Setup state
  const [showMockModal, setShowMockModal] = useState(false);
  const [editingMockConfig, setEditingMockConfig] = useState<MockExamConfig | null>(null);
  const [mockPeriodTitle, setMockPeriodTitle] = useState('');
  const [mockSourcePeriodId, setMockSourcePeriodId] = useState('');
  const [mockTitle, setMockTitle] = useState('');
  const [mockAudience, setMockAudience] = useState(audienceOptions[0] || TARGET_AUDIENCE_SINGLE);
  const [mockStatus, setMockStatus] = useState<'active' | 'upcoming' | 'closed'>('active');
  const [mockGeneralExamIds, setMockGeneralExamIds] = useState<string[]>([]);
  const [mockSubGroups, setMockSubGroups] = useState<MockSpecializedGroup[]>([]);
  const [mockGroupExamOrders, setMockGroupExamOrders] = useState<Record<string, string[]>>({});
  const [draggedMockSubject, setDraggedMockSubject] = useState<{ subGroupId: string; examId: string } | null>(null);
  const [dragOverMockSubject, setDragOverMockSubject] = useState<{ subGroupId: string; examId?: string } | null>(null);

  const mockAudienceChoices = Array.from(
    new Set([...audienceOptions, TARGET_AUDIENCE_GROUP_LABEL])
  );

  const createDefaultSubGroup = (groupIndex = 0, initialExamIds: string[] = []): MockSpecializedGroup => {
    const pickedGen = generalGroups[groupIndex] || generalGroups[0];
    return {
      id: `subgrp_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
      generalGroupId: pickedGen?.id || 'group_b',
      generalGroupName: pickedGen?.name || 'Kiến thức chung',
      examIds: initialExamIds,
      specializedQuestions: 75,
      generalQuestions: pickedGen?.generalQuestions ?? 25,
      generalTopicsBreakdown: { ...(pickedGen?.topicsBreakdown || {}) },
    };
  };

  const openCreateMockModal = () => {
    setEditingMockConfig(null);
    setMockPeriodTitle('');
    setMockSourcePeriodId('');
    setMockTitle('Lao động giữ chức danh chức vụ');
    setMockAudience(TARGET_AUDIENCE_SINGLE);
    setMockStatus('active');
    setMockGeneralExamIds(exams.filter((e) => e.isGeneral).map((e) => e.id));
    const defaultSpecIds = exams.filter((e) => !e.isGeneral && !e.isHiddenInMock).map((e) => e.id);
    const defaultGroupIdx = generalGroups.length > 1 ? 1 : 0;
    setMockSubGroups([createDefaultSubGroup(defaultGroupIdx, defaultSpecIds)]);
    setMockGroupExamOrders({});
    setDraggedMockSubject(null);
    setDragOverMockSubject(null);
    setShowMockModal(true);
  };

  const openEditMockModal = (cfg: MockExamConfig) => {
    setEditingMockConfig(cfg);
    const legacyPeriodTitle = examPeriods.find((p) => p.id === cfg.periodId)?.title || '';
    setMockPeriodTitle(cfg.periodTitle ?? legacyPeriodTitle);
    setMockSourcePeriodId(cfg.sourcePeriodId || '');
    setMockTitle(cfg.title || cfg.targetAudience.replace(/^[+\-]\s*/, ''));
    setMockAudience(cfg.targetAudience);
    setMockStatus(cfg.status || 'active');
    setMockGeneralExamIds(cfg.generalExamIds || exams.filter((e) => e.isGeneral).map((e) => e.id));
    if (cfg.specializedGroups && cfg.specializedGroups.length > 0) {
      setMockSubGroups(
        cfg.specializedGroups.map((g) => ({
          ...g,
          examIds: [...(g.examIds || [])],
          generalTopicsBreakdown: { ...(g.generalTopicsBreakdown || {}) },
        }))
      );
    } else {
      const matchedGen =
        generalGroups.find(
          (g) => g.generalQuestions === (cfg.structureBreakdown?.generalQuestions ?? 25)
        ) || generalGroups[0];
      setMockSubGroups([
        {
          id: `subgrp_${Date.now()}`,
          generalGroupId: matchedGen?.id || 'group_b',
          generalGroupName: matchedGen?.name || 'Kiến thức chung',
          examIds: [...(cfg.examIds || [])],
          specializedQuestions: cfg.structureBreakdown?.specializedQuestions ?? 75,
          generalQuestions: cfg.structureBreakdown?.generalQuestions ?? 25,
          generalTopicsBreakdown: {
            ...(cfg.structureBreakdown?.generalTopicsBreakdown || matchedGen?.topicsBreakdown || {}),
          },
        },
      ]);
    }
    setMockGroupExamOrders({});
    setDraggedMockSubject(null);
    setDragOverMockSubject(null);
    setShowMockModal(true);
  };

  const handleAddMockSubGroup = () => {
    const usedIds = new Set(mockSubGroups.map((s) => s.generalGroupId));
    const nextIdx = generalGroups.findIndex((g) => !usedIds.has(g.id));
    setMockSubGroups((prev) => [...prev, createDefaultSubGroup(nextIdx >= 0 ? nextIdx : 0, [])]);
  };

  const handleRemoveMockSubGroup = (subGroupId: string) => {
    if (mockSubGroups.length <= 1) return;
    setMockSubGroups((prev) => prev.filter((g) => g.id !== subGroupId));
  };

  const handleChangeSubGroupGeneralGroup = (subGroupId: string, generalGroupId: string) => {
    const grp = generalGroups.find((g) => g.id === generalGroupId);
    if (!grp) return;
    setMockSubGroups((prev) =>
      prev.map((sg) =>
        sg.id === subGroupId
          ? {
              ...sg,
              generalGroupId: grp.id,
              generalGroupName: grp.name,
              generalQuestions: grp.generalQuestions,
              generalTopicsBreakdown: { ...grp.topicsBreakdown },
            }
          : sg
      )
    );
  };

  const getOrderedSpecializedExams = (sg: MockSpecializedGroup): Exam[] => {
    const allSpec = exams.filter((ex) => !ex.isGeneral && !ex.isHiddenInMock);
    const byId = new Map(allSpec.map((ex) => [ex.id, ex]));
    const savedOrder = mockGroupExamOrders[sg.id];
    const baseOrder =
      savedOrder && savedOrder.length > 0
        ? savedOrder
        : [...sg.examIds, ...allSpec.map((ex) => ex.id)];
    const seen = new Set<string>();
    const ordered: Exam[] = [];
    baseOrder.forEach((id) => {
      if (!seen.has(id) && byId.has(id)) {
        seen.add(id);
        ordered.push(byId.get(id)!);
      }
    });
    allSpec.forEach((ex) => {
      if (!seen.has(ex.id)) {
        seen.add(ex.id);
        ordered.push(ex);
      }
    });
    return ordered;
  };

  const handleToggleExamInSubGroup = (subGroupId: string, examId: string, checked: boolean) => {
    setMockSubGroups((prev) =>
      prev.map((sg) => {
        if (sg.id === subGroupId) {
          const orderedIds = getOrderedSpecializedExams(sg).map((ex) => ex.id);
          const nextSet = new Set(
            checked ? [...sg.examIds, examId] : sg.examIds.filter((id) => id !== examId)
          );
          const nextIds = orderedIds.filter((id) => nextSet.has(id));
          return { ...sg, examIds: nextIds };
        }
        // Ensure a specialized subject is assigned to at most one general group inside the same mock exam
        if (checked && sg.examIds.includes(examId)) {
          return { ...sg, examIds: sg.examIds.filter((id) => id !== examId) };
        }
        return sg;
      })
    );
  };

  const handleMockSubjectDragStart = (e: React.DragEvent, subGroupId: string, examId: string) => {
    e.dataTransfer.effectAllowed = 'move';
    e.dataTransfer.setData('text/plain', JSON.stringify({ subGroupId, examId }));
    setDraggedMockSubject({ subGroupId, examId });
  };

  const handleMockSubjectDragOver = (e: React.DragEvent, subGroupId: string, examId?: string) => {
    e.preventDefault();
    if (dragOverMockSubject?.subGroupId !== subGroupId || dragOverMockSubject?.examId !== examId) {
      setDragOverMockSubject({ subGroupId, examId });
    }
  };

  const handleMockSubjectDrop = (e: React.DragEvent, targetSubGroupId: string, targetExamId?: string) => {
    e.preventDefault();
    e.stopPropagation();

    let source = draggedMockSubject;
    if (!source) {
      try {
        const parsed = JSON.parse(e.dataTransfer.getData('text/plain'));
        if (parsed && parsed.subGroupId && parsed.examId) {
          source = { subGroupId: String(parsed.subGroupId), examId: String(parsed.examId) };
        }
      } catch {
        // Ignore invalid payload
      }
    }

    setDraggedMockSubject(null);
    setDragOverMockSubject(null);

    if (!source) return;
    const { subGroupId: sourceSubGroupId, examId: sourceExamId } = source;
    const targetGroup = mockSubGroups.find((g) => g.id === targetSubGroupId);
    if (!targetGroup) return;

    const currentOrder = getOrderedSpecializedExams(targetGroup).map((ex) => ex.id);

    if (sourceSubGroupId === targetSubGroupId) {
      if (!targetExamId || sourceExamId === targetExamId) return;
      const oldIdx = currentOrder.indexOf(sourceExamId);
      const newIdx = currentOrder.indexOf(targetExamId);
      if (oldIdx === -1 || newIdx === -1) return;

      const nextOrder = [...currentOrder];
      const [moved] = nextOrder.splice(oldIdx, 1);
      nextOrder.splice(newIdx, 0, moved);

      setMockGroupExamOrders((prev) => ({ ...prev, [targetSubGroupId]: nextOrder }));
      setMockSubGroups((prev) =>
        prev.map((sg) => {
          if (sg.id !== targetSubGroupId) return sg;
          const selectedSet = new Set(sg.examIds);
          return { ...sg, examIds: nextOrder.filter((id) => selectedSet.has(id)) };
        })
      );
      return;
    }

    // Moving a subject across groups: assign it to target group at target position and unassign from source group
    const filteredOrder = currentOrder.filter((id) => id !== sourceExamId);
    let insertIdx = targetExamId ? filteredOrder.indexOf(targetExamId) : targetGroup.examIds.length;
    if (insertIdx === -1) insertIdx = targetGroup.examIds.length;
    const nextTargetOrder = [...filteredOrder];
    nextTargetOrder.splice(insertIdx, 0, sourceExamId);

    setMockGroupExamOrders((prev) => ({ ...prev, [targetSubGroupId]: nextTargetOrder }));
    setMockSubGroups((prev) =>
      prev.map((sg) => {
        if (sg.id === sourceSubGroupId) {
          return { ...sg, examIds: sg.examIds.filter((id) => id !== sourceExamId) };
        }
        if (sg.id === targetSubGroupId) {
          const nextSet = new Set([...sg.examIds, sourceExamId]);
          return { ...sg, examIds: nextTargetOrder.filter((id) => nextSet.has(id)) };
        }
        if (sg.examIds.includes(sourceExamId)) {
          return { ...sg, examIds: sg.examIds.filter((id) => id !== sourceExamId) };
        }
        return sg;
      })
    );
  };

  const handleSaveMockConfig = (e: React.FormEvent) => {
    e.preventDefault();
    const validSubGroups = mockSubGroups.filter((sg) => sg.examIds.length > 0);
    if (validSubGroups.length === 0) {
      void showAlert({ message: 'Vui lòng chọn ít nhất 1 môn nghiệp vụ cho thiết lập thi thử.' });
      return;
    }
    if (validSubGroups.length !== mockSubGroups.length) {
      void showAlert({ message: 'Mỗi nhóm kiến thức chung đã tạo cần chọn ít nhất 1 môn nghiệp vụ áp dụng (hoặc xóa nhóm trống).' });
      return;
    }

    const combinedExamIds = Array.from(new Set(validSubGroups.flatMap((sg) => sg.examIds)));
    const firstGroup = validSubGroups[0];
    const cleanAudience = mockAudience.replace(/^[+\-]\s*/, '');

    const newConfig: MockExamConfig = {
      id: editingMockConfig ? editingMockConfig.id : `mock_cfg_${Date.now()}`,
      periodId: editingMockConfig?.periodId || '',
      periodTitle: mockPeriodTitle.trim(),
      ...(mockSourcePeriodId ? { sourcePeriodId: mockSourcePeriodId } : {}),
      title: mockTitle.trim() || cleanAudience,
      targetAudience: mockAudience,
      examIds: combinedExamIds,
      generalExamIds: mockGeneralExamIds,
      questionCounts: {},
      timeLimitMinutes: 45,
      passingScore: 50,
      specializedGroups: validSubGroups,
      structureBreakdown: {
        specializedQuestions: Number(firstGroup.specializedQuestions) || 75,
        generalQuestions: Number(firstGroup.generalQuestions) || 25,
        generalTopicsBreakdown: firstGroup.generalTopicsBreakdown || {},
      },
      ...(editingMockConfig?.isHidden ? { isHidden: true } : {}),
      status: mockStatus,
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
      }, 20000);
      return () => clearTimeout(timer);
    }
  }, [importMessage]);

  // Subject/Exam Modal state (create & edit)
  const [showNewExamModal, setShowNewExamModal] = useState(false);
  const [editingExam, setEditingExam] = useState<Exam | null>(null);
  const [newTitle, setNewTitle] = useState('');
  const [newCode, setNewCode] = useState('');
  const [newDesc, setNewDesc] = useState('');
  const [newApplyToAllPeriods, setNewApplyToAllPeriods] = useState(true);
  const [newSelectedPeriodIds, setNewSelectedPeriodIds] = useState<string[]>([]);
  const [newIsHidden, setNewIsHidden] = useState(false);
  const [newIsGeneral, setNewIsGeneral] = useState(false);
  const [newIsHiddenInMock, setNewIsHiddenInMock] = useState(false);

  // Copy questions between exam periods state
  const [showCopyQuestionsModal, setShowCopyQuestionsModal] = useState(false);
  const [copySourcePeriodId, setCopySourcePeriodId] = useState('');
  const [copyScope, setCopyScope] = useState<'current_exam' | 'all_exams'>('current_exam');
  const [copyOverwriteExisting, setCopyOverwriteExisting] = useState(false);
  const [copyingQuestions, setCopyingQuestions] = useState(false);

  // Target Audience Manager Modal (inside Mock Exams tab)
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

  // Ordered exam periods synced with Home page dropdown
  const orderedExamPeriods = useMemo(
    () => sortExamPeriodsByLatest(examPeriods, questions),
    [examPeriods, questions]
  );

  // Drag and drop reordering for exam periods
  const [draggedPeriodId, setDraggedPeriodId] = useState<string | null>(null);
  const [dragOverPeriodId, setDragOverPeriodId] = useState<string | null>(null);

  const handlePeriodDragStart = (e: React.DragEvent, id: string) => {
    e.dataTransfer.setData('text/plain', id);
    setDraggedPeriodId(id);
  };

  const handlePeriodDragOver = (e: React.DragEvent, id: string) => {
    e.preventDefault();
    if (id !== dragOverPeriodId) {
      setDragOverPeriodId(id);
    }
  };

  const handlePeriodDrop = (e: React.DragEvent, targetId: string) => {
    e.preventDefault();
    const sourceId = draggedPeriodId || e.dataTransfer.getData('text/plain');
    if (sourceId && sourceId !== targetId) {
      const oldIndex = orderedExamPeriods.findIndex((p) => p.id === sourceId);
      const newIndex = orderedExamPeriods.findIndex((p) => p.id === targetId);
      if (oldIndex !== -1 && newIndex !== -1) {
        const updated = [...orderedExamPeriods];
        const [moved] = updated.splice(oldIndex, 1);
        updated.splice(newIndex, 0, moved);
        const reindexed = updated.map((p, idx) => ({ ...p, order: idx }));
        if (onReorderExamPeriods) {
          onReorderExamPeriods(reindexed);
        } else {
          onUpdateExamPeriods(reindexed);
        }
      }
    }
    setDraggedPeriodId(null);
    setDragOverPeriodId(null);
  };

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

  // Drag and drop reordering for mock exam configs
  const [draggedMockConfigId, setDraggedMockConfigId] = useState<string | null>(null);
  const [dragOverMockConfigId, setDragOverMockConfigId] = useState<string | null>(null);

  const handleMockConfigDragStart = (e: React.DragEvent, id: string) => {
    e.dataTransfer.setData('text/plain', id);
    e.dataTransfer.effectAllowed = 'move';
    setDraggedMockConfigId(id);
  };

  const handleMockConfigDragOver = (e: React.DragEvent, id: string) => {
    e.preventDefault();
    e.dataTransfer.dropEffect = 'move';
    if (id !== dragOverMockConfigId) {
      setDragOverMockConfigId(id);
    }
  };

  const handleMockConfigDrop = (e: React.DragEvent, targetId: string) => {
    e.preventDefault();
    const sourceId = draggedMockConfigId || e.dataTransfer.getData('text/plain');
    if (sourceId && sourceId !== targetId) {
      const oldIndex = mockExamConfigs.findIndex((cfg) => cfg.id === sourceId);
      const newIndex = mockExamConfigs.findIndex((cfg) => cfg.id === targetId);
      if (oldIndex !== -1 && newIndex !== -1) {
        const updated = [...mockExamConfigs];
        const [moved] = updated.splice(oldIndex, 1);
        updated.splice(newIndex, 0, moved);
        onUpdateMockExamConfigs(updated);
      }
    }
    setDraggedMockConfigId(null);
    setDragOverMockConfigId(null);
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
      void showAlert({ message: 'Tên đối tượng không được để trống.' });
      return;
    }
    const prefix = oldItem.startsWith('+') ? '+ ' : oldItem.startsWith('-') ? '- ' : '';
    const cleanName = cleaned.replace(/^[+\-]\s*/, '');
    const formatted = `${prefix}${cleanName}`;

    if (audienceOptions.some((a) => a.toLowerCase() === formatted.toLowerCase() && a !== oldItem)) {
      void showAlert({ message: 'Tên đối tượng này đã tồn tại trong danh sách.' });
      return;
    }

    const updated = audienceOptions.map((a) => (a === oldItem ? formatted : a));
    onUpdateAudiences(updated);
    if (mockAudience === oldItem) {
      setMockAudience(formatted);
    }
    setEditingAudienceItem(null);
    setEditingAudienceText('');
  };

  const handleImportSubjectsFromAudiences = () => {
    if (!audienceOptions || audienceOptions.length === 0) {
      void showAlert({ message: 'Danh sách đối tượng đang trống.' });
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
      void showAlert({
        title: 'Import thành công',
        message: `Đã import thành công ${addedCount} môn thi từ danh sách đối tượng!`,
        tone: 'success',
      });
    } else {
      void showAlert({
        title: 'Thông báo',
        message: 'Tất cả đối tượng trong danh sách đã có môn thi tương ứng.',
        tone: 'info',
      });
    }
  };

  const openCreateExamModal = (_defaultPeriodId?: string) => {
    setEditingExam(null);
    setNewTitle('');
    setNewCode('');
    setNewDesc('');
    setNewApplyToAllPeriods(true);
    setNewSelectedPeriodIds(examPeriods.map((p) => p.id));
    setNewIsHidden(false);
    setNewIsGeneral(false);
    setNewIsHiddenInMock(false);
    setShowNewExamModal(true);
  };

  const openEditExamModal = (exam: Exam) => {
    setEditingExam(exam);
    setNewTitle(exam.title);
    setNewCode(exam.code);
    setNewDesc(exam.description);
    if (exam.applyToAllPeriods === false) {
      setNewApplyToAllPeriods(false);
      setNewSelectedPeriodIds(
        exam.periodIds && exam.periodIds.length > 0
          ? [...exam.periodIds]
          : exam.periodId
          ? [exam.periodId]
          : []
      );
    } else {
      setNewApplyToAllPeriods(true);
      setNewSelectedPeriodIds(examPeriods.map((p) => p.id));
    }
    setNewIsHidden(Boolean(exam.isHidden));
    setNewIsGeneral(Boolean(exam.isGeneral));
    setNewIsHiddenInMock(Boolean(exam.isHiddenInMock));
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

  const examsForSelectedPeriod = exams.filter((ex) => isExamVisibleInPeriod(ex, selectedPeriodId));
  const effectiveExamId =
    examsForSelectedPeriod.find((ex) => ex.id === selectedExamId)?.id ||
    examsForSelectedPeriod[0]?.id ||
    '';

  const openCopyQuestionsModal = () => {
    if (!selectedPeriodId) {
      void showAlert({ message: 'Vui lòng chọn đợt ôn thi đích trước khi sao chép.' });
      return;
    }
    const otherPeriods = examPeriods.filter((p) => p.id !== selectedPeriodId);
    if (otherPeriods.length === 0) {
      void showAlert({ message: 'Cần ít nhất 2 đợt ôn thi để sao chép câu hỏi từ đợt khác sang.' });
      return;
    }
    const preferredSource =
      otherPeriods.find((p) =>
        exams.some((ex) => getQuestionsForPeriodExam(questions, ex, p.id, examPeriods).length > 0)
      ) || otherPeriods[0];
    setCopySourcePeriodId(preferredSource.id);
    setCopyScope(effectiveExamId ? 'current_exam' : 'all_exams');
    setCopyOverwriteExisting(false);
    setShowCopyQuestionsModal(true);
  };

  const handleConfirmCopyQuestions = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedPeriodId || !copySourcePeriodId || copySourcePeriodId === selectedPeriodId) {
      void showAlert({ message: 'Vui lòng chọn đợt ôn thi nguồn hợp lệ.' });
      return;
    }

    const targetSubjects =
      copyScope === 'current_exam'
        ? examsForSelectedPeriod.filter((ex) => ex.id === effectiveExamId)
        : examsForSelectedPeriod;

    if (targetSubjects.length === 0) {
      void showAlert({ message: 'Không có nghiệp vụ nào áp dụng trong đợt ôn thi đích.' });
      return;
    }

    const idsToRemove = new Set<string>();
    const clonedQuestions: Question[] = [];
    let copiedSubjectCount = 0;
    let skippedSubjectCount = 0;
    const baseStamp = Date.now();

    targetSubjects.forEach((subject) => {
      const sourceQs = getQuestionsForPeriodExam(questions, subject, copySourcePeriodId, examPeriods);
      if (sourceQs.length === 0) return;

      const existingTargetQs = getQuestionsForPeriodExam(questions, subject, selectedPeriodId, examPeriods);
      if (existingTargetQs.length > 0 && !copyOverwriteExisting) {
        skippedSubjectCount++;
        return;
      }

      if (existingTargetQs.length > 0 && copyOverwriteExisting) {
        existingTargetQs.forEach((eq) => idsToRemove.add(eq.id));
      }

      copiedSubjectCount++;
      sourceQs.forEach((sq, idx) => {
        const rawClone: Question = {
          ...sq,
          id: `q_${baseStamp}_${copiedSubjectCount}_${idx}_${Math.random().toString(36).slice(2, 6)}`,
          examId: subject.id,
          examPeriodId: selectedPeriodId,
          options: [...sq.options] as [string, string, string, string],
        };
        const cleanClone = Object.fromEntries(
          Object.entries(rawClone).filter(([, v]) => v !== undefined)
        ) as Question;
        clonedQuestions.push(cleanClone);
      });
    });

    if (clonedQuestions.length === 0) {
      void showAlert({
        message:
          skippedSubjectCount > 0
            ? 'Các nghiệp vụ được chọn đã có câu hỏi ở đợt ôn thi đích. Hãy tick "Ghi đè môn đã có câu hỏi" nếu muốn thay thế.'
            : 'Đợt ôn thi nguồn chưa có câu hỏi nào cho nghiệp vụ đã chọn.',
      });
      return;
    }

    setCopyingQuestions(true);
    try {
      const nextQuestions = [
        ...questions.filter((q) => !idsToRemove.has(q.id)),
        ...clonedQuestions,
      ];
      await onUpdateQuestions(nextQuestions);
      setShowCopyQuestionsModal(false);
      setImportMessage({
        type: 'success',
        text: `Đã sao chép thành công ${clonedQuestions.length} câu hỏi (${copiedSubjectCount} nghiệp vụ) sang đợt "${currentPeriod?.title || ''}"${skippedSubjectCount > 0 ? `, giữ nguyên ${skippedSubjectCount} nghiệp vụ đã có dữ liệu` : ''}.`,
      });
    } catch (err: any) {
      setImportMessage({
        type: 'error',
        text: `Lỗi sao chép câu hỏi: ${err?.message || 'Không thể đồng bộ lên hệ thống'}`,
      });
    } finally {
      setCopyingQuestions(false);
    }
  };

  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (!selectedPeriodId) {
      void showAlert({ message: 'Vui lòng chọn kỳ thi trước khi upload câu hỏi.' });
      e.target.value = '';
      return;
    }

    if (!effectiveExamId) {
      void showAlert({ message: 'Vui lòng tạo hoặc chọn môn thi trước khi upload câu hỏi.' });
      e.target.value = '';
      return;
    }

    const targetExamId = effectiveExamId;
    const targetExamObj = exams.find((ex) => ex.id === targetExamId);

    setImporting(true);
    setImportMessage(null);
    try {
      const result = await parseExcelToQuestions(file, targetExamId, selectedPeriodId);
      const { questions: parsed, extractedTitle } = result;

      // Cross check file name with extracted title or exam title
      const fileNameNorm = file.name.toLowerCase().replace(/[^a-z0-9]/g, '');
      const titleNorm = extractedTitle.toLowerCase().replace(/[^a-z0-9]/g, '');
      const examTitleNorm = (targetExamObj?.title || '').toLowerCase().replace(/[^a-z0-9]/g, '');

      let warningMsg = '';
      if (!fileNameNorm.includes(titleNorm.substring(0, 5)) && !fileNameNorm.includes(examTitleNorm.substring(0, 5))) {
        warningMsg = ` ⚠️ Cảnh báo: Tiêu đề môn thi trong file ("${extractedTitle}") có vẻ không khớp hoàn toàn với tên file upload ("${file.name}"). Vui lòng kiểm tra lại tránh nhầm lẫn!`;
      }

      // Replace only questions matching both this period and target subject (including legacy questions mapped to this period)
      const idsToReplace = new Set(
        getQuestionsForPeriodExam(questions, targetExamObj, selectedPeriodId, examPeriods).map((q) => q.id)
      );
      const updated = [
        ...questions.filter((q) => !idsToReplace.has(q.id) && !(q.examPeriodId === selectedPeriodId && q.examId === targetExamId)),
        ...parsed,
      ];
      await onUpdateQuestions(updated);

      const partialCount = parsed.filter(
        (q) => q.options.filter((opt) => opt && opt.trim() !== '').length < 4
      ).length;
      const partialNote = partialCount > 0 ? ` (${partialCount} câu có ít hơn 4 đáp án — đã giữ trống các ô không có nội dung)` : '';

      if (warningMsg) {
        setImportMessage({ type: 'warning', text: `Đã nạp ${parsed.length} câu hỏi thành công${partialNote} nhưng có cảnh báo:${warningMsg}` });
      } else {
        setImportMessage({ type: 'success', text: `Nhập thành công ${parsed.length} câu hỏi từ file Excel vào kỳ thi${partialNote}!` });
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
      void showAlert({ message: 'Vui lòng điền tên và mã nghiệp vụ.' });
      return;
    }

    if (!newApplyToAllPeriods && newSelectedPeriodIds.length === 0) {
      void showAlert({ message: 'Vui lòng chọn ít nhất 1 đợt ôn thi áp dụng (hoặc chọn Áp dụng cho tất cả các đợt ôn thi).' });
      return;
    }

    const cleanTitle = newTitle.trim();
    const cleanCode = newCode.trim().toUpperCase();
    const cleanDesc = editingExam ? newDesc.trim() : (newDesc.trim() || 'Môn thi kiểm tra nghiệp vụ ngân hàng.');

    const targetAud = editingExam ? editingExam.targetAudience : (audienceOptions[0] || TARGET_AUDIENCE_SINGLE);
    const timeVal = editingExam ? editingExam.timeLimitMinutes : 0;
    const passVal = editingExam ? editingExam.passingScore : 50;
    const timeLabel = timeVal > 0 ? `${timeVal} phút` : 'Không giới hạn';
    const resolvedPeriodIds = newApplyToAllPeriods ? [] : newSelectedPeriodIds;
    const resolvedPrimaryPeriodId = newApplyToAllPeriods
      ? (editingExam?.periodId || selectedPeriodId || examPeriods[0]?.id || '')
      : (newSelectedPeriodIds[0] || '');

    if (editingExam) {
      const totalQ = editingExam.structure?.totalQuestions || editingExam.totalQuestions || 100;
      const updatedExam: Exam = {
        ...editingExam,
        title: cleanTitle,
        code: cleanCode,
        description: cleanDesc,
        targetAudience: targetAud,
        timeLimitMinutes: timeVal,
        passingScore: passVal,
        isHidden: newIsHidden,
        isHiddenInMock: newIsHiddenInMock,
        isGeneral: newIsGeneral,
        category: newIsGeneral ? 'Kiến thức chung' : 'Nghiệp vụ',
        applyToAllPeriods: newApplyToAllPeriods,
        periodIds: resolvedPeriodIds,
        ...(resolvedPrimaryPeriodId ? { periodId: resolvedPrimaryPeriodId } : {}),
        structure: {
          ...editingExam.structure,
          targetAudience: targetAud,
          format: `Trắc nghiệm trực tuyến trên hệ thống AQuiz (${timeLabel} / ${totalQ} câu hỏi)`,
          totalQuestions: totalQ,
          timeLimitMinutes: timeVal,
          passingScore: passVal,
        },
      };
      if (!resolvedPrimaryPeriodId) {
        delete updatedExam.periodId;
      }
      onUpdateExam(updatedExam);
      if (resolvedPrimaryPeriodId && newApplyToAllPeriods === false && !resolvedPeriodIds.includes(selectedPeriodId)) {
        setSelectedPeriodId(resolvedPrimaryPeriodId);
      }
      setSelectedExamId(updatedExam.id);
    } else {
      const exam: Exam = {
        id: `exam_${Date.now()}`,
        title: cleanTitle,
        code: cleanCode,
        description: cleanDesc,
        category: newIsGeneral ? 'Kiến thức chung' : 'Nghiệp vụ',
        targetAudience: targetAud,
        timeLimitMinutes: timeVal,
        passingScore: passVal,
        totalQuestions: 100,
        isHidden: newIsHidden,
        isHiddenInMock: newIsHiddenInMock,
        isGeneral: newIsGeneral,
        applyToAllPeriods: newApplyToAllPeriods,
        periodIds: resolvedPeriodIds,
        createdAt: new Date().toISOString().split('T')[0],
        ...(resolvedPrimaryPeriodId ? { periodId: resolvedPrimaryPeriodId } : {}),
        structure: {
          targetAudience: targetAud,
          format: `Trắc nghiệm trực tuyến trên hệ thống AQuiz (${timeLabel} / 100 câu hỏi)`,
          totalQuestions: 100,
          timeLimitMinutes: timeVal,
          passingScore: passVal,
          breakdown: {
            specializedQuestions: 75,
            generalQuestions: 25,
            generalTopics: ['Mô hình tổ chức', 'Văn hóa doanh nghiệp', 'Pháp luật ngân hàng', 'Chuyển đổi số'],
          },
        },
      };

      onAddExam(exam);
      if (resolvedPrimaryPeriodId && newApplyToAllPeriods === false && !resolvedPeriodIds.includes(selectedPeriodId)) {
        setSelectedPeriodId(resolvedPrimaryPeriodId);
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
      void showAlert({ message: 'Vui lòng nhập tên kỳ thi.' });
      return;
    }

    if (editingPeriod) {
      const updatedPeriod: ExamPeriod = {
        id: editingPeriod.id,
        title: pTitle.trim(),
        type: 'periodic',
        year: Number(pYear),
        ...(editingPeriod.examId ? { examId: editingPeriod.examId } : {}),
        ...(typeof editingPeriod.order === 'number' ? { order: editingPeriod.order } : {}),
        startDate: pStartDate || '',
        endDate: pEndDate || '',
        status: pStatus,
        notes: pNotes.trim(),
      };
      onUpdateExamPeriods(orderedExamPeriods.map((p) => (p.id === editingPeriod.id ? updatedPeriod : p)));
    } else {
      const newPeriod: ExamPeriod = {
        id: `period_${Date.now()}`,
        title: pTitle.trim(),
        type: 'periodic',
        year: Number(pYear),
        startDate: pStartDate || '',
        endDate: pEndDate || '',
        status: pStatus || 'upcoming',
        notes: pNotes.trim(),
      };

      const hasManualOrder = orderedExamPeriods.some((p) => typeof p.order === 'number');
      const nextPeriods = hasManualOrder
        ? [newPeriod, ...orderedExamPeriods].map((p, idx) => ({ ...p, order: idx }))
        : [...orderedExamPeriods, newPeriod];

      onUpdateExamPeriods(nextPeriods);
      setSelectedPeriodId(newPeriod.id);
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
      void showAlert({ message: 'Vui lòng nhập tên đối tượng.' });
      return;
    }
    const formatted = newAudienceType === 'single' ? `+ ${cleaned}` : `- ${cleaned}`;
    if (audienceOptions.some((a) => a.toLowerCase() === formatted.toLowerCase())) {
      void showAlert({ message: 'Đối tượng này đã tồn tại trong danh sách.' });
      return;
    }
    const next = [...audienceOptions, formatted];
    onUpdateAudiences(next);
    setMockAudience(formatted);
    setNewAudienceText('');
  };

  const handleDeleteAudience = (item: string) => {
    if (audienceOptions.length <= 1) {
      void showAlert({ message: 'Cần giữ lại ít nhất 1 đối tượng thi.' });
      return;
    }
    const next = audienceOptions.filter((a) => a !== item);
    onUpdateAudiences(next);
    if (mockAudience === item) {
      setMockAudience(next[0]);
    }
  };

  const currentPeriod = examPeriods.find(p => p.id === selectedPeriodId);
  const currentExamObj = exams.find((e) => e.id === effectiveExamId);
  const currentPeriodQuestions = currentExamObj
    ? getQuestionsForPeriodExam(questions, currentExamObj, selectedPeriodId, examPeriods).sort(
        (a, b) => (a.stt ?? 0) - (b.stt ?? 0)
      )
    : [];

  const filteredSubjects = exams.filter((ex) => {
    const q = subjectSearch.trim().toLowerCase();
    if (!q) return true;
    const linkedPeriod = examPeriods.find((p) => p.id === ex.periodId);
    return (
      (ex.title || '').toLowerCase().includes(q) ||
      (ex.code || '').toLowerCase().includes(q) ||
      (ex.description || '').toLowerCase().includes(q) ||
      (linkedPeriod?.title || '').toLowerCase().includes(q)
    );
  });

  const filteredUsers = users.filter((u) => {
    const q = userSearch.trim().toLowerCase();
    if (!q) return true;
    const roleLabel = u.role === 'admin' ? 'quản trị viên admin' : 'thí sinh user';
    return (
      (u.fullName || '').toLowerCase().includes(q) ||
      (u.email || '').toLowerCase().includes(q) ||
      (u.phone || '').toLowerCase().includes(q) ||
      (u.branch || '').toLowerCase().includes(q) ||
      roleLabel.includes(q)
    );
  });

  const resolveAttemptPeriodTitle = (att: TestAttempt): string => {
    if (att.periodTitle) return att.periodTitle;
    if (att.examPeriodId) {
      const explicitPeriod = examPeriods.find((p) => p.id === att.examPeriodId);
      if (explicitPeriod) return explicitPeriod.title;
    }
    const exam = exams.find((e) => e.id === att.examId);
    const linkedPeriod = examPeriods.find((p) => p.id === exam?.periodId);
    if (linkedPeriod) return linkedPeriod.title;
    if (att.examId.startsWith('mock_') || !exam) {
      const titleMatch = (att.examTitle || '').match(/^(.+?)\s*\(([^()]+)\)\s*$/);
      const parsedAudience = titleMatch ? titleMatch[1].trim().toLowerCase() : '';
      const parsedSubject = titleMatch ? titleMatch[2].trim().toLowerCase() : '';
      const matchedSubjectExam = parsedSubject
        ? exams.find((e) => (e.title || '').trim().toLowerCase() === parsedSubject)
        : undefined;
      const matchedMockConfig =
        mockExamConfigs.find((cfg) => att.examId.startsWith(`mock_${cfg.id}_`)) ||
        mockExamConfigs.find((cfg) => {
          const cleanTarget = (cfg.targetAudience || '').replace(/^[+\-]\s*/, '').trim().toLowerCase();
          const cfgTitle = (cfg.title || '').trim().toLowerCase();
          return (
            (cfgTitle && parsedAudience === cfgTitle) ||
            (cleanTarget && parsedAudience === cleanTarget) ||
            (matchedSubjectExam &&
              ((cfg.examIds || []).includes(matchedSubjectExam.id) ||
                (cfg.specializedGroups || []).some((g) => (g.examIds || []).includes(matchedSubjectExam.id))))
          );
        });
      if (matchedMockConfig?.periodTitle !== undefined) {
        return (
          matchedMockConfig.periodTitle ||
          examPeriods.find((p) => p.id === matchedMockConfig.periodId)?.title ||
          ''
        );
      }
      const fallbackPeriod =
        examPeriods.find((p) => p.id === matchedMockConfig?.periodId) ||
        examPeriods.find((p) => p.type === 'periodic' && !p.title.toLowerCase().includes('ôn tập')) ||
        examPeriods.find((p) => p.id === matchedSubjectExam?.periodId);
      return fallbackPeriod?.title || '';
    }
    return '';
  };

  const uniqueAttemptNames = Array.from(
    new Set(attempts.map((a) => (a.userName || '').trim()).filter(Boolean))
  ).sort((a, b) => a.localeCompare(b, 'vi'));

  const uniqueAttemptExams = Array.from(
    new Set(attempts.map((a) => (a.examTitle || '').trim()).filter(Boolean))
  ).sort((a, b) => a.localeCompare(b, 'vi'));

  const toggleAttemptSort = (field: 'name' | 'exam' | 'score' | 'result') => {
    setAttemptSort((prev) =>
      prev.field === field
        ? { field, dir: prev.dir === 'asc' ? 'desc' : 'asc' }
        : { field, dir: field === 'score' ? 'desc' : 'asc' }
    );
  };

  const hasActiveAttemptFilters =
    Boolean(attemptSearch.trim()) ||
    Boolean(attemptColNameFilter) ||
    Boolean(attemptColExamFilter) ||
    attemptColScoreFilter !== 'all' ||
    attemptColResultFilter !== 'all' ||
    attemptSort.field !== null;

  const resetAttemptFilters = () => {
    setAttemptSearch('');
    setAttemptColNameFilter('');
    setAttemptColExamFilter('');
    setAttemptColScoreFilter('all');
    setAttemptColResultFilter('all');
    setAttemptSort({ field: null, dir: 'asc' });
  };

  const enrichedAttempts = attempts.map((att) => ({
    att,
    periodTitle: resolveAttemptPeriodTitle(att),
  }));

  const filteredAttempts = enrichedAttempts
    .filter(({ att, periodTitle }) => {
      const q = attemptSearch.trim().toLowerCase();
      if (q) {
        const matchesSearch =
          (att.userName || '').toLowerCase().includes(q) ||
          (att.userEmail || '').toLowerCase().includes(q) ||
          (att.examTitle || '').toLowerCase().includes(q) ||
          periodTitle.toLowerCase().includes(q);
        if (!matchesSearch) return false;
      }
      if (attemptColNameFilter && (att.userName || '').trim() !== attemptColNameFilter) {
        return false;
      }
      if (attemptColExamFilter && (att.examTitle || '').trim() !== attemptColExamFilter) {
        return false;
      }
      if (attemptColScoreFilter === 'ge80' && att.score < 80) return false;
      if (attemptColScoreFilter === '50to79' && (att.score < 50 || att.score >= 80)) return false;
      if (attemptColScoreFilter === 'lt50' && att.score >= 50) return false;
      if (attemptColResultFilter === 'passed' && !att.passed) return false;
      if (attemptColResultFilter === 'failed' && att.passed) return false;
      return true;
    })
    .sort((a, b) => {
      if (!attemptSort.field) return 0;
      const mult = attemptSort.dir === 'asc' ? 1 : -1;
      switch (attemptSort.field) {
        case 'name':
          return (a.att.userName || '').localeCompare(b.att.userName || '', 'vi') * mult;
        case 'exam':
          return (a.att.examTitle || '').localeCompare(b.att.examTitle || '', 'vi') * mult;
        case 'score':
          return (a.att.score - b.att.score) * mult;
        case 'result':
          return ((a.att.passed ? 1 : 0) - (b.att.passed ? 1 : 0)) * mult;
        default:
          return 0;
      }
    });

  const safeUsersPage = Math.min(usersPage, Math.max(1, Math.ceil(filteredUsers.length / ADMIN_PAGE_SIZE)));
  const paginatedUsers = filteredUsers.slice(
    (safeUsersPage - 1) * ADMIN_PAGE_SIZE,
    safeUsersPage * ADMIN_PAGE_SIZE
  );

  const safeAttemptsPage = Math.min(attemptsPage, Math.max(1, Math.ceil(filteredAttempts.length / ADMIN_PAGE_SIZE)));
  const paginatedAttempts = filteredAttempts.slice(
    (safeAttemptsPage - 1) * ADMIN_PAGE_SIZE,
    safeAttemptsPage * ADMIN_PAGE_SIZE
  );

  const safeFeedbacksPage = Math.min(feedbacksPage, Math.max(1, Math.ceil(feedbacks.length / ADMIN_PAGE_SIZE)));
  const paginatedFeedbacks = feedbacks.slice(
    (safeFeedbacksPage - 1) * ADMIN_PAGE_SIZE,
    safeFeedbacksPage * ADMIN_PAGE_SIZE
  );

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-8 animate-fadeIn">
      {/* Tabs */}
      <div className="flex border-b border-gray-200 space-x-2 overflow-x-auto">
        {adminTabOrder.map((tabId) => {
          const isDragging = draggedAdminTab === tabId;
          const isDragOver = dragOverAdminTab === tabId && draggedAdminTab !== tabId;
          return (
            <button
              key={tabId}
              type="button"
              draggable={true}
              onDragStart={(e) => handleAdminTabDragStart(e, tabId)}
              onDragOver={(e) => handleAdminTabDragOver(e, tabId)}
              onDrop={(e) => handleAdminTabDrop(e, tabId)}
              onDragEnd={() => {
                setDraggedAdminTab(null);
                setDragOverAdminTab(null);
              }}
              onClick={() => setActiveTab(tabId)}
              title="Bấm để mở hoặc kéo thả để thay đổi vị trí mục"
              className={`px-3 pb-3 pt-1 font-bold text-sm border-b-2 transition-all whitespace-nowrap select-none cursor-grab active:cursor-grabbing ${
                tabId === 'feedbacks' ? 'flex items-center space-x-2 ' : ''
              }${
                activeTab === tabId
                  ? 'border-[#b22222] text-[#b22222]'
                  : 'border-transparent text-gray-500 hover:text-gray-800'
              } ${isDragging ? 'opacity-40 scale-95' : ''} ${
                isDragOver ? 'bg-red-50/90 text-[#b22222] ring-2 ring-[#b22222]/40 rounded-t-lg' : ''
              }`}
            >
              <span>{ADMIN_TAB_LABELS[tabId]}</span>
              {tabId === 'feedbacks' && unreadFeedbackCount > 0 && (
                <span
                  className="inline-flex items-center justify-center min-w-[18px] h-[18px] px-1 rounded-full bg-red-600 text-white text-[10px] font-bold leading-none tabular-nums"
                  title={`${unreadFeedbackCount} tin nhắn mới chưa xem`}
                >
                  {unreadFeedbackCount > 99 ? '99+' : unreadFeedbackCount}
                </span>
              )}
            </button>
          );
        })}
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
                  examsForSelectedPeriod.map((ex) => {
                    const qCount = getQuestionsForPeriodExam(questions, ex, selectedPeriodId, examPeriods).length;
                    return (
                      <option key={ex.id} value={ex.id}>
                        {ex.title} ({qCount} câu)
                      </option>
                    );
                  })
                )}
              </select>
            </div>
          </div>

          <div className="bg-gray-50 p-6 rounded-2xl border border-gray-200 flex flex-col md:flex-row justify-between items-center gap-4">
            <div className="space-y-1 text-center md:text-left">
              <div className="text-sm font-bold text-gray-800">Upload file excel câu hỏi</div>
            </div>

            <div className="flex flex-wrap justify-center gap-3">
              <label className="bg-[#b22222] hover:bg-[#991b1b] text-white font-bold px-5 py-2.5 rounded-xl text-xs cursor-pointer shadow-md flex items-center space-x-2 transition-all">
                <Upload className="w-4 h-4" />
                <span>{importing ? 'Đang phân tích file...' : 'Upload file'}</span>
                <input type="file" accept=".xlsx, .xls" onChange={handleFileUpload} className="hidden" />
              </label>
            </div>
          </div>

          {importMessage && (
            <div className={`p-4 rounded-xl text-xs flex items-start justify-between gap-2 ${
              importMessage.type === 'success' ? 'bg-emerald-50 border border-emerald-200 text-[#006837]' :
              importMessage.type === 'warning' ? 'bg-amber-50 border border-amber-300 text-amber-800' :
              'bg-red-50 border border-red-200 text-[#b22222]'
            }`}>
              <div className="flex items-start gap-2 min-w-0">
                {importMessage.type === 'success' ? <CheckCircle className="w-4 h-4 shrink-0 mt-0.5" /> :
                 importMessage.type === 'warning' ? <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" /> :
                 <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />}
                <span className="leading-snug break-words">{importMessage.text}</span>
              </div>
              <button
                type="button"
                onClick={() => setImportMessage(null)}
                aria-label="Đóng thông báo"
                title="Đóng thông báo"
                className="opacity-70 hover:opacity-100 p-0.5 rounded transition-opacity shrink-0"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            </div>
          )}

          <div>
            <div className="flex justify-between items-center mb-4">
              <h3 className="font-bold text-gray-800 text-sm">
                Danh sách câu hỏi: <br /><b className="text-[#b22222]">{currentPeriod?.title}</b>{' '}
                {exams.find((e) => e.id === effectiveExamId) && (
                  <><br />Nghiệp vụ: <b className="text-[#006837]">{exams.find((e) => e.id === effectiveExamId)?.title}</b>{' '}</>
                )}
                ({currentPeriodQuestions.length} câu)
              </h3>
              {currentPeriodQuestions.length > 0 && (
                <button
                  type="button"
                  onClick={async () => {
                    const targetExam = exams.find(e => e.id === effectiveExamId);
                    const confirmMsg = targetExam 
                      ? `Bạn có chắc chắn muốn xóa toàn bộ ${currentPeriodQuestions.length} câu hỏi của môn thi "${targetExam.code} - ${targetExam.title}" không?`
                      : `Bạn có chắc chắn muốn xóa toàn bộ ${currentPeriodQuestions.length} câu hỏi trong danh sách này không?`;
                    
                    const confirmed = await showConfirm({
                      title: 'Xác nhận xóa câu hỏi',
                      message: confirmMsg,
                      confirmLabel: 'Xóa toàn bộ',
                      tone: 'danger',
                    });
                    if (confirmed) {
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
                  <span className="hidden md:inline">Xóa hết</span>
                </button>
              )}
            </div>

            {currentPeriodQuestions.length === 0 ? (
              <div className="text-center py-12 bg-gray-50 rounded-xl border border-dashed border-gray-300">
                <FileText className="w-10 h-10 text-gray-300 mx-auto mb-2" />
                <p className="text-sm font-semibold text-gray-600">Chưa có câu hỏi.</p>
               </div>
            ) : (
              <div className="space-y-4 max-h-[600px] overflow-y-auto pr-2">
                {currentPeriodQuestions.map((q, idx) => {
                  const nonEmptyOpts = q.options
                    .map((opt, oIdx) => ({ opt, oIdx }))
                    .filter((item) => item.opt && item.opt.trim() !== '');
                  return (
                    <div key={q.id} className="bg-white border border-gray-200 rounded-xl p-4 space-y-3">
                      <div className="flex justify-between items-start gap-2">
                        <div className="flex items-center flex-wrap gap-2">
                          <span className="text-xs font-bold text-[#b22222]">Câu {idx + 1} (STT file: {q.stt || idx + 1})</span>
                          {nonEmptyOpts.length < 4 && (
                            <span className="text-[11px] font-semibold px-2 py-0.5 rounded bg-amber-50 text-amber-700 border border-amber-200">
                              {nonEmptyOpts.length} đáp án
                            </span>
                          )}
                        </div>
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
                        {nonEmptyOpts.map(({ opt, oIdx }, displayIdx) => (
                          <div
                            key={oIdx}
                            className={`p-2 rounded-lg border ${
                              oIdx === q.correctAnswer
                                ? 'bg-emerald-50 border-emerald-300 text-[#006837] font-bold'
                                : 'bg-gray-50 border-gray-200 text-gray-700'
                            }`}
                          >
                            <span className="font-bold mr-1.5">{['A', 'B', 'C', 'D'][displayIdx] || String(displayIdx + 1)}.</span> {opt}
                          </div>
                        ))}
                      </div>
                      <div className="text-xs text-gray-500 bg-gray-50 p-2.5 rounded-lg border border-gray-200">
                        <b>Trích dẫn nguồn:</b> {q.explanation || 'Chưa có trích dẫn.'}
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>
      )}

      {/* TAB 2: EXAM PERIODS */}
      {activeTab === 'periods' && (
        <div className="bg-white rounded-2xl shadow-sm border border-red-100 p-6 md:p-8 space-y-6">
          <div className="flex flex-col md:flex-row md:justify-between md:items-center gap-4 pb-6 border-b border-gray-100">
            <div>
              <h2 className="text-lg font-black text-gray-900">Danh sách đợt ôn thi ({examPeriods.length})</h2>
            </div>
            <div className="flex items-center flex-wrap gap-2 sm:gap-3">
              <div
                className="inline-flex items-center gap-1.5 bg-gray-50 border border-gray-200 rounded-xl px-2.5 py-1.5 shadow-xs"
                title="Số bài ôn tập hiển thị trên 1 hàng ở trang chủ (máy tính). Điện thoại luôn 1 bài/hàng, máy tính bảng tối đa 2 bài/hàng."
              >
                <span className="text-xs font-bold text-gray-600 whitespace-nowrap">Số bài/hàng:</span>
                <div className="inline-flex items-center gap-1">
                  {([1, 2, 3, 4] as MockExamsPerRow[]).map((count) => {
                    const isActive = practiceExamsPerRow === count;
                    return (
                      <button
                        key={count}
                        type="button"
                        onClick={() => onUpdatePracticeExamsPerRow?.(count)}
                        aria-pressed={isActive}
                        className={`w-7 h-7 rounded-lg text-xs font-black transition-colors ${
                          isActive
                            ? 'bg-[#b22222] text-white shadow-xs'
                            : 'bg-white text-gray-700 border border-gray-200 hover:bg-red-50 hover:text-[#b22222] hover:border-red-200'
                        }`}
                      >
                        {count}
                      </button>
                    );
                  })}
                </div>
              </div>
              <button
                onClick={openCreatePeriodModal}
                className="bg-[#b22222] hover:bg-[#991b1b] text-white font-bold px-4 py-2 rounded-xl text-xs shadow-md flex items-center space-x-1.5"
              >
                <Plus className="w-4 h-4" />
                <span>Thêm đợt ôn thi</span>
              </button>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {orderedExamPeriods.map((period) => {
              const linkedExams = exams.filter(
                (e) => !e.isHidden && isExamVisibleInPeriod(e, period.id)
              );
              const periodQuestionTotal = linkedExams.reduce(
                (acc, ex) => acc + getQuestionsForPeriodExam(questions, ex, period.id, examPeriods).length,
                0
              );
              return (
                <div
                  key={period.id}
                  draggable={true}
                  onDragStart={(e) => handlePeriodDragStart(e, period.id)}
                  onDragOver={(e) => handlePeriodDragOver(e, period.id)}
                  onDrop={(e) => handlePeriodDrop(e, period.id)}
                  onDragEnd={() => {
                    setDraggedPeriodId(null);
                    setDragOverPeriodId(null);
                  }}
                  className={`bg-gray-50 border border-gray-200 rounded-2xl p-6 space-y-4 flex flex-col justify-between transition-all duration-300 cursor-move ${
                    draggedPeriodId === period.id ? 'opacity-40 scale-95 border-dashed border-2 border-[#b22222]' : ''
                  } ${
                    dragOverPeriodId === period.id ? 'scale-[1.03] -translate-y-1 shadow-xl border-2 border-[#b22222] bg-red-50/50' : ''
                  }`}
                >
                  <div className="space-y-2">
                    <div className="flex justify-between items-start gap-2">
                      <div className="flex items-center space-x-1.5 cursor-grab active:cursor-grabbing" title="Kéo để sắp xếp thứ tự đợt ôn thi">
                        <GripVertical className="w-4 h-4 text-gray-400 shrink-0" />
                        <span className="px-2.5 py-1 rounded text-xs font-bold bg-red-100 text-[#b22222]">
                          {`Ôn thi năm ${period.year}`}
                        </span>
                      </div>
                      <div className="flex items-center space-x-1 shrink-0">
                        <button
                          type="button"
                          onClick={() => openEditPeriodModal(period)}
                          title="Chỉnh sửa đợt ôn thi"
                          className="text-gray-400 hover:text-[#006837] p-1"
                        >
                          <Pencil className="w-4 h-4" />
                        </button>
                        <button
                          type="button"
                          onClick={async () => {
                            const confirmed = await showConfirm({
                              title: 'Xác nhận xóa đợt ôn thi',
                              message: `Bạn có chắc chắn muốn xóa đợt ôn thi "${period.title}"?`,
                              confirmLabel: 'Xóa',
                              tone: 'danger',
                            });
                            if (confirmed) {
                              onUpdateExamPeriods(orderedExamPeriods.filter((p) => p.id !== period.id));
                            }
                          }}
                          title="Xóa đợt ôn thi"
                          className="text-gray-400 hover:text-red-600 p-1"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </div>

                    <h3 className="text-base font-black text-gray-900">{period.title}</h3>
                    <p className="text-xs text-gray-600">
                      Số lượng nghiệp vụ: <b>{linkedExams.length}</b><br />
                      Số lượng câu hỏi:{' '}
                      <b className="text-[#006837]">{periodQuestionTotal}</b>
                    </p>
                    {period.notes && (
                      <p className="text-xs text-gray-600">Ghi chú: {period.notes}</p>
                    )}
                  </div>

                  <div className="pt-2 flex justify-between items-center gap-2">
                    <span className={`inline-block px-2.5 py-1 rounded-full text-xs font-bold ${
                      period.status === 'active'
                        ? 'bg-emerald-100 text-[#006837]'
                        : period.status === 'closed'
                        ? 'bg-gray-200 text-gray-700'
                        : 'bg-amber-100 text-amber-800'
                    }`}>
                      {period.status === 'active' ? 'Đang mở' : period.status === 'closed' ? 'Đã đóng' : 'Sắp diễn ra'}
                    </span>
                    <button
                      type="button"
                      onClick={() => {
                        const nextStatus: 'active' | 'closed' = period.status === 'active' ? 'closed' : 'active';
                        onUpdateExamPeriods(
                          orderedExamPeriods.map((p) =>
                            p.id === period.id ? { ...p, status: nextStatus } : p
                          )
                        );
                      }}
                      title={period.status === 'active' ? 'Đóng nhanh đợt ôn thi' : 'Mở nhanh đợt ôn thi'}
                      className={`text-[11px] font-bold px-2.5 py-1 rounded-lg border bg-white shadow-xs transition-colors ${
                        period.status === 'active'
                          ? 'text-red-700 border-red-200 hover:bg-red-50'
                          : 'text-[#006837] border-emerald-200 hover:bg-emerald-50'
                      }`}
                    >
                      {period.status === 'active' ? 'Đóng' : 'Mở'}
                    </button>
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
          <div className="flex flex-col md:flex-row md:justify-between md:items-center gap-4 pb-6 border-b border-gray-100">
            <div>
              <h2 className="text-lg font-black text-gray-900">
                Danh sách nghiệp vụ ({filteredSubjects.length}{subjectSearch.trim() ? `/${exams.length}` : ''})
              </h2>
            </div>
            <div className="flex flex-wrap items-center gap-2 sm:gap-3">
              <div
                className="inline-flex items-center gap-1.5 bg-gray-50 border border-gray-200 rounded-xl px-2.5 py-1.5 shadow-xs"
                title="Số bài ôn tập hiển thị trên 1 hàng ở trang chủ (máy tính). Điện thoại luôn 1 bài/hàng, máy tính bảng tối đa 2 bài/hàng."
              >
                <span className="text-xs font-bold text-gray-600 whitespace-nowrap">Số bài/hàng:</span>
                <div className="inline-flex items-center gap-1">
                  {([1, 2, 3, 4] as MockExamsPerRow[]).map((count) => {
                    const isActive = practiceExamsPerRow === count;
                    return (
                      <button
                        key={count}
                        type="button"
                        onClick={() => onUpdatePracticeExamsPerRow?.(count)}
                        aria-pressed={isActive}
                        className={`w-7 h-7 rounded-lg text-xs font-black transition-colors ${
                          isActive
                            ? 'bg-[#b22222] text-white shadow-xs'
                            : 'bg-white text-gray-700 border border-gray-200 hover:bg-red-50 hover:text-[#b22222] hover:border-red-200'
                        }`}
                      >
                        {count}
                      </button>
                    );
                  })}
                </div>
              </div>
              <div className="relative flex-1 min-w-[180px] sm:flex-none sm:w-64">
                <Search className="w-4 h-4 text-gray-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  type="text"
                  value={subjectSearch}
                  onChange={(e) => setSubjectSearch(e.target.value)}
                  placeholder="Tìm tên, mã nghiệp vụ..."
                  className="w-full pl-9 pr-8 py-2 text-xs bg-white border border-gray-300 rounded-xl outline-none focus:ring-2 focus:ring-[#b22222]"
                />
                {subjectSearch && (
                  <button
                    type="button"
                    onClick={() => setSubjectSearch('')}
                    className="absolute right-2.5 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600"
                    title="Xóa tìm kiếm"
                  >
                    <X className="w-3.5 h-3.5" />
                  </button>
                )}
              </div>
              <button
                onClick={() => openCreateExamModal()}
                className="bg-[#b22222] hover:bg-[#991b1b] text-white font-bold px-4 py-2 rounded-xl text-xs shadow-md flex items-center space-x-1.5 shrink-0"
              >
                <Plus className="w-4 h-4" />
                <span>Thêm nghiệp vụ</span>
              </button>
            </div>
          </div>

          {filteredSubjects.length === 0 ? (
            <div className="text-center py-10 bg-gray-50 rounded-xl border border-dashed border-gray-300">
              <FileText className="w-10 h-10 text-gray-300 mx-auto mb-2" />
              <p className="text-sm font-semibold text-gray-600">
                {exams.length === 0 ? 'Chưa có môn thi nào được tạo.' : 'Không tìm thấy nghiệp vụ phù hợp.'}
              </p>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {filteredSubjects.map((ex) => {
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
                            title="Chỉnh sửa nghiệp vụ"
                            className="text-gray-400 hover:text-[#006837] p-1"
                          >
                            <Pencil className="w-4 h-4" />
                          </button>
                          <button
                            type="button"
                            onClick={async () => {
                              const confirmed = await showConfirm({
                                title: 'Xác nhận xóa nghiệp vụ',
                                message: `Bạn có chắc chắn muốn xóa nghiệp vụ "${ex.code} - ${ex.title}"?`,
                                confirmLabel: 'Xóa',
                                tone: 'danger',
                              });
                              if (confirmed) {
                                onDeleteExam(ex.id);
                              }
                            }}
                            title="Xóa nghiệp vụ"
                            className="text-gray-400 hover:text-red-600 p-1"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </div>
                      </div>

                      <h3 className="text-base font-black text-gray-900">{ex.title}</h3>
                      {ex.description && <p className="text-xs text-gray-600 line-clamp-2">{ex.description}</p>}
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
                        {ex.isHidden ? 'Bỏ ẩn' : 'Ẩn nghiệp vụ'}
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
          <div className="flex flex-col md:flex-row md:justify-between md:items-center gap-4 pb-6 border-b border-gray-100">
            <div>
              <h2 className="text-lg font-black text-gray-900">Danh sách kỳ thi thử ({mockExamConfigs.length})</h2>
            </div>
            <div className="flex items-center flex-wrap gap-2 sm:gap-3">
              <div
                className="inline-flex items-center gap-1.5 bg-gray-50 border border-gray-200 rounded-xl px-2.5 py-1.5 shadow-xs"
                title="Số bài thi thử hiển thị trên 1 hàng ở trang chủ (máy tính). Điện thoại luôn 1 bài/hàng, máy tính bảng tối đa 2 bài/hàng."
              >
                <span className="text-xs font-bold text-gray-600 whitespace-nowrap">Số bài/hàng:</span>
                <div className="inline-flex items-center gap-1">
                  {([1, 2, 3, 4] as MockExamsPerRow[]).map((count) => {
                    const isActive = mockExamsPerRow === count;
                    return (
                      <button
                        key={count}
                        type="button"
                        onClick={() => onUpdateMockExamsPerRow?.(count)}
                        aria-pressed={isActive}
                        className={`w-7 h-7 rounded-lg text-xs font-black transition-colors ${
                          isActive
                            ? 'bg-[#b22222] text-white shadow-xs'
                            : 'bg-white text-gray-700 border border-gray-200 hover:bg-red-50 hover:text-[#b22222] hover:border-red-200'
                        }`}
                      >
                        {count}
                      </button>
                    );
                  })}
                </div>
              </div>
              <button
                type="button"
                onClick={() => setShowAudienceManager(true)}
                className="bg-white hover:bg-gray-50 text-gray-800 border border-gray-300 font-bold px-4 py-2 rounded-xl text-xs shadow-sm flex items-center space-x-1.5"
              >
                <Users className="w-4 h-4 text-[#b22222]" />
                <span>Thiết lập đối tượng</span>
              </button>
              <button
                type="button"
                onClick={() => setShowGeneralGroupModal(true)}
                className="bg-white hover:bg-gray-50 text-gray-800 border border-gray-300 font-bold px-4 py-2 rounded-xl text-xs shadow-sm flex items-center space-x-1.5"
              >
                <Layers className="w-4 h-4 text-[#b22222]" />
                <span>Nhóm kiến thức chung</span>
              </button>
              <button
                type="button"
                onClick={openCreateMockModal}
                className="bg-[#b22222] hover:bg-[#991b1b] text-white font-bold px-4 py-2 rounded-xl text-xs shadow-md flex items-center space-x-1.5"
              >
                <Plus className="w-4 h-4" />
                <span>Thêm kỳ thi thử</span>
              </button>
            </div>
          </div>

          {mockExamConfigs.length === 0 ? (
            <div className="text-center py-12 bg-gray-50 rounded-xl border border-dashed border-gray-300">
              <FileText className="w-10 h-10 text-gray-300 mx-auto mb-2" />
              <p className="text-sm font-semibold text-gray-600">Chưa có thiết lập thi thử nào.</p>
              <p className="text-xs text-gray-400 mt-1">Bấm "Tạo kỳ thi thử" để cấu hình.</p>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {mockExamConfigs.map((cfg) => {
                const periodLabel = cfg.periodTitle || examPeriods.find((p) => p.id === cfg.periodId)?.title || '';
                const currentStatus = cfg.status || 'active';
                const firstSub = cfg.specializedGroups?.[0];
                const totalQ = firstSub
                  ? (firstSub.specializedQuestions || 0) + (firstSub.generalQuestions || 0)
                  : (cfg.structureBreakdown?.specializedQuestions || 75) + (cfg.structureBreakdown?.generalQuestions || 25);
                const groupCount = cfg.specializedGroups?.length || 1;
                return (
                  <div
                    key={cfg.id}
                    draggable={true}
                    onDragStart={(e) => handleMockConfigDragStart(e, cfg.id)}
                    onDragOver={(e) => handleMockConfigDragOver(e, cfg.id)}
                    onDrop={(e) => handleMockConfigDrop(e, cfg.id)}
                    onDragEnd={() => {
                      setDraggedMockConfigId(null);
                      setDragOverMockConfigId(null);
                    }}
                    className={`bg-gray-50 border rounded-2xl p-6 space-y-4 flex flex-col justify-between transition-all duration-300 cursor-move ${
                      cfg.isHidden || currentStatus === 'closed' ? 'border-dashed border-gray-300 opacity-85' : 'border-gray-200'
                    } ${
                      draggedMockConfigId === cfg.id ? 'opacity-40 scale-95 border-dashed border-2 border-[#b22222]' : ''
                    } ${
                      dragOverMockConfigId === cfg.id && draggedMockConfigId !== cfg.id
                        ? 'scale-[1.03] -translate-y-1 shadow-xl border-2 border-[#b22222] bg-red-50/50'
                        : ''
                    }`}
                  >
                    <div className="space-y-3">
                      <div className="flex justify-between items-start gap-2">
                        <div className="flex items-center space-x-1.5 cursor-grab active:cursor-grabbing min-w-0" title="Kéo để sắp xếp thứ tự bài thi thử">
                          <GripVertical className="w-4 h-4 text-gray-400 shrink-0" />
                          {periodLabel && (
                            <span className="bg-red-100 text-[#b22222] font-bold text-xs px-2.5 py-1 rounded truncate">
                              {periodLabel}
                            </span>
                          )}
                        </div>
                        <div className="flex items-center space-x-1 shrink-0">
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
                            onClick={async () => {
                              const confirmed = await showConfirm({
                                title: 'Xác nhận xóa thiết lập thi thử',
                                message: 'Bạn có chắc chắn muốn xóa thiết lập thi thử này?',
                                confirmLabel: 'Xóa',
                                tone: 'danger',
                              });
                              if (confirmed) {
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

                      <h3 className="text-base font-black text-gray-900">
                        {cfg.title || `Thi thử: ${(cfg.targetAudience || '').replace(/^[+\-]\s*/, '')}`}
                      </h3>
                      <div className="bg-white p-3 rounded-xl border border-gray-200 text-xs space-y-1 text-gray-700">
                        <p>• Đối tượng: <b>{(cfg.targetAudience || '').replace(/^[+\-]\s*/, '')}</b></p>
                        <p>• Cấu hình: <b>{groupCount} nhóm kiến thức chung</b> • <b>{(cfg.examIds || []).length} môn nghiệp vụ</b></p>
                        <p>• Thời gian: <b>{cfg.timeLimitMinutes || 45} phút</b> • Tổng số câu: <b>{totalQ} câu</b></p>
                        <p>• Điểm đạt: <b>{cfg.passingScore ?? 50}%</b></p>
                      </div>
                    </div>

                    <div className="pt-2 flex flex-wrap justify-between items-center gap-2">
                      <div className="flex items-center gap-1.5 flex-wrap">
                        <span
                          className={`inline-block px-2.5 py-1 rounded-full text-xs font-bold ${
                            currentStatus === 'active'
                              ? 'bg-emerald-100 text-[#006837]'
                              : currentStatus === 'closed'
                              ? 'bg-gray-200 text-gray-700'
                              : 'bg-amber-100 text-amber-800'
                          }`}
                        >
                          {currentStatus === 'active' ? 'Đang mở' : currentStatus === 'closed' ? 'Đã đóng' : 'Sắp diễn ra'}
                        </span>
                        {cfg.isHidden && (
                          <span className="inline-block px-2 py-0.5 rounded-full text-[11px] font-bold bg-gray-200 text-gray-600">
                            Đang ẩn
                          </span>
                        )}
                      </div>
                      <div className="flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => {
                            const nextStatus: 'active' | 'closed' = currentStatus === 'active' ? 'closed' : 'active';
                            onUpdateMockExamConfigs(
                              mockExamConfigs.map((c) =>
                                c.id === cfg.id
                                  ? { ...c, status: nextStatus, updatedAt: new Date().toISOString() }
                                  : c
                              )
                            );
                          }}
                          title={currentStatus === 'active' ? 'Đóng nhanh kỳ thi thử' : 'Mở nhanh kỳ thi thử'}
                          className={`text-[11px] font-bold px-2.5 py-1 rounded-lg border bg-white shadow-xs transition-colors ${
                            currentStatus === 'active'
                              ? 'text-red-700 border-red-200 hover:bg-red-50'
                              : 'text-[#006837] border-emerald-200 hover:bg-emerald-50'
                          }`}
                        >
                          {currentStatus === 'active' ? 'Đóng' : 'Mở'}
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            onUpdateMockExamConfigs(
                              mockExamConfigs.map((c) =>
                                c.id === cfg.id ? { ...c, isHidden: !c.isHidden } : c
                              )
                            );
                          }}
                          className="text-[11px] font-bold text-gray-600 hover:text-[#b22222] px-2.5 py-1 rounded-lg border border-gray-200 bg-white shadow-xs transition-colors"
                        >
                          {cfg.isHidden ? 'Hiện' : 'Ẩn'}
                        </button>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* TAB: SKINS / GIAO DIỆN */}
      {activeTab === 'skins' && (
        <SkinManagerTab
          skins={skins}
          activeSkinId={activeSkinId}
          onUpdateSkins={onUpdateSkins}
          onStartSkinDemo={onStartSkinDemo}
          skinSyncLocalOnly={skinSyncLocalOnly}
        />
      )}

      {/* Mock Exam Config Modal */}
      {showMockModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-xs p-4 animate-fadeIn">
          <div className="bg-white rounded-2xl shadow-2xl max-w-3xl w-full overflow-hidden border border-red-100 p-6 space-y-4 max-h-[92vh] overflow-y-auto">
            <h3 className="text-lg font-black text-gray-900">
              {editingMockConfig ? 'Chỉnh sửa thiết lập thi thử' : 'Thiết lập kỳ thi thử'}
            </h3>
            <form onSubmit={handleSaveMockConfig} className="space-y-4">
              <div>
                <label className="block text-xs font-bold text-gray-700 mb-1">Nội dung kỳ thi</label>
                <input
                  type="text"
                  required
                  value={mockTitle}
                  onChange={(e) => setMockTitle(e.target.value)}
                  className="w-full px-4 py-2 text-sm border border-gray-300 rounded-lg outline-none focus:ring-2 focus:ring-[#b22222]"
                  placeholder="Ví dụ: Lao động chuyên môn nghiệp vụ"
                />
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-bold text-gray-700 mb-1">Kỳ thi</label>
                  <input
                    type="text"
                    value={mockPeriodTitle}
                    onChange={(e) => setMockPeriodTitle(e.target.value)}
                    placeholder="Nhập tên kỳ thi..."
                    className="w-full bg-white border border-gray-300 text-gray-800 text-sm rounded-lg px-3 py-2 outline-none focus:ring-2 focus:ring-[#b22222]"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-gray-700 mb-1">Đối tượng thi</label>
                  <select
                    value={mockAudience}
                    onChange={(e) => setMockAudience(e.target.value)}
                    className="w-full bg-white border border-gray-300 text-gray-800 text-sm rounded-lg px-3 py-2 outline-none focus:ring-2 focus:ring-[#b22222]"
                  >
                    {mockAudienceChoices.map((aud, idx) => (
                      <option key={idx} value={aud}>
                        {aud.replace(/^[+\-]\s*/, '')}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div className={`grid grid-cols-1 ${examPeriods.length > 0 ? 'md:grid-cols-2' : ''} gap-4`}>
                {examPeriods.length > 0 && (
                  <div>
                    <label className="block text-xs font-bold text-gray-700 mb-1">
                      Nguồn ngân hàng câu hỏi (Đợt ôn thi)
                    </label>
                    <select
                      value={mockSourcePeriodId}
                      onChange={(e) => setMockSourcePeriodId(e.target.value)}
                      className="w-full bg-white border border-gray-300 text-gray-800 text-sm rounded-lg px-3 py-2 outline-none focus:ring-2 focus:ring-[#b22222]"
                    >
                      <option value="">Tự động lấy theo đợt ôn thi mới nhất có câu hỏi</option>
                      {examPeriods.map((p) => (
                        <option key={p.id} value={p.id}>
                          {p.title} ({p.year})
                        </option>
                      ))}
                    </select>
                  </div>
                )}

                <div>
                  <label className="block text-xs font-bold text-gray-700 mb-1">Trạng thái</label>
                  <select
                    value={mockStatus}
                    onChange={(e) => setMockStatus(e.target.value as 'active' | 'upcoming' | 'closed')}
                    className="w-full bg-white border border-gray-300 text-gray-800 text-sm rounded-lg px-3 py-2 outline-none focus:ring-2 focus:ring-[#b22222]"
                  >
                    <option value="active">Đang mở</option>
                    <option value="upcoming">Sắp diễn ra</option>
                    <option value="closed">Đã đóng</option>
                  </select>
                </div>
              </div>

              {/* Multi-group configuration: each specialized group paired with its general knowledge group */}
              <div className="space-y-3">
                <div className="flex items-center justify-between flex-wrap gap-2">
                  <label className="block text-xs font-bold text-gray-700">
                    Cấu hình nhóm nghiệp vụ &amp; nhóm kiến thức chung tương ứng
                  </label>
                  <div className="flex items-center space-x-3">
                    <button
                      type="button"
                      onClick={() => setShowGeneralGroupModal(true)}
                      className="text-emerald-700 hover:underline text-xs font-bold"
                    >
                      Quản lý nhóm kiến thức chung
                    </button>
                    <button
                      type="button"
                      onClick={handleAddMockSubGroup}
                      className="bg-emerald-50 hover:bg-emerald-100 text-[#006837] border border-emerald-200 font-bold px-3 py-1.5 rounded-lg text-xs flex items-center space-x-1"
                    >
                      <Plus className="w-3.5 h-3.5" />
                      <span>Thêm nhóm nghiệp vụ &amp; kiến thức chung</span>
                    </button>
                  </div>
                </div>

                <div className="space-y-4">
                  {mockSubGroups.map((sg, sgIdx) => {
                    const activeGeneral = generalGroups.find((g) => g.id === sg.generalGroupId);
                    const displayTopics = activeGeneral?.topicsBreakdown || sg.generalTopicsBreakdown || {};
                    const displayGeneralCount = activeGeneral?.generalQuestions ?? sg.generalQuestions;
                    const specializedList = getOrderedSpecializedExams(sg);

                    return (
                      <div key={sg.id} className="bg-gray-50 p-4 rounded-xl border border-gray-200 space-y-3">
                        <div className="flex items-center justify-between gap-2 pb-2 border-b border-gray-200">
                          <span className="text-xs font-black text-[#b22222] uppercase">
                            Nhóm cấu hình {sgIdx + 1} ({sg.examIds.length} môn nghiệp vụ)
                          </span>
                          {mockSubGroups.length > 1 && (
                            <button
                              type="button"
                              onClick={() => handleRemoveMockSubGroup(sg.id)}
                              className="text-xs font-bold text-red-600 hover:text-red-700 flex items-center space-x-1"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                              <span>Xóa nhóm</span>
                            </button>
                          )}
                        </div>

                        <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                          <div className="md:col-span-2">
                            <label className="block text-xs font-bold text-gray-700 mb-1">Nhóm kiến thức chung</label>
                            <select
                              value={sg.generalGroupId}
                              onChange={(e) => handleChangeSubGroupGeneralGroup(sg.id, e.target.value)}
                              className="w-full bg-white border border-gray-300 text-gray-800 text-xs font-semibold rounded-lg px-3 py-2 outline-none focus:ring-2 focus:ring-[#b22222]"
                            >
                              {generalGroups.map((g) => (
                                <option key={g.id} value={g.id}>
                                  {g.name} ({g.generalQuestions} câu)
                                </option>
                              ))}
                            </select>
                          </div>

                          <div>
                            <label className="block text-xs font-bold text-gray-700 mb-1">Số câu chuyên môn</label>
                            <input
                              type="number"
                              min={1}
                              max={200}
                              value={sg.specializedQuestions}
                              onChange={(e) => {
                                const val = Math.max(1, Number(e.target.value) || 75);
                                setMockSubGroups((prev) =>
                                  prev.map((item) => (item.id === sg.id ? { ...item, specializedQuestions: val } : item))
                                );
                              }}
                              className="w-full bg-white border border-gray-300 text-gray-800 text-xs font-bold rounded-lg px-3 py-2 outline-none focus:ring-2 focus:ring-[#b22222]"
                            />
                          </div>
                        </div>

                        <div>
                          <div className="flex items-center justify-between gap-2 mb-1.5 flex-wrap">
                            <label className="block text-xs font-bold text-gray-700">
                              Chọn các môn nghiệp vụ áp dụng nhóm kiến thức chung này
                            </label>
                            <span className="text-[11px] text-gray-500 font-medium">
                              Kéo thả để sắp xếp{mockSubGroups.length > 1 ? ' hoặc chuyển nhóm' : ''}
                            </span>
                          </div>
                          <div
                            onDragOver={(e) => handleMockSubjectDragOver(e, sg.id)}
                            onDrop={(e) => handleMockSubjectDrop(e, sg.id)}
                            className={`space-y-1.5 max-h-56 overflow-y-auto pr-1 rounded-lg transition-colors ${
                              dragOverMockSubject?.subGroupId === sg.id && !dragOverMockSubject?.examId
                                ? 'bg-red-50/40 ring-1 ring-[#b22222]/40'
                                : ''
                            }`}
                          >
                            {specializedList.length === 0 ? (
                              <div className="text-center py-3 text-xs text-gray-500 bg-white rounded-lg border border-gray-200">
                                Chưa có môn nghiệp vụ nào. Vui lòng tạo môn thi trong mục Kiến thức nghiệp vụ.
                              </div>
                            ) : (
                              specializedList.map((ex) => {
                                const isChecked = sg.examIds.includes(ex.id);
                                const otherIdx = mockSubGroups.findIndex(
                                  (other) => other.id !== sg.id && other.examIds.includes(ex.id)
                                );
                                const isDragging =
                                  draggedMockSubject?.subGroupId === sg.id &&
                                  draggedMockSubject?.examId === ex.id;
                                const isDragOver =
                                  dragOverMockSubject?.subGroupId === sg.id &&
                                  dragOverMockSubject?.examId === ex.id &&
                                  !isDragging;
                                return (
                                  <div
                                    key={ex.id}
                                    draggable={true}
                                    onDragStart={(e) => handleMockSubjectDragStart(e, sg.id, ex.id)}
                                    onDragOver={(e) => handleMockSubjectDragOver(e, sg.id, ex.id)}
                                    onDrop={(e) => handleMockSubjectDrop(e, sg.id, ex.id)}
                                    onDragEnd={() => {
                                      setDraggedMockSubject(null);
                                      setDragOverMockSubject(null);
                                    }}
                                    className={`bg-white px-3 py-2 rounded-lg border flex items-center justify-between gap-2 cursor-move transition-all duration-150 ${
                                      isDragging
                                        ? 'opacity-40 scale-[0.98] border-dashed border-[#b22222]'
                                        : isDragOver
                                        ? 'border-2 border-[#b22222] bg-red-50/40 shadow-sm'
                                        : 'border-gray-200 hover:border-gray-300'
                                    }`}
                                  >
                                    <div className="flex items-center space-x-2 flex-1 min-w-0">
                                      <span
                                        className="text-gray-400 hover:text-gray-600 cursor-grab active:cursor-grabbing shrink-0"
                                        title="Kéo thả để di chuyển nghiệp vụ"
                                      >
                                        <GripVertical className="w-4 h-4" />
                                      </span>
                                      <label className="flex items-center space-x-2 text-xs font-bold text-gray-800 cursor-pointer flex-1 min-w-0">
                                        <input
                                          type="checkbox"
                                          checked={isChecked}
                                          onChange={(e) => handleToggleExamInSubGroup(sg.id, ex.id, e.target.checked)}
                                          className="rounded text-[#b22222] focus:ring-[#b22222] shrink-0"
                                        />
                                        <span className="truncate">{ex.title}</span>
                                      </label>
                                    </div>
                                    {otherIdx >= 0 && (
                                      <span className="text-[11px] font-semibold text-amber-700 bg-amber-50 px-2 py-0.5 rounded shrink-0">
                                        Đang ở Nhóm {otherIdx + 1}
                                      </span>
                                    )}
                                  </div>
                                );
                              })
                            )}
                          </div>
                        </div>

                        <div className="bg-white p-3 rounded-lg border border-gray-200 text-xs space-y-1 text-gray-700">
                          <p className="font-bold text-gray-900">
                            Cơ cấu đề nhóm {sgIdx + 1}: {sg.specializedQuestions} câu Chuyên môn + {displayGeneralCount} câu Kiến thức chung
                          </p>
                          <ul className="space-y-0.5 pl-4 list-disc text-gray-600">
                            {Object.entries(displayTopics).map(([topic, count], idx) => (
                              <li key={idx}>
                                {topic}: <b>{count} câu</b>
                              </li>
                            ))}
                          </ul>
                        </div>
                      </div>
                    );
                  })}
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
          <div className="flex flex-col sm:flex-row sm:justify-between sm:items-center gap-4 pb-4 border-b border-gray-100">
            <h2 className="text-lg font-black text-gray-900">
              Danh sách tài khoản ({filteredUsers.length}{userSearch.trim() ? `/${users.length}` : ''})
            </h2>
            <div className="relative w-full sm:w-64">
              <Search className="w-4 h-4 text-gray-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="text"
                value={userSearch}
                onChange={(e) => setUserSearch(e.target.value)}
                placeholder="Tìm tên, email, SĐT, IPCAS..."
                className="w-full pl-9 pr-8 py-2 text-xs bg-white border border-gray-300 rounded-xl outline-none focus:ring-2 focus:ring-[#b22222]"
              />
              {userSearch && (
                <button
                  type="button"
                  onClick={() => setUserSearch('')}
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600"
                  title="Xóa tìm kiếm"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              )}
            </div>
          </div>
          {userTabNotice && (
            <div
              role="status"
              aria-live="polite"
              className={`px-4 py-3 rounded-xl text-xs font-bold flex items-center justify-between gap-2 border ${
                userTabNotice.type === 'success'
                  ? 'bg-emerald-50 border-emerald-200 text-[#006837]'
                  : 'bg-red-50 border-red-200 text-[#b22222]'
              }`}
            >
              <div className="flex items-center gap-2 min-w-0">
                {userTabNotice.type === 'success' ? (
                  <CheckCircle className="w-4 h-4 shrink-0 text-[#006837]" />
                ) : (
                  <AlertCircle className="w-4 h-4 shrink-0 text-[#b22222]" />
                )}
                <span className="break-words">{userTabNotice.text}</span>
              </div>
              <button
                type="button"
                onClick={() => setUserTabNotice(null)}
                aria-label="Đóng thông báo"
                title="Đóng thông báo"
                className="p-0.5 rounded opacity-70 hover:opacity-100 transition-opacity shrink-0"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            </div>
          )}
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="bg-gray-50 text-gray-700 uppercase text-xs">
                <tr>
                  <th className="p-3.5 rounded-l-xl">Tên TK</th>
                  <th className="p-3.5">Email</th>
                  <th className="p-3.5">Số điện thoại</th>
                  <th className="p-3.5">Mã IPCAS</th>
                  <th className="p-3.5">Vai trò</th>
                  <th className="p-3.5">Trạng thái</th>
                  <th className="p-3.5 rounded-r-xl">Thao tác</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100 font-medium">
                {filteredUsers.length === 0 ? (
                  <tr>
                    <td colSpan={7} className="text-center py-8 text-gray-500 text-xs">
                      Không tồn tại.
                    </td>
                  </tr>
                ) : (
                  paginatedUsers.map((u) => {
                    const isRoot = (u.email || '').toLowerCase() === 'admin@agribank.com.vn';
                    const isPendingActivation = !isRoot && u.isActivated === false;
                    return (
                    <tr key={u.id} className="hover:bg-gray-50">
                      <td className="p-3.5 font-bold text-gray-900">{u.fullName}</td>
                      <td className="p-3.5 text-[#006837] font-mono text-xs">{u.email}</td>
                      <td className="p-3.5 text-gray-600">{u.phone || '(Trống)'}</td>
                      <td className="p-3.5 text-gray-600">{u.branch || '(Trống)'}</td>
                      <td className="p-3.5">
                        <span className={`text-xs font-bold whitespace-nowrap ${
                          u.role === 'admin' ? 'text-[#b22222]' : 'text-[#006837]'
                        }`}>
                          {u.role === 'admin' ? 'Admin' : 'User'}
                        </span>
                      </td>
                      <td className="p-3.5">
                        {isPendingActivation ? (
                          <span className="text-xs font-bold text-amber-700 whitespace-nowrap">
                            Chưa kích hoạt
                          </span>
                        ) : (
                          <span className="text-xs font-bold text-[#006837] whitespace-nowrap">
                            Đã kích hoạt
                          </span>
                        )}
                      </td>
                      <td className="p-3.5">
                        {!isRoot ? (
                          <div className="flex flex-wrap items-center gap-2">
                            {isPendingActivation && onToggleUserActivation && (
                              <button
                                type="button"
                                onClick={() => onToggleUserActivation(u, true)}
                                className="inline-flex items-center gap-1 text-xs bg-emerald-50 hover:bg-emerald-100 text-[#006837] font-bold px-2.5 py-1.5 rounded-lg border border-emerald-200 transition-colors whitespace-nowrap"
                                title="Kích hoạt tài khoản"
                              >
                                <Check className="w-3.5 h-3.5" />
                                <span>Kích hoạt</span>
                              </button>
                            )}
                            {onAdminResetUserPassword && (
                              <button
                                type="button"
                                onClick={() => openAdminResetPasswordModal(u)}
                                className="inline-flex items-center gap-1 text-xs bg-amber-50 hover:bg-amber-100 text-amber-800 font-bold px-2.5 py-1.5 rounded-lg border border-amber-200 transition-colors whitespace-nowrap"
                                title="Đặt lại mật khẩu thủ công"
                              >
                                <KeyRound className="w-3.5 h-3.5" />
                                <span>Đặt lại MK</span>
                              </button>
                            )}
                            <button
                              type="button"
                              onClick={() => onDeleteUser(u.id)}
                              className="inline-flex items-center gap-1.5 text-xs bg-red-50 hover:bg-red-100 text-[#b22222] font-bold px-3 py-1.5 rounded-lg border border-red-200 transition-colors"
                              title="Xóa tài khoản"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                              <span>Xóa</span>
                            </button>
                          </div>
                        ) : (
                          <span className="text-xs text-gray-500 italic">Admin</span> 
                        )}
                      </td>
                    </tr>
                  );
                  })
                )}
              </tbody>
            </table>
          </div>
          <Pagination
            currentPage={safeUsersPage}
            totalItems={filteredUsers.length}
            pageSize={ADMIN_PAGE_SIZE}
            onPageChange={setUsersPage}
          />
        </div>
      )}

      {/* TAB 5: ATTEMPTS */}
      {activeTab === 'attempts' && (
        <div className="bg-white rounded-2xl shadow-sm border border-red-100 p-6 md:p-8 space-y-6">
          <div className="flex flex-col md:flex-row md:justify-between md:items-center gap-4 pb-4 border-b border-gray-100">
            <h2 className="text-lg font-black text-gray-900">
              Danh sách kết quả thi ({filteredAttempts.length}{hasActiveAttemptFilters ? `/${attempts.length}` : ''})
            </h2>
            <div className="flex flex-wrap items-center gap-2">
              {hasActiveAttemptFilters && (
                <button
                  type="button"
                  onClick={resetAttemptFilters}
                  className="bg-red-50 hover:bg-red-100 text-[#b22222] border border-red-200 font-bold px-3 py-2 rounded-xl text-xs flex items-center space-x-1 shrink-0"
                >
                  <X className="w-3.5 h-3.5" />
                  <span>Xóa bộ lọc</span>
                </button>
              )}
              <div className="relative w-full sm:w-64">
                <Search className="w-4 h-4 text-gray-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  type="text"
                  value={attemptSearch}
                  onChange={(e) => setAttemptSearch(e.target.value)}
                  placeholder="Tìm tên, email, đề thi..."
                  className="w-full pl-9 pr-8 py-2 text-xs bg-white border border-gray-300 rounded-xl outline-none focus:ring-2 focus:ring-[#b22222]"
                />
                {attemptSearch && (
                  <button
                    type="button"
                    onClick={() => setAttemptSearch('')}
                    className="absolute right-2.5 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600"
                    title="Xóa tìm kiếm"
                  >
                    <X className="w-3.5 h-3.5" />
                  </button>
                )}
              </div>
            </div>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="bg-gray-50 text-gray-700 uppercase text-xs">
                <tr>
                  <th className="p-3.5 rounded-l-xl align-top min-w-[170px]">
                    <div className="space-y-1.5">
                      <button
                        type="button"
                        onClick={() => toggleAttemptSort('name')}
                        className="flex items-center space-x-1 font-bold uppercase hover:text-[#b22222] transition-colors"
                      >
                        <span>Tên tài khoản</span>
                        <ArrowUpDown className={`w-3.5 h-3.5 ${attemptSort.field === 'name' ? 'text-[#b22222]' : 'text-gray-400'}`} />
                      </button>
                      <select
                        value={attemptColNameFilter}
                        onChange={(e) => setAttemptColNameFilter(e.target.value)}
                        className="w-full normal-case font-medium text-[11px] bg-white border border-gray-200 rounded-lg px-2 py-1 text-gray-700 outline-none focus:ring-1 focus:ring-[#b22222]"
                      >
                        <option value="">Tất cả</option>
                        {uniqueAttemptNames.map((name) => (
                          <option key={name} value={name}>
                            {name}
                          </option>
                        ))}
                      </select>
                    </div>
                  </th>
                  <th className="p-3.5 align-top min-w-[200px]">
                    <div className="space-y-1.5">
                      <button
                        type="button"
                        onClick={() => toggleAttemptSort('exam')}
                        className="flex items-center space-x-1 font-bold uppercase hover:text-[#b22222] transition-colors"
                      >
                        <span>Đề thi</span>
                        <ArrowUpDown className={`w-3.5 h-3.5 ${attemptSort.field === 'exam' ? 'text-[#b22222]' : 'text-gray-400'}`} />
                      </button>
                      <select
                        value={attemptColExamFilter}
                        onChange={(e) => setAttemptColExamFilter(e.target.value)}
                        className="w-full normal-case font-medium text-[11px] bg-white border border-gray-200 rounded-lg px-2 py-1 text-gray-700 outline-none focus:ring-1 focus:ring-[#b22222]"
                      >
                        <option value="">Tất cả</option>
                        {uniqueAttemptExams.map((title) => (
                          <option key={title} value={title}>
                            {title}
                          </option>
                        ))}
                      </select>
                    </div>
                  </th>
                  <th className="p-3.5 align-top min-w-[125px]">
                    <div className="space-y-1.5">
                      <button
                        type="button"
                        onClick={() => toggleAttemptSort('score')}
                        className="flex items-center space-x-1 font-bold uppercase hover:text-[#b22222] transition-colors"
                      >
                        <span>Điểm số</span>
                        <ArrowUpDown className={`w-3.5 h-3.5 ${attemptSort.field === 'score' ? 'text-[#b22222]' : 'text-gray-400'}`} />
                      </button>
                      <select
                        value={attemptColScoreFilter}
                        onChange={(e) => setAttemptColScoreFilter(e.target.value as 'all' | 'ge80' | '50to79' | 'lt50')}
                        className="w-full normal-case font-medium text-[11px] bg-white border border-gray-200 rounded-lg px-2 py-1 text-gray-700 outline-none focus:ring-1 focus:ring-[#b22222]"
                      >
                        <option value="all">Tất cả</option>
                        <option value="ge80">Từ 80 trở lên</option>
                        <option value="50to79">Từ 50 - 79</option>
                        <option value="lt50">Dưới 50</option>
                      </select>
                    </div>
                  </th>
                  <th className="p-3.5 align-top min-w-[125px]">
                    <div className="space-y-1.5">
                      <button
                        type="button"
                        onClick={() => toggleAttemptSort('result')}
                        className="flex items-center space-x-1 font-bold uppercase hover:text-[#b22222] transition-colors"
                      >
                        <span>Kết quả</span>
                        <ArrowUpDown className={`w-3.5 h-3.5 ${attemptSort.field === 'result' ? 'text-[#b22222]' : 'text-gray-400'}`} />
                      </button>
                      <select
                        value={attemptColResultFilter}
                        onChange={(e) => setAttemptColResultFilter(e.target.value as 'all' | 'passed' | 'failed')}
                        className="w-full normal-case font-medium text-[11px] bg-white border border-gray-200 rounded-lg px-2 py-1 text-gray-700 outline-none focus:ring-1 focus:ring-[#b22222]"
                      >
                        <option value="all">Tất cả</option>
                        <option value="passed">Đạt</option>
                        <option value="failed">Chưa đạt</option>
                      </select>
                    </div>
                  </th>
                  <th className="p-3.5 align-top whitespace-nowrap">Giờ bắt đầu</th>
                  <th className="p-3.5 align-top whitespace-nowrap">Giờ kết thúc</th>
                  <th className="p-3.5 align-top whitespace-nowrap">Thời gian thi</th>
                  <th className="p-3.5 rounded-r-xl text-right align-top whitespace-nowrap">Thao tác</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100 font-medium text-xs">
                {filteredAttempts.length === 0 ? (
                  <tr>
                    <td colSpan={8} className="text-center py-8 text-gray-500">
                      {attempts.length === 0 ? 'Chưa có lượt thi nào trên hệ thống.' : 'Không tìm thấy kết quả thi phù hợp.'}
                    </td>
                  </tr>
                ) : (
                  paginatedAttempts.map(({ att, periodTitle }) => (
                    <tr key={att.id} className="hover:bg-gray-50">
                      <td className="p-3.5">
                        <div className="font-bold text-gray-900">{att.userName}</div>
                        <div className="text-gray-500 font-mono">{att.userEmail}</div>
                      </td>
                      <td className="p-3.5 font-medium text-gray-800">
                        {periodTitle && (
                          <div className="font-bold text-[#b22222] uppercase tracking-wider mb-0.5">
                            {periodTitle}
                          </div>
                        )}
                        {att.examTitle}
                      </td>
                      <td className={`p-3.5 font-bold ${att.passed ? 'text-[#006837]' : 'text-[#b22222]'}`}>
                        {att.score}
                      </td>
                      <td className="p-3.5">
                        <span className={`font-bold ${att.passed ? 'text-[#006837]' : 'text-[#b22222]'}`}>
                          {att.passed ? 'ĐẠT' : 'CHƯA ĐẠT'}
                        </span>
                      </td>
                      <td className="p-3.5 text-gray-600">{att.startedAt ? new Date(att.startedAt).toLocaleString('vi-VN') : '---'}</td>
                      <td className="p-3.5 text-gray-600">{new Date(att.submittedAt).toLocaleString('vi-VN')}</td>
                      <td className="p-3.5 text-gray-600">{Math.floor(att.timeSpentSeconds / 60)} phút {att.timeSpentSeconds % 60} giây</td>
                      <td className="p-3.5 text-right">
                        {onDeleteAttempt && (
                          <button
                            onClick={() => onDeleteAttempt(att.id)}
                            className="text-gray-400 hover:text-red-600 p-1.5 rounded-lg hover:bg-red-50 transition-colors"
                            title="Xóa lượt thi"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        )}
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
          <Pagination
            currentPage={safeAttemptsPage}
            totalItems={filteredAttempts.length}
            pageSize={ADMIN_PAGE_SIZE}
            onPageChange={setAttemptsPage}
          />
        </div>
      )}

      {/* TAB 6: FEEDBACKS */}
      {activeTab === 'feedbacks' && (
        <div className="bg-white rounded-2xl shadow-sm border border-red-100 p-6 md:p-8 space-y-6">
          {/* Donate QR Code Management */}
          <div className="pb-6 border-b border-gray-100 space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
              <div>
                <h2 className="text-lg font-black text-gray-900">Ảnh QR Donate</h2>
              </div>
              <div className="flex flex-wrap items-center gap-2 shrink-0">
                <button
                  type="button"
                  disabled={isUpdatingDonateQr}
                  onClick={() => donateQrInputRef.current?.click()}
                  className="bg-[#006837] hover:bg-[#00522b] disabled:opacity-50 text-white font-bold px-4 py-2 rounded-xl text-xs shadow-sm flex items-center gap-1.5 transition-colors"
                >
                  <Upload className="w-4 h-4" />
                  <span>{donateQrUrl ? 'Đổi ảnh QR' : 'Tải ảnh QR'}</span>
                </button>
                {donateQrUrl && (
                  <button
                    type="button"
                    disabled={isUpdatingDonateQr}
                    onClick={async () => {
                      const ok = await showConfirm({
                        title: 'Xác nhận xóa ảnh QR',
                        message: 'Bạn có chắc chắn muốn xóa ảnh QR Donate hiện tại?',
                        confirmLabel: 'Xóa',
                        tone: 'danger',
                      });
                      if (!ok) return;
                      setIsUpdatingDonateQr(true);
                      try {
                        const synced = await onUpdateDonateQr?.('');
                        setDonateQrMessage({
                          type: synced === false ? 'warning' : 'success',
                          text:
                            synced === false
                              ? 'Đã xóa ảnh QR trên trình duyệt này (chưa đồng bộ lên Firestore).'
                              : 'Đã xóa ảnh QR Donate.',
                        });
                      } finally {
                        setIsUpdatingDonateQr(false);
                      }
                    }}
                    className="bg-red-50 hover:bg-red-100 disabled:opacity-50 text-[#b22222] border border-red-200 font-bold px-4 py-2 rounded-xl text-xs flex items-center gap-1.5 transition-colors"
                  >
                    <Trash2 className="w-4 h-4" />
                    <span>Xóa ảnh QR</span>
                  </button>
                )}
                <input
                  ref={donateQrInputRef}
                  type="file"
                  accept="image/png,image/jpeg,image/webp,image/gif"
                  className="hidden"
                  onChange={async (e) => {
                    const file = e.target.files?.[0];
                    e.target.value = '';
                    if (!file) return;

                    const allowedTypes = ['image/png', 'image/jpeg', 'image/webp', 'image/gif'];
                    if (!allowedTypes.includes(file.type)) {
                      setDonateQrMessage({
                        type: 'error',
                        text: 'Vui lòng chọn file ảnh định dạng PNG, JPG, WebP hoặc GIF.',
                      });
                      return;
                    }
                    if (file.size > 10 * 1024 * 1024) {
                      setDonateQrMessage({
                        type: 'error',
                        text: 'Dung lượng ảnh quá lớn (tối đa 10MB).',
                      });
                      return;
                    }

                    setIsUpdatingDonateQr(true);
                    try {
                      const rawDataUrl = await new Promise<string>((resolve, reject) => {
                        const reader = new FileReader();
                        reader.onload = () => resolve(String(reader.result || ''));
                        reader.onerror = () => reject(new Error('read_failed'));
                        reader.readAsDataURL(file);
                      });

                      let finalDataUrl = rawDataUrl;
                      if (finalDataUrl.length > 750000) {
                        finalDataUrl = await new Promise<string>((resolve, reject) => {
                          const img = new Image();
                          img.onload = () => {
                            const maxDim = 900;
                            const scale = Math.min(1, maxDim / Math.max(img.width, img.height));
                            const canvas = document.createElement('canvas');
                            canvas.width = Math.max(1, Math.round(img.width * scale));
                            canvas.height = Math.max(1, Math.round(img.height * scale));
                            const ctx = canvas.getContext('2d');
                            if (!ctx) {
                              reject(new Error('canvas_failed'));
                              return;
                            }
                            ctx.fillStyle = '#ffffff';
                            ctx.fillRect(0, 0, canvas.width, canvas.height);
                            ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
                            const pngUrl = canvas.toDataURL('image/png');
                            resolve(
                              pngUrl.length <= 850000
                                ? pngUrl
                                : canvas.toDataURL('image/jpeg', 0.85)
                            );
                          };
                          img.onerror = () => reject(new Error('img_load_failed'));
                          img.src = rawDataUrl;
                        });
                      }

                      if (finalDataUrl.length > 890000) {
                        setDonateQrMessage({
                          type: 'error',
                          text: 'Ảnh sau khi nén vẫn vượt giới hạn lưu trữ. Vui lòng chọn ảnh nhẹ hơn.',
                        });
                        return;
                      }

                      const synced = await onUpdateDonateQr?.(finalDataUrl);
                      setDonateQrMessage({
                        type: synced === false ? 'warning' : 'success',
                        text:
                          synced === false
                            ? 'Đã lưu ảnh QR trên trình duyệt này (chưa đồng bộ lên Firestore).'
                            : 'Đã tải lên và lưu ảnh QR Donate thành công.',
                      });
                    } catch {
                      setDonateQrMessage({
                        type: 'error',
                        text: 'Không thể đọc file ảnh QR. Vui lòng thử lại.',
                      });
                    } finally {
                      setIsUpdatingDonateQr(false);
                    }
                  }}
                />
              </div>
            </div>

            {donateQrMessage && (
              <div
                className={`flex items-start gap-2 p-3 rounded-xl border text-xs font-medium ${
                  donateQrMessage.type === 'success'
                    ? 'bg-emerald-50 border-emerald-200 text-[#006837]'
                    : donateQrMessage.type === 'warning'
                    ? 'bg-amber-50 border-amber-200 text-amber-800'
                    : 'bg-red-50 border-red-200 text-[#b22222]'
                }`}
              >
                {donateQrMessage.type === 'success' ? (
                  <CheckCircle className="w-4 h-4 shrink-0 mt-0.5" />
                ) : (
                  <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                )}
                <span>{donateQrMessage.text}</span>
              </div>
            )}

            {donateSyncLocalOnly && (
              <div className="flex items-start gap-2 p-3 rounded-xl border bg-amber-50 border-amber-200 text-amber-800 text-xs">
                <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                <span>
                  Ảnh QR đang được lưu cục bộ trên trình duyệt này. Để đồng bộ cho mọi người dùng, vui lòng cập nhật file <b>firestore.rules</b> mới lên Firebase Console (cho phép <code>system_meta/donate</code>).
                </span>
              </div>
            )}

            <div className="rounded-xl border border-dashed border-gray-300 bg-gray-50 p-4 flex items-center justify-center min-h-[140px]">
              {donateQrUrl ? (
                <img
                  src={donateQrUrl}
                  alt="Ảnh QR Donate hiện tại"
                  className="max-h-56 w-auto max-w-full rounded-lg object-contain bg-white p-2 border border-gray-200 shadow-xs"
                />
              ) : (
                <div className="text-center space-y-1.5 py-2">
                  <QrCode className="w-9 h-9 text-gray-300 mx-auto" />
                  <p className="text-xs font-semibold text-gray-500">Chưa có ảnh QR Donate nào được tải lên.</p>
                </div>
              )}
            </div>
          </div>

          <h2 className="text-lg font-black text-gray-900">Danh sách tin nhắn ({feedbacks.length})</h2>
          <div className="space-y-4">
            {feedbacks.length === 0 ? (
              <div className="text-center py-12 bg-gray-50 rounded-xl border border-dashed border-gray-300">
                <MessageSquare className="w-10 h-10 text-gray-300 mx-auto mb-2" />
                <p className="text-sm font-semibold text-gray-600">Chưa có tin nhắn.</p>
              </div>
            ) : (
              paginatedFeedbacks.map((fb) => {
                const isUnread = fb.status !== 'resolved';
                return (
                  <div
                    key={fb.id}
                    className={`rounded-xl p-5 space-y-2 border transition-colors ${
                      isUnread
                        ? 'bg-red-50/40 border-red-200 shadow-xs'
                        : 'bg-gray-50 border-gray-200'
                    }`}
                  >
                    <div className="flex flex-wrap justify-between items-center gap-2">
                      <div className="flex flex-wrap items-center gap-2 min-w-0">
                        <span className={`px-2 py-0.5 rounded text-xs font-bold ${
                          fb.type === 'bug' ? 'bg-red-100 text-[#b22222]' : 'bg-emerald-100 text-[#006837]'
                        }`}>
                          {fb.type === 'bug' ? 'Báo lỗi' : 'Góp ý'}
                        </span>
                        {isUnread && (
                          <span className="px-2 py-0.5 rounded-full text-[11px] font-bold bg-red-600 text-white">
                            Mới
                          </span>
                        )}
                        <span className="text-xs font-bold text-gray-800">{fb.userName}</span>
                        <span className="text-xs text-gray-500 font-mono">({fb.userEmail})</span>
                      </div>
                      <div className="flex items-center space-x-2 shrink-0">
                        <span className="text-xs text-gray-500">{fb.createdAt}</span>
                        {isUnread ? (
                          <button
                            type="button"
                            onClick={() => void onMarkFeedbackRead?.(fb.id)}
                            className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-xs font-bold bg-[#006837] hover:bg-[#00522b] text-white shadow-xs transition-colors"
                            title="Đánh dấu đã xem tin nhắn này"
                          >
                            <Check className="w-3.5 h-3.5" />
                            <span>Đã xem</span>
                          </button>
                        ) : (
                          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-lg text-[11px] font-semibold text-[#006837] bg-emerald-50 border border-emerald-200">
                            <CheckCircle className="w-3 h-3" />
                            <span>Đã xem</span>
                          </span>
                        )}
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
                );
              })
            )}
          </div>
          <Pagination
            currentPage={safeFeedbacksPage}
            totalItems={feedbacks.length}
            pageSize={ADMIN_PAGE_SIZE}
            onPageChange={setFeedbacksPage}
          />
        </div>
      )}

      {/* Subject Modal (Create & Edit) */}
      {showNewExamModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-xs p-4 animate-fadeIn">
          <div className="bg-white rounded-2xl shadow-2xl max-w-lg w-full overflow-hidden border border-red-100 p-6 space-y-4 max-h-[92vh] overflow-y-auto">
            <h3 className="text-lg font-black text-gray-900">
              {editingExam ? 'Chỉnh sửa nghiệp vụ' : 'Thêm nghiệp vụ'}
            </h3>
            <form onSubmit={handleSaveExam} className="space-y-4">
              <div className="space-y-2">
                <label className="block text-xs font-bold text-gray-700">Phạm vi đợt ôn thi áp dụng</label>
                <label className="flex items-center space-x-2.5 text-xs font-bold text-gray-800 cursor-pointer bg-gray-50 p-2.5 rounded-lg border border-gray-200">
                  <input
                    type="checkbox"
                    checked={newApplyToAllPeriods}
                    onChange={(e) => {
                      const checked = e.target.checked;
                      setNewApplyToAllPeriods(checked);
                      if (checked) {
                        setNewSelectedPeriodIds(examPeriods.map((p) => p.id));
                      } else if (newSelectedPeriodIds.length === 0 && examPeriods.length > 0) {
                        setNewSelectedPeriodIds([selectedPeriodId || examPeriods[0].id]);
                      }
                    }}
                    className="rounded text-[#b22222] focus:ring-[#b22222] w-4 h-4"
                  />
                  <span>Áp dụng cho tất cả các đợt ôn thi (kể cả các năm sau)</span>
                </label>

                {!newApplyToAllPeriods && examPeriods.length > 0 && (
                  <div className="bg-gray-50 border border-gray-200 rounded-lg p-3 space-y-1.5 max-h-36 overflow-y-auto">
                    {examPeriods.map((p) => {
                      const isChecked = newSelectedPeriodIds.includes(p.id);
                      return (
                        <label key={p.id} className="flex items-center space-x-2.5 text-xs font-semibold text-gray-700 cursor-pointer">
                          <input
                            type="checkbox"
                            checked={isChecked}
                            onChange={(e) => {
                              if (e.target.checked) {
                                setNewSelectedPeriodIds((prev) => Array.from(new Set([...prev, p.id])));
                              } else {
                                setNewSelectedPeriodIds((prev) => prev.filter((id) => id !== p.id));
                              }
                            }}
                            className="rounded text-[#b22222] focus:ring-[#b22222] w-4 h-4"
                          />
                          <span>{p.title} ({p.year})</span>
                        </label>
                      );
                    })}
                  </div>
                )}
              </div>

              <div>
                <label className="block text-xs font-bold text-gray-700 mb-1">Tên nghiệp vụ</label>
                <input
                  type="text"
                  required
                  value={newTitle}
                  onChange={(e) => setNewTitle(e.target.value)}
                  className="w-full px-4 py-2 text-sm border border-gray-300 rounded-lg outline-none focus:ring-2 focus:ring-[#b22222]"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-gray-700 mb-1">Mã nghiệp vụ</label>
                <input
                  type="text"
                  required
                  value={newCode}
                  onChange={(e) => setNewCode(e.target.value)}
                  className="w-full px-4 py-2 text-sm border border-gray-300 rounded-lg outline-none focus:ring-2 focus:ring-[#b22222]"
                />
              </div>

              <div>
                <label className="flex items-center space-x-2.5 text-xs font-bold text-gray-700 cursor-pointer mb-2">
                  <input
                    type="checkbox"
                    checked={newIsGeneral}
                    onChange={(e) => setNewIsGeneral(e.target.checked)}
                    className="rounded text-[#b22222] focus:ring-[#b22222] w-4 h-4"
                  />
                  <span>Thuộc nhóm Kiến thức chung trong thiết lập thi thử</span>
                </label>
                <label className="flex items-center space-x-2.5 text-xs font-bold text-gray-700 cursor-pointer mb-2">
                  <input
                    type="checkbox"
                    checked={newIsHiddenInMock}
                    onChange={(e) => setNewIsHiddenInMock(e.target.checked)}
                    className="rounded text-[#b22222] focus:ring-[#b22222] w-4 h-4"
                  />
                  <span>Ẩn nghiệp vụ trong danh sách thi thử</span>
                </label>
                <label className="flex items-center space-x-2.5 text-xs font-bold text-gray-700 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={newIsHidden}
                    onChange={(e) => setNewIsHidden(e.target.checked)}
                    className="rounded text-[#b22222] focus:ring-[#b22222] w-4 h-4"
                  />
                  <span>Ẩn nghiệp vụ (Không hiển thị với người dùng)</span>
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
                  {editingExam ? 'Lưu thay đổi' : 'Thêm nghiệp vụ'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Target Audience Setup Modal (Mock Exam Tab) */}
      {showAudienceManager && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-xs p-4 animate-fadeIn">
          <div className="bg-white rounded-2xl shadow-2xl max-w-lg w-full overflow-hidden border border-red-100 p-6 space-y-4 max-h-[90vh] overflow-y-auto">
            <div className="flex justify-between items-center pb-3 border-b border-gray-100">
              <h3 className="text-lg font-black text-gray-900">
                Thiết lập đối tượng
              </h3>
              <button
                type="button"
                onClick={() => {
                  setShowAudienceManager(false);
                  setEditingAudienceItem(null);
                }}
                className="text-gray-400 hover:text-gray-600 font-bold text-lg"
              >
                ✕
              </button>
            </div>

            <div className="space-y-3">
              <div className="text-xs font-bold text-gray-700">Quản lý danh sách đối tượng thi</div>
              <div className="flex flex-col sm:flex-row gap-2">
                <input
                  type="text"
                  placeholder="Nhập tên đối tượng..."
                  value={newAudienceText}
                  onChange={(e) => setNewAudienceText(e.target.value)}
                  className="flex-1 px-3 py-2 text-xs bg-white border border-gray-300 rounded-lg outline-none focus:ring-2 focus:ring-[#006837]"
                />
                <select
                  value={newAudienceType}
                  onChange={(e) => setNewAudienceType(e.target.value as 'group' | 'single')}
                  className="bg-white border border-gray-300 text-gray-700 text-xs rounded-lg px-2.5 py-2 outline-none"
                >
                  <option value="group">Nhóm chuyên môn</option>
                  <option value="single">Độc lập</option>
                </select>
                <button
                  type="button"
                  onClick={handleAddAudience}
                  className="bg-[#006837] hover:bg-[#00522b] text-white font-bold px-4 py-2 rounded-lg text-xs shrink-0"
                >
                  Thêm
                </button>
              </div>

              <div className="max-h-72 overflow-y-auto space-y-1.5 pr-1">
                {audienceOptions.map((item) => (
                  <div
                    key={item}
                    draggable={editingAudienceItem !== item}
                    onDragStart={(e) => handleAudienceDragStart(e, item)}
                    onDragOver={(e) => handleAudienceDragOver(e, item)}
                    onDrop={(e) => handleAudienceDrop(e, item)}
                    onDragEnd={() => { setDraggedAudienceItem(null); setDragOverAudienceItem(null); }}
                    className={`flex items-center justify-between bg-gray-50 border border-gray-200 rounded-lg px-3 py-2 text-xs text-gray-700 transition-all duration-300 ${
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
                          className="flex-1 px-2 py-1 text-xs bg-white border border-gray-300 rounded outline-none focus:ring-2 focus:ring-[#006837]"
                          autoFocus
                        />
                        <button
                          type="button"
                          onClick={() => handleSaveEditAudience(item)}
                          className="bg-[#006837] text-white px-2.5 py-1 rounded text-xs font-bold shrink-0"
                        >
                          Lưu
                        </button>
                        <button
                          type="button"
                          onClick={() => setEditingAudienceItem(null)}
                          className="bg-gray-200 text-gray-700 px-2.5 py-1 rounded text-xs shrink-0"
                        >
                          Hủy
                        </button>
                      </div>
                    ) : (
                      <>
                        <div className="flex items-center space-x-2 truncate pr-2 cursor-grab active:cursor-grabbing" title="Kéo để sắp xếp đối tượng">
                          <GripVertical className="w-3.5 h-3.5 text-gray-400 shrink-0" />
                          <span className="truncate font-medium">{item.replace(/^[+\-]\s*/, '')}</span>
                        </div>
                        <div className="flex items-center space-x-1.5 shrink-0">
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

            <div className="pt-2 flex justify-end">
              <button
                type="button"
                onClick={() => {
                  setShowAudienceManager(false);
                  setEditingAudienceItem(null);
                }}
                className="bg-[#b22222] hover:bg-[#991b1b] text-white font-bold px-5 py-2 rounded-xl text-xs shadow-sm"
              >
                Đóng
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Exam Period Modal (Create & Edit) */}
      {showNewPeriodModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-xs p-4 animate-fadeIn">
          <div className="bg-white rounded-2xl shadow-2xl max-w-lg w-full overflow-hidden border border-red-100 p-6 space-y-4 max-h-[92vh] overflow-y-auto">
            <h3 className="text-lg font-black text-gray-900">
              {editingPeriod ? 'Chỉnh sửa đợt ôn thi' : 'Tạo đợt ôn thi mới'}
            </h3>
            <form onSubmit={handleSavePeriod} className="space-y-4">
              <div>
                <label className="block text-xs font-bold text-gray-700 mb-1">Tên đợt ôn thi *</label>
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
                  {editingPeriod ? 'Lưu thay đổi' : 'Lưu đợt ôn thi'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* General Knowledge Groups Modal */}
      {showGeneralGroupModal && (() => {
        const generalSubjects = exams.filter((e) => Boolean(e.isGeneral));
        const groupChecks = generalGroups.map((grp) => {
          const entries = Object.entries(grp.topicsBreakdown || {});
          const results = entries.map(([topic, count]) =>
            checkGeneralTopicLink(topic, Number(count) || 0, exams, questions)
          );
          const allocatedTotal = entries.reduce((sum, [, count]) => sum + (Number(count) || 0), 0);
          const okCount = results.filter((r) => r.status === 'ok').length;
          return {
            grp,
            entries,
            results,
            allocatedTotal,
            okCount,
          };
        });

        return (
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-xs p-4 animate-fadeIn">
            <div className="bg-white rounded-2xl shadow-2xl max-w-2xl w-full overflow-hidden border border-emerald-100 p-6 space-y-5 max-h-[92vh] overflow-y-auto">
              <div className="flex justify-between items-center pb-4 border-b border-gray-100">
                <h3 className="text-lg font-black text-gray-900">
                  Quản lý Nhóm kiến thức chung
                </h3>
                <button
                  type="button"
                  onClick={() => {
                    setShowGeneralGroupModal(false);
                    setEditingTopicKey(null);
                    setEditingTopicValue('');
                  }}
                  className="text-gray-400 hover:text-gray-600 font-bold text-lg"
                >
                  ✕
                </button>
              </div>

              <div className="space-y-4">
                <div className="flex items-center justify-between gap-2 flex-wrap">
                  <button
                    type="button"
                    onClick={() => setShowTopicCheckReport((prev) => !prev)}
                    className="bg-white hover:bg-gray-50 text-gray-800 border border-gray-300 font-bold px-3 py-1.5 rounded-lg text-xs flex items-center space-x-1.5 shadow-xs shrink-0"
                  >
                    <CheckCircle className="w-3.5 h-3.5 text-[#006837]" />
                    <span>{showTopicCheckReport ? 'Ẩn kết quả kiểm tra' : 'Kiểm tra gán nghiệp vụ & số câu'}</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => {
                      const newGrp: GeneralKnowledgeGroup = {
                        id: `group_${Date.now()}`,
                        name: `Nhóm kiến thức chung ${generalGroups.length + 1}`,
                        generalQuestions: 25,
                        topicsBreakdown: {
                          'Mô hình tổ chức, điều lệ, văn hóa': 5,
                          'Sản phẩm dịch vụ': 5,
                          'Nội quy lao động': 5,
                          'Pháp luật liên quan đến hoạt động ngân hàng': 5,
                          'Chuyển đổi số': 5,
                        },
                      };
                      onUpdateGeneralGroups([...generalGroups, newGrp]);
                    }}
                    className="bg-emerald-600 hover:bg-emerald-700 text-white font-bold px-3 py-1.5 rounded-lg text-xs flex items-center space-x-1 shrink-0"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    <span>Thêm nhóm mới</span>
                  </button>
                </div>

                {showTopicCheckReport && (
                  <div className="bg-gray-50 border border-gray-200 rounded-xl p-4 space-y-3 text-xs">
                    <div className="flex items-center justify-between gap-2 flex-wrap">
                      <span className="font-black text-gray-900">
                        Kết quả đối chiếu với nghiệp vụ Kiến thức chung ({generalSubjects.length} môn KTC hiện có)
                      </span>
                    </div>
                    <div className="space-y-2">
                      {groupChecks.map(({ grp, results, allocatedTotal, okCount }) => {
                        const issues = results.filter((r) => r.status !== 'ok');
                        const totalMismatch = allocatedTotal !== grp.generalQuestions;
                        const allGood = issues.length === 0 && !totalMismatch && results.length > 0;
                        return (
                          <div
                            key={grp.id}
                            className={`p-3 rounded-lg border space-y-1.5 ${
                              allGood
                                ? 'bg-emerald-50/70 border-emerald-200 text-[#006837]'
                                : 'bg-amber-50/70 border-amber-200 text-amber-900'
                            }`}
                          >
                            <div className="flex items-center justify-between gap-2 flex-wrap font-bold">
                              <span>{grp.name || 'Nhóm kiến thức chung'}</span>
                              <span>
                                {okCount}/{results.length} chủ đề khớp • Phân bổ {allocatedTotal}/{grp.generalQuestions} câu
                              </span>
                            </div>
                            {totalMismatch && (
                              <div className="text-[11px] font-semibold text-[#b22222]">
                                • Tổng số câu các chủ đề ({allocatedTotal}) đang khác Tổng số câu thiết lập ({grp.generalQuestions}).
                              </div>
                            )}
                            {issues.map((issue) => (
                              <div key={issue.topic} className="text-[11px]">
                                {issue.status === 'insufficient' && issue.matchedGeneralExam && (
                                  <span>
                                    • <b>{issue.topic}</b>: đã gán với <b>{issue.matchedGeneralExam.title}</b> nhưng ngân hàng chỉ có{' '}
                                    <b className="text-[#b22222]">{issue.availableQuestions}</b>/{issue.requestedCount} câu.
                                  </span>
                                )}
                                {issue.status === 'not_general' && issue.matchedNonGeneralExam && (
                                  <span>
                                    • <b>{issue.topic}</b>: tìm thấy nghiệp vụ <b>{issue.matchedNonGeneralExam.title}</b> ({issue.availableQuestions} câu) nhưng chưa bật <b>Môn Kiến thức chung</b>.
                                  </span>
                                )}
                                {issue.status === 'missing' && (
                                  <span>
                                    • <b>{issue.topic}</b>: chưa tìm thấy nghiệp vụ Kiến thức chung cùng tên (<b>0</b>/{issue.requestedCount} câu).
                                  </span>
                                )}
                              </div>
                            ))}
                            {allGood && (
                              <div className="text-[11px] font-semibold">
                                • Tất cả chủ đề đều đã gán thành công với môn Kiến thức chung và đủ số câu hỏi thực tế.
                              </div>
                            )}
                          </div>
                        );
                      })}
                    </div>
                  </div>
                )}

                <div className="space-y-4">
                  {groupChecks.map(({ grp, results, allocatedTotal, okCount }) => (
                    <div key={grp.id} className="bg-gray-50 p-4 rounded-xl border border-gray-200 space-y-3">
                      <div className="flex justify-between items-center gap-2 flex-wrap">
                        <input
                          type="text"
                          value={grp.name}
                          onChange={(e) => {
                            const val = e.target.value;
                            onUpdateGeneralGroups(generalGroups.map(g => g.id === grp.id ? { ...g, name: val } : g));
                          }}
                          className="font-bold text-sm bg-white px-3 py-1.5 border border-gray-300 rounded-lg flex-1 min-w-[200px] outline-none focus:ring-2 focus:ring-emerald-600"
                        />
                        <div className="flex items-center space-x-2">
                          <span className="text-xs font-bold text-gray-700">Tổng số câu:</span>
                          <input
                            type="number"
                            value={grp.generalQuestions}
                            onChange={(e) => {
                              const val = Math.max(0, Number(e.target.value) || 0);
                              onUpdateGeneralGroups(generalGroups.map(g => g.id === grp.id ? { ...g, generalQuestions: val } : g));
                            }}
                            className="w-16 px-2 py-1 text-xs border border-gray-300 rounded text-center font-bold bg-white"
                          />
                          {generalGroups.length > 1 && (
                            <button
                              type="button"
                              onClick={async () => {
                                const confirmed = await showConfirm({
                                  title: 'Xác nhận xóa nhóm',
                                  message: `Bạn có chắc chắn muốn xóa nhóm "${grp.name}"?`,
                                  confirmLabel: 'Xóa',
                                  tone: 'danger',
                                });
                                if (confirmed) {
                                  onUpdateGeneralGroups(generalGroups.filter(g => g.id !== grp.id));
                                }
                              }}
                              className="text-gray-400 hover:text-red-600 p-1"
                              title="Xóa nhóm"
                            >
                              <Trash2 className="w-4 h-4" />
                            </button>
                          )}
                        </div>
                      </div>

                      <div className="space-y-2">
                        <div className="flex items-center justify-between gap-2 flex-wrap">
                          <p className="text-[11px] font-bold text-gray-600 uppercase">Phân bổ chủ đề &amp; số câu:</p>
                          <div className="flex items-center gap-2 text-[11px] font-bold">
                            <span className={allocatedTotal === grp.generalQuestions ? 'text-[#006837]' : 'text-amber-700'}>
                              Tổng phân bổ: {allocatedTotal}/{grp.generalQuestions} câu
                            </span>
                            <span className="text-gray-300">|</span>
                            <span className={okCount === results.length && results.length > 0 ? 'text-[#006837]' : 'text-[#b22222]'}>
                              Đã gán đủ câu: {okCount}/{results.length} chủ đề
                            </span>
                          </div>
                        </div>

                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                          {results.map((res, tIdx) => {
                            const statusBorder =
                              res.status === 'ok'
                                ? 'border-emerald-200'
                                : res.status === 'insufficient' || res.status === 'not_general'
                                ? 'border-amber-300'
                                : 'border-red-200';
                            const topicKey = `${grp.id}::${res.topic}`;
                            const isEditingTopic = editingTopicKey === topicKey;
                            return (
                              <div key={tIdx} className={`bg-white p-2.5 rounded-lg border ${statusBorder} space-y-1.5`}>
                                {isEditingTopic ? (
                                  <div className="space-y-1.5">
                                    <input
                                      type="text"
                                      list={`general-topics-list-${grp.id}`}
                                      value={editingTopicValue}
                                      onChange={(e) => setEditingTopicValue(e.target.value)}
                                      onKeyDown={(e) => {
                                        if (e.key === 'Enter') {
                                          e.preventDefault();
                                          handleRenameGeneralTopic(grp.id, res.topic, editingTopicValue);
                                        } else if (e.key === 'Escape') {
                                          setEditingTopicKey(null);
                                          setEditingTopicValue('');
                                        }
                                      }}
                                      placeholder="Nhập lại tên chủ đề khớp nghiệp vụ KTC..."
                                      className="w-full px-2 py-1.5 text-xs bg-white border border-emerald-400 rounded outline-none focus:ring-2 focus:ring-emerald-600 font-semibold text-gray-800"
                                      autoFocus
                                    />
                                    {generalSubjects.length > 0 && (
                                      <select
                                        value=""
                                        onChange={(e) => {
                                          if (e.target.value) {
                                            setEditingTopicValue(e.target.value);
                                          }
                                        }}
                                        className="w-full px-2 py-1 text-[11px] bg-gray-50 border border-gray-200 rounded text-gray-700 outline-none focus:ring-1 focus:ring-emerald-600"
                                      >
                                        <option value="">-- Hoặc chọn nhanh từ nghiệp vụ KTC đã tạo --</option>
                                        {generalSubjects.map((ex) => {
                                          const cleanSubjectTopic =
                                            ex.title.replace(/^kiến\s+thức\s+chung\s*[-–—:/]*\s*/i, '').trim() || ex.title;
                                          return (
                                            <option key={ex.id} value={cleanSubjectTopic}>
                                              {ex.title}
                                            </option>
                                          );
                                        })}
                                      </select>
                                    )}
                                    <div className="flex items-center justify-end gap-1.5">
                                      <button
                                        type="button"
                                        onClick={() => {
                                          setEditingTopicKey(null);
                                          setEditingTopicValue('');
                                        }}
                                        className="bg-gray-100 hover:bg-gray-200 text-gray-700 font-bold px-2.5 py-1 rounded text-[11px]"
                                      >
                                        Hủy
                                      </button>
                                      <button
                                        type="button"
                                        onClick={() => handleRenameGeneralTopic(grp.id, res.topic, editingTopicValue)}
                                        className="bg-[#006837] hover:bg-[#00522b] text-white font-bold px-2.5 py-1 rounded text-[11px]"
                                      >
                                        Lưu tên
                                      </button>
                                    </div>
                                  </div>
                                ) : (
                                  <div className="flex items-center justify-between gap-1.5">
                                    <span className="text-xs font-semibold text-gray-800 truncate flex-1" title={res.topic}>
                                      {res.topic}
                                    </span>
                                    <input
                                      type="number"
                                      min={0}
                                      value={res.requestedCount}
                                      onChange={(e) => {
                                        const newCount = Math.max(0, Number(e.target.value) || 0);
                                        const nextBreakdown = { ...grp.topicsBreakdown, [res.topic]: newCount };
                                        onUpdateGeneralGroups(generalGroups.map(g => g.id === grp.id ? { ...g, topicsBreakdown: nextBreakdown } : g));
                                      }}
                                      className="w-14 px-1.5 py-1 text-xs border border-gray-300 rounded text-center font-bold"
                                    />
                                    <button
                                      type="button"
                                      onClick={() => {
                                        setEditingTopicKey(topicKey);
                                        setEditingTopicValue(res.topic);
                                      }}
                                      className="text-gray-400 hover:text-[#006837] p-0.5 shrink-0"
                                      title="Sửa tên chủ đề"
                                    >
                                      <Pencil className="w-3.5 h-3.5" />
                                    </button>
                                    <button
                                      type="button"
                                      onClick={() => {
                                        const nextBreakdown = { ...grp.topicsBreakdown };
                                        delete nextBreakdown[res.topic];
                                        onUpdateGeneralGroups(generalGroups.map(g => g.id === grp.id ? { ...g, topicsBreakdown: nextBreakdown } : g));
                                      }}
                                      className="text-gray-400 hover:text-red-600 p-0.5 shrink-0"
                                      title="Xóa chủ đề"
                                    >
                                      <Trash2 className="w-3.5 h-3.5" />
                                    </button>
                                  </div>
                                )}
                                {res.status === 'ok' && res.matchedGeneralExam && (
                                  <div
                                    className="text-[11px] font-semibold text-[#006837] flex items-center gap-1"
                                    title={`Đã gán: ${res.matchedGeneralExam.title} (${res.availableQuestions} câu)`}
                                  >
                                    <CheckCircle className="w-3 h-3 shrink-0" />
                                    <span className="truncate">
                                      Đã gán ({res.availableQuestions} câu): {res.matchedGeneralExam.title}
                                    </span>
                                  </div>
                                )}
                                {res.status === 'insufficient' && res.matchedGeneralExam && (
                                  <div
                                    className="text-[11px] font-semibold text-amber-700 flex items-center gap-1"
                                    title={`Thiếu câu: ${res.matchedGeneralExam.title} (${res.availableQuestions}/${res.requestedCount} câu)`}
                                  >
                                    <AlertCircle className="w-3 h-3 shrink-0" />
                                    <span className="truncate">
                                      Thiếu câu ({res.availableQuestions}/{res.requestedCount}): {res.matchedGeneralExam.title}
                                    </span>
                                  </div>
                                )}
                                {res.status === 'not_general' && res.matchedNonGeneralExam && (
                                  <div
                                    className="text-[11px] font-semibold text-amber-700 flex items-center gap-1"
                                    title={`"${res.matchedNonGeneralExam.title}" chưa bật Môn Kiến thức chung (${res.availableQuestions} câu)`}
                                  >
                                    <AlertCircle className="w-3 h-3 shrink-0" />
                                    <span className="truncate">
                                      Chưa bật Môn KTC ({res.availableQuestions} câu): {res.matchedNonGeneralExam.title}
                                    </span>
                                  </div>
                                )}
                                {res.status === 'missing' && (
                                  <div className="text-[11px] font-semibold text-[#b22222] flex items-center gap-1">
                                    <AlertCircle className="w-3 h-3 shrink-0" />
                                    <span className="truncate">Chưa gán nghiệp vụ KTC cùng tên (0 câu)</span>
                                  </div>
                                )}
                              </div>
                            );
                          })}
                        </div>
                        <div className="flex items-center space-x-2 pt-1">
                          <input
                            type="text"
                            list={`general-topics-list-${grp.id}`}
                            placeholder="Thêm chủ đề kiến thức chung mới..."
                            value={newTopicNames[grp.id] || ''}
                            onChange={(e) => setNewTopicNames(prev => ({ ...prev, [grp.id]: e.target.value }))}
                            className="flex-1 bg-white px-2.5 py-1.5 text-xs border border-gray-300 rounded-lg outline-none focus:ring-2 focus:ring-emerald-600"
                          />
                          <datalist id={`general-topics-list-${grp.id}`}>
                            {generalSubjects.map((ex) => (
                              <option key={ex.id} value={normalizeGeneralTopicLabel(ex.title) ? ex.title.replace(/^kiến\s+thức\s+chung\s*[-–—:/]*\s*/i, '').trim() : ex.title} />
                            ))}
                          </datalist>
                          <button
                            type="button"
                            onClick={() => {
                              const topicName = (newTopicNames[grp.id] || '').trim();
                              if (!topicName) return;
                              const nextBreakdown = { ...grp.topicsBreakdown, [topicName]: 3 };
                              onUpdateGeneralGroups(generalGroups.map(g => g.id === grp.id ? { ...g, topicsBreakdown: nextBreakdown } : g));
                              setNewTopicNames(prev => ({ ...prev, [grp.id]: '' }));
                            }}
                            className="bg-white hover:bg-emerald-50 text-[#006837] border border-emerald-300 font-bold px-3 py-1.5 rounded-lg text-xs shrink-0"
                          >
                            + Thêm chủ đề
                          </button>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>

                <div className="pt-2 flex justify-end space-x-3">
                  <button
                    type="button"
                    onClick={() => {
                      setShowGeneralGroupModal(false);
                      setEditingTopicKey(null);
                      setEditingTopicValue('');
                    }}
                    className="bg-emerald-600 hover:bg-emerald-700 text-white font-bold px-5 py-2.5 rounded-xl text-xs shadow-md"
                  >
                    Xác nhận &amp; Đóng
                  </button>
                </div>
              </div>
            </div>
          </div>
        );
      })()}
      {/* Copy Questions Between Exam Periods Modal */}
      {showCopyQuestionsModal && (() => {
        const otherPeriods = examPeriods.filter((p) => p.id !== selectedPeriodId);
        const previewTargets =
          copyScope === 'current_exam'
            ? examsForSelectedPeriod.filter((ex) => ex.id === effectiveExamId)
            : examsForSelectedPeriod;
        let previewCopyCount = 0;
        let previewSubjectCount = 0;
        let previewSkipCount = 0;

        previewTargets.forEach((subject) => {
          const srcQs = getQuestionsForPeriodExam(questions, subject, copySourcePeriodId, examPeriods);
          if (srcQs.length === 0) return;
          const targetQs = getQuestionsForPeriodExam(questions, subject, selectedPeriodId, examPeriods);
          if (targetQs.length > 0 && !copyOverwriteExisting) {
            previewSkipCount++;
            return;
          }
          previewSubjectCount++;
          previewCopyCount += srcQs.length;
        });

        return (
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-xs p-4 animate-fadeIn">
            <div className="bg-white rounded-2xl shadow-2xl max-w-lg w-full overflow-hidden border border-red-100 p-6 space-y-4 max-h-[92vh] overflow-y-auto">
              <div className="flex justify-between items-center pb-3 border-b border-gray-100">
                <h3 className="text-lg font-black text-gray-900">
                  Sao chép câu hỏi từ đợt khác
                </h3>
                <button
                  type="button"
                  onClick={() => setShowCopyQuestionsModal(false)}
                  className="text-gray-400 hover:text-gray-600 font-bold text-lg"
                >
                  ✕
                </button>
              </div>

              <form onSubmit={handleConfirmCopyQuestions} className="space-y-4">
                <div className="bg-red-50/70 border border-red-100 rounded-xl p-3 text-xs text-gray-700">
                  Đợt ôn thi đích: <b className="text-[#b22222]">{currentPeriod?.title || 'Chưa chọn'}</b>
                </div>

                <div>
                  <label className="block text-xs font-bold text-gray-700 mb-1">Chọn đợt ôn thi nguồn *</label>
                  <select
                    value={copySourcePeriodId}
                    onChange={(e) => setCopySourcePeriodId(e.target.value)}
                    className="w-full bg-white border border-gray-300 text-gray-800 text-sm rounded-lg px-3 py-2 outline-none focus:ring-2 focus:ring-[#b22222]"
                  >
                    {otherPeriods.map((p) => (
                      <option key={p.id} value={p.id}>
                        {p.title} ({p.year})
                      </option>
                    ))}
                  </select>
                </div>

                <div className="space-y-2">
                  <label className="block text-xs font-bold text-gray-700">Phạm vi sao chép</label>
                  <div className="bg-gray-50 p-3 rounded-xl border border-gray-200 space-y-2">
                    {currentExamObj && (
                      <label className="flex items-center space-x-2.5 text-xs font-bold text-gray-700 cursor-pointer">
                        <input
                          type="radio"
                          name="copyScope"
                          checked={copyScope === 'current_exam'}
                          onChange={() => setCopyScope('current_exam')}
                          className="text-[#b22222] focus:ring-[#b22222] w-4 h-4"
                        />
                        <span>Chỉ nghiệp vụ đang chọn ({currentExamObj.title})</span>
                      </label>
                    )}
                    <label className="flex items-center space-x-2.5 text-xs font-bold text-gray-700 cursor-pointer">
                      <input
                        type="radio"
                        name="copyScope"
                        checked={copyScope === 'all_exams'}
                        onChange={() => setCopyScope('all_exams')}
                        className="text-[#b22222] focus:ring-[#b22222] w-4 h-4"
                      />
                      <span>Toàn bộ các nghiệp vụ áp dụng trong đợt đích ({examsForSelectedPeriod.length} môn)</span>
                    </label>
                  </div>
                </div>

                <label className="flex items-center space-x-2.5 text-xs font-bold text-gray-700 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={copyOverwriteExisting}
                    onChange={(e) => setCopyOverwriteExisting(e.target.checked)}
                    className="rounded text-[#b22222] focus:ring-[#b22222] w-4 h-4"
                  />
                  <span>Ghi đè câu hỏi nếu nghiệp vụ ở đợt đích đã có dữ liệu</span>
                </label>

                <div className="bg-emerald-50 border border-emerald-200 rounded-xl p-3 text-xs text-gray-700 space-y-1">
                  <p>
                    Dự kiến sao chép: <b className="text-[#006837]">{previewCopyCount} câu hỏi</b> ({previewSubjectCount} nghiệp vụ).
                  </p>
                  {previewSkipCount > 0 && (
                    <p className="text-amber-700">
                      Sẽ bỏ qua {previewSkipCount} nghiệp vụ đã có sẵn câu hỏi ở đợt đích.
                    </p>
                  )}
                </div>

                <div className="flex space-x-3 pt-2">
                  <button
                    type="button"
                    onClick={() => setShowCopyQuestionsModal(false)}
                    className="flex-1 bg-white hover:bg-gray-100 text-gray-700 border border-gray-300 font-bold py-2.5 rounded-xl text-xs"
                  >
                    Hủy
                  </button>
                  <button
                    type="submit"
                    disabled={copyingQuestions || previewCopyCount === 0}
                    className="flex-1 bg-[#006837] hover:bg-[#00522b] disabled:opacity-50 text-white font-bold py-2.5 rounded-xl text-xs shadow-md"
                  >
                    {copyingQuestions ? 'Đang sao chép...' : 'Thực hiện sao chép'}
                  </button>
                </div>
              </form>
            </div>
          </div>
        );
      })()}

      {/* MODAL: ADMIN MANUAL RESET USER PASSWORD */}
      {resetPasswordTargetUser && (() => {
        const isAdminNewValid =
          adminResetNewPassword.length >= 6 && adminResetNewPassword.length <= 30;
        const adminNewWarning =
          adminResetNewPassword.length > 0 && !isAdminNewValid
            ? 'Mật khẩu mới phải có từ 6 đến 30 ký tự.'
            : '';
        const isAdminMatched =
          isAdminNewValid &&
          adminResetConfirmPassword.length > 0 &&
          adminResetNewPassword === adminResetConfirmPassword;
        const adminConfirmWarning =
          adminResetConfirmPassword.length > 0 &&
          adminResetConfirmPassword !== adminResetNewPassword
            ? 'Mật khẩu nhập lại không khớp.'
            : '';
        const canSaveReset = isAdminMatched && !adminResetSubmitting;
        return (
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-xs p-4 animate-fadeIn">
            <div className="bg-white rounded-2xl shadow-2xl max-w-md w-full overflow-hidden border border-red-100">
              <div className="aq-modal-header bg-gradient-to-r from-[#b22222] to-[#8b0000] text-white p-5 relative">
                <button
                  type="button"
                  onClick={closeAdminResetPasswordModal}
                  disabled={adminResetSubmitting}
                  aria-label="Đóng hộp thoại"
                  className="aq-modal-close-btn absolute top-4 right-4 text-white/80 hover:text-white bg-black/10 hover:bg-black/20 p-1.5 rounded-full transition-colors disabled:opacity-50"
                >
                  <X className="w-4 h-4" />
                </button>
                <h3 className="text-lg font-black flex items-center gap-2 pt-1">
                  <KeyRound className="w-5 h-5" />
                  <span>Đặt lại mật khẩu tài khoản</span>
                </h3>
              </div>

              <form onSubmit={handleConfirmAdminResetPassword} className="p-6 space-y-4">
                <div className="bg-gray-50 border border-gray-200 rounded-xl p-3 text-xs space-y-1">
                  <p className="text-gray-600">
                    Tài khoản: <b className="text-gray-900">{resetPasswordTargetUser.fullName}</b>
                  </p>
                  <p className="text-gray-600">
                    Email: <span className="font-mono font-bold text-[#006837]">{resetPasswordTargetUser.email}</span>
                  </p>
                </div>

                {adminResetError && (
                  <div className="bg-red-50 border border-red-200 text-red-700 px-3.5 py-2.5 rounded-lg text-xs flex items-start justify-between gap-2">
                    <div className="flex items-start gap-2 min-w-0">
                      <AlertCircle className="w-4 h-4 shrink-0 text-red-600 mt-0.5" />
                      <span className="leading-snug break-words">{adminResetError}</span>
                    </div>
                    <button
                      type="button"
                      onClick={() => setAdminResetError('')}
                      aria-label="Đóng thông báo"
                      className="text-red-700/70 hover:text-red-900 p-0.5 rounded shrink-0"
                    >
                      <X className="w-3.5 h-3.5" />
                    </button>
                  </div>
                )}

                <div>
                  <label className="block text-xs font-bold text-gray-700 mb-1">Mật khẩu mới</label>
                  <div className="relative">
                    <Lock className="absolute left-3 top-2.5 w-4 h-4 text-gray-400" />
                    <input
                      type="password"
                      required
                      autoFocus
                      value={adminResetNewPassword}
                      onChange={(e) => setAdminResetNewPassword(e.target.value)}
                      className={`w-full pl-9 pr-9 py-2 text-sm border rounded-lg outline-none transition-colors ${
                        isAdminNewValid
                          ? 'bg-white border-emerald-400 text-gray-900 focus:ring-2 focus:ring-[#006837] focus:border-[#006837]'
                          : 'bg-white border-gray-300 text-gray-900 focus:ring-2 focus:ring-[#b22222] focus:border-[#b22222]'
                      }`}
                    />
                    {isAdminNewValid && (
                      <span
                        title="Mật khẩu hợp lệ"
                        className="absolute right-3 top-2.5 w-4 h-4 rounded-full bg-emerald-500 text-white flex items-center justify-center pointer-events-none shadow-xs"
                      >
                        <Check className="w-3 h-3 stroke-[3]" />
                      </span>
                    )}
                  </div>
                  {adminNewWarning && (
                    <p className="mt-1 text-[11px] font-semibold text-red-600 flex items-center gap-1">
                      <AlertCircle className="w-3.5 h-3.5 shrink-0" />
                      <span>{adminNewWarning}</span>
                    </p>
                  )}
                </div>

                <div>
                  <label className="block text-xs font-bold text-gray-700 mb-1">Nhập lại mật khẩu mới</label>
                  <div className="relative">
                    <Lock className="absolute left-3 top-2.5 w-4 h-4 text-gray-400" />
                    <input
                      type="password"
                      required
                      value={adminResetConfirmPassword}
                      onChange={(e) => setAdminResetConfirmPassword(e.target.value)}
                      className={`w-full pl-9 pr-9 py-2 text-sm border rounded-lg outline-none transition-colors ${
                        isAdminMatched
                          ? 'bg-white border-emerald-400 text-gray-900 focus:ring-2 focus:ring-[#006837] focus:border-[#006837]'
                          : 'bg-white border-gray-300 text-gray-900 focus:ring-2 focus:ring-[#b22222] focus:border-[#b22222]'
                      }`}
                    />
                    {isAdminMatched && (
                      <span
                        title="Mật khẩu trùng khớp"
                        className="absolute right-3 top-2.5 w-4 h-4 rounded-full bg-emerald-500 text-white flex items-center justify-center pointer-events-none shadow-xs"
                      >
                        <Check className="w-3 h-3 stroke-[3]" />
                      </span>
                    )}
                  </div>
                  {adminConfirmWarning && (
                    <p className="mt-1 text-[11px] font-semibold text-red-600 flex items-center gap-1">
                      <AlertCircle className="w-3.5 h-3.5 shrink-0" />
                      <span>{adminConfirmWarning}</span>
                    </p>
                  )}
                </div>

                <div className="flex space-x-3 pt-2">
                  <button
                    type="button"
                    onClick={closeAdminResetPasswordModal}
                    disabled={adminResetSubmitting}
                    className="flex-1 bg-white hover:bg-gray-100 text-gray-700 border border-gray-300 font-bold py-2.5 rounded-xl text-xs disabled:opacity-50"
                  >
                    Hủy
                  </button>
                  <button
                    type="submit"
                    disabled={!canSaveReset}
                    className={`flex-1 font-bold py-2.5 rounded-xl text-xs transition-all ${
                      canSaveReset
                        ? 'bg-[#b22222] hover:bg-[#991b1b] text-white shadow-md cursor-pointer'
                        : 'bg-gray-200 text-gray-400 shadow-none opacity-75 cursor-not-allowed'
                    }`}
                  >
                    {adminResetSubmitting ? 'Đang lưu...' : 'Xác nhận đặt lại'}
                  </button>
                </div>
              </form>
            </div>
          </div>
        );
      })()}
    </div>
  );
};
