import React from 'react';
import { CheckCircle2, AlertTriangle, XCircle, Info, X } from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { cn } from '../../lib/utils';

export const ToastContainer: React.FC = () => {
  const { toasts, removeToast } = useApp();

  if (toasts.length === 0) return null;

  return (
    <div
      aria-live="polite"
      className="fixed top-4 right-4 z-50 flex flex-col gap-2.5 max-w-[380px] w-full pointer-events-none"
    >
      {toasts.map((toast) => {
        const icons = {
          success: <CheckCircle2 className="w-5 h-5 text-ok-strong shrink-0" />,
          warning: <AlertTriangle className="w-5 h-5 text-caution-strong shrink-0" />,
          danger: <XCircle className="w-5 h-5 text-critical-strong shrink-0" />,
          info: <Info className="w-5 h-5 text-brand shrink-0" />,
        };

        const borders = {
          success: 'border-l-4 border-l-ok-strong',
          warning: 'border-l-4 border-l-caution-strong',
          danger: 'border-l-4 border-l-critical-strong',
          info: 'border-l-4 border-l-brand',
        };

        return (
          <div
            key={toast.id}
            role="status"
            className={cn(
              'pointer-events-auto bg-surface rounded-[14px] p-3.5 border border-line shadow-floating flex items-start justify-between gap-3 animate-in slide-in-from-top-3 duration-200',
              borders[toast.type]
            )}
          >
            <div className="flex items-start gap-2.5">
              {icons[toast.type]}
              <div>
                <h4 className="text-xs font-semibold text-ink">{toast.title}</h4>
                <p className="text-xs text-copy-muted mt-0.5 leading-relaxed">{toast.message}</p>
              </div>
            </div>
            <button
              onClick={() => removeToast(toast.id)}
              className="text-copy-faint hover:text-ink p-1 rounded-md transition-colors cursor-pointer"
              aria-label="Dismiss toast"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </div>
        );
      })}
    </div>
  );
};
