import { useEffect, useRef, useState } from "react";
import { resolveAssetUrl } from "@/api";
import { CheckIcon, CloseIcon } from "@/components/icons";
import { BrandingUpload } from "@/components/settings/BrandingUpload";
import { Field, Segment } from "@/components/settings/SettingsFields";
import { accents, backgrounds } from "@/presets";
import type { Settings } from "@/types";

export function SettingsPanel({
  open,
  settings,
  onClose,
  onSave,
  onUpload,
  onUploadLogo,
}: {
  open: boolean; settings: Settings; onClose: () => void;
  onSave: (settings: Settings) => Promise<void>;
  onUpload: (theme: Settings["theme"], file: File) => Promise<string>;
  onUploadLogo: (image: Blob) => Promise<string>;
}) {
  const [draft, setDraft] = useState(settings);
  const [saving, setSaving] = useState(false);
  const [uploading, setUploading] = useState(false);
  const fileInput = useRef<HTMLInputElement>(null);
  useEffect(() => setDraft(settings), [settings, open]);
  const patch = (value: Partial<Settings>) => setDraft((current) => ({ ...current, ...value }));
  const theme = draft.theme;
  const bgKey = theme === "dark" ? "darkBgValue" : "lightBgValue";
  const bgTypeKey = theme === "dark" ? "darkBgType" : "lightBgType";
  const imageSource = resolveAssetUrl(draft[bgKey]);
  return <>
    <div className={`scrim ${open ? "open" : ""}`} onClick={onClose} />
    <aside className={`panel ${open ? "open" : ""}`}>
      <div className="panel-head"><div><span>Personnalisation</span><h2>Réglages</h2></div><button className="icon-btn compact" onClick={onClose}><CloseIcon /></button></div>
      <div className="panel-body">
        <Field label="Nom du tableau"><input className="text-input" value={draft.title} onChange={(event) => patch({ title: event.target.value })} /></Field>
        <Field label="Description"><input className="text-input" value={draft.description} onChange={(event) => patch({ description: event.target.value })} maxLength={80} /></Field>
        <Field label="Logo (tableau et favicon)">
          <BrandingUpload value={draft.logo} onUpload={onUploadLogo} onChange={(value) => patch({ logo: value })} />
        </Field>
        <Field label="Apparence"><Segment options={[["light", "Jour"], ["dark", "Nuit"]]} value={draft.theme} onChange={(value) => patch({ theme: value as Settings["theme"] })} /></Field>
        <Field label="Couleur d'accent"><div className="swatches">{accents.map((accent) => <button key={accent.id} className={`swatch ${draft.accent === accent.id ? "active" : ""}`} style={{ background: accent.css }} onClick={() => patch({ accent: accent.id })} title={accent.name}>{draft.accent === accent.id && <CheckIcon />}</button>)}</div></Field>
        <Field label={`Fond du mode ${theme === "dark" ? "nuit" : "jour"}`}>
          <div className="preset-grid">{backgrounds[theme].map((item) => <button key={item.id} className={`preset ${draft[bgKey] === item.id ? "active" : ""}`} style={{ background: item.css }} onClick={() => patch({ [bgKey]: item.id, [bgTypeKey]: "gradient" })}><span>{item.name}</span></button>)}</div>
          <button className="upload-btn" disabled={uploading} onClick={() => fileInput.current?.click()}>
            {uploading ? "Téléchargement..." : "Télécharger une image"}
          </button>
          <input
            ref={fileInput}
            type="file"
            accept="image/jpeg,image/png,image/webp,image/gif"
            hidden
            onChange={async (event) => {
              const file = event.target.files?.[0];
              if (!file) return;
              setUploading(true);
              try {
                const url = await onUpload(theme, file);
                patch({ [bgKey]: url, [bgTypeKey]: "image" });
              } finally {
                setUploading(false);
                event.target.value = "";
              }
            }}
          />
          {draft[bgTypeKey] === "image" && draft[bgKey] && (
            <div className="background-preview" style={{ backgroundImage: `url("${imageSource}")` }} />
          )}
        </Field>
        <Field label={`Opacité ${Math.round((theme === "dark" ? draft.darkOverlay : draft.lightOverlay) * 100)}%`}><input type="range" min="0" max="100" value={(theme === "dark" ? draft.darkOverlay : draft.lightOverlay) * 100} onChange={(event) => patch(theme === "dark" ? { darkOverlay: Number(event.target.value) / 100 } : { lightOverlay: Number(event.target.value) / 100 })} /></Field>
        <Field label="Style des cartes"><Segment options={[["glass", "Verre"], ["solid", "Opaque"]]} value={draft.cardStyle} onChange={(value) => patch({ cardStyle: value as Settings["cardStyle"] })} /></Field>
        <label className="toggle-row"><span>Afficher l’horloge</span><input type="checkbox" checked={draft.showClock} onChange={(event) => patch({ showClock: event.target.checked })} /></label>
      </div>
      <div className="panel-footer"><button className="btn" onClick={onClose}>Annuler</button><button className="btn btn-primary" disabled={saving} onClick={async () => { setSaving(true); try { await onSave(draft); onClose(); } finally { setSaving(false); } }}>{saving ? "Enregistrement..." : "Enregistrer"}</button></div>
    </aside>
  </>;
}
