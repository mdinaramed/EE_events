"use client";

import { useRef } from "react";
import { cn } from "@/lib/cn";
import { ACCEPTED_EXTENSIONS } from "@/utils/validation";

interface UploadButtonProps {
  onFilesSelected: (files: File[]) => void;
  disabled?: boolean;
  className?: string;
  label?: string;
  subtitle?: string;
  variant?: "primary" | "outline";
}

export function UploadButton({
  onFilesSelected,
  disabled,
  className,
  label = "Поделиться фото и видео",
  subtitle,
  variant = "primary",
}: UploadButtonProps) {
  const inputRef = useRef<HTMLInputElement>(null);

  function handleChange(e: React.ChangeEvent<HTMLInputElement>) {
    const files = Array.from(e.target.files ?? []);
    if (files.length > 0) onFilesSelected(files);
    e.target.value = "";
  }

  return (
    <>
      <input
        ref={inputRef}
        type="file"
        accept={ACCEPTED_EXTENSIONS}
        multiple
        className="sr-only"
        onChange={handleChange}
        aria-label="Выбрать файлы"
      />

      {variant === "primary" ? (
        <button
          type="button"
          disabled={disabled}
          onClick={() => inputRef.current?.click()}
          className={cn(
            "w-full flex flex-col items-center justify-center gap-1.5",
            "px-6 py-5 rounded-2xl",
            "active:scale-[0.98] transition-all duration-200",
            "disabled:opacity-50 disabled:cursor-not-allowed disabled:active:scale-100",
            "focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-yellow-200",
            className
          )}
          style={{
            background: "linear-gradient(135deg, #9B7520 0%, #C9A45C 50%, #E7C97B 100%)",
            boxShadow: "0 8px 32px rgba(201,164,92,0.38), 0 2px 8px rgba(0,0,0,0.12)",
          }}
        >
          {/* Upload icon */}
          <svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="rgba(255,255,255,0.9)" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
            <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/>
            <polyline points="17 8 12 3 7 8"/>
            <line x1="12" y1="3" x2="12" y2="15"/>
          </svg>

          <p className="font-semibold text-base tracking-wide text-white">{label}</p>
          {subtitle && (
            <p className="text-xs text-white/70">{subtitle}</p>
          )}
        </button>
      ) : (
        <button
          type="button"
          disabled={disabled}
          onClick={() => inputRef.current?.click()}
          className={cn(
            "w-full flex items-center justify-center gap-2 px-5 py-3.5 rounded-2xl",
            "font-medium text-sm border bg-white/70",
            "active:scale-[0.98] transition-all duration-150",
            "disabled:opacity-50 disabled:cursor-not-allowed",
            "focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-yellow-200",
            className
          )}
          style={{ borderColor: "rgba(201,164,92,0.5)", color: "var(--gold-dark)" }}
        >
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
            <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/>
            <polyline points="17 8 12 3 7 8"/>
            <line x1="12" y1="3" x2="12" y2="15"/>
          </svg>
          {label}
        </button>
      )}
    </>
  );
}
