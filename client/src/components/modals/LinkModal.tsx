import { useRef, useState, type FormEvent } from "react";
import { IconTile } from "@/components/board/IconTile";
import { AlertIcon, ImageIcon, TrashIcon } from "@/components/icons";
import { CustomSelect } from "@/components/common/CustomSelect";
import { Modal } from "@/components/modals/Modal";
import { cropSquareImage } from "@/lib/image";
import { isDeepLink, isWebUrl, normalizeWebUrl } from "@/lib/deepLink";
import { generateId } from "@/lib/id";
import type { BoardLink, Category, DeepLink, DeepLinkDevice } from "@/types";
import { useI18n } from "@/i18n";

const DEVICES: DeepLinkDevice[] = ["android", "ios", "desktop"];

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
    deepLinks: [],
  });
  const [saving, setSaving] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [temporaryIcon, setTemporaryIcon] = useState<string | null>(null);
  const [deepLinkOpen, setDeepLinkOpen] = useState(!!initial?.deepLinks.length);
  const iconInput = useRef<HTMLInputElement>(null);
  const change = <K extends keyof BoardLink>(key: K, value: BoardLink[K]) => {
    setError(null);
    setForm((current) => ({ ...current, [key]: value }));
  };
  const toggleDeepLink = (open: boolean) => {
    setError(null);
    setDeepLinkOpen(open);
    setForm((current) => ({
      ...current,
      deepLinks: open && current.deepLinks.length === 0
        ? [{ url: "", devices: [] }]
        : open ? current.deepLinks : [],
    }));
  };
  const changeDeepLink = (index: number, patch: Partial<DeepLink>) => {
    setError(null);
    setForm((current) => {
      const deepLinks = current.deepLinks.map((item, itemIndex) =>
        itemIndex === index ? { ...item, ...patch } : item,
      );
      return { ...current, deepLinks };
    });
  };
  const toggleDevice = (index: number, device: DeepLinkDevice) => {
    const deepLink = form.deepLinks[index];
    const devices = deepLink.devices.includes(device)
      ? deepLink.devices.filter((item) => item !== device)
      : [...deepLink.devices, device];
    changeDeepLink(index, { devices });
  };
  const addDeepLink = () => change("deepLinks", [...form.deepLinks, { url: "", devices: [] }]);
  const removeDeepLink = (index: number) => {
    const deepLinks = form.deepLinks.filter((_, itemIndex) => itemIndex !== index);
    change("deepLinks", deepLinks);
    if (deepLinks.length === 0) setDeepLinkOpen(false);
  };
  const changeUrl = (value: string) => {
    let domain = form.domain;
    try { domain = new URL(normalizeWebUrl(value)).hostname.replace(/^www\./, ""); } catch { /* incomplete input */ }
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
    const url = normalizeWebUrl(form.url.trim());
    if (!isWebUrl(url)) {
      setError(t("webUrlInvalid"));
      return;
    }
    const deepLinks = deepLinkOpen
      ? form.deepLinks.map((item) => ({ url: item.url.trim(), devices: item.devices }))
      : [];
    if (deepLinks.some((item) => !item.url)) {
      setError(t("deepLinkRequired"));
      return;
    }
    if (deepLinks.some((item) => !isDeepLink(item.url))) {
      setError(t("deepLinkInvalid"));
      return;
    }
    if (deepLinks.some((item) => item.devices.length === 0)) {
      setError(t("deepLinkScopeRequired"));
      return;
    }
    const devices = deepLinks.flatMap((item) => item.devices);
    if (new Set(devices).size !== devices.length) {
      setError(t("deepLinkDeviceConflict"));
      return;
    }
    setError(null);
    setSaving(true);
    try {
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
      const domain = form.domain?.trim() || null;
      await onSave({ ...form, title: capitalizeFirst(title), url, description: description ? capitalizeFirst(description) : null, domain, icon, deepLinks });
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
    <label className="form-row"><span>{t("webUrl")}</span><input className="text-input" autoFocus value={form.url} onChange={(event) => changeUrl(event.target.value)} placeholder="https://exemple.com" /></label>
    <div className="form-row deep-link-row">
      <label className="toggle-row"><span>{t("addDeepLink")}</span><input type="checkbox" checked={deepLinkOpen} onChange={(event) => toggleDeepLink(event.target.checked)} /></label>
      {deepLinkOpen && <>
        {form.deepLinks.map((deepLink, index) => <div className="deep-link-entry" key={index}>
          <div className="deep-link-line">
            <input className="text-input" value={deepLink.url} onChange={(event) => changeDeepLink(index, { url: event.target.value })} placeholder={t("deepLinkPlaceholder")} />
            {form.deepLinks.length > 1 && <button type="button" className="btn btn-danger btn-icon" title={t("removeDeepLink")} aria-label={t("removeDeepLink")} onClick={() => removeDeepLink(index)}><TrashIcon /></button>}
          </div>
          <div className="device-scope" role="group" aria-label={t("deepLinkScopeLabel")}>
            {DEVICES.map((device) => {
              const active = deepLink.devices.includes(device);
              return <button type="button" key={device} className={`device-chip${active ? " active" : ""}`} aria-pressed={active} title={t(device)} onClick={() => toggleDevice(index, device)}>{t(device)}</button>;
            })}
          </div>
        </div>)}
        <button type="button" className="upload-btn deep-link-add" onClick={addDeepLink}>{t("addAnotherDeepLink")}</button>
        <p className="field-help">{t("deepLinkHelp")}</p>
      </>}
    </div>
    <div className="row2">
      <label className="form-row"><span>{t("title")}</span><input className="text-input" value={form.title} onChange={(event) => change("title", event.target.value)} /></label>
      <div className="form-row"><span>{t("category")}</span><CustomSelect value={form.categoryId} options={categories.map((category) => ({ value: category.id, label: category.name }))} ariaLabel={t("category")} searchPlaceholder={t("selectSearch")} emptyLabel={t("noResults")} searchable={categories.length > 8} onChange={(categoryId) => change("categoryId", categoryId)} /></div>
    </div>
    <label className="form-row"><span>{t("description")}</span><input className="text-input" value={form.description ?? ""} onChange={(event) => change("description", event.target.value)} /></label>
    <label className="form-row"><span>{t("customLogo")}</span><input className="text-input" value={form.icon ?? ""} onChange={(event) => change("icon", event.target.value)} placeholder="https://..." /></label>
    <div className="icon-upload-row">
      <button type="button" className="upload-btn" disabled={uploading} onClick={() => iconInput.current?.click()}>
        <ImageIcon />{uploading ? t("preparing") : t("uploadImage")}
      </button>
      {form.icon && (
        <button type="button" className="btn btn-danger btn-icon icon-remove" title={t("removeImage")} aria-label={t("removeImage")} onClick={async () => {
          if (form.icon?.startsWith("/uploads/icons/")) {
            await onRemoveIcon(form.id, form.icon);
          }
          setTemporaryIcon(null);
          change("icon", null);
        }}><TrashIcon /></button>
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
    {error && <p className="form-error" role="alert"><AlertIcon /><span>{error}</span></p>}
    <div className="modal-actions">{onDelete && <button type="button" className="btn btn-danger btn-icon" title={t("delete")} aria-label={t("delete")} onClick={onDelete}><TrashIcon /></button>}<button type="button" className="btn" onClick={() => void close()}>{t("cancel")}</button><button className="btn btn-primary" disabled={saving || uploading || !form.title.trim() || !form.url.trim()}>{saving ? t("saving") : t("save")}</button></div>
  </form></Modal>;
}
