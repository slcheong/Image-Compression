import {
  AlertCircle,
  Archive,
  Download,
  Eye,
  Loader2,
  Trash2,
} from 'lucide-react';
import type {
  CompressionSettings,
  ImageJob,
  OutputFormatChoice,
} from '../types/image';
import {
  ENCODABLE_FORMAT_LIST,
  FORMAT_SPECS,
  formatBytes,
  formatSavings,
  getFormatLabel,
} from '../lib/formats';

interface QueueListProps {
  jobs: ImageJob[];
  settings: CompressionSettings;
  onOverrideFormat: (id: string, format: 'inherit' | OutputFormatChoice) => void;
  onInspect: (id: string) => void;
  onDownloadOne: (job: ImageJob) => void;
  onDownloadAll: () => void;
  onRemoveOne: (id: string) => void;
  onClearAll: () => void;
  isZipping: boolean;
}

export function QueueList({
  jobs,
  settings,
  onOverrideFormat,
  onInspect,
  onDownloadOne,
  onDownloadAll,
  onRemoveOne,
  onClearAll,
  isZipping,
}: QueueListProps) {
  const completedJobs = jobs.filter((j) => j.status === 'done');
  const compressingCount = jobs.filter(
    (j) => j.status === 'pending' || j.status === 'compressing'
  ).length;

  const totalOriginal = completedJobs.reduce((acc, j) => acc + j.originalSize, 0);
  const totalOutput = completedJobs.reduce(
    (acc, j) => acc + (j.outputSize ?? 0),
    0
  );
  const totalSavings = formatSavings(totalOriginal, totalOutput);

  return (
    <div className="space-y-4">
      {/* Batch Summary Bar */}
      <div className="flex flex-col justify-between gap-4 rounded-xl border border-[#E2E6EC] bg-[#FFFFFF] p-4 sm:flex-row sm:items-center dark:border-[#232834] dark:bg-[#14171F]">
        <div className="grid grid-cols-2 gap-x-8 gap-y-2 sm:flex sm:items-center">
          <div>
            <p className="text-xs text-[#64748B] dark:text-[#94A3B8]">Queue</p>
            <p className="font-mono text-sm font-semibold tabular-nums text-[#111827] dark:text-[#F3F4F6]">
              {completedJobs.length}/{jobs.length} ready
              {compressingCount > 0 ? ` · ${compressingCount} working` : ''}
            </p>
          </div>
          <div>
            <p className="text-xs text-[#64748B] dark:text-[#94A3B8]">
              Original → Output
            </p>
            <p className="font-mono text-sm font-semibold tabular-nums text-[#111827] dark:text-[#F3F4F6]">
              {formatBytes(totalOriginal)} → {formatBytes(totalOutput)}
            </p>
          </div>
          <div>
            <p className="text-xs text-[#64748B] dark:text-[#94A3B8]">
              Total change
            </p>
            <p
              className={`font-mono text-sm font-semibold tabular-nums ${
                totalSavings.isSmaller
                  ? 'text-[#16A34A] dark:text-[#4ADE80]'
                  : totalSavings.isSame
                    ? 'text-[#64748B] dark:text-[#94A3B8]'
                    : 'text-[#D97706] dark:text-[#FBBF24]'
              }`}
            >
              {completedJobs.length > 0
                ? `${totalSavings.label} (${formatBytes(Math.abs(totalSavings.deltaBytes))} ${totalSavings.isSmaller ? 'saved' : 'added'})`
                : '—'}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={onClearAll}
            className="rounded-lg border border-[#E2E6EC] px-3 py-2 text-xs font-medium text-[#64748B] transition-colors hover:bg-[#F1F4F8] hover:text-[#111827] whitespace-nowrap shrink-0 dark:border-[#2B3242] dark:text-[#94A3B8] dark:hover:bg-[#1E2430] dark:hover:text-[#F3F4F6]"
          >
            Clear all
          </button>
          <button
            type="button"
            onClick={onDownloadAll}
            disabled={completedJobs.length === 0 || isZipping}
            className="inline-flex items-center gap-1.5 rounded-lg bg-[#2563EB] px-4 py-2 text-xs font-medium text-white transition-colors hover:bg-[#1D4ED8] disabled:cursor-not-allowed disabled:opacity-50 whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#2563EB]"
          >
            {isZipping ? (
              <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />
            ) : completedJobs.length > 1 ? (
              <Archive className="h-3.5 w-3.5" aria-hidden="true" />
            ) : (
              <Download className="h-3.5 w-3.5" aria-hidden="true" />
            )}
            <span>
              {isZipping
                ? 'Bundling ZIP…'
                : completedJobs.length > 1
                  ? `Download all (${completedJobs.length} .zip)`
                  : 'Download image'}
            </span>
          </button>
        </div>
      </div>

      {/* High-Density Queue Table */}
      <div className="overflow-hidden rounded-xl border border-[#E2E6EC] bg-[#FFFFFF] dark:border-[#232834] dark:bg-[#14171F]">
        <div className="hidden grid-cols-[minmax(0,1.6fr)_150px_190px_110px_136px] items-center gap-4 border-b border-[#E2E6EC] bg-[#F8F9FA] px-4 py-2.5 text-xs font-medium text-[#64748B] md:grid dark:border-[#232834] dark:bg-[#10131A] dark:text-[#94A3B8]">
          <span>Image</span>
          <span>Target format</span>
          <span className="text-right">Size</span>
          <span className="text-right">Delta</span>
          <span className="text-right">Actions</span>
        </div>

        <ul className="divide-y divide-[#E2E6EC] dark:divide-[#232834]">
          {jobs.map((job) => {
            const savings =
              job.status === 'done' && job.outputSize !== undefined
                ? formatSavings(job.originalSize, job.outputSize)
                : null;
            const globalDefaultLabel =
              settings.outputFormat === 'original'
                ? `Default (${getFormatLabel(job.sourceFormat)})`
                : `Default (${FORMAT_SPECS[settings.outputFormat].label})`;

            return (
              <li
                key={job.id}
                className="grid grid-cols-1 items-center gap-3 px-4 py-3 transition-colors hover:bg-[#F8F9FA]/80 md:grid-cols-[minmax(0,1.6fr)_150px_190px_110px_136px] md:gap-4 dark:hover:bg-[#1A1F2B]/60"
              >
                {/* Thumbnail + File Info */}
                <div className="flex min-w-0 items-center gap-3">
                  <button
                    type="button"
                    onClick={() => job.status === 'done' && onInspect(job.id)}
                    disabled={job.status !== 'done'}
                    title={job.status === 'done' ? 'Inspect before & after' : undefined}
                    className="checkerboard-light relative h-12 w-12 shrink-0 overflow-hidden rounded-lg border border-[#E2E6EC] focus-visible:outline-2 focus-visible:outline-[#2563EB] dark:border-[#2B3242]"
                  >
                    {job.originalUrl && (
                      <img
                        src={job.outputPreviewUrl || job.outputUrl || job.originalUrl}
                        alt={job.name}
                        referrerPolicy="no-referrer"
                        className="h-full w-full object-cover"
                      />
                    )}
                  </button>

                  <div className="min-w-0 flex-1">
                    <p
                      className="truncate text-sm font-medium text-[#111827] dark:text-[#F3F4F6]"
                      title={job.outputFilename || job.name}
                    >
                      {job.outputFilename || job.name}
                    </p>
                    <div className="mt-0.5 flex flex-wrap items-center gap-x-1.5 text-xs text-[#64748B] dark:text-[#94A3B8]">
                      <span className="font-mono">
                        {getFormatLabel(job.sourceFormat)}
                        {job.outputFormat &&
                        job.outputFormat !== job.sourceFormat
                          ? ` → ${FORMAT_SPECS[job.outputFormat].label}`
                          : ''}
                      </span>
                      {job.originalWidth > 0 && (
                        <>
                          <span aria-hidden="true">·</span>
                          <span className="font-mono tabular-nums">
                            {job.outputWidth &&
                            (job.outputWidth !== job.originalWidth ||
                              job.outputHeight !== job.originalHeight)
                              ? `${job.originalWidth}×${job.originalHeight} → ${job.outputWidth}×${job.outputHeight}`
                              : `${job.originalWidth}×${job.originalHeight}`}
                          </span>
                        </>
                      )}
                      {job.keptOriginal && (
                        <>
                          <span aria-hidden="true">·</span>
                          <span>Original kept (already optimal)</span>
                        </>
                      )}
                      {job.autoFallbackNote && (
                        <>
                          <span aria-hidden="true">·</span>
                          <span>{job.autoFallbackNote}</span>
                        </>
                      )}
                    </div>
                    {job.status === 'error' && job.error && (
                      <p className="mt-1 flex items-center gap-1 text-xs text-[#DC2626] dark:text-[#F87171]">
                        <AlertCircle className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                        <span>{job.error}</span>
                      </p>
                    )}
                  </div>
                </div>

                {/* Per-file Output Format Override */}
                <div className="flex items-center justify-between gap-2 md:block">
                  <span className="text-xs text-[#64748B] md:hidden dark:text-[#94A3B8]">
                    Format
                  </span>
                  <select
                    aria-label={`Output format for ${job.name}`}
                    value={job.formatOverride}
                    onChange={(e) =>
                      onOverrideFormat(
                        job.id,
                        e.target.value as 'inherit' | OutputFormatChoice
                      )
                    }
                    className="w-full max-w-[180px] rounded-md border border-[#D4DBE4] bg-[#F8F9FA] px-2.5 py-1.5 text-xs font-medium text-[#111827] focus:border-[#2563EB] focus:outline-none md:max-w-none dark:border-[#2B3242] dark:bg-[#0C0E12] dark:text-[#F3F4F6]"
                  >
                    <option value="inherit">{globalDefaultLabel}</option>
                    <option value="original">
                      Original ({getFormatLabel(job.sourceFormat)})
                    </option>
                    {ENCODABLE_FORMAT_LIST.map((spec) => (
                      <option key={spec.id} value={spec.id}>
                        Convert → {spec.label}
                      </option>
                    ))}
                  </select>
                </div>

                {/* Size Before → After */}
                <div className="flex items-center justify-between md:block md:text-right">
                  <span className="text-xs text-[#64748B] md:hidden dark:text-[#94A3B8]">
                    Size
                  </span>
                  <div className="font-mono text-xs tabular-nums">
                    <span className="text-[#64748B] dark:text-[#94A3B8]">
                      {formatBytes(job.originalSize)}
                    </span>
                    <span className="mx-1 text-[#94A3B8]" aria-hidden="true">
                      →
                    </span>
                    {job.status === 'done' && job.outputSize !== undefined ? (
                      <span className="font-semibold text-[#111827] dark:text-[#F3F4F6]">
                        {formatBytes(job.outputSize)}
                      </span>
                    ) : job.status === 'error' ? (
                      <span className="text-[#DC2626] dark:text-[#F87171]">
                        Failed
                      </span>
                    ) : (
                      <span className="inline-flex items-center gap-1 text-[#2563EB] dark:text-[#60A5FA]">
                        <Loader2 className="h-3 w-3 animate-spin" aria-hidden="true" />
                        <span>Working</span>
                      </span>
                    )}
                  </div>
                </div>

                {/* Savings Delta */}
                <div className="flex items-center justify-between md:block md:text-right">
                  <span className="text-xs text-[#64748B] md:hidden dark:text-[#94A3B8]">
                    Delta
                  </span>
                  {savings ? (
                    <span
                      className={`font-mono text-xs font-semibold tabular-nums ${
                        savings.isSmaller
                          ? 'text-[#16A34A] dark:text-[#4ADE80]'
                          : savings.isSame
                            ? 'text-[#64748B] dark:text-[#94A3B8]'
                            : 'text-[#D97706] dark:text-[#FBBF24]'
                      }`}
                    >
                      {savings.label}
                    </span>
                  ) : (
                    <span className="font-mono text-xs text-[#94A3B8]">—</span>
                  )}
                </div>

                {/* Row Actions */}
                <div className="flex items-center justify-end gap-1">
                  <button
                    type="button"
                    onClick={() => onInspect(job.id)}
                    disabled={job.status !== 'done'}
                    title="Inspect before & after"
                    className="inline-flex items-center gap-1 rounded-md px-2.5 py-1.5 text-xs font-medium text-[#475569] transition-colors hover:bg-[#EDF1F7] hover:text-[#111827] disabled:opacity-40 whitespace-nowrap shrink-0 dark:text-[#CBD5E1] dark:hover:bg-[#232834]"
                  >
                    <Eye className="h-3.5 w-3.5" aria-hidden="true" />
                    <span className="md:sr-only">Compare</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => onDownloadOne(job)}
                    disabled={job.status !== 'done'}
                    title={`Download ${job.outputFilename || job.name}`}
                    className="inline-flex items-center gap-1 rounded-md px-2.5 py-1.5 text-xs font-medium text-[#2563EB] transition-colors hover:bg-[#EFF6FF] disabled:opacity-40 whitespace-nowrap shrink-0 dark:text-[#60A5FA] dark:hover:bg-[#1E293B]"
                  >
                    <Download className="h-3.5 w-3.5" aria-hidden="true" />
                    <span className="md:sr-only">Save</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => onRemoveOne(job.id)}
                    title={`Remove ${job.name}`}
                    aria-label={`Remove ${job.name}`}
                    className="inline-flex items-center rounded-md p-1.5 text-[#64748B] transition-colors hover:bg-[#FEE2E2] hover:text-[#DC2626] dark:text-[#94A3B8] dark:hover:bg-[#451A1A] dark:hover:text-[#F87171]"
                  >
                    <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                  </button>
                </div>
              </li>
            );
          })}
        </ul>
      </div>
    </div>
  );
}
