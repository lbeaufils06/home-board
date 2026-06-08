import { useRef, useState } from "react";
import { resolveAssetUrl } from "@/api";
import type { ConfirmRequest } from "@/components/modals/ConfirmModal";
import { cropSquareImage } from "@/lib/image";
import { useI18n } from "@/i18n";

export function BrandingUpload({ value, requestConfirm, onUpload, onChange }: {
  value: string; requestConfirm: (request: ConfirmRequest) => void;
  onUpload: (image: Blob) => Promise<string>; onChange: (value: string) => void;
}) {
  const { t } = useI18n();
  const [uploading, setUploading] = useState(false);
  const input = useRef<HTMLInputElement>(null);
  return <div className="branding-upload">
    {value && <img className="branding-preview" src={resolveAssetUrl(value)} alt="" />}
    <button type="button" className="upload-btn" disabled={uploading} onClick={() => input.current?.click()}>
      {uploading ? t("preparing") : value ? t("replaceImage") : t("uploadImage")}
    </button>
    {value && <button type="button" className="btn btn-danger" onClick={() => requestConfirm({
      title: t("removeLogo"),
      message: t("removeLogoText"),
      confirmLabel: t("remove"),
      onConfirm: async () => onChange(""),
    })}>{t("remove")}</button>}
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
    <p className="field-help">{t("logoHelp")}</p>
  </div>;
}
