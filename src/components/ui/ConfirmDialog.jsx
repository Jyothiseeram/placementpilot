import Button from "./Button.jsx";
import Modal from "./Modal.jsx";
import "./ConfirmDialog.css";

/**
 * Confirmation modal built atop Modal with Cancel and Confirm buttons.
 */
function ConfirmDialog({
  open,
  onClose,
  onConfirm,
  title = "Confirm action",
  message,
  confirmLabel = "Confirm",
  cancelLabel = "Cancel",
  variant = "primary",
  loading = false,
}) {
  return (
    <Modal
      open={open}
      onClose={onClose}
      title={title}
      size="sm"
      footer={
        <div className="pp-confirm-actions">
          <Button variant="outline" onClick={onClose} disabled={loading}>
            {cancelLabel}
          </Button>
          <Button
            variant={variant === "danger" ? "danger" : "primary"}
            onClick={onConfirm}
            loading={loading}
          >
            {confirmLabel}
          </Button>
        </div>
      }
    >
      {message ? <p className="pp-confirm-message">{message}</p> : null}
    </Modal>
  );
}

export default ConfirmDialog;
