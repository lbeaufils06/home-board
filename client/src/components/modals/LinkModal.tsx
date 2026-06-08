import { useRef, useState, type FormEvent } from "react";
import { IconTile } from "@/components/board/IconTile";
import { Modal } from "@/components/modals/Modal";
import { cropSquareImage } from "@/lib/image";
import { generateId } from "@/lib/id";
import type { BoardLink, Category } from "@/types";

export function LinkModal({
  initial,
  categories,
  defaultCategoryId,
  onClose,
  onSave,
  onDelete,
  onUploadIcon,
  onRemoveIcon,
}: {
  initial?: BoardLink; categories: Category[]; defaultCategoryId: string;
  onClose: () => void; onSave: (link: BoardLink) => Promise<void>;
  onDelete?: () => Promise<void>;
  onUploadIcon: (id: string, image: Blob) => Promise<string>;
  onRemoveIcon: (id: string, url?: string) => Promise<void>;
}) {
  const [form, setForm] = useState<BoardLink>(initial ?? {
    id: generateId(), categoryId: defaultCategoryId, title: "",
    description: "", url: "", domain: "", icon: "", position: 0,
  });
  const [saving, setSaving] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [temporaryIcon, setTemporaryIcon] = useState<string | null>(null);
  const iconInput = useRef<HTMLInputElement>(null);
  const change = <K extends keyof BoardLink>(key: K, value: BoardLink[K]) => setForm((current) => ({ ...current, [key]: value }));
  const changeUrl = (value: string) => {
    let domain = form.domain;
    try { domain = new URL(/^https?:\/\//.test(value) ? value : `https://${value}`).hostname.replace(/^www\./, ""); } catch { /* incomplete input */ }
    setForm((current) => ({ ...current, url: value, domain }));
  };
  const submit = async (event: FormEvent) => {
    event.preventDefault();
    if (!form.title.trim() || !form.url.trim()) return;
    setSaving(true);
    try {
      const url = /^https?:\/\//.test(form.url) ? form.url : `https://${form.url}`;
      if (temporaryIcon && form.icon !== temporaryIcon) {
        await onRemoveIcon(form.id, temporaryIcon);
        setTemporaryIcon(null);
      }
      await onSave({ ...form, title: form.title.trim(), url, description: form.description?.trim() || null, domain: form.domain?.trim() || null, icon: form.icon?.trim() || null });
    } finally { setSaving(false); }
  };
  const close = async () => {
    if (temporaryIcon) {
      await onRemoveIcon(form.id, temporaryIcon);
    }
    onClose();
  };
  return <Modal onClose={() => void close()}><form onSubmit={submit}>
    <div className="modal-kicker">{initial ? "Modification" : "Nouveau raccourci"}</div>
    <h3>{initial ? "Modifier le lien" : "Ajouter un lien"}</h3>
    <p className="modal-sub">Renseignez l’adresse et quelques détails utiles.</p>
    <div className="link-preview"><IconTile link={form} /><div className="link-preview-content"><strong>{form.title || "Aperçu du lien"}</strong><span>{form.description || form.domain || "Description courte"}</span></div></div>
    <label className="form-row"><span>URL</span><input className="text-input" autoFocus value={form.url} onChange={(event) => changeUrl(event.target.value)} placeholder="https://exemple.com" /></label>
    <div className="row2">
      <label className="form-row"><span>Titre</span><input className="text-input" value={form.title} onChange={(event) => change("title", event.target.value)} /></label>
      <label className="form-row"><span>Catégorie</span><select className="text-input" value={form.categoryId} onChange={(event) => change("categoryId", event.target.value)}>{categories.map((category) => <option key={category.id} value={category.id}>{category.name}</option>)}</select></label>
    </div>
    <label className="form-row"><span>Description</span><input className="text-input" value={form.description ?? ""} onChange={(event) => change("description", event.target.value)} /></label>
    <label className="form-row"><span>Logo personnalisé (URL optionnelle)</span><input className="text-input" value={form.icon ?? ""} onChange={(event) => change("icon", event.target.value)} placeholder="https://..." /></label>
    <div className="icon-upload-row">
      <button type="button" className="upload-btn" disabled={uploading} onClick={() => iconInput.current?.click()}>
        {uploading ? "Préparation..." : "Télécharger une image"}
      </button>
      {form.icon && (
        <button type="button" className="btn btn-danger icon-remove" onClick={async () => {
          if (form.icon?.startsWith("/uploads/icons/")) {
            await onRemoveIcon(form.id, form.icon);
          }
          setTemporaryIcon(null);
          change("icon", null);
        }}>Supprimer l’image</button>
      )}
    </div>
    <input
      ref={iconInput}
      type="file"
      accept="image/jpeg,image/png,image/webp"
      hidden
      onChange={async (event) => {
        const file = event.target.files?.[0];
        if (!file) return;
        setUploading(true);
        try {
          if (temporaryIcon) {
            await onRemoveIcon(form.id, temporaryIcon);
          }
          const image = await cropSquareImage(file);
          const url = await onUploadIcon(form.id, image);
          setTemporaryIcon(url);
          change("icon", url);
        } finally {
          setUploading(false);
          event.target.value = "";
        }
      }}
    />
    <p className="field-help">L’image est recadrée automatiquement au centre en format carré.</p>
    <div className="modal-actions">{onDelete && <button type="button" className="btn btn-danger" onClick={onDelete}>Supprimer</button>}<button type="button" className="btn" onClick={() => void close()}>Annuler</button><button className="btn btn-primary" disabled={saving || uploading || !form.title.trim() || !form.url.trim()}>{saving ? "Enregistrement..." : "Enregistrer"}</button></div>
  </form></Modal>;
}
