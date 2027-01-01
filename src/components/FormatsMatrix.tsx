import { Check, Info } from 'lucide-react';
import type {
  CodecCapabilityMap,
  EncodableFormat,
  OutputFormatChoice,
} from '../types/image';
import { ENCODABLE_FORMAT_LIST, INPUT_ONLY_FORMATS } from '../lib/formats';

interface FormatsMatrixProps {
  capabilities: CodecCapabilityMap;
  currentOutputFormat: OutputFormatChoice;
  onSelectTargetFormat: (format: OutputFormatChoice) => void;
}

export function FormatsMatrix({
  capabilities,
  currentOutputFormat,
  onSelectTargetFormat,
}: FormatsMatrixProps) {
  return (
    <div className="mx-auto max-w-5xl space-y-8 py-2">
      <div>
        <h1 className="font-display text-2xl font-bold tracking-tight text-[#111827] dark:text-[#F3F4F6]">
          Supported formats &amp; codec capabilities
        </h1>
        <p className="mt-2 max-w-2xl text-sm leading-relaxed text-[#475569] dark:text-[#94A3B8]">
          By default, Kilo preserves each image&apos;s original format. You can
          also convert any input format to any target format below, processed
          entirely inside your browser.
        </p>
      </div>

      {/* Output & Bidirectional Format Table */}
      <div className="overflow-hidden rounded-xl border border-[#E2E6EC] bg-[#FFFFFF] dark:border-[#232834] dark:bg-[#14171F]">
        <div className="overflow-x-auto">
          <table className="w-full border-collapse text-left text-sm">
            <thead>
              <tr className="border-b border-[#E2E6EC] bg-[#F8F9FA] text-xs font-medium text-[#64748B] dark:border-[#232834] dark:bg-[#10131A] dark:text-[#94A3B8]">
                <th className="px-4 py-3">Format</th>
                <th className="px-4 py-3">Compression</th>
                <th className="px-4 py-3">Alpha</th>
                <th className="px-4 py-3">Browser encoder</th>
                <th className="px-4 py-3">Best suited for</th>
                <th className="px-4 py-3 text-right">Target</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#E2E6EC] dark:divide-[#232834]">
              {ENCODABLE_FORMAT_LIST.map((spec) => {
                const isSupported = capabilities[spec.id];
                const isActive = currentOutputFormat === spec.id;
                return (
                  <tr
                    key={spec.id}
                    className="transition-colors hover:bg-[#F8F9FA]/70 dark:hover:bg-[#1A1F2B]/50"
                  >
                    <td className="px-4 py-3.5 align-top">
                      <div className="font-display font-semibold text-[#111827] dark:text-[#F3F4F6]">
                        {spec.label}
                      </div>
                      <div className="font-mono text-xs text-[#64748B] dark:text-[#94A3B8]">
                        .{spec.extension} · {spec.mime}
                      </div>
                    </td>
                    <td className="px-4 py-3.5 align-top text-xs text-[#475569] dark:text-[#CBD5E1]">
                      {spec.compressionType}
                    </td>
                    <td className="px-4 py-3.5 align-top text-xs text-[#475569] dark:text-[#CBD5E1]">
                      {spec.supportsAlpha ? 'Yes' : 'No (matte fill)'}
                    </td>
                    <td className="px-4 py-3.5 align-top text-xs">
                      {isSupported ? (
                        <span className="inline-flex items-center gap-1 font-medium text-[#16A34A] dark:text-[#4ADE80]">
                          <Check className="h-3.5 w-3.5" aria-hidden="true" />
                          <span>Ready</span>
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1 font-medium text-[#D97706] dark:text-[#FBBF24]">
                          <Info className="h-3.5 w-3.5" aria-hidden="true" />
                          <span>Auto-fallback</span>
                        </span>
                      )}
                    </td>
                    <td className="max-w-xs px-4 py-3.5 align-top text-xs leading-relaxed text-[#64748B] dark:text-[#94A3B8]">
                      {spec.bestFor}
                    </td>
                    <td className="px-4 py-3.5 text-right align-top">
                      <button
                        type="button"
                        onClick={() =>
                          onSelectTargetFormat(
                            isActive
                              ? 'original'
                              : (spec.id as EncodableFormat)
                          )
                        }
                        className={`rounded-md px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                          isActive
                            ? 'bg-[#2563EB] text-white'
                            : 'border border-[#D4DBE4] text-[#111827] hover:bg-[#F1F4F8] dark:border-[#2B3242] dark:text-[#F3F4F6] dark:hover:bg-[#1E2430]'
                        }`}
                      >
                        {isActive ? 'Selected' : `Convert to ${spec.label}`}
                      </button>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>

      {/* Input-Only Decoding Support */}
      <div className="space-y-3">
        <h2 className="font-display text-base font-semibold text-[#111827] dark:text-[#F3F4F6]">
          Additional input-only decoders
        </h2>
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          {INPUT_ONLY_FORMATS.map((fmt) => (
            <div
              key={fmt.id}
              className="rounded-xl border border-[#E2E6EC] bg-[#FFFFFF] p-4 dark:border-[#232834] dark:bg-[#14171F]"
            >
              <div className="flex items-baseline justify-between gap-2">
                <h3 className="font-display text-sm font-semibold text-[#111827] dark:text-[#F3F4F6]">
                  {fmt.label}
                </h3>
                <span className="font-mono text-xs text-[#64748B] dark:text-[#94A3B8]">
                  {fmt.extensions}
                </span>
              </div>
              <p className="mt-1.5 text-xs leading-relaxed text-[#64748B] dark:text-[#94A3B8]">
                {fmt.summary}
              </p>
              <p className="mt-2 font-mono text-xs text-[#475569] dark:text-[#CBD5E1]">
                Same-format default auto-maps to {fmt.autoFallback}
              </p>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
