import { useState } from "react";
import { Modal } from "@/components/modals/Modal";

export function ConfirmModal({ title, message, confirmLabel = "Supprimer", onConfirm, onClose }: {
  title: string; message: string; confirmLabel?: string;
  onConfirm: () => Promise<void>; onClose: () => void;
}) {
  const [busy, setBusy] = useState(false);
  const confirm = async () => {
    setBusy(true);
    try { await onConfirm(); } finally { setBusy(false); }
  };
  return <Modal onClose={busy ? () => {} : onClose}>
    <div className="modal-kicker">Confirmation</div>
    <h3>{title}</h3>
    <p className="modal-sub">{message}</p>
    <div className="modal-actions">
      <button type="button" className="btn" onClick={onClose} disabled={busy}>Annuler</button>
      <button type="button" className="btn btn-danger" autoFocus onClick={() => void confirm()} disabled={busy}>{busy ? "Suppression..." : confirmLabel}</button>
    </div>
  </Modal>;
}
