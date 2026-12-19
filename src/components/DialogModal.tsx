import React, { createContext, useContext, useState, useRef, useEffect, useCallback } from 'react';
import { AlertTriangle, CheckCircle2, Info, Trash2, X } from 'lucide-react';

export type DialogTone = 'danger' | 'warning' | 'success' | 'info';

export interface AlertDialogOptions {
  title?: string;
  message: string;
  tone?: DialogTone;
  confirmLabel?: string;
}

export interface ConfirmDialogOptions extends AlertDialogOptions {
  cancelLabel?: string;
}

interface ActiveDialogState {
  kind: 'alert' | 'confirm';
  title: string;
  message: string;
  tone: DialogTone;
  confirmLabel: string;
  cancelLabel: string;
}

interface DialogContextValue {
  showAlert: (options: AlertDialogOptions | string) => Promise<void>;
  showConfirm: (options: ConfirmDialogOptions | string) => Promise<boolean>;
}

const DialogContext = createContext<DialogContextValue | null>(null);

export const useDialog = (): DialogContextValue => {
  const ctx = useContext(DialogContext);
  if (!ctx) {
    throw new Error('useDialog must be used inside DialogProvider');
  }
  return ctx;
};

export const DialogProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [dialog, setDialog] = useState<ActiveDialogState | null>(null);
  const resolverRef = useRef<((value: boolean) => void) | null>(null);

  const closeWith = useCallback((result: boolean) => {
    const resolve = resolverRef.current;
    resolverRef.current = null;
    setDialog(null);
    if (resolve) {
      resolve(result);
    }
  }, []);

  useEffect(() => {
    if (!dialog) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        closeWith(dialog.kind === 'alert');
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [dialog, closeWith]);

  const showAlert = useCallback((options: AlertDialogOptions | string): Promise<void> => {
    const normalized: AlertDialogOptions =
      typeof options === 'string' ? { message: options } : options;
    const tone: DialogTone = normalized.tone ?? 'warning';
    const defaultTitle =
      tone === 'success' ? 'Thành công' : tone === 'info' ? 'Thông báo' : 'Lưu ý';

    if (resolverRef.current) {
      resolverRef.current(false);
    }

    return new Promise<void>((resolve) => {
      resolverRef.current = () => resolve();
      setDialog({
        kind: 'alert',
        title: normalized.title || defaultTitle,
        message: normalized.message,
        tone,
        confirmLabel: normalized.confirmLabel || 'Đã hiểu',
        cancelLabel: 'Hủy',
      });
    });
  }, []);

  const showConfirm = useCallback((options: ConfirmDialogOptions | string): Promise<boolean> => {
    const normalized: ConfirmDialogOptions =
      typeof options === 'string' ? { message: options } : options;
    const tone: DialogTone = normalized.tone ?? 'danger';
    const defaultTitle = tone === 'danger' ? 'Xác nhận xóa' : 'Xác nhận';

    if (resolverRef.current) {
      resolverRef.current(false);
    }

    return new Promise<boolean>((resolve) => {
      resolverRef.current = resolve;
      setDialog({
        kind: 'confirm',
        title: normalized.title || defaultTitle,
        message: normalized.message,
        tone,
        confirmLabel: normalized.confirmLabel || (tone === 'danger' ? 'Xóa' : 'Xác nhận'),
        cancelLabel: normalized.cancelLabel || 'Hủy',
      });
    });
  }, []);

  const getToneVisuals = (tone: DialogTone) => {
    switch (tone) {
      case 'danger':
        return {
          border: 'border-red-100',
          iconWrap: 'bg-red-100 text-[#b22222]',
          icon: <Trash2 className="w-6 h-6" />,
          confirmBtn: 'bg-[#b22222] hover:bg-[#991b1b] text-white shadow-md',
        };
      case 'success':
        return {
          border: 'border-emerald-200',
          iconWrap: 'bg-emerald-100 text-[#006837]',
          icon: <CheckCircle2 className="w-6 h-6" />,
          confirmBtn: 'bg-[#006837] hover:bg-[#00522b] text-white shadow-md',
        };
      case 'info':
        return {
          border: 'border-gray-200',
          iconWrap: 'bg-gray-100 text-gray-700',
          icon: <Info className="w-6 h-6" />,
          confirmBtn: 'bg-[#b22222] hover:bg-[#991b1b] text-white shadow-md',
        };
      case 'warning':
      default:
        return {
          border: 'border-amber-200',
          iconWrap: 'bg-amber-100 text-amber-600',
          icon: <AlertTriangle className="w-6 h-6" />,
          confirmBtn: 'bg-[#b22222] hover:bg-[#991b1b] text-white shadow-md',
        };
    }
  };

  return (
    <DialogContext.Provider value={{ showAlert, showConfirm }}>
      {children}
      {dialog && (() => {
        const visuals = getToneVisuals(dialog.tone);
        return (
          <div
            className="fixed inset-0 z-[70] bg-black/60 backdrop-blur-sm flex items-center justify-center p-4 animate-fadeIn"
            onClick={() => closeWith(false)}
          >
            <div
              className={`bg-white rounded-2xl max-w-md w-full p-6 shadow-2xl border ${visuals.border} space-y-4`}
              onClick={(e) => e.stopPropagation()}
            >
              <div className="flex items-start justify-between gap-3">
                <div className="flex items-start gap-3">
                  <div className={`w-11 h-11 rounded-xl ${visuals.iconWrap} flex items-center justify-center shrink-0`}>
                    {visuals.icon}
                  </div>
                  <div className="space-y-1">
                    <h3 className="text-base font-black text-gray-900">{dialog.title}</h3>
                    <p className="text-sm text-gray-700 leading-relaxed whitespace-pre-line">{dialog.message}</p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => closeWith(false)}
                  className="text-gray-400 hover:text-gray-600 p-1 rounded-lg transition-colors shrink-0"
                  aria-label="Đóng thông báo"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              <div className="flex items-center justify-end gap-2.5 pt-2">
                {dialog.kind === 'confirm' && (
                  <button
                    type="button"
                    onClick={() => closeWith(false)}
                    className="flex-1 sm:flex-none px-4 py-2.5 bg-gray-100 hover:bg-gray-200 text-gray-700 rounded-xl text-xs sm:text-sm font-bold transition-colors"
                  >
                    {dialog.cancelLabel}
                  </button>
                )}
                <button
                  type="button"
                  autoFocus
                  onClick={() => closeWith(true)}
                  className={`${dialog.kind === 'confirm' ? 'flex-1 sm:flex-none' : 'w-full sm:w-auto'} px-5 py-2.5 rounded-xl text-xs sm:text-sm font-bold transition-colors ${visuals.confirmBtn}`}
                >
                  {dialog.confirmLabel}
                </button>
              </div>
            </div>
          </div>
        );
      })()}
    </DialogContext.Provider>
  );
};
