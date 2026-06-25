export type FileType = "photo" | "video";

export interface SelectedFile {
  file: File;
  previewUrl: string | null;
  type: FileType;
  id: string;
  largeWarning?: boolean; // true if ≥ 1 GB
}

export interface ValidationResult {
  valid: boolean;
  error?: string;
}

export interface UploadResponse {
  success: boolean;
  uploaded: number;
  failed: number;
  errors: string[];
}

// idle → preview → uploading → success | error
export type UploadState = "idle" | "preview" | "uploading" | "success" | "error";

export interface UploadProgress {
  /** 0-100: sending to server; "saving": server is writing to Drive */
  phase: "sending" | "saving";
  percent: number; // meaningful only during "sending"
}
