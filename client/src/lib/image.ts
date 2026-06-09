export async function cropSquareImage(file: Blob): Promise<Blob> {
  const source = await createImageBitmap(file);
  const sourceSize = Math.min(source.width, source.height);
  const sourceX = Math.floor((source.width - sourceSize) / 2);
  const sourceY = Math.floor((source.height - sourceSize) / 2);
  const canvas = document.createElement("canvas");

  canvas.width = 256;
  canvas.height = 256;

  const context = canvas.getContext("2d");
  if (!context) {
    source.close();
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
  source.close();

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
