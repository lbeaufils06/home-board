import { useState, type FormEvent } from "react";
import { Modal } from "@/components/modals/Modal";
import { useI18n } from "@/i18n";

export function NameModal({ kind, initial, onClose, onSave }: {
  kind: "page" | "category"; initial?: string; onClose: () => void; onSave: (name: string) => Promise<void>;
}) {
  const { t } = useI18n();
  const [name, setName] = useState(initial ?? "");
  const [saving, setSaving] = useState(false);
  const submit = async (event: FormEvent) => {
    event.preventDefault();
    if (!name.trim()) return;
    setSaving(true);
    try { await onSave(name.trim()); } finally { setSaving(false); }
  };
  return <Modal onClose={onClose}><form onSubmit={submit}>
    <div className="modal-kicker">{initial ? t("modification") : t("creation")}</div>
    <h3>{initial ? (kind === "page" ? t("renamePage") : t("renameCategory")) : (kind === "page" ? t("addPage") : t("addCategory"))}</h3>
    <p className="modal-sub">{t("shortNameHelp")}</p>
    <label className="form-row"><span>{t("name")}</span><input className="text-input" autoFocus value={name} onChange={(event) => setName(event.target.value)} /></label>
    <div className="modal-actions"><button type="button" className="btn" onClick={onClose}>{t("cancel")}</button><button className="btn btn-primary" disabled={saving || !name.trim()}>{saving ? t("saving") : t("save")}</button></div>
  </form></Modal>;
}
