import { useRef, useState, type FormEvent } from "react";
import { IconTile } from "@/components/board/IconTile";
import { CustomSelect } from "@/components/common/CustomSelect";
import { Modal } from "@/components/modals/Modal";
import { cropSquareImage } from "@/lib/image";
import { safeHref } from "@/lib/deepLink";
import { generateId } from "@/lib/id";
import type { BoardLink, Category, Device } from "@/types";
import { useI18n } from "@/i18n";

const DEVICES: Device[] = ["mobile", "tablet", "desktop"];

const capitalizeFirst = (value: string) =>
  value ? value.charAt(0).toUpperCase() + value.slice(1) : value;

export function LinkModal({
  initial,
  categories,
  defaultCategoryId,
  onClose,
  onSave,
  onDelete,
  onUploadIcon,
  onRemoveIcon,
  onFetchIconSource,
}: {
  initial?: BoardLink; categories: Category[]; defaultCategoryId: string;
  onClose: () => void; onSave: (link: BoardLink) => Promise<void>;
  onDelete?: () => void;
  onUploadIcon: (id: string, image: Blob) => Promise<string>;
  onRemoveIcon: (id: string, url?: string) => Promise<void>;
  onFetchIconSource: (url: string) => Promise<Blob>;
}) {
  const { t } = useI18n();
  const [form, setForm] = useState<BoardLink>(initial ?? {
    id: generateId(), categoryId: defaultCategoryId, title: "",
    description: "", url: "", domain: "", icon: "", position: 0,
    deepLink: "", deepLinkScope: null,
  });
  const [saving, setSaving] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [temporaryIcon, setTemporaryIcon] = useState<string | null>(null);
  const [deepLinkOpen, setDeepLinkOpen] = useState(!!initial?.deepLink);
  const iconInput = useRef<HTMLInputElement>(null);
  const change = <K extends keyof BoardLink>(key: K, value: BoardLink[K]) => {
    setError(null);
    setForm((current) => ({ ...current, [key]: value }));
  };
  const toggleDeepLink = (open: boolean) => {
    setError(null);
    setDeepLinkOpen(open);
    if (!open) setForm((current) => ({ ...current, deepLink: "", deepLinkScope: null }));
  };
  const toggleDevice = (device: Device) => {
    setError(null);
    setForm((current) => {
      const scope = current.deepLinkScope ?? [];
      const next = scope.includes(device) ? scope.filter((item) => item !== device) : [...scope, device];
      return { ...current, deepLinkScope: next.length ? next : null };
    });
  };
  const changeUrl = (value: string) => {
    let domain = form.domain;
    try { domain = new URL(/^[a-zA-Z][a-zA-Z0-9+.-]*:/.test(value) ? value : `https://${value}`).hostname.replace(/^www\./, ""); } catch { /* incomplete input */ }
    setForm((current) => ({ ...current, url: value, domain }));
  };
  const submit = async (event: FormEvent) => {
    event.preventDefault();
    const title = form.title.trim();
    const description = form.description?.trim() ?? "";
    if (!title || !form.url.trim()) return;
    // Règle de format : pas de parenthèses (réservées à la description dans l'export).
    if (/[()]/.test(title) || /[()]/.test(description)) {
      setError(t("noParentheses"));
      return;
    }
    const deepLink = deepLinkOpen ? form.deepLink?.trim() || null : null;
    const deepLinkScope = deepLink ? form.deepLinkScope : null;
    if (deepLink && !safeHref(deepLink)) {
      setError(t("deepLinkInvalid"));
      return;
    }
    if (deepLink && (!deepLinkScope || deepLinkScope.length === 0)) {
      setError(t("deepLinkScopeRequired"));
      return;
    }
    setError(null);
    setSaving(true);
    try {
      const url = /^[a-zA-Z][a-zA-Z0-9+.-]*:/.test(form.url) ? form.url : `https://${form.url}`;
      let icon = form.icon?.trim() || null;
      // Le logo distant suit le même recadrage WebP que les fichiers locaux.
      if (icon && /^https?:\/\//i.test(icon)) {
        try {
          const source = await onFetchIconSource(icon);
          const image = await cropSquareImage(source);
          icon = await onUploadIcon(form.id, image);
        } catch {
          setError(t("remoteLogoFailed"));
          return;
        }
      }
      if (temporaryIcon && temporaryIcon !== icon) {
        await onRemoveIcon(form.id, temporaryIcon);
        setTemporaryIcon(null);
      }
      // Ne pas calculer le domaine si l'URL utilise un schéma personnalisé (pas http/https).
      const domain = /^[a-zA-Z][a-zA-Z0-9+.-]*:/.test(form.url) && !/^https?:\/\//i.test(form.url) ? null : form.domain?.trim() || null;
      await onSave({ ...form, title: capitalizeFirst(title), url, description: description ? capitalizeFirst(description) : null, domain, icon, deepLink, deepLinkScope });
    } finally { setSaving(false); }
  };
  const close = async () => {
    if (temporaryIcon) {
      await onRemoveIcon(form.id, temporaryIcon);
    }
    onClose();
  };
  return <Modal onClose={() => void close()}><form onSubmit={submit}>
    <div className="modal-kicker">{initial ? t("modification") : t("newLink")}</div>
    <h3>{initial ? t("editLink") : t("addLink")}</h3>
    <p className="modal-sub">{t("linkDetails")}</p>
    <div className="link-preview"><IconTile link={form} /><div className="link-preview-content"><strong>{form.title || t("linkPreview")}</strong><span>{form.description || form.domain || t("shortDescription")}</span></div></div>
    <label className="form-row"><span>URL</span><input className="text-input" autoFocus value={form.url} onChange={(event) => changeUrl(event.target.value)} placeholder="https://exemple.com" /></label>
    <div className="row2">
      <label className="form-row"><span>{t("title")}</span><input className="text-input" value={form.title} onChange={(event) => change("title", event.target.value)} /></label>
      <div className="form-row"><span>{t("category")}</span><CustomSelect value={form.categoryId} options={categories.map((category) => ({ value: category.id, label: category.name }))} ariaLabel={t("category")} searchPlaceholder={t("selectSearch")} emptyLabel={t("noResults")} searchable={categories.length > 8} onChange={(categoryId) => change("categoryId", categoryId)} /></div>
    </div>
    <label className="form-row"><span>{t("description")}</span><input className="text-input" value={form.description ?? ""} onChange={(event) => change("description", event.target.value)} /></label>
    <label className="form-row"><span>{t("customLogo")}</span><input className="text-input" value={form.icon ?? ""} onChange={(event) => change("icon", event.target.value)} placeholder="https://..." /></label>
    <div className="icon-upload-row">
      <button type="button" className="upload-btn" disabled={uploading} onClick={() => iconInput.current?.click()}>
        {uploading ? t("preparing") : t("uploadImage")}
      </button>
      {form.icon && (
        <button type="button" className="btn btn-danger icon-remove" onClick={async () => {
          if (form.icon?.startsWith("/uploads/icons/")) {
            await onRemoveIcon(form.id, form.icon);
          }
          setTemporaryIcon(null);
          change("icon", null);
        }}>{t("removeImage")}</button>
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
    <p className="field-help">{t("cropHelp")}</p>
    <div className="form-row deep-link-row">
      <label className="toggle-row"><span>{t("addDeepLink")}</span><input type="checkbox" checked={deepLinkOpen} onChange={(event) => toggleDeepLink(event.target.checked)} /></label>
      {deepLinkOpen && <>
        <input className="text-input deep-link-input" value={form.deepLink ?? ""} onChange={(event) => change("deepLink", event.target.value)} placeholder={t("deepLinkPlaceholder")} />
        <div className="device-scope" role="group" aria-label={t("addDeepLink")}>
          {DEVICES.map((device) => {
            const active = form.deepLinkScope?.includes(device) ?? false;
            return <button type="button" key={device} className={`device-chip${active ? " active" : ""}`} aria-pressed={active} onClick={() => toggleDevice(device)}>{t(device)}</button>;
          })}
        </div>
        <p className="field-help">{t("deepLinkHelp")}</p>
      </>}
    </div>
    {error && <p className="form-error" role="alert">{error}</p>}
    <div className="modal-actions">{onDelete && <button type="button" className="btn btn-danger" onClick={onDelete}>{t("delete")}</button>}<button type="button" className="btn" onClick={() => void close()}>{t("cancel")}</button><button className="btn btn-primary" disabled={saving || uploading || !form.title.trim() || !form.url.trim()}>{saving ? t("saving") : t("save")}</button></div>
  </form></Modal>;
}
