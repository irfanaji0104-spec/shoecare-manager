import { useEffect } from 'react';
import { createPortal } from 'react-dom';
import { AlertTriangle, Inbox, Info, Search, X } from 'lucide-react';

/* ------------------------------- Modal dasar ------------------------------ */

export function Modal({
  open = true,
  onClose,
  title,
  subtitle,
  children,
  footer,
  size = 'md',
  className = '',
  hideClose = false,
}) {
  useEffect(() => {
    if (!open) return undefined;
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    const handleKeyDown = (event) => {
      if (event.key === 'Escape') onClose?.();
    };
    document.addEventListener('keydown', handleKeyDown);
    return () => {
      document.body.style.overflow = previousOverflow;
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, [open, onClose]);

  if (!open) return null;

  return createPortal(
    <div
      className="modal-backdrop"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget) onClose?.();
      }}
    >
      <div className={`modal modal-${size} ${className}`.trim()} role="dialog" aria-modal="true" aria-label={title || 'Dialog'}>
        {(title || !hideClose) && (
          <div className="modal-head">
            <div className="modal-head-text">
              {title && <h2>{title}</h2>}
              {subtitle && <p>{subtitle}</p>}
            </div>
            {!hideClose && (
              <button type="button" className="icon-btn modal-close" onClick={onClose} aria-label="Tutup dialog">
                <X size={20} />
              </button>
            )}
          </div>
        )}
        <div className="modal-body">{children}</div>
        {footer && <div className="modal-foot">{footer}</div>}
      </div>
    </div>,
    document.body,
  );
}

/* -------------------------- Dialog konfirmasi hapus ----------------------- */

export function ConfirmDialog({
  open,
  title = 'Hapus data?',
  message,
  confirmLabel = 'Hapus',
  cancelLabel = 'Batal',
  tone = 'danger',
  icon: Icon = AlertTriangle,
  onConfirm,
  onCancel,
}) {
  if (!open) return null;
  return (
    <Modal
      open={open}
      onClose={onCancel}
      title={title}
      size="sm"
      footer={
        <>
          <button type="button" className="btn btn-ghost" onClick={onCancel}>
            {cancelLabel}
          </button>
          <button type="button" className={`btn ${tone === 'danger' ? 'btn-danger' : 'btn-primary'}`} onClick={onConfirm}>
            {confirmLabel}
          </button>
        </>
      }
    >
      <div className="confirm-content">
        <div className={`confirm-icon confirm-icon-${tone}`}>
          <Icon size={22} />
        </div>
        <p className="confirm-message">{message}</p>
      </div>
    </Modal>
  );
}

/* --------------------------------- Badge --------------------------------- */

export function Badge({ tone = 'neutral', children, dot = false, className = '' }) {
  return (
    <span className={`badge badge-${tone} ${className}`.trim()}>
      {dot && <span className="badge-dot" aria-hidden="true" />}
      {children}
    </span>
  );
}

/* ------------------------------ Header halaman ---------------------------- */

export function PageHeader({ title, subtitle, actions }) {
  return (
    <div className="page-head">
      <div className="page-head-text">
        <h1>{title}</h1>
        {subtitle && <p>{subtitle}</p>}
      </div>
      {actions && <div className="page-head-actions">{actions}</div>}
    </div>
  );
}

/* ------------------------------ Input pencarian --------------------------- */

export function SearchInput({ value, onChange, placeholder = 'Cari...', ariaLabel = 'Cari', className = '' }) {
  return (
    <div className={`search-box ${className}`.trim()}>
      <Search size={17} aria-hidden="true" />
      <input
        type="text"
        value={value}
        onChange={(event) => onChange(event.target.value)}
        placeholder={placeholder}
        aria-label={ariaLabel}
      />
      {value && (
        <button type="button" className="search-clear" onClick={() => onChange('')} aria-label="Hapus pencarian">
          <X size={15} />
        </button>
      )}
    </div>
  );
}

/* --------------------------------- Field ---------------------------------- */

export function Field({ label, htmlFor, error, hint, required = false, children, className = '' }) {
  return (
    <div className={`field ${error ? 'has-error' : ''} ${className}`.trim()}>
      {label && (
        <label htmlFor={htmlFor}>
          {label}
          {required && <span className="req">*</span>}
        </label>
      )}
      {children}
      {error ? (
        <span className="field-error" role="alert">
          {error}
        </span>
      ) : (
        hint && <span className="field-hint">{hint}</span>
      )}
    </div>
  );
}

/* ------------------------------ Empty state ------------------------------- */

export function EmptyState({ icon: Icon = Inbox, title = 'Belum ada data', text, action, compact = false }) {
  return (
    <div className={`empty-state ${compact ? 'empty-compact' : ''}`}>
      <div className="empty-icon">
        <Icon size={24} />
      </div>
      <h3>{title}</h3>
      {text && <p>{text}</p>}
      {action && <div className="empty-action">{action}</div>}
    </div>
  );
}

/* ------------------------- Toast (dipakai di App) ------------------------- */

export function Toast({ toast }) {
  if (!toast) return null;
  const Icon = toast.tone === 'error' ? AlertTriangle : toast.tone === 'info' ? Info : null;
  return (
    <div className={`toast toast-${toast.tone || 'success'}`} role="status" aria-live="polite">
      {Icon && <Icon size={18} aria-hidden="true" />}
      <span>{toast.message}</span>
    </div>
  );
}
