import { useEffect, useRef, useState, type ChangeEvent } from "react";
import { resolveAssetUrl } from "@/api";
import { CustomSelect } from "@/components/common/CustomSelect";
import { CheckIcon, CloseIcon } from "@/components/icons";
import { BrandingUpload } from "@/components/settings/BrandingUpload";
import { Field, Section, Segment } from "@/components/settings/SettingsFields";
import type { ConfirmRequest } from "@/components/modals/ConfirmModal";
import { accents, backgrounds, defaultSettings, timeZones } from "@/presets";
import { useI18n } from "@/i18n";
import type { ImportSummary, Settings } from "@/types";

// Choix de « max colonnes » par écran, de 1 à 20.
const COLUMN_OPTIONS = Array.from({ length: 20 }, (_, index) => ({
  value: String(index + 1),
  label: String(index + 1),
}));

const PERCENTAGE_WIDTH_OPTIONS = Array.from({ length: 10 }, (_, index) => ({
  value: String((index + 1) * 10),
  label: String((index + 1) * 10),
}));

const CARD_MIN_WIDTH_OPTIONS = Array.from({ length: 27 }, (_, index) => {
  const value = String(140 + index * 10);
  return { value, label: `${value} px` };
});

export function SettingsPanel({
  open,
  settings,
  requestConfirm,
  onClose,
  onSave,
  onUpload,
  onUploadLogo,
  onExportBookmarks,
  onImportBookmarks,
}: {
  open: boolean; settings: Settings; onClose: () => void;
  requestConfirm: (request: ConfirmRequest) => void;
  onSave: (settings: Settings) => Promise<void>;
  onUpload: (theme: Settings["theme"], file: File) => Promise<string>;
  onUploadLogo: (image: Blob) => Promise<string>;
  onExportBookmarks: () => Promise<string>;
  onImportBookmarks: (html: string) => Promise<ImportSummary>;
}) {
  const { t } = useI18n();
  const [draft, setDraft] = useState(settings);
  const [saveStatus, setSaveStatus] = useState<"idle" | "saving" | "saved" | "error">("idle");
  const [uploading, setUploading] = useState(false);
  // Orientation de l'image de fond, détectée au chargement : commande la
  // disposition (paysage → boutons dessous, portrait → boutons à côté).
  const [bgPortrait, setBgPortrait] = useState(false);
  const fileInput = useRef<HTMLInputElement>(null);
  const importInput = useRef<HTMLInputElement>(null);
  const panelBody = useRef<HTMLDivElement>(null);
  const draftRef = useRef(settings);
  const saveTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const saveChain = useRef<Promise<void>>(Promise.resolve());
  const saveVersion = useRef(0);
  const pendingSave = useRef(false);
  const [bookmarkBusy, setBookmarkBusy] = useState(false);
  const [bookmarkMessage, setBookmarkMessage] = useState<string | null>(null);
  // Accordéon : une seule section dépliée à la fois (« general » par défaut).
  const [openSection, setOpenSection] = useState("general");
  const toggleSection = (id: string) => setOpenSection((current) => (current === id ? "" : id));

  const persist = (next: Settings) => {
    if (!next.title.trim() || !next.description.trim()) {
      setSaveStatus("error");
      return Promise.resolve();
    }

    pendingSave.current = false;
    const version = ++saveVersion.current;
    setSaveStatus("saving");
    const task = saveChain.current
      .catch(() => undefined)
      .then(() => onSave(next));
    saveChain.current = task;

    return task.then(
      () => {
        if (version === saveVersion.current) setSaveStatus("saved");
      },
      () => {
        if (version === saveVersion.current) setSaveStatus("error");
      },
    );
  };

  const scheduleSave = (next: Settings, immediate: boolean) => {
    if (saveTimer.current) {
      clearTimeout(saveTimer.current);
      saveTimer.current = null;
    }
    pendingSave.current = true;
    setSaveStatus("saving");
    if (immediate) {
      void persist(next);
      return;
    }
    saveTimer.current = setTimeout(() => {
      saveTimer.current = null;
      void persist(next);
    }, 450);
  };

  const patch = (value: Partial<Settings>, immediate = false) => {
    const next = { ...draftRef.current, ...value };
    draftRef.current = next;
    setDraft(next);
    scheduleSave(next, immediate);
  };

  const close = async () => {
    if (saveTimer.current) {
      clearTimeout(saveTimer.current);
      saveTimer.current = null;
    }
    if (pendingSave.current) {
      await persist(draftRef.current);
    } else {
      await saveChain.current.catch(() => undefined);
    }
    onClose();
  };

  const handleExport = async () => {
    setBookmarkBusy(true);
    setBookmarkMessage(null);
    try {
      const html = await onExportBookmarks();
      const url = URL.createObjectURL(new Blob([html], { type: "text/html" }));
      const anchor = document.createElement("a");
      anchor.href = url;
      anchor.download = "home-board-bookmarks.html";
      anchor.click();
      URL.revokeObjectURL(url);
    } catch (error) {
      setBookmarkMessage(error instanceof Error ? error.message : "Échec de l’export");
    } finally {
      setBookmarkBusy(false);
    }
  };

  const handleImport = async (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;
    setBookmarkBusy(true);
    setBookmarkMessage(null);
    try {
      const summary = await onImportBookmarks(await file.text());
      setBookmarkMessage(
        `Import : ${summary.pages} page(s), ${summary.categories} catégorie(s), ` +
          `${summary.links} lien(s)` +
          (summary.skipped ? `, ${summary.skipped} ignoré(s)` : "") + ".",
      );
    } catch (error) {
      setBookmarkMessage(error instanceof Error ? error.message : "Échec de l’import");
    } finally {
      setBookmarkBusy(false);
      event.target.value = "";
    }
  };
  useEffect(() => {
    if (!open) {
      draftRef.current = settings;
      setDraft(settings);
      setSaveStatus("idle");
    }
  }, [settings, open]);
  // Remise en haut uniquement à l'ouverture du panneau : ne pas dépendre de
  // `settings`, sinon chaque sauvegarde (déclenchée par un clic sur une option)
  // re-scrollerait le panneau en haut.
  useEffect(() => {
    if (open) panelBody.current?.scrollTo({ top: 0 });
  }, [open]);
  useEffect(() => () => {
    if (saveTimer.current) clearTimeout(saveTimer.current);
  }, []);
  const theme = draft.theme;
  const bgKey = theme === "dark" ? "darkBgValue" : "lightBgValue";
  const bgTypeKey = theme === "dark" ? "darkBgType" : "lightBgType";
  const imageSource = resolveAssetUrl(draft[bgKey]);
  return <>
    <div className={`scrim ${open ? "open" : ""}`} onClick={() => void close()} />
    <aside className={`panel ${open ? "open" : ""}`}>
      <div className="panel-head">
        <div><span>{t("personalization")}</span><h2>{t("settings")}</h2></div>
        <div className="panel-head-actions">
          {saveStatus !== "idle" && <small className={`save-status ${saveStatus}`}>
            {saveStatus === "saving" ? t("saving") : saveStatus === "saved" ? t("saved") : t("saveFailed")}
          </small>}
          <button className="icon-btn compact" onClick={() => void close()}><CloseIcon /></button>
        </div>
      </div>
      <div className="panel-body" ref={panelBody}>
        <Section title={t("sectionGeneral")} open={openSection === "general"} onToggle={() => toggleSection("general")}>
        <Field label={t("boardName")}><input className="text-input" value={draft.title} onChange={(event) => patch({ title: event.target.value })} /></Field>
        <Field label={t("description")}><input className="text-input" value={draft.description} onChange={(event) => patch({ description: event.target.value })} maxLength={80} /></Field>
        <Field label={t("logo")}>
          <BrandingUpload value={draft.logo} requestConfirm={requestConfirm} onUpload={onUploadLogo} onChange={(value) => patch({ logo: value }, true)} />
        </Field>
        <Field label={t("language")}><Segment options={[["fr", t("french")], ["en", t("english")]]} value={draft.language} onChange={(value) => patch({ language: value as Settings["language"] }, true)} /></Field>
        <Field label={t("timeZone")}>
          <CustomSelect
            value={draft.timeZone}
            options={timeZones.map((timeZone) => ({ value: timeZone, label: timeZone }))}
            ariaLabel={t("timeZone")}
            searchPlaceholder={t("selectSearch")}
            emptyLabel={t("noResults")}
            searchable
            onChange={(timeZone) => patch({ timeZone }, true)}
          />
        </Field>
        </Section>
        <Section title={t("appearance")} open={openSection === "appearance"} onToggle={() => toggleSection("appearance")}>
        <Field label={t("themeMode")}><Segment options={[["light", t("day")], ["dark", t("night")]]} value={draft.theme} onChange={(value) => patch({ theme: value as Settings["theme"] }, true)} /></Field>
        <Field label={t("accentColor")}><div className="swatches">{accents.map((accent) => <button key={accent.id} className={`swatch ${draft.accent === accent.id ? "active" : ""}`} style={{ background: accent.css }} onClick={() => patch({ accent: accent.id }, true)} title={accent.name}>{draft.accent === accent.id && <CheckIcon />}</button>)}</div></Field>
        <Field label={theme === "dark" ? t("darkBackground") : t("lightBackground")}>
          <div className="preset-grid">{backgrounds[theme].map((item) => <button key={item.id} className={`preset ${draft[bgKey] === item.id ? "active" : ""}`} style={{ background: item.css }} onClick={() => patch({ [bgKey]: item.id, [bgTypeKey]: "gradient" }, true)}><span>{item.name}</span></button>)}</div>
          {draft[bgTypeKey] === "image" && draft[bgKey] ? (
            <div className={`background-editor ${bgPortrait ? "portrait" : "landscape"}`}>
              <img
                className="background-full"
                src={imageSource}
                alt="Fond d’écran actuel"
                onLoad={(event) => setBgPortrait(event.currentTarget.naturalHeight > event.currentTarget.naturalWidth)}
              />
              <div className="background-actions">
                <button type="button" className="upload-btn" disabled={uploading} onClick={() => fileInput.current?.click()}>
                  {uploading ? t("uploading") : t("replaceImage")}
                </button>
                <button type="button" className="btn btn-danger" onClick={() => requestConfirm({
                  title: t("removeBackground"),
                  message: t("removeBackgroundText"),
                  confirmLabel: t("remove"),
                  onConfirm: async () => patch({ [bgKey]: backgrounds[theme][0].id, [bgTypeKey]: "gradient" }, true),
                })}>{t("remove")}</button>
              </div>
            </div>
          ) : (
            <button type="button" className="upload-btn" disabled={uploading} onClick={() => fileInput.current?.click()}>
              {uploading ? t("uploading") : t("uploadBackground")}
            </button>
          )}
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
                patch({ [bgKey]: url, [bgTypeKey]: "image" }, true);
              } finally {
                setUploading(false);
                event.target.value = "";
              }
            }}
          />
        </Field>
        <Field label={t("opacity", { value: Math.round((theme === "dark" ? draft.darkOverlay : draft.lightOverlay) * 100) })}><input type="range" min="0" max="100" value={(theme === "dark" ? draft.darkOverlay : draft.lightOverlay) * 100} onChange={(event) => patch(theme === "dark" ? { darkOverlay: Number(event.target.value) / 100 } : { lightOverlay: Number(event.target.value) / 100 })} /></Field>
        <Field label={t("cardStyle")}><Segment options={[["glass", t("glass")], ["solid", t("solid")]]} value={draft.cardStyle} onChange={(value) => patch({ cardStyle: value as Settings["cardStyle"] }, true)} /></Field>
        <label className="toggle-row settings-clock"><span>{t("showClock")}</span><input type="checkbox" checked={draft.showClock} onChange={(event) => patch({ showClock: event.target.checked }, true)} /></label>
        </Section>
        <Section title={t("sectionLayout")} open={openSection === "layout"} onToggle={() => toggleSection("layout")}>
        <div className="field">
          <label className="layout-min-width">
            <span>{t("minCardWidth")}</span>
            <CustomSelect
              value={String(draft.cardMinWidth)}
              options={CARD_MIN_WIDTH_OPTIONS}
              ariaLabel={t("minCardWidth")}
              searchPlaceholder={t("selectSearch")}
              emptyLabel={t("noResults")}
              compact
              onChange={(value) => patch({ cardMinWidth: Number(value) }, true)}
            />
          </label>
          <div className="layout-settings">
            <div className="layout-settings-head"><span>{t("screen")}</span><span>{t("width")}</span><span>{t("maxColumns")}</span></div>
            {([
              [t("desktop"), "shellWidthDesktop", "shellWidthDesktopUnit", "gridColumnsDesktop"],
              [t("tablet"), "shellWidthTablet", "shellWidthTabletUnit", "gridColumnsTablet"],
              [t("mobile"), "shellWidthMobile", "shellWidthMobileUnit", "gridColumnsMobile"],
            ] as const).map(([label, widthKey, unitKey, columnsKey]) => (
              <div className="layout-settings-row" key={label}>
                <span>{label}</span>
                <div className="width-control">
                  {draft[unitKey] === "%" ? (
                    <CustomSelect
                      value={String(draft[widthKey])}
                      options={PERCENTAGE_WIDTH_OPTIONS}
                      ariaLabel={`${label} - ${t("width")}`}
                      searchPlaceholder={t("selectSearch")}
                      emptyLabel={t("noResults")}
                      compact
                      onChange={(value) => patch({ [widthKey]: Number(value) }, true)}
                    />
                  ) : (
                    <input
                      className="text-input"
                      type="number"
                      min="320"
                      max="2400"
                      step="1"
                      value={draft[widthKey]}
                      onChange={(event) => patch({ [widthKey]: Number(event.target.value) })}
                    />
                  )}
                  <CustomSelect
                    value={draft[unitKey]}
                    options={[{ value: "%", label: "%" }, { value: "px", label: "px" }]}
                    ariaLabel={`${label} - ${t("width")}`}
                    searchPlaceholder={t("selectSearch")}
                    emptyLabel={t("noResults")}
                    compact
                    onChange={(value) => {
                      const unit = value as Settings[typeof unitKey];
                      const current = draft[widthKey];
                      const width = unit === "%"
                        ? Math.min(100, Math.max(10, current))
                        : Math.min(2400, Math.max(320, current));
                      patch({ [widthKey]: width, [unitKey]: unit }, true);
                    }}
                  />
                </div>
                <CustomSelect
                  value={String(draft[columnsKey])}
                  options={COLUMN_OPTIONS}
                  ariaLabel={`${label} - ${t("maxColumns")}`}
                  searchPlaceholder={t("selectSearch")}
                  emptyLabel={t("noResults")}
                  compact
                  onChange={(value) => patch({ [columnsKey]: Number(value) }, true)}
                />
              </div>
            ))}
          </div>
          <p className="field-help">{t("layoutHelp")}</p>
          <button
            type="button"
            className="upload-btn"
            onClick={() => patch({
              shellWidthDesktop: defaultSettings.shellWidthDesktop,
              shellWidthDesktopUnit: defaultSettings.shellWidthDesktopUnit,
              shellWidthTablet: defaultSettings.shellWidthTablet,
              shellWidthTabletUnit: defaultSettings.shellWidthTabletUnit,
              shellWidthMobile: defaultSettings.shellWidthMobile,
              shellWidthMobileUnit: defaultSettings.shellWidthMobileUnit,
              gridColumnsDesktop: defaultSettings.gridColumnsDesktop,
              gridColumnsTablet: defaultSettings.gridColumnsTablet,
              gridColumnsMobile: defaultSettings.gridColumnsMobile,
              cardMinWidth: defaultSettings.cardMinWidth,
            }, true)}
          >
            {t("resetLayout")}
          </button>
        </div>
        </Section>
        <Section title={t("sectionBookmarks")} open={openSection === "bookmarks"} onToggle={() => toggleSection("bookmarks")}>
        <Field label={t("bookmarks")}>
          <div className="branding-upload">
            <button type="button" className="upload-btn" disabled={bookmarkBusy} onClick={() => importInput.current?.click()}>{bookmarkBusy ? t("processing") : t("importFile")}</button>
            <button type="button" className="upload-btn" disabled={bookmarkBusy} onClick={handleExport}>{t("exportHtml")}</button>
            <input ref={importInput} type="file" accept=".html,text/html" hidden onChange={handleImport} />
            <p className="field-help">{t("bookmarksHelp")}{bookmarkMessage ? ` ${bookmarkMessage}` : ""}</p>
          </div>
        </Field>
        </Section>
      </div>
    </aside>
  </>;
}
