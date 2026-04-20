"use client";

import { useCallback } from "react";
import { useDropzone } from "react-dropzone";
import { Upload, X } from "lucide-react";
import { cn, imageFileToBase64 } from "@/lib/utils";

interface ImageUploadProps {
  label: string;
  preview: string | null;
  onUpload: (base64: string, preview: string) => void;
  onRemove: () => void;
}

export function ImageUpload({ label, preview, onUpload, onRemove }: ImageUploadProps) {
  const onDrop = useCallback(
    async (accepted: File[]) => {
      const file = accepted[0];
      if (!file) return;
      const base64 = await imageFileToBase64(file);
      onUpload(base64, base64);
    },
    [onUpload]
  );

  const { getRootProps, getInputProps, isDragActive } = useDropzone({
    onDrop,
    accept: { "image/jpeg": [], "image/png": [], "image/webp": [] },
    maxFiles: 1,
    maxSize: 10 * 1024 * 1024,
  });

  return (
    <div className="space-y-1.5">
      <label className="text-xs font-medium text-slate-400 uppercase tracking-wider">
        {label}
        <span className="ml-1 text-slate-600 normal-case">(optional)</span>
      </label>

      {preview ? (
        <div className="relative group rounded-xl overflow-hidden border border-white/10 aspect-video bg-black">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={preview}
            alt={label}
            className="w-full h-full object-cover"
          />
          <button
            onClick={onRemove}
            className="absolute top-2 right-2 p-1 rounded-full bg-black/70 text-slate-300 hover:text-white hover:bg-black/90 transition-all opacity-0 group-hover:opacity-100"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      ) : (
        <div
          {...getRootProps()}
          className={cn(
            "flex flex-col items-center justify-center gap-2 rounded-xl border-2 border-dashed aspect-video cursor-pointer transition-all",
            isDragActive
              ? "border-violet-500/60 bg-violet-600/10 text-violet-300"
              : "border-white/10 bg-white/3 text-slate-500 hover:border-white/20 hover:bg-white/5 hover:text-slate-400"
          )}
        >
          <input {...getInputProps()} />
          <Upload className="w-5 h-5" />
          <p className="text-xs text-center px-2">
            {isDragActive ? "Drop here" : "Drop or click to upload"}
          </p>
          <p className="text-[10px] text-slate-600">JPEG · PNG · WebP · max 10MB</p>
        </div>
      )}
    </div>
  );
}
