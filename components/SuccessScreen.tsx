"use client";

import { Plus } from "lucide-react";
import type { Translations } from "@/lib/translations";

interface SuccessScreenProps {
  uploadedCount: number;
  onUploadMore: () => void;
  t: Translations;
}

export function SuccessScreen({ uploadedCount, onUploadMore, t }: SuccessScreenProps) {
  const countText =
    uploadedCount === 1
      ? `${t.successFile} `
      : `${t.successFiles.replace("{n}", String(uploadedCount))} `;

  return (
    <div className="flex flex-col items-center text-center gap-7 animate-slide-up">
      {/* Gold checkmark */}
      <div
        className="w-24 h-24 rounded-full flex items-center justify-center shadow-lg"
        style={{
          background: "linear-gradient(135deg, var(--gold-dark), var(--gold), var(--gold-light))",
          boxShadow: "0 6px 30px rgba(196,151,59,0.4)",
        }}
      >
        <svg viewBox="0 0 48 48" fill="none" className="w-12 h-12">
          <polyline
            points="10,26 20,36 38,14"
            stroke="white"
            strokeWidth="4"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </svg>
      </div>

      <div className="space-y-3">
        <h2 className="text-3xl font-bold text-gray-900">{t.successTitle}</h2>
        <p className="text-gray-600 text-base leading-relaxed">
          {countText}
          <span>{t.successText}</span>
        </p>
        <p className="text-gray-400 text-sm leading-relaxed whitespace-pre-line">
          {t.successPoem}
        </p>
      </div>

      {/* Gold heart divider */}
      <div className="flex items-center gap-3 w-44">
        <div className="flex-1 h-px" style={{ background: "linear-gradient(90deg, transparent, var(--gold-light))" }} />
        <span className="text-lg animate-heartbeat" style={{ color: "var(--gold)" }}>♥</span>
        <div className="flex-1 h-px" style={{ background: "linear-gradient(270deg, transparent, var(--gold-light))" }} />
      </div>

      <button
        type="button"
        onClick={onUploadMore}
        className="flex items-center gap-2 px-6 py-3 rounded-xl font-semibold text-sm border-2
          active:scale-95 transition-all duration-150 bg-white/60
          focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-yellow-200"
        style={{ borderColor: "var(--gold)", color: "var(--gold-dark)" }}
      >
        <Plus className="w-4 h-4" />
        {t.uploadMore}
      </button>
    </div>
  );
}
