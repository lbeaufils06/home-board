import { useEffect, useMemo, useRef, useState, type FormEvent, type ReactNode } from "react";
import { accents, backgrounds } from "./data";
import { CheckIcon, CloseIcon, GearIcon, LockIcon, MoonIcon, PencilIcon, PlusIcon, SearchIcon, SunIcon, TrashIcon, UnlockIcon } from "./icons";
import type { BoardLink, Category, Page, Settings } from "./types";
import type { DnD } from "./dnd";
import { generateId } from "./utils";
import { resolveAssetUrl } from "./api";
import { cropSquareImage } from "./image";

export function Topbar({ settings, query, onQuery, locked, onToggleLock, onTheme, onSettings }: {
  settings: Settings; query: string; onQuery: (value: string) => void;
  locked: boolean; onToggleLock: () => void; onTheme: () => void; onSettings: () => void;
}) {
  return <header className="topbar">
    <div className="brand">
      {settings.logo
        ? <img className="brand-mark brand-logo" src={resolveAssetUrl(settings.logo)} alt={settings.title} />
        : <div className="brand-mark">{settings.title.charAt(0).toLowerCase() || "h"}</div>}
      <div><div className="brand-name">{settings.title}</div><div className="brand-sub">{settings.description}</div></div>
    </div>
    <label className="search"><SearchIcon /><input value={query} onChange={(event) => onQuery(event.target.value)} placeholder="Rechercher un lien..." /></label>
    <div className="controls">
      <button className={`icon-btn${locked ? "" : " accent"}`} title={locked ? "Déverrouiller l’édition" : "Verrouiller l’édition"} onClick={onToggleLock}>{locked ? <LockIcon /> : <UnlockIcon />}</button>
      <button className="icon-btn" title="Changer de thème" onClick={onTheme}>{settings.theme === "dark" ? <MoonIcon /> : <SunIcon />}</button>
      <button className="icon-btn" title="Réglages" onClick={onSettings}><GearIcon /></button>
    </div>
  </header>;
}

export function Hero({ visible }: { visible: boolean }) {
  const [now, setNow] = useState(new Date());
  useEffect(() => {
    if (!visible) return;
    const timer = window.setInterval(() => setNow(new Date()), 1000);
    return () => window.clearInterval(timer);
  }, [visible]);
  if (!visible) return null;
  return <section className="hero">
    <div className="hero-clock">{now.toLocaleTimeString("fr-FR", { hour: "2-digit", minute: "2-digit" })}</div>
    <div className="hero-date">{now.toLocaleDateString("fr-FR", { weekday: "long", day: "numeric", month: "long", year: "numeric" })}</div>
  </section>;
}

export function Tabs({ pages, activeId, editable, dnd, draggingPageId, onSelect, onAdd, onEdit, onDelete }: {
  pages: Page[]; activeId: string | null; editable: boolean; dnd: DnD; draggingPageId: string | null;
  onSelect: (id: string) => void; onAdd: () => void; onEdit: (page: Page) => void; onDelete: (page: Page) => void;
}) {
  return <nav className="tabs">
    {pages.map((page) => <div
      key={page.id}
      data-page-tab={page.id}
      className={`tab${page.id === activeId ? " active" : ""}${draggingPageId === page.id ? " dnd-source" : ""}`}
      onClick={() => { if (!dnd.suppressClick()) onSelect(page.id); }}
      onDoubleClick={() => editable && onEdit(page)}
      onPointerDown={editable ? (event) => dnd.onTabPointerDown(event, page) : undefined}
    >
      <span>{page.name}</span>
      {editable && page.id === activeId && <button className="tab-close" title="Supprimer" onClick={(event) => { event.stopPropagation(); onDelete(page); }}><CloseIcon /></button>}
    </div>)}
    {editable && <button className="tab-add" title="Nouvelle page" onClick={onAdd}><PlusIcon /></button>}
  </nav>;
}

function hue(text: string) {
  return [...text].reduce((sum, char) => (sum * 31 + char.charCodeAt(0)) % 360, 0);
}
function initials(text: string) {
  const parts = text.trim().split(/[\s._-]+/).filter(Boolean);
  return (parts.length > 1 ? parts[0][0] + parts[1][0] : parts[0]?.slice(0, 2) || "?").toUpperCase();
}

export function IconTile({ link }: { link: BoardLink }) {
  const [failed, setFailed] = useState(false);
  const source = link.icon
    ? resolveAssetUrl(link.icon)
    : link.domain
      ? `https://www.google.com/s2/favicons?domain=${encodeURIComponent(link.domain)}&sz=128`
      : null;
  useEffect(() => setFailed(false), [source]);
  return <div className="tile">{source && !failed
    ? <img src={source} alt="" onError={() => setFailed(true)} />
    : <div className="tile-letter" style={{ background: `linear-gradient(145deg, oklch(.68 .16 ${hue(link.title)}), oklch(.47 .16 ${(hue(link.title) + 45) % 360}))` }}>{initials(link.title)}</div>}
  </div>;
}

export function LinkCard({ link, editable, dnd, isSource, onEdit }: {
  link: BoardLink; editable: boolean; dnd: DnD; isSource: boolean; onEdit: (link: BoardLink) => void;
}) {
  return <a
    className={`card${isSource ? " dnd-source" : ""}`}
    href={link.url}
    target="_blank"
    rel="noreferrer"
    draggable={false}
    onPointerDown={editable ? (event) => dnd.onCardPointerDown(event, link.categoryId, link) : undefined}
    onClick={(event) => {
      if (dnd.suppressClick()) { event.preventDefault(); return; }
      if (editable) { event.preventDefault(); onEdit(link); }
    }}
  >
    <IconTile link={link} />
    <div className="card-body"><div className="card-title">{link.title}</div>{link.description && <div className="card-desc">{link.description}</div>}</div>
    {editable && <button className="card-edit" title="Modifier" onPointerDown={(event) => event.stopPropagation()} onClick={(event) => { event.preventDefault(); event.stopPropagation(); onEdit(link); }}><PencilIcon /></button>}
  </a>;
}

export function CategorySection({ category, links, query, editable, dnd, draggingId, draggingCatId, onAdd, onEditCategory, onDeleteCategory, onEditLink }: {
  category: Category; links: BoardLink[]; query: string; editable: boolean; dnd: DnD;
  draggingId: string | null; draggingCatId: string | null; onAdd: (category: Category) => void;
  onEditCategory: (category: Category) => void; onDeleteCategory: (category: Category) => void;
  onEditLink: (link: BoardLink) => void;
}) {
  const filtered = useMemo(() => {
    const value = query.trim().toLowerCase();
    const ordered = [...links].sort((a, b) => a.position - b.position);
    return value ? ordered.filter((link) => `${link.title} ${link.description ?? ""}`.toLowerCase().includes(value)) : ordered;
  }, [links, query]);
  if (query && filtered.length === 0) return null;
  return <section className={`section${draggingCatId === category.id ? " cat-dragging" : ""}`} data-cat={category.id}>
    <div className="section-head">
      <h2
        className={editable ? "draggable" : ""}
        title={editable ? "Glisser pour déplacer" : undefined}
        onPointerDown={editable ? (event) => dnd.onCatPointerDown(event, category) : undefined}
      >{category.name}</h2>
      <span className="section-count">{query ? filtered.length : links.length}</span><div className="section-line" />
      {editable && <>
        <button className="sec-tool" title="Renommer" onClick={() => onEditCategory(category)}><PencilIcon /></button>
        <button className="sec-tool danger" title="Supprimer" onClick={() => onDeleteCategory(category)}><TrashIcon /></button>
        <button className="section-add" onClick={() => onAdd(category)}><PlusIcon /> Ajouter</button>
      </>}
    </div>
    <div className="grid" data-cat-grid={category.id}>
      {filtered.map((link) => <LinkCard key={link.id} link={link} editable={editable} dnd={dnd} isSource={draggingId === link.id} onEdit={onEditLink} />)}
      {editable && !query && <button className="add-card" onClick={() => onAdd(category)}><PlusIcon /> Nouveau lien</button>}
    </div>
  </section>;
}

function Modal({ children, onClose }: { children: ReactNode; onClose: () => void }) {
  return <div className="modal-wrap open"><div className="modal-scrim" onClick={onClose} /><div className="modal">{children}</div></div>;
}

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
    <div className="link-preview"><IconTile link={form} /><div><strong>{form.title || "Aperçu du lien"}</strong><span>{form.description || form.domain || "Description courte"}</span></div></div>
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

function BrandingUpload({ value, onUpload, onChange }: {
  value: string; onUpload: (image: Blob) => Promise<string>; onChange: (value: string) => void;
}) {
  const [uploading, setUploading] = useState(false);
  const input = useRef<HTMLInputElement>(null);
  return <div className="branding-upload">
    {value && <img className="branding-preview" src={resolveAssetUrl(value)} alt="" />}
    <button type="button" className="upload-btn" disabled={uploading} onClick={() => input.current?.click()}>
      {uploading ? "Préparation..." : value ? "Remplacer l’image" : "Télécharger une image"}
    </button>
    {value && <button type="button" className="btn btn-danger" onClick={() => onChange("")}>Retirer</button>}
    <input
      ref={input}
      type="file"
      accept="image/jpeg,image/png,image/webp"
      hidden
      onChange={async (event) => {
        const file = event.target.files?.[0];
        if (!file) return;
        setUploading(true);
        try {
          const image = await cropSquareImage(file);
          onChange(await onUpload(image));
        } finally {
          setUploading(false);
          event.target.value = "";
        }
      }}
    />
    <p className="field-help">L’image est recadrée au centre en format carré, puis utilisée comme logo du tableau et comme favicon de la page.</p>
  </div>;
}

function Field({ label, children }: { label: string; children: ReactNode }) {
  return <div className="field"><span className="field-label">{label}</span>{children}</div>;
}
function Segment({ options, value, onChange }: { options: [string, string][]; value: string; onChange: (value: string) => void }) {
  return <div className="seg">{options.map(([key, label]) => <button key={key} className={value === key ? "active" : ""} onClick={() => onChange(key)}>{label}</button>)}</div>;
}
