// Compress image to JPEG before upload to stay within Vercel's 4.5 MB body limit.
// Videos are passed through unchanged.
const MAX_DIMENSION = 2048;
const JPEG_QUALITY = 0.82;
const MAX_BYTES = 3.5 * 1024 * 1024; // target ≤ 3.5 MB per file

export async function compressFile(file: File): Promise<File> {
  // Only compress photos; skip videos and already-small files
  if (!file.type.startsWith("image/") || file.size <= MAX_BYTES) return file;
  // HEIC can't be drawn on canvas in browsers — skip
  if (file.type === "image/heic" || file.type === "image/heif") return file;

  return new Promise((resolve) => {
    const img = new Image();
    const url = URL.createObjectURL(file);

    img.onload = () => {
      URL.revokeObjectURL(url);
      let { width, height } = img;

      if (width > MAX_DIMENSION || height > MAX_DIMENSION) {
        if (width >= height) {
          height = Math.round((height * MAX_DIMENSION) / width);
          width = MAX_DIMENSION;
        } else {
          width = Math.round((width * MAX_DIMENSION) / height);
          height = MAX_DIMENSION;
        }
      }

      const canvas = document.createElement("canvas");
      canvas.width = width;
      canvas.height = height;
      const ctx = canvas.getContext("2d");
      if (!ctx) { resolve(file); return; }
      ctx.drawImage(img, 0, 0, width, height);

      canvas.toBlob(
        (blob) => {
          if (!blob) { resolve(file); return; }
          const name = file.name.replace(/\.[^.]+$/, ".jpg");
          resolve(new File([blob], name, { type: "image/jpeg" }));
        },
        "image/jpeg",
        JPEG_QUALITY
      );
    };

    img.onerror = () => { URL.revokeObjectURL(url); resolve(file); };
    img.src = url;
  });
}
