import { CheckCircle2, AlertCircle, Info, X } from 'lucide-react';
import { useStore } from '../context/StoreContext';

export function ToastContainer() {
  const { toasts, dismissToast } = useStore();
  if (toasts.length === 0) return null;

  return (
    <div
      className="fixed bottom-5 right-5 z-50 flex flex-col gap-2.5 max-w-sm w-[calc(100vw-2.5rem)]"
      aria-live="polite"
    >
      {toasts.map((toast) => {
        const icon =
          toast.type === 'success' ? (
            <CheckCircle2 className="w-4 h-4 text-[#2EAD77] shrink-0" />
          ) : toast.type === 'error' ? (
            <AlertCircle className="w-4 h-4 text-[#E05252] shrink-0" />
          ) : (
            <Info className="w-4 h-4 text-[#263B55] shrink-0" />
          );

        const borderClass =
          toast.type === 'success'
            ? 'border-[#2EAD77]/35'
            : toast.type === 'error'
              ? 'border-[#E05252]/35'
              : 'border-[#E5E9EF]';

        return (
          <div
            key={toast.id}
            className={`animate-fade-up flex items-center gap-3 bg-white text-[#202938] border ${borderClass} rounded-xl px-4 py-3 shadow-lg shadow-[#263B55]/8`}
          >
            {icon}
            <p className="text-sm font-medium flex-1 leading-snug">{toast.message}</p>
            <button
              type="button"
              onClick={() => dismissToast(toast.id)}
              className="p-1 text-[#5C6777] hover:text-[#202938] transition-colors cursor-pointer"
              aria-label="Dismiss notification"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        );
      })}
    </div>
  );
}
