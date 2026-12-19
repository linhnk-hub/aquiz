import React, { useRef, useState } from 'react';
import { AqSkin } from '../types';
import {
  DEFAULT_SKIN,
  DEFAULT_SKIN_ID,
  DEFAULT_SKIN_TOKENS,
  downloadAqFile,
  parseAqToSkin,
  serializeSkinToAq,
} from '../utils/skinHelper';
import { Upload, Download, CheckCircle, Trash2, Palette, AlertCircle, RotateCcw } from 'lucide-react';
import { useDialog } from './DialogModal';

interface SkinManagerTabProps {
  skins: AqSkin[];
  activeSkinId: string;
  onUpdateSkins: (nextSkins: AqSkin[], nextActiveId: string) => void;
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

  const allSkins: AqSkin[] = [DEFAULT_SKIN, ...skins.filter((s) => s.id !== DEFAULT_SKIN_ID)];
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
        ? skins.map((s) => (s.id === finalSkin.id ? finalSkin : s))
        : [...skins, finalSkin];

      onUpdateSkins(nextSkins, finalSkin.id);

      if (warnings.length > 0) {
        setStatusMessage({
          type: 'warning',
          text: `Đã nhập và áp dụng "${finalSkin.name}" (${warnings.length} cảnh báo nhỏ: ${warnings[0]})`,
        });
      } else {
        setStatusMessage({
          type: 'success',
          text: `Đã nhập và áp dụng giao diện "${finalSkin.name}".`,
        });
      }
    } catch {
      void showAlert({ message: 'Không thể đọc file giao diện. Vui lòng thử lại.' });
    }
  };

  const handleActivateSkin = (skinId: string) => {
    const target = allSkins.find((s) => s.id === skinId);
    if (!target) return;
    onUpdateSkins(skins, skinId);
    setStatusMessage({
      type: 'success',
      text: `Đã chuyển sang giao diện "${target.name}".`,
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

    const nextSkins = skins.filter((s) => s.id !== skin.id);
    const nextActiveId = activeSkinId === skin.id ? DEFAULT_SKIN_ID : activeSkinId;
    onUpdateSkins(nextSkins, nextActiveId);
    setStatusMessage({
      type: 'success',
      text: `Đã xóa giao diện "${skin.name}".`,
    });
  };

  return (
    <div className="bg-white rounded-2xl shadow-sm border border-red-100 p-6 md:p-8 space-y-6">
      <div className="flex flex-col sm:flex-row sm:justify-between sm:items-center gap-4 pb-6 border-b border-gray-100">
        <div>
          <h2 className="text-lg font-black text-gray-900">Giao diện ({allSkins.length})</h2>
          <p className="text-xs text-gray-500 mt-1">
            Xuất file <b>skin.aq</b> để chỉnh sửa bằng Notepad, sau đó nhập lại để áp dụng cho toàn bộ trang web.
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
              <span>Về mặc định</span>
            </button>
          )}
          <button
            type="button"
            onClick={() => handleExportSkin(activeSkin, 'skin.aq')}
            className="bg-white hover:bg-gray-50 text-gray-800 border border-gray-300 font-bold px-3.5 py-2 rounded-xl text-xs shadow-sm flex items-center gap-1.5 transition-colors"
          >
            <Download className="w-4 h-4 text-[#b22222]" />
            <span>Tải skin.aq hiện tại</span>
          </button>
          <button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            className="bg-[#b22222] hover:bg-[#991b1b] text-white font-bold px-4 py-2 rounded-xl text-xs shadow-md flex items-center gap-1.5 transition-colors"
          >
            <Upload className="w-4 h-4" />
            <span>Nhập file .aq</span>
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
          const t = { ...DEFAULT_SKIN_TOKENS, ...(skin.tokens || {}) };
          return (
            <div
              key={skin.id}
              className={`rounded-2xl border p-5 flex flex-col justify-between gap-4 transition-all ${
                isActive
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
                  <div className="min-w-0">
                    <h3 className="text-sm font-black text-gray-900 truncate">{skin.name}</h3>
                    <div className="text-[11px] text-gray-500 mt-0.5">
                      Mã: <span className="font-mono">{skin.id}</span> • v{skin.version || '1.0.0'}
                    </div>
                  </div>
                  {isActive && (
                    <span className="shrink-0 inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[11px] font-bold bg-emerald-100 text-[#006837]">
                      <CheckCircle className="w-3 h-3" />
                      Đang dùng
                    </span>
                  )}
                </div>

                {skin.description && (
                  <p className="text-xs text-gray-600 line-clamp-2">{skin.description}</p>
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
                  <span className="flex-1 text-center py-2 px-3 rounded-xl text-xs font-bold bg-emerald-50 text-[#006837] border border-emerald-200">
                    Đang áp dụng
                  </span>
                ) : (
                  <button
                    type="button"
                    onClick={() => handleActivateSkin(skin.id)}
                    className="flex-1 py-2 px-3 rounded-xl text-xs font-bold bg-[#b22222] hover:bg-[#991b1b] text-white shadow-xs transition-colors"
                  >
                    Áp dụng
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

      {/* Guide box */}
      <div className="bg-gray-50 border border-gray-200 rounded-2xl p-5 space-y-2">
        <div className="flex items-center gap-2 text-xs font-black text-gray-800 uppercase tracking-wide">
          <Palette className="w-4 h-4 text-[#b22222]" />
          <span>Hướng dẫn tạo giao diện mới từ skin.aq</span>
        </div>
        <ol className="text-xs text-gray-600 space-y-1 list-decimal list-inside leading-relaxed">
          <li>Bấm <b>Tải skin.aq hiện tại</b> để lấy file mẫu chuẩn của toàn bộ trang web.</li>
          <li>Mở file <b>skin.aq</b> bằng <b>Notepad</b>, đổi <code>id</code> và <code>name</code> ở mục <code>[thong_tin]</code>, rồi chỉnh mã màu hoặc font chữ.</li>
          <li>Lưu lại dưới dạng <b>UTF-8</b> (có thể giữ đuôi <code>.aq</code> hoặc đổi tên ví dụ <code>xanh_duong.aq</code>).</li>
          <li>Bấm <b>Nhập file .aq</b> ở phía trên để tải vào hệ thống và áp dụng ngay lập tức.</li>
        </ol>
      </div>
    </div>
  );
};
