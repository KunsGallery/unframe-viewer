export default function Toast({ toast }) {
  if (!toast) {
    return null;
  }

  return (
    <div className={`toast toast--${toast.type ?? 'info'}`} role="status" aria-live="polite">
      <span className="toast__dot" />
      <span className="toast__message">{toast.message}</span>
    </div>
  );
}
