import type { FileType, ValidationResult } from "@/types";

export const WARN_FILE_SIZE = 1024 * 1024 * 1024; // 1 GB — warn, not block

// MIME type → file category mapping
export const ALLOWED_TYPES: Record<string, FileType> = {
  "image/jpeg": "photo",
  "image/jpg": "photo",
  "image/png": "photo",
  "image/webp": "photo",
  "image/heic": "photo",
  "image/heif": "photo",
  "video/mp4": "video",
  "video/quicktime": "video", // .mov
  "video/webm": "video",
};

export const ACCEPTED_EXTENSIONS =
  "image/jpeg,image/png,image/webp,image/heic,image/heif,video/mp4,video/quicktime,video/webm,.heic,.heif,.mov";

// Accepts both browser File objects and plain {name, type} from server-side parsing
export interface FileInfo {
  name: string;
  type: string;
}

export function getFileType(file: FileInfo): FileType | null {
  if (ALLOWED_TYPES[file.type]) return ALLOWED_TYPES[file.type];

  // Fallback: check extension for HEIC / MOV which browsers sometimes misreport
  const ext = file.name.split(".").pop()?.toLowerCase();
  if (ext === "heic" || ext === "heif") return "photo";
  if (ext === "mov") return "video";

  return null;
}

export function validateFile(file: File): ValidationResult {
  const type = getFileType(file);
  if (!type) {
    return {
      valid: false,
      error: `"${file.name}" — неподдерживаемый формат. Разрешены: JPG, PNG, WEBP, HEIC, MP4, MOV, WEBM.`,
    };
  }

  // No hard size limit — only a warning for very large files (handled in UI)
  return { valid: true };
}

export function isLargeFile(file: File): boolean {
  return file.size >= WARN_FILE_SIZE;
}

export function formatBytes(bytes: number): string {
  if (bytes === 0) return "0 B";
  const k = 1024;
  const sizes = ["B", "KB", "MB", "GB"];
  const i = Math.floor(Math.log(bytes) / Math.log(k));
  return `${parseFloat((bytes / Math.pow(k, i)).toFixed(1))} ${sizes[i]}`;
}
