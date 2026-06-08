import { useRef, useState } from "react";
import { resolveAssetUrl } from "@/api";
import type { ConfirmRequest } from "@/components/modals/ConfirmModal";
import { cropSquareImage } from "@/lib/image";

export function BrandingUpload({ value, requestConfirm, onUpload, onChange }: {
  value: string; requestConfirm: (request: ConfirmRequest) => void;
  onUpload: (image: Blob) => Promise<string>; onChange: (value: string) => void;
}) {
  const [uploading, setUploading] = useState(false);
  const input = useRef<HTMLInputElement>(null);
  return <div className="branding-upload">
    {value && <img className="branding-preview" src={resolveAssetUrl(value)} alt="" />}
    <button type="button" className="upload-btn" disabled={uploading} onClick={() => input.current?.click()}>
      {uploading ? "Préparation..." : value ? "Remplacer l’image" : "Télécharger une image"}
    </button>
    {value && <button type="button" className="btn btn-danger" onClick={() => requestConfirm({
      title: "Retirer le logo",
      message: "Le logo du tableau et le favicon reviendront au logo par défaut.",
      confirmLabel: "Retirer",
      onConfirm: async () => onChange(""),
    })}>Retirer</button>}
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
