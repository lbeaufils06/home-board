import { useState, type FormEvent } from "react";
import { Modal } from "@/components/modals/Modal";

export function NameModal({ kind, initial, onClose, onSave }: {
  kind: "page" | "category"; initial?: string; onClose: () => void; onSave: (name: string) => Promise<void>;
}) {
  const [name, setName] = useState(initial ?? "");
  const [saving, setSaving] = useState(false);
  const submit = async (event: FormEvent) => {
    event.preventDefault();
    if (!name.trim()) return;
    setSaving(true);
    try { await onSave(name.trim()); } finally { setSaving(false); }
  };
  return <Modal onClose={onClose}><form onSubmit={submit}>
    <div className="modal-kicker">{initial ? "Modification" : "Création"}</div>
    <h3>{initial ? "Renommer" : "Ajouter"} {kind === "page" ? "une page" : "une catégorie"}</h3>
    <p className="modal-sub">Choisissez un nom court et facile à reconnaître.</p>
    <label className="form-row"><span>Nom</span><input className="text-input" autoFocus value={name} onChange={(event) => setName(event.target.value)} /></label>
    <div className="modal-actions"><button type="button" className="btn" onClick={onClose}>Annuler</button><button className="btn btn-primary" disabled={saving || !name.trim()}>{saving ? "Enregistrement..." : "Enregistrer"}</button></div>
  </form></Modal>;
}
