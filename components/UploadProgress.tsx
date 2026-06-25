"use client";

import type { UploadProgress as UploadProgressType } from "@/types";
import type { Translations } from "@/lib/translations";

interface UploadProgressProps {
  progress: UploadProgressType;
  fileCount: number;
  t: Translations;
}

export function UploadProgress({ progress, fileCount, t }: UploadProgressProps) {
  const isSending = progress.phase === "sending";

  return (
    <div className="flex flex-col items-center gap-7 animate-fade-in w-full max-w-sm">
      {/* Gold progress ring */}
      <div className="relative w-24 h-24">
        <svg className="w-24 h-24 -rotate-90" viewBox="0 0 96 96" fill="none">
          <circle cx="48" cy="48" r="40" stroke="#EDE0C8" strokeWidth="7" />
          <circle
            cx="48"
            cy="48"
            r="40"
            stroke="url(#gold-progress)"
            strokeWidth="7"
            strokeLinecap="round"
            strokeDasharray="251.2"
            strokeDashoffset={
              isSending ? 251.2 - (251.2 * progress.percent) / 100 : 62.8
            }
            className="transition-all duration-300"
          />
          <defs>
            <linearGradient id="gold-progress" x1="0" y1="0" x2="96" y2="96" gradientUnits="userSpaceOnUse">
              <stop stopColor="#9B7520" />
              <stop offset="0.5" stopColor="#C9A84C" />
              <stop offset="1" stopColor="#E8D5A3" />
            </linearGradient>
          </defs>
        </svg>
        <div className="absolute inset-0 flex flex-col items-center justify-center">
          {isSending ? (
            <span className="text-xl font-bold" style={{ color: "var(--gold-dark)" }}>
              {progress.percent}%
            </span>
          ) : (
            <span className="text-2xl animate-heartbeat">♥</span>
          )}
        </div>
      </div>

      <div className="text-center space-y-2 w-full">
        <p className="text-xl font-semibold text-gray-800">
          {isSending ? t.uploadingTitle : t.savingTitle}
        </p>
        <p className="text-sm text-gray-400">
          {isSending
            ? `${fileCount} ${t.files} · ${progress.percent}%`
            : t.savingSubtitle}
        </p>

        {isSending && (
          <div className="w-full h-2 bg-gray-100 rounded-full overflow-hidden mt-3">
            <div
              className="h-full rounded-full progress-bar transition-all duration-300"
              style={{ width: `${Math.max(3, progress.percent)}%` }}
            />
          </div>
        )}

        <p className="text-xs text-gray-300 pt-1">{t.dontClose}</p>
      </div>
    </div>
  );
}
