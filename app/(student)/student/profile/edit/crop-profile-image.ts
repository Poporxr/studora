import type { Area } from "react-easy-crop";

export async function createCroppedImageFile({
  fileName,
  imageSrc,
  mimeType,
  pixelCrop,
}: {
  fileName: string;
  imageSrc: string;
  mimeType: string;
  pixelCrop: Area;
}) {
  const image = await new Promise<HTMLImageElement>((resolve, reject) => {
    const element = document.createElement("img");
    element.onload = () => resolve(element);
    element.onerror = () => reject(new Error("Could not load selected image."));
    element.src = imageSrc;
  });
  const canvas = document.createElement("canvas");
  const size = Math.min(pixelCrop.width, pixelCrop.height);

  canvas.width = size;
  canvas.height = size;

  const context = canvas.getContext("2d");
  if (!context) {
    throw new Error("Could not prepare the cropped image.");
  }

  context.drawImage(
    image,
    pixelCrop.x,
    pixelCrop.y,
    size,
    size,
    0,
    0,
    size,
    size,
  );

  const blob = await new Promise<Blob>((resolve, reject) => {
    canvas.toBlob(
      (value) => {
        if (value) resolve(value);
        else reject(new Error("Could not crop the selected image."));
      },
      mimeType || "image/jpeg",
      0.9,
    );
  });

  return new File([blob], fileName, {
    lastModified: Date.now(),
    type: blob.type || mimeType || "image/jpeg",
  });
}
