import {
  ArrowLeft,
  Columns2,
  Download,
  ImagePlus,
  MoveHorizontal,
  SlidersHorizontal,
} from 'lucide-react';
import {
  useCallback,
  useRef,
  useState,
  type KeyboardEvent,
  type PointerEvent,
} from 'react';
import type { ImageJob } from '../types/image';
import {
  FORMAT_SPECS,
  formatBytes,
  formatSavings,
  getFormatLabel,
} from '../lib/formats';

interface CompareViewProps {
  jobs: ImageJob[];
  selectedJobId: string | null;
  onSelectJob: (id: string) => void;
  onDownloadOne: (job: ImageJob) => void;
  onBackToWorkspace: () => void;
  onAddImagesClick: () => void;
}

type CompareMode = 'split' | 'side-by-side';
type ZoomLevel = 'fit' | '100' | '200';
type BackdropStyle = 'checker' | 'dark' | 'light';

export function CompareView({
  jobs,
  selectedJobId,
  onSelectJob,
  onDownloadOne,
  onBackToWorkspace,
  onAddImagesClick,
}: CompareViewProps) {
  const [splitPos, setSplitPos] = useState(50);
  const [mode, setMode] = useState<CompareMode>('split');
  const [zoom, setZoom] = useState<ZoomLevel>('fit');
  const [backdrop, setBackdrop] = useState<BackdropStyle>('checker');
  const containerRef = useRef<HTMLDivElement>(null);
  const isDraggingRef = useRef(false);

  const readyJobs = jobs.filter((j) => j.status === 'done');
  const activeJob =
    readyJobs.find((j) => j.id === selectedJobId) ?? readyJobs[0] ?? null;

  const updateSplitFromClientX = useCallback((clientX: number) => {
    const el = containerRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    if (rect.width <= 0) return;
    const pct = ((clientX - rect.left) / rect.width) * 100;
    setSplitPos(Math.max(2, Math.min(98, pct)));
  }, []);

  const handlePointerDown = (e: PointerEvent<HTMLDivElement>) => {
    isDraggingRef.current = true;
    e.currentTarget.setPointerCapture(e.pointerId);
    updateSplitFromClientX(e.clientX);
  };

  const handlePointerMove = (e: PointerEvent<HTMLDivElement>) => {
    if (!isDraggingRef.current) return;
    updateSplitFromClientX(e.clientX);
  };

  const handlePointerUp = (e: PointerEvent<HTMLDivElement>) => {
    if (isDraggingRef.current) {
      isDraggingRef.current = false;
      e.currentTarget.releasePointerCapture(e.pointerId);
    }
  };

  const handleSliderKeyDown = (e: KeyboardEvent<HTMLDivElement>) => {
    if (e.key === 'ArrowLeft') {
      e.preventDefault();
      setSplitPos((p) => Math.max(2, p - 4));
    } else if (e.key === 'ArrowRight') {
      e.preventDefault();
      setSplitPos((p) => Math.min(98, p + 4));
    }
  };

  if (!activeJob) {
    return (
      <div className="mx-auto flex max-w-xl flex-col items-center justify-center py-20 text-center">
        <div className="mb-4 flex h-12 w-12 items-center justify-center rounded-lg border border-[#E2E6EC] bg-[#FFFFFF] text-[#64748B] dark:border-[#232834] dark:bg-[#14171F] dark:text-[#94A3B8]">
          <SlidersHorizontal className="h-5 w-5" aria-hidden="true" />
        </div>
        <h2 className="font-display text-lg font-semibold text-[#111827] dark:text-[#F3F4F6]">
          No compressed image to compare yet
        </h2>
        <p className="mt-2 text-sm text-[#64748B] dark:text-[#94A3B8]">
          Add an image in the workspace first to inspect original vs. compressed
          output side by side.
        </p>
        <div className="mt-6 flex items-center gap-3">
          <button
            type="button"
            onClick={onAddImagesClick}
            className="inline-flex items-center gap-1.5 rounded-lg bg-[#2563EB] px-4 py-2 text-sm font-medium text-white transition-colors hover:bg-[#1D4ED8] whitespace-nowrap shrink-0"
          >
            <ImagePlus className="h-4 w-4" aria-hidden="true" />
            <span>Add Images</span>
          </button>
          <button
            type="button"
            onClick={onBackToWorkspace}
            className="rounded-lg border border-[#D4DBE4] px-4 py-2 text-sm font-medium text-[#111827] transition-colors hover:bg-[#F1F4F8] whitespace-nowrap shrink-0 dark:border-[#2B3242] dark:text-[#F3F4F6] dark:hover:bg-[#1E2430]"
          >
            Back to workspace
          </button>
        </div>
      </div>
    );
  }

  const outputPreview = activeJob.outputPreviewUrl || activeJob.outputUrl || activeJob.originalUrl;
  const savings =
    activeJob.outputSize !== undefined
      ? formatSavings(activeJob.originalSize, activeJob.outputSize)
      : null;

  const backdropClass =
    backdrop === 'checker'
      ? 'checkerboard-light'
      : backdrop === 'dark'
        ? 'bg-[#0B0D11]'
        : 'bg-[#FFFFFF]';

  const imgSizeStyle =
    zoom === 'fit'
      ? { maxHeight: '540px', width: 'auto', height: 'auto', maxWidth: '100%' }
      : zoom === '100'
        ? {
            width: `${activeJob.originalWidth}px`,
            height: `${activeJob.originalHeight}px`,
            maxWidth: 'none',
          }
        : {
            width: `${activeJob.originalWidth * 2}px`,
            height: `${activeJob.originalHeight * 2}px`,
            maxWidth: 'none',
          };

  return (
    <div className="space-y-4">
      {/* Top Toolbar */}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[#E2E6EC] bg-[#FFFFFF] px-4 py-3 dark:border-[#232834] dark:bg-[#14171F]">
        <div className="flex min-w-0 items-center gap-3">
          <button
            type="button"
            onClick={onBackToWorkspace}
            className="inline-flex items-center gap-1.5 rounded-md border border-[#E2E6EC] px-2.5 py-1.5 text-xs font-medium text-[#475569] transition-colors hover:bg-[#F1F4F8] hover:text-[#111827] whitespace-nowrap shrink-0 dark:border-[#2B3242] dark:text-[#CBD5E1] dark:hover:bg-[#1E2430]"
          >
            <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Queue</span>
          </button>

          <div className="min-w-0">
            <h2 className="truncate font-display text-sm font-semibold text-[#111827] dark:text-[#F3F4F6]">
              {activeJob.outputFilename || activeJob.name}
            </h2>
            <p className="font-mono text-xs tabular-nums text-[#64748B] dark:text-[#94A3B8]">
              {getFormatLabel(activeJob.sourceFormat)} ({formatBytes(activeJob.originalSize)})
              {' → '}
              {activeJob.outputFormat
                ? FORMAT_SPECS[activeJob.outputFormat].label
                : 'Output'}{' '}
              ({formatBytes(activeJob.outputSize ?? 0)})
              {savings && (
                <>
                  {' · '}
                  <span
                    className={
                      savings.isSmaller
                        ? 'font-semibold text-[#16A34A] dark:text-[#4ADE80]'
                        : savings.isSame
                          ? ''
                          : 'font-semibold text-[#D97706] dark:text-[#FBBF24]'
                    }
                  >
                    {savings.label}
                  </span>
                </>
              )}
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {/* View Mode Switch */}
          <div className="flex items-center rounded-lg bg-[#F1F4F8] p-1 dark:bg-[#0C0E12]">
            <button
              type="button"
              onClick={() => setMode('split')}
              className={`inline-flex items-center gap-1 rounded-md px-2.5 py-1 text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                mode === 'split'
                  ? 'bg-[#FFFFFF] text-[#111827] shadow-xs dark:bg-[#1E2430] dark:text-[#F3F4F6]'
                  : 'text-[#64748B] hover:text-[#111827] dark:text-[#94A3B8]'
              }`}
            >
              <MoveHorizontal className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Split</span>
            </button>
            <button
              type="button"
              onClick={() => setMode('side-by-side')}
              className={`inline-flex items-center gap-1 rounded-md px-2.5 py-1 text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                mode === 'side-by-side'
                  ? 'bg-[#FFFFFF] text-[#111827] shadow-xs dark:bg-[#1E2430] dark:text-[#F3F4F6]'
                  : 'text-[#64748B] hover:text-[#111827] dark:text-[#94A3B8]'
              }`}
            >
              <Columns2 className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Side by side</span>
            </button>
          </div>

          {/* Zoom Controls */}
          <div className="flex items-center rounded-lg bg-[#F1F4F8] p-1 dark:bg-[#0C0E12]">
            {(['fit', '100', '200'] as const).map((z) => (
              <button
                key={z}
                type="button"
                onClick={() => setZoom(z)}
                className={`rounded-md px-2.5 py-1 font-mono text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                  zoom === z
                    ? 'bg-[#FFFFFF] text-[#111827] shadow-xs dark:bg-[#1E2430] dark:text-[#F3F4F6]'
                    : 'text-[#64748B] hover:text-[#111827] dark:text-[#94A3B8]'
                }`}
              >
                {z === 'fit' ? 'Fit' : `${z}%`}
              </button>
            ))}
          </div>

          {/* Backdrop Switch */}
          <div className="flex items-center rounded-lg bg-[#F1F4F8] p-1 dark:bg-[#0C0E12]">
            {(
              [
                { id: 'checker', label: 'Grid' },
                { id: 'dark', label: 'Dark' },
                { id: 'light', label: 'Light' },
              ] as const
            ).map((bg) => (
              <button
                key={bg.id}
                type="button"
                onClick={() => setBackdrop(bg.id)}
                className={`rounded-md px-2 py-1 text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                  backdrop === bg.id
                    ? 'bg-[#FFFFFF] text-[#111827] shadow-xs dark:bg-[#1E2430] dark:text-[#F3F4F6]'
                    : 'text-[#64748B] hover:text-[#111827] dark:text-[#94A3B8]'
                }`}
              >
                {bg.label}
              </button>
            ))}
          </div>

          <button
            type="button"
            onClick={() => onDownloadOne(activeJob)}
            className="inline-flex items-center gap-1.5 rounded-lg bg-[#2563EB] px-3.5 py-1.5 text-xs font-medium text-white transition-colors hover:bg-[#1D4ED8] whitespace-nowrap shrink-0"
          >
            <Download className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Download</span>
          </button>
        </div>
      </div>

      {/* File Switcher Strip when multiple images exist */}
      {readyJobs.length > 1 && (
        <div className="flex items-center gap-2 overflow-x-auto pb-1">
          {readyJobs.map((job) => {
            const isSelected = job.id === activeJob.id;
            return (
              <button
                key={job.id}
                type="button"
                onClick={() => onSelectJob(job.id)}
                className={`flex items-center gap-2 rounded-lg border px-2.5 py-1.5 text-left transition-colors shrink-0 ${
                  isSelected
                    ? 'border-[#2563EB] bg-[#EFF6FF] dark:border-[#3B82F6] dark:bg-[#172554]/40'
                    : 'border-[#E2E6EC] bg-[#FFFFFF] hover:border-[#CBD5E1] dark:border-[#232834] dark:bg-[#14171F] dark:hover:border-[#3B4254]'
                }`}
              >
                <img
                  src={job.outputPreviewUrl || job.originalUrl}
                  alt={job.name}
                  referrerPolicy="no-referrer"
                  className="h-7 w-7 rounded object-cover"
                />
                <div className="max-w-[140px]">
                  <p className="truncate text-xs font-medium text-[#111827] dark:text-[#F3F4F6]">
                    {job.name}
                  </p>
                  <p className="font-mono text-[11px] tabular-nums text-[#64748B] dark:text-[#94A3B8]">
                    {formatBytes(job.outputSize ?? 0)}
                  </p>
                </div>
              </button>
            );
          })}
        </div>
      )}

      {/* Inspection Canvas */}
      {mode === 'split' ? (
        <div className="overflow-hidden rounded-xl border border-[#E2E6EC] bg-[#FFFFFF] dark:border-[#232834] dark:bg-[#14171F]">
          <div className="flex items-center justify-between border-b border-[#E2E6EC] px-4 py-2 text-xs text-[#64748B] dark:border-[#232834] dark:text-[#94A3B8]">
            <span>
              Left: Original {getFormatLabel(activeJob.sourceFormat)} ·{' '}
              <span className="font-mono tabular-nums">
                {formatBytes(activeJob.originalSize)}
              </span>
            </span>
            <span>Drag divider to inspect compression artifacts</span>
            <span>
              Right: Compressed{' '}
              {activeJob.outputFormat
                ? FORMAT_SPECS[activeJob.outputFormat].label
                : ''}{' '}
              ·{' '}
              <span className="font-mono tabular-nums">
                {formatBytes(activeJob.outputSize ?? 0)}
              </span>
            </span>
          </div>

          <div
            className={`flex min-h-[420px] items-center justify-center overflow-auto p-6 ${backdropClass}`}
          >
            <div
              ref={containerRef}
              role="slider"
              tabIndex={0}
              aria-label="Before and after comparison divider"
              aria-valuemin={2}
              aria-valuemax={98}
              aria-valuenow={Math.round(splitPos)}
              onPointerDown={handlePointerDown}
              onPointerMove={handlePointerMove}
              onPointerUp={handlePointerUp}
              onPointerCancel={handlePointerUp}
              onKeyDown={handleSliderKeyDown}
              className="relative inline-block cursor-ew-resize select-none overflow-hidden rounded-md shadow-sm focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#2563EB]"
            >
              {/* Base layer: Compressed output (Right side) */}
              <img
                src={outputPreview}
                alt={`Compressed ${activeJob.name}`}
                referrerPolicy="no-referrer"
                draggable={false}
                style={imgSizeStyle}
                className="block select-none"
              />

              {/* Overlay layer: Original (Left side, clipped to splitPos%) */}
              <div
                aria-hidden="true"
                style={{
                  clipPath: `inset(0 ${100 - splitPos}% 0 0)`,
                }}
                className="pointer-events-none absolute inset-0"
              >
                <img
                  src={activeJob.originalUrl}
                  alt=""
                  referrerPolicy="no-referrer"
                  draggable={false}
                  className="h-full w-full object-fill select-none"
                />
              </div>

              {/* Divider Line & Grab Handle */}
              <div
                aria-hidden="true"
                style={{ left: `${splitPos}%` }}
                className="pointer-events-none absolute inset-y-0 -translate-x-1/2"
              >
                <div className="h-full w-[2px] bg-white shadow-[0_0_6px_rgba(0,0,0,0.45)]" />
                <div className="absolute top-1/2 left-1/2 flex h-9 w-9 -translate-x-1/2 -translate-y-1/2 items-center justify-center rounded-full border border-white/80 bg-[#111827]/85 text-white shadow-md backdrop-blur-xs">
                  <MoveHorizontal className="h-4 w-4" />
                </div>
              </div>
            </div>
          </div>
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
          {/* Original Pane */}
          <div className="overflow-hidden rounded-xl border border-[#E2E6EC] bg-[#FFFFFF] dark:border-[#232834] dark:bg-[#14171F]">
            <div className="flex items-center justify-between border-b border-[#E2E6EC] px-4 py-2.5 text-xs dark:border-[#232834]">
              <span className="font-medium text-[#111827] dark:text-[#F3F4F6]">
                Original · {getFormatLabel(activeJob.sourceFormat)}
              </span>
              <span className="font-mono tabular-nums text-[#64748B] dark:text-[#94A3B8]">
                {activeJob.originalWidth}×{activeJob.originalHeight} ·{' '}
                {formatBytes(activeJob.originalSize)}
              </span>
            </div>
            <div
              className={`flex min-h-[380px] items-center justify-center overflow-auto p-5 ${backdropClass}`}
            >
              <img
                src={activeJob.originalUrl}
                alt={`Original ${activeJob.name}`}
                referrerPolicy="no-referrer"
                style={imgSizeStyle}
                className="block rounded-sm"
              />
            </div>
          </div>

          {/* Compressed Pane */}
          <div className="overflow-hidden rounded-xl border border-[#E2E6EC] bg-[#FFFFFF] dark:border-[#232834] dark:bg-[#14171F]">
            <div className="flex items-center justify-between border-b border-[#E2E6EC] px-4 py-2.5 text-xs dark:border-[#232834]">
              <span className="font-medium text-[#111827] dark:text-[#F3F4F6]">
                Output ·{' '}
                {activeJob.outputFormat
                  ? FORMAT_SPECS[activeJob.outputFormat].label
                  : 'Compressed'}
              </span>
              <span className="font-mono tabular-nums text-[#64748B] dark:text-[#94A3B8]">
                {activeJob.outputWidth}×{activeJob.outputHeight} ·{' '}
                {formatBytes(activeJob.outputSize ?? 0)}
              </span>
            </div>
            <div
              className={`flex min-h-[380px] items-center justify-center overflow-auto p-5 ${backdropClass}`}
            >
              <img
                src={outputPreview}
                alt={`Compressed ${activeJob.name}`}
                referrerPolicy="no-referrer"
                style={imgSizeStyle}
                className="block rounded-sm"
              />
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
