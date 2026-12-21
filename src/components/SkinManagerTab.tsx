import React, { useRef, useState } from 'react';
import { AqSkin } from '../types';
import {
  DEFAULT_SKIN,
  DEFAULT_SKIN_ID,
  DEFAULT_SKIN_TOKENS,
  downloadAqFile,
  getOrderedSkins,
  parseAqToSkin,
  serializeSkinToAq,
} from '../utils/skinHelper';
import { Upload, Download, CheckCircle, Trash2, AlertCircle, RotateCcw, Pencil, Check, X, GripVertical } from 'lucide-react';
import { useDialog } from './DialogModal';

interface SkinManagerTabProps {
  skins: AqSkin[];
  activeSkinId: string;
  onUpdateSkins: (nextSkins: AqSkin[], nextActiveId: string) => Promise<boolean> | void;
  skinSyncLocalOnly?: boolean;
}

export const SkinManagerTab: React.FC<SkinManagerTabProps> = ({
  skins,
  activeSkinId,
  onUpdateSkins,
  skinSyncLocalOnly = false,
}) => {
  const { showAlert, showConfirm } = useDialog();
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const [statusMessage, setStatusMessage] = useState<{
    type: 'success' | 'warning' | 'error';
    text: string;
  } | null>(null);
  const [editingSkinId, setEditingSkinId] = useState<string | null>(null);
  const [editingName, setEditingName] = useState('');
  const [isRenaming, setIsRenaming] = useState(false);
  const [draggingSkinId, setDraggingSkinId] = useState<string | null>(null);
  const [dragOverSkinId, setDragOverSkinId] = useState<string | null>(null);

  const allSkins: AqSkin[] = getOrderedSkins(skins);
  const activeSkin = allSkins.find((s) => s.id === activeSkinId) || DEFAULT_SKIN;

  const handleExportSkin = (skin: AqSkin, filename?: string) => {
    const content = serializeSkinToAq(skin);
    downloadAqFile(filename || (skin.id === DEFAULT_SKIN_ID ? 'skin.aq' : `${skin.id}.aq`), content);
    setStatusMessage({
      type: 'success',
      text: `Đã xuất file "${filename || (skin.id === DEFAULT_SKIN_ID ? 'skin.aq' : `${skin.id}.aq`)}" thành công.`,
    });
  };

  const handleImportFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;

    const ext = file.name.toLowerCase();
    if (!ext.endsWith('.aq') && !ext.endsWith('.txt')) {
      setStatusMessage({
        type: 'error',
        text: 'Vui lòng chọn file giao diện có đuôi .aq (hoặc .txt).',
      });
      return;
    }

    try {
      const text = await file.text();
      const { skin, errors, warnings } = parseAqToSkin(text);
      if (errors.length > 0 || !skin) {
        setStatusMessage({
          type: 'error',
          text: errors[0] || 'Không thể đọc cấu hình giao diện từ file này.',
        });
        return;
      }

      const exists = skins.some((s) => s.id === skin.id);
      let finalSkin = skin;
      if (exists) {
        const shouldReplace = await showConfirm({
          title: 'Giao diện đã tồn tại',
          message: `Đã có giao diện có mã "${skin.id}". Bạn muốn ghi đè giao diện cũ không?`,
          confirmLabel: 'Ghi đè',
          cancelLabel: 'Hủy',
        });
        if (!shouldReplace) return;
      }

      const nextSkins = exists
        ? allSkins.map((s) => (s.id === finalSkin.id ? finalSkin : s))
        : [...allSkins, finalSkin];

      const synced = await onUpdateSkins(nextSkins, finalSkin.id);

      if (warnings.length > 0) {
        setStatusMessage({
          type: 'warning',
          text: `Đã nhập và đặt "${finalSkin.name}" làm mặc định${synced === false ? ' (lưu cục bộ)' : ' cho toàn bộ người dùng'} (${warnings.length} cảnh báo nhỏ: ${warnings[0]})`,
        });
      } else {
        setStatusMessage({
          type: synced === false ? 'warning' : 'success',
          text:
            synced === false
              ? `Đã nhập "${finalSkin.name}" trên trình duyệt này (chưa đồng bộ lên Firestore).`
              : `Đã nhập và đặt giao diện "${finalSkin.name}" làm mặc định cho toàn bộ người dùng.`,
        });
      }
    } catch {
      void showAlert({ message: 'Không thể đọc file giao diện. Vui lòng thử lại.' });
    }
  };

  const handleActivateSkin = async (skinId: string) => {
    const target = allSkins.find((s) => s.id === skinId);
    if (!target) return;
    const synced = await onUpdateSkins(allSkins, skinId);
    setStatusMessage({
      type: synced === false ? 'warning' : 'success',
      text:
        synced === false
          ? `Đã đặt "${target.name}" làm mặc định trên trình duyệt này (chưa đồng bộ lên Firestore).`
          : `Đã đặt giao diện "${target.name}" làm mặc định cho toàn bộ người dùng.`,
    });
  };

  const handleDropSkin = async (targetSkinId: string) => {
    const sourceSkinId = draggingSkinId;
    setDraggingSkinId(null);
    setDragOverSkinId(null);
    if (!sourceSkinId || sourceSkinId === targetSkinId) return;

    const fromIndex = allSkins.findIndex((s) => s.id === sourceSkinId);
    const toIndex = allSkins.findIndex((s) => s.id === targetSkinId);
    if (fromIndex === -1 || toIndex === -1 || fromIndex === toIndex) return;

    const reordered = [...allSkins];
    const [moved] = reordered.splice(fromIndex, 1);
    reordered.splice(toIndex, 0, moved);

    const synced = await onUpdateSkins(reordered, activeSkin.id);
    setStatusMessage({
      type: synced === false ? 'warning' : 'success',
      text:
        synced === false
          ? 'Đã cập nhật thứ tự giao diện trên trình duyệt này (chưa đồng bộ lên Firestore).'
          : 'Đã cập nhật thứ tự giao diện và đồng bộ lên menu.',
    });
  };

  const handleDeleteSkin = async (skin: AqSkin) => {
    if (skin.isBuiltIn || skin.id === DEFAULT_SKIN_ID) return;
    const confirmed = await showConfirm({
      title: 'Xác nhận xóa giao diện',
      message: `Bạn có chắc chắn muốn xóa giao diện "${skin.name}"?`,
      confirmLabel: 'Xóa',
      tone: 'danger',
    });
    if (!confirmed) return;

    const nextSkins = allSkins.filter((s) => s.id !== skin.id);
    const nextActiveId = activeSkinId === skin.id ? DEFAULT_SKIN_ID : activeSkinId;
    await onUpdateSkins(nextSkins, nextActiveId);
    if (editingSkinId === skin.id) {
      setEditingSkinId(null);
      setEditingName('');
    }
    setStatusMessage({
      type: 'success',
      text: `Đã xóa giao diện "${skin.name}".`,
    });
  };

  const handleStartRename = (skin: AqSkin) => {
    if (skin.isBuiltIn || skin.id === DEFAULT_SKIN_ID) return;
    setEditingSkinId(skin.id);
    setEditingName(skin.name);
    setStatusMessage(null);
  };

  const handleCancelRename = () => {
    setEditingSkinId(null);
    setEditingName('');
  };

  const handleSaveRename = async (skin: AqSkin) => {
    if (isRenaming || skin.isBuiltIn || skin.id === DEFAULT_SKIN_ID) return;
    const trimmed = editingName.trim().slice(0, 120);
    if (!trimmed) {
      setStatusMessage({
        type: 'error',
        text: 'Tên giao diện không được để trống.',
      });
      return;
    }
    if (trimmed === skin.name) {
      handleCancelRename();
      return;
    }

    setIsRenaming(true);
    try {
      const nextSkins = allSkins.map((s) => (s.id === skin.id ? { ...s, name: trimmed } : s));
      const synced = await onUpdateSkins(nextSkins, activeSkinId);
      setEditingSkinId(null);
      setEditingName('');
      setStatusMessage({
        type: synced === false ? 'warning' : 'success',
        text:
          synced === false
            ? `Đã đổi tên giao diện thành "${trimmed}" trên trình duyệt này (chưa đồng bộ lên Firestore).`
            : `Đã đổi tên giao diện thành "${trimmed}".`,
      });
    } finally {
      setIsRenaming(false);
    }
  };

  return (
    <div className="bg-white rounded-2xl shadow-sm border border-red-100 p-6 md:p-8 space-y-6">
      <div className="flex flex-col sm:flex-row sm:justify-between sm:items-center gap-4 pb-6 border-b border-gray-100">
        <div>
          <h2 className="text-lg font-black text-gray-900">Danh sách giao diện ({allSkins.length})</h2>
          <p className="text-xs text-gray-500 mt-0.5">
            Kéo thả các thẻ để sắp xếp thứ tự hiển thị trên menu Giao diện.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          {activeSkin.id !== DEFAULT_SKIN_ID && (
            <button
              type="button"
              onClick={() => handleActivateSkin(DEFAULT_SKIN_ID)}
              className="bg-white hover:bg-gray-50 text-gray-700 border border-gray-300 font-bold px-3.5 py-2 rounded-xl text-xs shadow-sm flex items-center gap-1.5 transition-colors"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span>Về giao diện gốc</span>
            </button>
          )}
          <button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            className="bg-[#b22222] hover:bg-[#991b1b] text-white font-bold px-4 py-2 rounded-xl text-xs shadow-md flex items-center gap-1.5 transition-colors"
          >
            <Upload className="w-4 h-4" />
            <span>Upload file .aq</span>
          </button>
          <input
            ref={fileInputRef}
            type="file"
            accept=".aq,.txt"
            onChange={handleImportFile}
            className="hidden"
          />
        </div>
      </div>

      {statusMessage && (
        <div
          className={`flex items-start gap-2.5 p-3.5 rounded-xl border text-xs font-medium ${
            statusMessage.type === 'success'
              ? 'bg-emerald-50 border-emerald-200 text-[#006837]'
              : statusMessage.type === 'warning'
              ? 'bg-amber-50 border-amber-200 text-amber-800'
              : 'bg-red-50 border-red-200 text-[#b22222]'
          }`}
        >
          {statusMessage.type === 'success' ? (
            <CheckCircle className="w-4 h-4 shrink-0 mt-0.5" />
          ) : (
            <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
          )}
          <span>{statusMessage.text}</span>
        </div>
      )}

      {skinSyncLocalOnly && (
        <div className="flex items-start gap-2.5 p-3.5 rounded-xl border bg-amber-50 border-amber-200 text-amber-800 text-xs">
          <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
          <span>
            Giao diện đang được lưu trên trình duyệt này. Để đồng bộ tự động cho mọi người dùng trên tất cả thiết bị, vui lòng cập nhật file <b>firestore.rules</b> mới lên Firebase Console (cho phép <code>system_meta/skins</code>).
          </span>
        </div>
      )}

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {allSkins.map((skin) => {
          const isActive = skin.id === activeSkin.id;
          const isDragging = draggingSkinId === skin.id;
          const isDragOver = dragOverSkinId === skin.id && draggingSkinId !== skin.id;
          const t = { ...DEFAULT_SKIN_TOKENS, ...(skin.tokens || {}) };
          return (
            <div
              key={skin.id}
              draggable={editingSkinId !== skin.id}
              onDragStart={(e) => {
                if (editingSkinId === skin.id) {
                  e.preventDefault();
                  return;
                }
                setDraggingSkinId(skin.id);
                e.dataTransfer.effectAllowed = 'move';
                e.dataTransfer.setData('text/plain', skin.id);
              }}
              onDragOver={(e) => {
                if (!draggingSkinId || draggingSkinId === skin.id) return;
                e.preventDefault();
                e.dataTransfer.dropEffect = 'move';
                if (dragOverSkinId !== skin.id) {
                  setDragOverSkinId(skin.id);
                }
              }}
              onDragLeave={() => {
                if (dragOverSkinId === skin.id) {
                  setDragOverSkinId(null);
                }
              }}
              onDrop={(e) => {
                e.preventDefault();
                void handleDropSkin(skin.id);
              }}
              onDragEnd={() => {
                setDraggingSkinId(null);
                setDragOverSkinId(null);
              }}
              className={`rounded-2xl border p-5 flex flex-col justify-between gap-4 transition-all ${
                isDragging
                  ? 'opacity-50 scale-[0.98] border-dashed border-[#b22222] bg-red-50/30'
                  : isDragOver
                  ? 'ring-2 ring-[#b22222] border-[#b22222] bg-red-50/50 scale-[1.01] shadow-lg'
                  : isActive
                  ? 'bg-red-50/40 border-[#b22222] shadow-md'
                  : 'bg-gray-50 border-gray-200 hover:border-red-200'
              }`}
            >
              <div className="space-y-3">
                {/* Preview swatch strip */}
                <div
                  className="h-14 rounded-xl border border-gray-200 overflow-hidden flex items-end justify-between p-2.5"
                  style={{
                    backgroundImage: `linear-gradient(to right, ${t.hero_start}, ${t.hero_mid}, ${t.hero_end})`,
                  }}
                >
                  <span
                    className="text-[11px] font-black tracking-tight truncate max-w-[60%]"
                    style={{ color: t.hero_text }}
                  >
                    AQuiz
                  </span>
                  <div className="flex items-center gap-1.5 shrink-0">
                    <span
                      className="w-4 h-4 rounded-full border border-white/80 shadow-xs"
                      style={{ backgroundColor: t.primary }}
                      title={`Màu chính: ${t.primary}`}
                    />
                    <span
                      className="w-4 h-4 rounded-full border border-white/80 shadow-xs"
                      style={{ backgroundColor: t.secondary }}
                      title={`Màu phụ: ${t.secondary}`}
                    />
                    <span
                      className="w-4 h-4 rounded-full border border-gray-300 shadow-xs"
                      style={{ backgroundColor: t.page_bg }}
                      title={`Nền trang: ${t.page_bg}`}
                    />
                  </div>
                </div>

                <div className="flex items-start justify-between gap-2">
                  <div className="flex items-start gap-1.5 min-w-0 flex-1">
                    {editingSkinId !== skin.id && (
                      <span
                        className="mt-0.5 text-gray-400 hover:text-gray-600 cursor-grab active:cursor-grabbing shrink-0"
                        title="Kéo thả để sắp xếp vị trí"
                      >
                        <GripVertical className="w-4 h-4" />
                      </span>
                    )}
                    <div className="min-w-0 flex-1">
                      {editingSkinId === skin.id ? (
                        <form
                          onSubmit={(e) => {
                            e.preventDefault();
                            void handleSaveRename(skin);
                          }}
                          className="flex items-center gap-1.5"
                        >
                          <input
                            type="text"
                            value={editingName}
                            onChange={(e) => setEditingName(e.target.value)}
                            onKeyDown={(e) => {
                              if (e.key === 'Escape') handleCancelRename();
                            }}
                            maxLength={120}
                            autoFocus
                            placeholder="Nhập tên giao diện..."
                            className="flex-1 min-w-0 px-2.5 py-1 text-xs sm:text-sm font-bold text-gray-900 bg-white border border-[#b22222] rounded-lg focus:outline-none focus:ring-2 focus:ring-[#b22222]/25"
                          />
                          <button
                            type="submit"
                            disabled={isRenaming}
                            className="p-1.5 rounded-lg bg-[#006837] hover:bg-[#00522b] text-white disabled:opacity-50 transition-colors shrink-0"
                            title="Lưu tên"
                          >
                            <Check className="w-3.5 h-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={handleCancelRename}
                            disabled={isRenaming}
                            className="p-1.5 rounded-lg border border-gray-300 bg-white hover:bg-gray-100 text-gray-600 disabled:opacity-50 transition-colors shrink-0"
                            title="Hủy"
                          >
                            <X className="w-3.5 h-3.5" />
                          </button>
                        </form>
                      ) : (
                        <h3 className="text-sm font-black text-gray-900 truncate">{skin.name}</h3>
                      )}
                      <div className="text-[11px] text-gray-500 mt-0.5">
                        Mã: <span className="font-mono">{skin.id}</span> • v{skin.version || '1.0.0'}
                      </div>
                    </div>
                  </div>
                  {isActive && editingSkinId !== skin.id && (
                    <span className="shrink-0 inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[11px] font-bold bg-emerald-100 text-[#006837]">
                      <CheckCircle className="w-3 h-3" />
                      Mặc định
                    </span>
                  )}
                </div>

                {skin.description && (
                  <p className="text-xs text-gray-600 line-clamp-4">{skin.description}</p>
                )}

                <div className="flex flex-wrap gap-1.5 text-[11px] text-gray-500">
                  <span className="px-2 py-0.5 rounded bg-white border border-gray-200 font-mono">
                    {t.primary}
                  </span>
                  <span className="px-2 py-0.5 rounded bg-white border border-gray-200 font-mono">
                    {t.secondary}
                  </span>
                  <span className="px-2 py-0.5 rounded bg-white border border-gray-200 truncate max-w-[140px]">
                    {t.font_family}
                  </span>
                </div>
              </div>

              <div className="flex items-center gap-2 pt-3 border-t border-gray-200/70">
                {isActive ? (
                  <span className="flex-1 text-center py-2 px-3 rounded-xl text-xs font-bold bg-emerald-50 text-[#006837] border border-emerald-200 whitespace-nowrap">
                    Đang là mặc định
                  </span>
                ) : (
                  <button
                    type="button"
                    onClick={() => handleActivateSkin(skin.id)}
                    className="flex-1 py-2 px-3 rounded-xl text-xs font-bold bg-[#b22222] hover:bg-[#991b1b] text-white shadow-xs transition-colors whitespace-nowrap"
                  >
                    Đặt mặc định
                  </button>
                )}

                {!skin.isBuiltIn && skin.id !== DEFAULT_SKIN_ID && (
                  <button
                    type="button"
                    onClick={() => handleStartRename(skin)}
                    className="p-2 rounded-xl border border-gray-300 bg-white hover:bg-gray-100 text-gray-700 transition-colors"
                    title="Sửa tên giao diện"
                  >
                    <Pencil className="w-4 h-4" />
                  </button>
                )}

                <button
                  type="button"
                  onClick={() => handleExportSkin(skin)}
                  className="p-2 rounded-xl border border-gray-300 bg-white hover:bg-gray-100 text-gray-700 transition-colors"
                  title="Tải file .aq"
                >
                  <Download className="w-4 h-4" />
                </button>

                {!skin.isBuiltIn && skin.id !== DEFAULT_SKIN_ID && (
                  <button
                    type="button"
                    onClick={() => handleDeleteSkin(skin)}
                    className="p-2 rounded-xl border border-red-200 bg-red-50 hover:bg-red-100 text-[#b22222] transition-colors"
                    title="Xóa giao diện"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                )}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
};
