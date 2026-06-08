import { useState } from "react";
import { Modal } from "@/components/modals/Modal";
import { useI18n } from "@/i18n";

export type ConfirmRequest = {
  title: string; message: string; confirmLabel?: string;
  onConfirm: () => Promise<void>;
};

export function ConfirmModal({ title, message, confirmLabel, onConfirm, onClose }: ConfirmRequest & {
  onClose: () => void;
}) {
  const { t } = useI18n();
  const [busy, setBusy] = useState(false);
  const confirm = async () => {
    setBusy(true);
    try { await onConfirm(); } finally { setBusy(false); }
  };
  return <Modal onClose={busy ? () => {} : onClose}>
    <div className="modal-kicker">{t("confirmation")}</div>
    <h3>{title}</h3>
    <p className="modal-sub">{message}</p>
    <div className="modal-actions">
      <button type="button" className="btn" onClick={onClose} disabled={busy}>{t("cancel")}</button>
      <button type="button" className="btn btn-danger" autoFocus onClick={() => void confirm()} disabled={busy}>{busy ? t("deleting") : (confirmLabel ?? t("delete"))}</button>
    </div>
  </Modal>;
}
