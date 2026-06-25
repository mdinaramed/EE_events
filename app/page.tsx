"use client";

import { useState, useCallback, useEffect } from "react";
import { AlertCircle, ArrowLeft, Upload } from "lucide-react";
import { UploadButton } from "@/components/UploadButton";
import { FilePreview } from "@/components/FilePreview";
import { SuccessScreen } from "@/components/SuccessScreen";
import { UploadProgress } from "@/components/UploadProgress";
import { validateFile, getFileType, isLargeFile } from "@/utils/validation";
import { compressFile } from "@/utils/compress";
import { translations, type Lang } from "@/lib/translations";
import type { SelectedFile, UploadState, UploadResponse, UploadProgress as UploadProgressType } from "@/types";

let idCounter = 0;
const nextId = () => String(++idCounter);

function uploadOneFile(
  file: File,
  onProgress: (p: UploadProgressType) => void
): Promise<UploadResponse> {
  return new Promise((resolve, reject) => {
    const formData = new FormData();
    formData.append("files", file);
    const xhr = new XMLHttpRequest();
    xhr.upload.addEventListener("progress", (e) => {
      if (e.lengthComputable)
        onProgress({ phase: "sending", percent: Math.round((e.loaded / e.total) * 100) });
    });
    xhr.upload.addEventListener("load", () => onProgress({ phase: "saving", percent: 100 }));
    xhr.addEventListener("load", () => {
      try {
        const data: UploadResponse & { error?: string } = JSON.parse(xhr.responseText);
        if (xhr.status >= 200 && xhr.status < 300) resolve(data);
        else reject(new Error(data.error ?? "Upload failed"));
      } catch {
        reject(new Error("Invalid server response"));
      }
    });
    xhr.addEventListener("error", () => reject(new Error("Network error")));
    xhr.addEventListener("timeout", () => reject(new Error("Request timed out")));
    xhr.timeout = 10 * 60 * 1000;
    xhr.open("POST", "/api/upload");
    xhr.send(formData);
  });
}

// Upload video directly from browser to Google Drive.
// The browser initiates the resumable session itself (using a token from our server),
// so Google sees a browser Origin and returns proper CORS headers.
async function uploadVideoFromBrowser(
  file: File,
  onProgress: (p: UploadProgressType) => void
): Promise<void> {
  const mimeType = file.type || "video/quicktime";

  // Step 1: get a short-lived access token from our server
  let tokenData: { accessToken: string; videosFolderId: string };
  try {
    const res = await fetch("/api/get-upload-token");
    if (!res.ok) {
      const body = await res.text().catch(() => "");
      throw new Error(`Сервер вернул ${res.status}: ${body.slice(0, 100)}`);
    }
    tokenData = await res.json();
  } catch (err) {
    throw new Error(`Не удалось получить токен: ${err instanceof Error ? err.message : err}`);
  }

  onProgress({ phase: "sending", percent: 5 });

  // Step 2: browser initiates resumable upload session (CORS-safe because browser sends Origin)
  let uploadUrl: string;
  try {
    const initRes = await fetch(
      "https://www.googleapis.com/upload/drive/v3/files?uploadType=resumable",
      {
        method: "POST",
        headers: {
          Authorization: `Bearer ${tokenData.accessToken}`,
          "Content-Type": "application/json",
          "X-Upload-Content-Type": mimeType,
        },
        body: JSON.stringify({
          name: file.name,
          parents: [tokenData.videosFolderId],
        }),
      }
    );
    if (!initRes.ok) {
      const body = await initRes.text().catch(() => "");
      throw new Error(`Drive отклонил сессию ${initRes.status}: ${body.slice(0, 150)}`);
    }
    const url = initRes.headers.get("Location");
    if (!url) throw new Error("Drive не вернул URL для загрузки");
    uploadUrl = url;
  } catch (err) {
    throw new Error(`Ошибка старта загрузки: ${err instanceof Error ? err.message : err}`);
  }

  onProgress({ phase: "sending", percent: 10 });

  // Step 3: upload file directly from browser to Drive
  try {
    const uploadRes = await fetch(uploadUrl, {
      method: "PUT",
      headers: { "Content-Type": mimeType },
      body: file,
    });
    if (!uploadRes.ok) {
      const body = await uploadRes.text().catch(() => "");
      throw new Error(`Drive ответил ${uploadRes.status}: ${body.slice(0, 150)}`);
    }
  } catch (err) {
    throw new Error(`Ошибка загрузки файла: ${err instanceof Error ? err.message : err}`);
  }

  onProgress({ phase: "saving", percent: 100 });
}

// Photos → /api/upload (with compression)
// Videos → /api/get-upload-url → direct PUT to Google Drive (no Vercel size limit)
async function uploadAllFiles(
  files: SelectedFile[],
  onProgress: (p: UploadProgressType) => void
): Promise<{ uploaded: number; errors: string[] }> {
  let uploaded = 0;
  const errors: string[] = [];

  for (let i = 0; i < files.length; i++) {
    const sf = files[i];
    const fileProgress = (p: UploadProgressType) => {
      const base = i / files.length;
      const slice = 1 / files.length;
      onProgress({
        phase: p.phase,
        percent: Math.round((base + (p.percent / 100) * slice) * 100),
      });
    };

    try {
      if (sf.type === "video") {
        await uploadVideoFromBrowser(sf.file, fileProgress);
        uploaded++;
      } else {
        // Photo: compress then send via /api/upload
        const compressed = await compressFile(sf.file);
        const result = await uploadOneFile(compressed, fileProgress);
        uploaded += result.uploaded;
        if (result.errors.length) errors.push(...result.errors);
      }
    } catch (err) {
      errors.push(`"${sf.file.name}": ${err instanceof Error ? err.message : "ошибка"}`);
    }
  }

  return { uploaded, errors };
}

export default function Home() {
  const [lang, setLang] = useState<Lang>("ru");
  const t = translations[lang];

  const [state, setState] = useState<UploadState>("idle");
  const [files, setFiles] = useState<SelectedFile[]>([]);
  const [validationErrors, setValidationErrors] = useState<string[]>([]);
  const [uploadError, setUploadError] = useState<string | null>(null);
  const [uploadedCount, setUploadedCount] = useState(0);
  const [progress, setProgress] = useState<UploadProgressType>({ phase: "sending", percent: 0 });
  const [resetKey, setResetKey] = useState(0);

  useEffect(() => {
    return () => {
      files.forEach((f) => { if (f.previewUrl) URL.revokeObjectURL(f.previewUrl); });
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const addFiles = useCallback((rawFiles: File[]) => {
    const errors: string[] = [];
    const valid: SelectedFile[] = [];
    for (const file of rawFiles) {
      const result = validateFile(file);
      if (!result.valid) { errors.push(result.error!); continue; }
      const type = getFileType(file)!;
      const canPreview = type === "photo" && !["image/heic", "image/heif"].includes(file.type);
      valid.push({ file, previewUrl: canPreview ? URL.createObjectURL(file) : null, type, id: nextId(), largeWarning: isLargeFile(file) });
    }
    setValidationErrors(errors);
    if (valid.length > 0) { setFiles((p) => [...p, ...valid]); setState("preview"); }
  }, []);

  const handleRemoveFile = useCallback((id: string) => {
    setFiles((prev) => {
      const removed = prev.find((f) => f.id === id);
      if (removed?.previewUrl) URL.revokeObjectURL(removed.previewUrl);
      const next = prev.filter((f) => f.id !== id);
      if (next.length === 0) setState("idle");
      return next;
    });
  }, []);

  async function handleUpload() {
    if (!files.length) return;
    setState("uploading");
    setUploadError(null);
    setProgress({ phase: "sending", percent: 0 });
    try {
      const { uploaded, errors } = await uploadAllFiles(files, setProgress);
      files.forEach((f) => { if (f.previewUrl) URL.revokeObjectURL(f.previewUrl); });
      setUploadedCount(uploaded);
      if (errors.length) setValidationErrors(errors);
      setFiles([]);
      setState(uploaded > 0 ? "success" : "error");
      if (uploaded === 0) setUploadError("Не удалось загрузить файлы в Google Drive.");
    } catch (err) {
      setUploadError(err instanceof Error ? err.message : t.networkError);
      setState("error");
    }
  }

  function handleReset() {
    files.forEach((f) => { if (f.previewUrl) URL.revokeObjectURL(f.previewUrl); });
    setFiles([]);
    setValidationErrors([]);
    setUploadError(null);
    setState("idle");
    setResetKey((k) => k + 1); // force re-mount of file input — clears iOS cache
  }

  const isMainView = state === "idle" || state === "error";

  return (
    <main className="min-h-screen flex flex-col" style={{ background: "var(--cream)" }}>

      {/* ══════════════════════════════════════════════
          HERO — couple's photo, elegant text overlay
      ══════════════════════════════════════════════ */}
      {isMainView && (
        <section
          className="hero-photo relative flex flex-col"
          style={{ minHeight: "68vh", maxHeight: "640px" }}
        >
          {/* Dark gradient overlay */}
          <div className="hero-overlay absolute inset-0" />

          {/* Language toggle — top right */}
          <button
            type="button"
            onClick={() => setLang(lang === "ru" ? "kz" : "ru")}
            className="absolute top-4 right-4 z-20 px-3 py-1.5 rounded-full
              text-[10px] font-semibold tracking-widest uppercase
              backdrop-blur-sm border transition-all
              focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-yellow-300"
            style={{
              background: "rgba(255,255,255,0.1)",
              borderColor: "rgba(231,201,123,0.4)",
              color: "rgba(231,201,123,0.9)",
            }}
          >
            {lang === "ru" ? "ҚАЗ" : "РУС"}
          </button>

          {/* Hero text — pinned to bottom */}
          <div className="relative z-10 mt-auto flex flex-col items-center text-center px-6 pb-8 animate-fade-in">

            {/* Small label */}
            <p
              className="text-[9px] font-semibold tracking-[0.45em] uppercase mb-4"
              style={{ color: "rgba(231,201,123,0.75)" }}
            >
              ЮБИЛЕЙ
            </p>

            {/* Anniversary numbers */}
            <h1
              className="font-serif-title text-gold-gradient select-none"
              style={{ fontSize: "clamp(68px, 20vw, 96px)", lineHeight: 1, letterSpacing: "-0.01em" }}
            >
              45 · 50
            </h1>

            {/* Names */}
            <p
              className="font-script mt-2 mb-5"
              style={{
                fontSize: "clamp(32px, 9vw, 44px)",
                color: "rgba(255,255,255,0.92)",
                lineHeight: 1.2,
              }}
            >
              Елена &amp; Ерлан
            </p>

            {/* Thin gold line */}
            <div
              className="mb-5"
              style={{
                width: "48px",
                height: "1px",
                background: "linear-gradient(90deg, transparent, var(--gold-soft), transparent)",
              }}
            />

            {/* Description */}
            <p
              className="font-serif-title text-sm leading-relaxed max-w-[280px]"
              style={{ color: "rgba(255,255,255,0.76)", fontStyle: "italic", fontSize: "15px" }}
            >
              {t.heroText}
            </p>

            <p
              className="mt-2 text-sm font-medium"
              style={{ color: "var(--gold-soft)" }}
            >
              {t.heroThanks}
            </p>
          </div>
        </section>
      )}

      {/* ══════════════════════════════════════════════
          CONTENT AREA
      ══════════════════════════════════════════════ */}
      <div
        className="flex-1 flex flex-col items-center w-full"
        style={{ background: "var(--cream)" }}
      >
        <div className="w-full max-w-sm px-5 py-7 flex flex-col gap-5">

          {/* ── Error/validation alerts ── */}
          {validationErrors.length > 0 && state !== "uploading" && (
            <div className="rounded-2xl bg-amber-50 border border-amber-100 p-4 animate-fade-in">
              <div className="flex items-center gap-2 text-amber-700 font-semibold text-sm mb-1">
                <AlertCircle className="w-4 h-4 shrink-0" />
                {validationErrors.length} {t.skipped}
              </div>
              {validationErrors.map((e, i) => (
                <p key={i} className="text-amber-600 text-xs pl-6 leading-snug">{e}</p>
              ))}
            </div>
          )}

          {uploadError && state === "error" && (
            <div className="rounded-2xl bg-red-50 border border-red-100 p-4 animate-fade-in">
              <div className="flex items-center gap-2 text-red-700 font-semibold text-sm mb-1">
                <AlertCircle className="w-4 h-4 shrink-0" />
                {t.uploadFailed}
              </div>
              <p className="text-red-600 text-xs pl-6">{uploadError}</p>
            </div>
          )}

          {/* ── IDLE / ERROR — main CTA ── */}
          {isMainView && (
            <div className="flex flex-col gap-6 animate-slide-up">

              {/* Primary upload button */}
              <UploadButton
                key={resetKey}
                onFilesSelected={addFiles}
                variant="primary"
                label={t.uploadTitle}
                subtitle={t.uploadSubtitle}
              />

              {/* Upload note */}
              <p
                className="text-center text-xs leading-relaxed px-2"
                style={{ color: "var(--text-muted)" }}
              >
                {t.uploadNote}
              </p>

              {/* ── Ornament divider ── */}
              <div className="ornament mx-4">
                <span
                  className="font-serif-title text-[10px] tracking-[0.3em] uppercase px-3"
                  style={{ color: "var(--gold-dark)", fontStyle: "italic" }}
                >
                  {t.howTitle}
                </span>
              </div>

              {/* ── How it works — 3 steps ── */}
              <div className="grid grid-cols-3 gap-2">
                <HowStep
                  icon={
                    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" strokeLinejoin="round" className="w-6 h-6">
                      <rect x="3" y="3" width="7" height="7" rx="1"/>
                      <rect x="14" y="3" width="7" height="7" rx="1"/>
                      <rect x="3" y="14" width="7" height="7" rx="1"/>
                      <rect x="17" y="17" width="4" height="4" rx="0.5"/>
                      <rect x="14" y="14" width="4" height="4" rx="0.5"/>
                    </svg>
                  }
                  title={t.step1Title}
                  desc={t.step1Desc}
                />
                <HowStep
                  icon={
                    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" strokeLinejoin="round" className="w-6 h-6">
                      <path d="M23 19a2 2 0 0 1-2 2H3a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h4l2-3h6l2 3h4a2 2 0 0 1 2 2z"/>
                      <circle cx="12" cy="13" r="4"/>
                    </svg>
                  }
                  title={t.step2Title}
                  desc={t.step2Desc}
                />
                <HowStep
                  icon={
                    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" strokeLinejoin="round" className="w-6 h-6">
                      <path d="M20.84 4.61a5.5 5.5 0 0 0-7.78 0L12 5.67l-1.06-1.06a5.5 5.5 0 0 0-7.78 7.78l1.06 1.06L12 21.23l7.78-7.78 1.06-1.06a5.5 5.5 0 0 0 0-7.78z"/>
                    </svg>
                  }
                  title={t.step3Title}
                  desc={t.step3Desc}
                />
              </div>

              {/* ── Footer ── */}
              <footer className="flex flex-col items-center gap-3 pt-2 pb-1">
                <p
                  className="font-script text-center"
                  style={{ fontSize: "22px", color: "var(--gold-dark)", lineHeight: 1.4 }}
                >
                  {t.footerText}
                </p>
                {/* Small gold ornament */}
                <div className="flex items-center gap-2" style={{ color: "var(--gold-soft)" }}>
                  <div style={{ width: "28px", height: "1px", background: "var(--gold-soft)" }} />
                  <svg width="8" height="8" viewBox="0 0 8 8" fill="var(--gold)">
                    <polygon points="4,0 5,3 8,3 5.5,5 6.5,8 4,6 1.5,8 2.5,5 0,3 3,3" />
                  </svg>
                  <div style={{ width: "28px", height: "1px", background: "var(--gold-soft)" }} />
                </div>
              </footer>
            </div>
          )}

          {/* ── PREVIEW ── */}
          {state === "preview" && (
            <div className="flex flex-col gap-5 animate-slide-up">
              <FilePreview files={files} onRemove={handleRemoveFile} t={t} />

              <UploadButton
                key={`more-${resetKey}`}
                onFilesSelected={addFiles}
                variant="outline"
                label={t.addMore}
                className="w-full"
              />

              <div className="flex gap-3">
                <button
                  type="button"
                  onClick={handleReset}
                  className="flex items-center gap-2 px-4 py-4 rounded-2xl border border-gray-200
                    text-gray-400 font-medium hover:border-gray-300 hover:bg-gray-50
                    active:scale-95 transition-all duration-150
                    focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-gray-200"
                  aria-label={t.back}
                >
                  <ArrowLeft className="w-5 h-5" />
                </button>

                <button
                  type="button"
                  onClick={handleUpload}
                  disabled={files.length === 0}
                  className="flex-1 flex items-center justify-center gap-2 px-6 py-4 rounded-2xl
                    text-white font-semibold text-base
                    active:scale-95 transition-all duration-150
                    disabled:opacity-50 disabled:cursor-not-allowed disabled:active:scale-100
                    focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-yellow-300"
                  style={{
                    background: "linear-gradient(135deg, #9B7520 0%, #C9A45C 50%, #E7C97B 100%)",
                    boxShadow: "0 4px 20px rgba(201,164,92,0.3)",
                  }}
                >
                  <Upload className="w-5 h-5" />
                  {t.upload}
                  {files.length > 0 && (
                    <span className="ml-1 px-2 py-0.5 rounded-full bg-white/25 text-sm font-bold">
                      {files.length}
                    </span>
                  )}
                </button>
              </div>
            </div>
          )}

          {/* ── UPLOADING ── */}
          {state === "uploading" && (
            <div className="flex justify-center pt-10">
              <UploadProgress progress={progress} fileCount={files.length} t={t} />
            </div>
          )}

          {/* ── SUCCESS ── */}
          {state === "success" && (
            <div className="flex justify-center pt-4">
              <SuccessScreen uploadedCount={uploadedCount} onUploadMore={handleReset} t={t} />
            </div>
          )}

        </div>
      </div>
    </main>
  );
}

function HowStep({ icon, title, desc }: { icon: React.ReactNode; title: string; desc: string }) {
  return (
    <div
      className="flex flex-col items-center gap-2 px-2 py-4 rounded-2xl"
      style={{ background: "var(--cream-dark)", border: "1px solid rgba(201,164,92,0.15)" }}
    >
      <div style={{ color: "var(--gold)" }}>{icon}</div>
      <p
        className="font-semibold text-center leading-tight"
        style={{ fontSize: "10px", color: "var(--charcoal)" }}
      >
        {title}
      </p>
      <p
        className="text-center leading-tight"
        style={{ fontSize: "9px", color: "var(--text-muted)" }}
      >
        {desc}
      </p>
    </div>
  );
}
