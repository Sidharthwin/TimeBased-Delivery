import { useEffect, useRef } from "react";

// Accessible confirmation built on the native <dialog> (focus trap, Esc to
// close). Used instead of window.confirm for anything hard to undo.
export default function ConfirmDialog({
  open, title, children, confirmLabel = "Confirm", cancelLabel = "Go back", tone = "danger", busy = false, onConfirm, onCancel,
}) {
  const ref = useRef(null);

  useEffect(() => {
    const dialog = ref.current;
    if (!dialog) return;
    if (open && !dialog.open) dialog.showModal();
    if (!open && dialog.open) dialog.close();
  }, [open]);

  return (
    <dialog
      ref={ref}
      className="confirm-dialog"
      aria-labelledby="confirm-title"
      onCancel={(e) => {
        e.preventDefault();
        if (!busy) onCancel();
      }}
    >
      <h2 id="confirm-title">{title}</h2>
      <div className="confirm-body">{children}</div>
      <div className="confirm-actions">
        <button type="button" className="secondary-button compact" onClick={onCancel} disabled={busy}>{cancelLabel}</button>
        <button
          type="button"
          className={`${tone === "danger" ? "danger-button" : "primary-button"} compact`}
          onClick={onConfirm}
          disabled={busy}
        >
          {busy ? "Please wait…" : confirmLabel}
        </button>
      </div>
    </dialog>
  );
}
