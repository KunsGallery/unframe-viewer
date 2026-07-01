import { useEffect } from 'react';

export default function ModalShell({
  title,
  subtitle,
  children,
  onClose,
  maxWidth = 1120,
  className = '',
  backdropClassName = '',
}) {
  useEffect(() => {
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';

    const onKeyDown = (event) => {
      if (event.key === 'Escape') {
        onClose();
      }
    };

    window.addEventListener('keydown', onKeyDown);

    return () => {
      document.body.style.overflow = previousOverflow;
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [onClose]);

  return (
    <div
      className={`modal-backdrop ${backdropClassName}`.trim()}
      role="presentation"
      onMouseDown={onClose}
    >
      <div
        className={`modal-panel ${className}`}
        role="dialog"
        aria-modal="true"
        aria-label={title}
        style={{ maxWidth }}
        onMouseDown={(event) => event.stopPropagation()}
      >
        <button className="modal-close" type="button" onClick={onClose} aria-label="모달 닫기">
          ×
        </button>
        <div className="modal-copy">
          <p className="modal-eyebrow">{subtitle}</p>
          <h3 className="modal-title">{title}</h3>
        </div>
        {children}
      </div>
    </div>
  );
}
