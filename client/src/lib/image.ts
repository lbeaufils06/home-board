function parseLength(value: string | null): number {
  if (!value) return 0;
  const trimmed = value.trim();
  // Les longueurs en pourcentage ne donnent pas de taille intrinsèque exploitable.
  if (trimmed.endsWith("%")) return 0;
  const length = Number.parseFloat(trimmed);
  return Number.isFinite(length) && length > 0 ? length : 0;
}

// Donne au SVG des dimensions explicites (width/height, sinon viewBox, sinon un
// carré par défaut) pour le rasteriser de façon fiable quel que soit le navigateur.
function normalizeSvg(text: string): { markup: string; width: number; height: number } {
  const svg = new DOMParser()
    .parseFromString(text, "image/svg+xml")
    .querySelector("svg");
  if (!svg) {
    throw new Error("Le fichier SVG est invalide");
  }

  let width = parseLength(svg.getAttribute("width"));
  let height = parseLength(svg.getAttribute("height"));

  if (!width || !height) {
    const viewBox = svg.getAttribute("viewBox")?.trim().split(/[\s,]+/).map(Number);
    if (viewBox?.length === 4 && viewBox[2] > 0 && viewBox[3] > 0) {
      width = viewBox[2];
      height = viewBox[3];
    }
  }

  if (!width || !height) {
    width = 256;
    height = 256;
  }

  svg.setAttribute("width", String(width));
  svg.setAttribute("height", String(height));
  return { markup: new XMLSerializer().serializeToString(svg), width, height };
}

type DecodedImage = {
  source: CanvasImageSource;
  width: number;
  height: number;
  release: () => void;
};

function loadImageElement(url: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const image = new Image();
    image.onload = () => resolve(image);
    image.onerror = () => reject(new Error("Impossible de charger l'image"));
    image.src = url;
  });
}

// Les SVG sont rasterisés via un <img> (rendu vectoriel universellement supporté)
// après normalisation de leurs dimensions ; les autres formats via createImageBitmap.
async function decodeImage(file: Blob): Promise<DecodedImage> {
  if (file.type === "image/svg+xml") {
    const { markup, width, height } = normalizeSvg(await file.text());
    const url = URL.createObjectURL(new Blob([markup], { type: "image/svg+xml" }));
    try {
      const source = await loadImageElement(url);
      return { source, width, height, release: () => URL.revokeObjectURL(url) };
    } catch (error) {
      URL.revokeObjectURL(url);
      throw error;
    }
  }

  const bitmap = await createImageBitmap(file);
  return {
    source: bitmap,
    width: bitmap.width,
    height: bitmap.height,
    release: () => bitmap.close(),
  };
}

// Rasterise l'image (y compris SVG), recadre son carré central, puis le réduit à
// 256×256 en WebP — pipeline commun à tous les logos personnalisés.
export async function cropSquareImage(file: Blob): Promise<Blob> {
  const { source, width, height, release } = await decodeImage(file);
  const sourceSize = Math.min(width, height);
  const sourceX = Math.floor((width - sourceSize) / 2);
  const sourceY = Math.floor((height - sourceSize) / 2);
  const canvas = document.createElement("canvas");

  canvas.width = 256;
  canvas.height = 256;

  const context = canvas.getContext("2d");
  if (!context) {
    release();
    throw new Error("Impossible de préparer l'image");
  }

  context.drawImage(
    source,
    sourceX,
    sourceY,
    sourceSize,
    sourceSize,
    0,
    0,
    canvas.width,
    canvas.height,
  );
  release();

  return new Promise((resolve, reject) => {
    canvas.toBlob(
      (blob) => {
        if (blob) resolve(blob);
        else reject(new Error("Impossible de recadrer l'image"));
      },
      "image/webp",
      0.88,
    );
  });
}
