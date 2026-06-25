"use client";

import { ImageIcon, VideoIcon, X, AlertTriangle } from "lucide-react";
import type { SelectedFile } from "@/types";
import type { Translations } from "@/lib/translations";
import { formatBytes } from "@/utils/validation";

interface FilePreviewProps {
  files: SelectedFile[];
  onRemove: (id: string) => void;
  t: Translations;
}

export function FilePreview({ files, onRemove, t }: FilePreviewProps) {
  const photos = files.filter((f) => f.type === "photo");
  const videos = files.filter((f) => f.type === "video");
  const hasLargeFiles = files.some((f) => f.largeWarning);

  return (
    <div className="w-full animate-fade-in">
      {/* Summary */}
      <div className="flex items-center justify-center gap-8 mb-5">
        <Stat value={files.length} label={t.files} color="gray" />
        {photos.length > 0 && <Stat value={photos.length} label={t.photos} color="gold" />}
        {videos.length > 0 && <Stat value={videos.length} label={t.videos} color="blue" />}
      </div>

      {hasLargeFiles && (
        <div className="flex items-start gap-2 mb-4 px-3 py-2.5 rounded-xl bg-amber-50 border border-amber-200">
          <AlertTriangle className="w-4 h-4 text-amber-500 shrink-0 mt-0.5" />
          <p className="text-xs text-amber-700 leading-snug">{t.largeFileWarn}</p>
        </div>
      )}

      <div className="grid grid-cols-3 gap-2">
        {files.map((sf) => (
          <FileCard key={sf.id} selectedFile={sf} onRemove={() => onRemove(sf.id)} />
        ))}
      </div>
    </div>
  );
}

function Stat({ value, label, color }: { value: number; label: string; color: "gray" | "gold" | "blue" }) {
  const cls =
    color === "gold" ? "text-[var(--gold-dark)]" : color === "blue" ? "text-blue-600" : "text-gray-800";
  return (
    <div className="flex flex-col items-center">
      <span className={`text-2xl font-bold ${cls}`}>{value}</span>
      <span className="text-[11px] text-gray-400 uppercase tracking-wide">{label}</span>
    </div>
  );
}

function FileCard({ selectedFile, onRemove }: { selectedFile: SelectedFile; onRemove: () => void }) {
  const { file, previewUrl, type, largeWarning } = selectedFile;
  return (
    <div className="relative aspect-square rounded-xl overflow-hidden bg-gray-100 group">
      {previewUrl ? (
        <img src={previewUrl} alt={file.name} className="w-full h-full object-cover" />
      ) : (
        <div className={`w-full h-full flex flex-col items-center justify-center gap-1 ${type === "video" ? "bg-blue-50" : "bg-yellow-50"}`}>
          {type === "video" ? (
            <VideoIcon className="w-8 h-8 text-blue-400" />
          ) : (
            <ImageIcon className="w-8 h-8" style={{ color: "var(--gold)" }} />
          )}
          <span className="text-[9px] text-gray-400 text-center leading-tight truncate w-full px-2">
            {file.name}
          </span>
        </div>
      )}

      <div className={`absolute bottom-0 left-0 right-0 px-1 py-0.5 ${largeWarning ? "bg-amber-500/70" : "bg-black/40"}`}>
        <p className="text-[9px] text-white text-center truncate">{formatBytes(file.size)}</p>
      </div>

      <button
        type="button"
        onClick={onRemove}
        className="absolute top-1 right-1 w-5 h-5 rounded-full bg-black/60 flex items-center justify-center
          opacity-0 group-hover:opacity-100 focus-visible:opacity-100 active:opacity-100 transition-opacity"
      >
        <X className="w-3 h-3 text-white" />
      </button>
    </div>
  );
}
