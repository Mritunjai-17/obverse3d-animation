import { useAppStore } from '@/store/useAppStore';

export function ToastPill() {
  const toastMessage = useAppStore((s) => s.toastMessage);
  const toastVisible = useAppStore((s) => s.toastVisible);

  return (
    <div className={`toast${toastVisible ? ' is-show' : ''}`}>
      <span className="toast-dot" />
      <span>{toastMessage}</span>
    </div>
  );
}
