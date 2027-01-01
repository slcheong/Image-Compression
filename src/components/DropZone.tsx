import { ImagePlus, Layers, Upload } from 'lucide-react';
import { useState, type DragEvent } from 'react';

interface DropZoneProps {
  onFilesSelected: (files: File[]) => void;
  onTriggerFilePicker: () => void;
  onLoadSamples: () => void;
  isLoadingSamples: boolean;
  compact?: boolean;
}

export function DropZone({
  onFilesSelected,
  onTriggerFilePicker,
  onLoadSamples,
  isLoadingSamples,
  compact = false,
}: DropZoneProps) {
  const [isDragging, setIsDragging] = useState(false);

  const handleDragOver = (e: DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    e.stopPropagation();
    if (!isDragging) setIsDragging(true);
  };

  const handleDragLeave = (e: DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDragging(false);
  };

  const handleDrop = (e: DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDragging(false);
    const files = Array.from(e.dataTransfer.files);
    if (files.length > 0) {
      onFilesSelected(files);
    }
  };

  if (compact) {
    return (
      <div
        onDragOver={handleDragOver}
        onDragLeave={handleDragLeave}
        onDrop={handleDrop}
        className={`flex flex-col items-center justify-between gap-3 rounded-xl border border-dashed px-5 py-4 transition-colors sm:flex-row ${
          isDragging
            ? 'border-[#2563EB] bg-[#EFF6FF] dark:border-[#3B82F6] dark:bg-[#172554]/30'
            : 'border-[#CBD5E1] bg-[#FFFFFF] dark:border-[#2B3242] dark:bg-[#14171F]'
        }`}
      >
        <div className="flex items-center gap-3 text-sm text-[#475569] dark:text-[#94A3B8]">
          <Upload
            className="h-4 w-4 shrink-0 text-[#64748B] dark:text-[#94A3B8]"
            aria-hidden="true"
          />
          <span>
            Drop more images here, paste from clipboard, or browse files.
          </span>
        </div>
        <button
          type="button"
          onClick={onTriggerFilePicker}
          className="rounded-lg border border-[#D4DBE4] bg-[#F8F9FA] px-3.5 py-1.5 text-xs font-medium text-[#111827] transition-colors hover:bg-[#EDF1F7] whitespace-nowrap shrink-0 dark:border-[#2B3242] dark:bg-[#1E2430] dark:text-[#F3F4F6] dark:hover:bg-[#272F3E]"
        >
          Browse files
        </button>
      </div>
    );
  }

  return (
    <div className="mx-auto flex w-full max-w-3xl flex-col py-6 sm:py-10">
      <div className="mb-8">
        <h1 className="font-display text-3xl font-bold tracking-tight text-[#111827] [text-wrap:balance] sm:text-4xl dark:text-[#F3F4F6]">
          Compress and convert any image, right in your browser.
        </h1>
        <p className="mt-3 max-w-2xl text-base leading-relaxed text-[#475569] dark:text-[#94A3B8]">
          Drop JPEG, PNG, WebP, AVIF, GIF, HEIC, TIFF, SVG, BMP, ICO, TGA, or
          QOI files. Every image defaults to its original format and compresses
          locally with zero uploads.
        </p>
      </div>

      <div
        role="button"
        tabIndex={0}
        onClick={onTriggerFilePicker}
        onKeyDown={(e) => {
          if (e.key === 'Enter' || e.key === ' ') {
            e.preventDefault();
            onTriggerFilePicker();
          }
        }}
        onDragOver={handleDragOver}
        onDragLeave={handleDragLeave}
        onDrop={handleDrop}
        className={`group flex cursor-pointer flex-col items-center justify-center rounded-xl border border-dashed px-6 py-14 text-center transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#2563EB] ${
          isDragging
            ? 'border-[#2563EB] bg-[#EFF6FF] dark:border-[#3B82F6] dark:bg-[#172554]/30'
            : 'border-[#CBD5E1] bg-[#FFFFFF] hover:border-[#94A3B8] dark:border-[#2B3242] dark:bg-[#14171F] dark:hover:border-[#475569]'
        }`}
      >
        <div className="mb-4 flex h-12 w-12 items-center justify-center rounded-lg border border-[#E2E6EC] bg-[#F8F9FA] text-[#2563EB] transition-transform duration-150 group-hover:scale-105 dark:border-[#2B3242] dark:bg-[#1B202C] dark:text-[#60A5FA]">
          <ImagePlus className="h-6 w-6" aria-hidden="true" />
        </div>
        <p className="font-display text-base font-semibold text-[#111827] dark:text-[#F3F4F6]">
          Drop images here, or click to browse
        </p>
        <p className="mt-1.5 text-sm text-[#64748B] dark:text-[#94A3B8]">
          Supports batch folders, multiple files, and clipboard paste (Ctrl/Cmd+V)
        </p>
        <div className="mt-5 flex flex-wrap items-center justify-center gap-x-2 gap-y-1 font-mono text-xs text-[#64748B] dark:text-[#94A3B8]">
          <span>JPEG</span>
          <span aria-hidden="true">·</span>
          <span>PNG</span>
          <span aria-hidden="true">·</span>
          <span>WebP</span>
          <span aria-hidden="true">·</span>
          <span>AVIF</span>
          <span aria-hidden="true">·</span>
          <span>GIF</span>
          <span aria-hidden="true">·</span>
          <span>HEIC</span>
          <span aria-hidden="true">·</span>
          <span>TIFF</span>
          <span aria-hidden="true">·</span>
          <span>SVG</span>
          <span aria-hidden="true">·</span>
          <span>BMP</span>
          <span aria-hidden="true">·</span>
          <span>ICO</span>
          <span aria-hidden="true">·</span>
          <span>TGA</span>
          <span aria-hidden="true">·</span>
          <span>QOI</span>
        </div>
      </div>

      {/* Sample Pack Action */}
      <div className="mt-6 flex flex-col items-start justify-between gap-4 border-t border-[#E2E6EC] pt-6 sm:flex-row sm:items-center dark:border-[#232834]">
        <div>
          <p className="text-sm font-medium text-[#111827] dark:text-[#F3F4F6]">
            Want to test mixed-format compression right away?
          </p>
          <p className="mt-0.5 text-xs text-[#64748B] dark:text-[#94A3B8]">
            Loads 3 studio samples (JPG, PNG, WebP) so you can inspect live
            same-format savings and cross-format conversion.
          </p>
        </div>
        <button
          type="button"
          onClick={onLoadSamples}
          disabled={isLoadingSamples}
          className="inline-flex items-center gap-2 rounded-lg border border-[#D4DBE4] bg-[#FFFFFF] px-4 py-2 text-sm font-medium text-[#111827] transition-colors hover:bg-[#F1F4F8] disabled:opacity-60 whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#2563EB] dark:border-[#2B3242] dark:bg-[#14171F] dark:text-[#F3F4F6] dark:hover:bg-[#1E2430]"
        >
          <Layers className="h-4 w-4 text-[#2563EB] dark:text-[#60A5FA]" aria-hidden="true" />
          <span>{isLoadingSamples ? 'Loading samples…' : 'Load sample pack'}</span>
        </button>
      </div>
    </div>
  );
}
