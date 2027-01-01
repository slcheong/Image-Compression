import { Moon, RotateCcw, Sun } from 'lucide-react';
import type {
  CodecCapabilityMap,
  CompressionSettings,
  OutputFormatChoice,
  ResizeMode,
} from '../types/image';
import { ENCODABLE_FORMAT_LIST, FORMAT_SPECS } from '../lib/formats';

interface SettingsSidebarProps {
  settings: CompressionSettings;
  onChange: (next: Partial<CompressionSettings>) => void;
  onReset: () => void;
  capabilities: CodecCapabilityMap;
  isDark: boolean;
  onToggleTheme: () => void;
}

const QUALITY_PRESETS = [
  { label: 'Compact', value: 50 },
  { label: 'Balanced', value: 78 },
  { label: 'High', value: 90 },
  { label: 'Lossless', value: 100 },
] as const;

const MATTE_SWATCHES = [
  { label: 'White', hex: '#ffffff' },
  { label: 'Black', hex: '#000000' },
  { label: 'Warm Paper', hex: '#f4f1ea' },
  { label: 'Slate', hex: '#0f172a' },
] as const;

export function SettingsSidebar({
  settings,
  onChange,
  onReset,
  capabilities,
  isDark,
  onToggleTheme,
}: SettingsSidebarProps) {
  const selectedFormatSpec =
    settings.outputFormat === 'original'
      ? null
      : FORMAT_SPECS[settings.outputFormat];

  const qualityNote =
    selectedFormatSpec && !selectedFormatSpec.qualityAdjustable
      ? `${selectedFormatSpec.label} is strictly lossless; quality slider does not alter output.`
      : settings.outputFormat === 'png'
        ? settings.quality >= 100
          ? 'Lossless PNG optimization (full 24/32-bit color).'
          : `Adaptive PNG palette quantization (~${Math.max(8, Math.round(8 + (settings.quality / 99) * 248))} colors, preserves alpha).`
        : settings.outputFormat === 'original'
          ? 'Applied per image using its native codec (lossy quality or PNG palette quantization).'
          : `${selectedFormatSpec?.label ?? 'Image'} compression level (${settings.quality}%).`;

  return (
    <aside className="w-full shrink-0 border-b border-[#E2E6EC] bg-[#FFFFFF] lg:w-[300px] lg:border-b-0 lg:border-r dark:border-[#232834] dark:bg-[#14171F]">
      <div className="flex h-full flex-col justify-between">
        <div className="divide-y divide-[#E2E6EC] dark:divide-[#232834]">
          {/* Section 1: Output Format */}
          <div className="p-5">
            <div className="mb-3 flex items-center justify-between gap-2">
              <h2 className="font-display text-sm font-semibold text-[#111827] dark:text-[#F3F4F6]">
                Output format
              </h2>
              <button
                type="button"
                onClick={onReset}
                title="Reset settings to defaults"
                className="inline-flex items-center gap-1 text-xs font-medium text-[#64748B] transition-colors hover:text-[#111827] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#2563EB] whitespace-nowrap shrink-0 dark:text-[#94A3B8] dark:hover:text-[#F3F4F6]"
              >
                <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Reset</span>
              </button>
            </div>

            <label htmlFor="global-format-select" className="sr-only">
              Target output format
            </label>
            <select
              id="global-format-select"
              value={settings.outputFormat}
              onChange={(e) =>
                onChange({
                  outputFormat: e.target.value as OutputFormatChoice,
                })
              }
              className="w-full rounded-lg border border-[#D4DBE4] bg-[#F8F9FA] px-3 py-2.5 text-sm font-medium text-[#111827] transition-colors focus:border-[#2563EB] focus:outline-none focus:ring-2 focus:ring-[#2563EB]/20 dark:border-[#2B3242] dark:bg-[#0C0E12] dark:text-[#F3F4F6]"
            >
              <option value="original">Original format (default)</option>
              <optgroup label="Web &amp; Modern">
                {(['jpeg', 'png', 'webp', 'avif'] as const).map((id) => {
                  const spec = FORMAT_SPECS[id];
                  const supported = capabilities[id];
                  return (
                    <option key={id} value={id}>
                      {spec.label} (.{spec.extension})
                      {!supported ? ' — auto-fallback' : ''}
                    </option>
                  );
                })}
              </optgroup>
              <optgroup label="Graphics, Print &amp; Specialized">
                {(['gif', 'ico', 'tiff', 'bmp', 'svg', 'qoi'] as const).map(
                  (id) => {
                    const spec = FORMAT_SPECS[id];
                    return (
                      <option key={id} value={id}>
                        {spec.label} (.{spec.extension})
                      </option>
                    );
                  }
                )}
              </optgroup>
            </select>

            <p className="mt-2.5 text-xs leading-relaxed text-[#64748B] dark:text-[#94A3B8]">
              {settings.outputFormat === 'original'
                ? 'Each image stays in its own input format unless overridden per file.'
                : selectedFormatSpec?.summary}
            </p>

            {/* Quick Format Buttons */}
            <div className="mt-3 grid grid-cols-5 gap-1 rounded-lg bg-[#F1F4F8] p-1 dark:bg-[#0C0E12]">
              {(
                [
                  { id: 'original', label: 'Same' },
                  { id: 'jpeg', label: 'JPG' },
                  { id: 'png', label: 'PNG' },
                  { id: 'webp', label: 'WebP' },
                  { id: 'avif', label: 'AVIF' },
                ] as const
              ).map((opt) => {
                const active = settings.outputFormat === opt.id;
                return (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => onChange({ outputFormat: opt.id })}
                    className={`rounded-md py-1.5 text-xs font-medium transition-colors whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-[#2563EB] ${
                      active
                        ? 'bg-[#FFFFFF] text-[#111827] shadow-xs dark:bg-[#1E2430] dark:text-[#F3F4F6]'
                        : 'text-[#64748B] hover:text-[#111827] dark:text-[#94A3B8] dark:hover:text-[#F3F4F6]'
                    }`}
                  >
                    {opt.label}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Section 2: Quality */}
          <div className="p-5">
            <div className="mb-3 flex items-baseline justify-between gap-2">
              <label
                htmlFor="quality-slider"
                className="font-display text-sm font-semibold text-[#111827] dark:text-[#F3F4F6]"
              >
                Quality
              </label>
              <span className="font-mono text-sm font-semibold tabular-nums text-[#2563EB] dark:text-[#60A5FA]">
                {settings.quality}%
              </span>
            </div>

            <input
              id="quality-slider"
              type="range"
              min={5}
              max={100}
              step={1}
              value={settings.quality}
              onChange={(e) => onChange({ quality: Number(e.target.value) })}
              className="kilo-slider w-full"
            />

            <div className="mt-3 grid grid-cols-4 gap-1 rounded-lg bg-[#F1F4F8] p-1 dark:bg-[#0C0E12]">
              {QUALITY_PRESETS.map((preset) => {
                const active = settings.quality === preset.value;
                return (
                  <button
                    key={preset.label}
                    type="button"
                    onClick={() => onChange({ quality: preset.value })}
                    className={`rounded-md py-1.5 text-xs font-medium transition-colors whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-[#2563EB] ${
                      active
                        ? 'bg-[#FFFFFF] text-[#111827] shadow-xs dark:bg-[#1E2430] dark:text-[#F3F4F6]'
                        : 'text-[#64748B] hover:text-[#111827] dark:text-[#94A3B8] dark:hover:text-[#F3F4F6]'
                    }`}
                  >
                    {preset.label}
                  </button>
                );
              })}
            </div>

            <p className="mt-2.5 text-xs leading-relaxed text-[#64748B] dark:text-[#94A3B8]">
              {qualityNote}
            </p>
          </div>

          {/* Section 3: Resize */}
          <div className="p-5">
            <div className="mb-3 flex items-center justify-between gap-2">
              <label
                htmlFor="resize-mode-select"
                className="font-display text-sm font-semibold text-[#111827] dark:text-[#F3F4F6]"
              >
                Dimensions
              </label>
              <span className="font-mono text-xs tabular-nums text-[#64748B] dark:text-[#94A3B8]">
                {settings.resizeMode === 'none'
                  ? '100%'
                  : settings.resizeMode === 'scale'
                    ? `${settings.scalePercent}%`
                    : settings.resizeMode === 'maxWidth'
                      ? `≤ ${settings.maxWidth}px`
                      : settings.resizeMode === 'maxHeight'
                        ? `≤ ${settings.maxHeight}px`
                        : `${settings.exactWidth}×${settings.exactHeight}`}
              </span>
            </div>

            <select
              id="resize-mode-select"
              value={settings.resizeMode}
              onChange={(e) =>
                onChange({ resizeMode: e.target.value as ResizeMode })
              }
              className="w-full rounded-lg border border-[#D4DBE4] bg-[#F8F9FA] px-3 py-2 text-sm text-[#111827] focus:border-[#2563EB] focus:outline-none focus:ring-2 focus:ring-[#2563EB]/20 dark:border-[#2B3242] dark:bg-[#0C0E12] dark:text-[#F3F4F6]"
            >
              <option value="none">Keep original dimensions</option>
              <option value="scale">Scale by percentage</option>
              <option value="maxWidth">Limit max width</option>
              <option value="maxHeight">Limit max height</option>
              <option value="exact">Exact width &amp; height</option>
            </select>

            {settings.resizeMode === 'scale' && (
              <div className="mt-3 space-y-2">
                <input
                  type="range"
                  min={10}
                  max={100}
                  step={5}
                  value={settings.scalePercent}
                  onChange={(e) =>
                    onChange({ scalePercent: Number(e.target.value) })
                  }
                  aria-label="Scale percentage"
                  className="kilo-slider w-full"
                />
                <div className="flex items-center justify-between font-mono text-xs tabular-nums text-[#64748B] dark:text-[#94A3B8]">
                  <span>10%</span>
                  <span>50%</span>
                  <span>100%</span>
                </div>
              </div>
            )}

            {settings.resizeMode === 'maxWidth' && (
              <div className="mt-3 flex items-center gap-2">
                <input
                  type="number"
                  min={16}
                  max={12000}
                  value={settings.maxWidth}
                  onChange={(e) =>
                    onChange({
                      maxWidth: Math.max(16, Number(e.target.value) || 1920),
                    })
                  }
                  aria-label="Maximum width in pixels"
                  className="w-full rounded-lg border border-[#D4DBE4] bg-[#F8F9FA] px-3 py-2 font-mono text-sm tabular-nums text-[#111827] focus:border-[#2563EB] focus:outline-none dark:border-[#2B3242] dark:bg-[#0C0E12] dark:text-[#F3F4F6]"
                />
                <span className="font-mono text-xs text-[#64748B] dark:text-[#94A3B8]">
                  px
                </span>
              </div>
            )}

            {settings.resizeMode === 'maxHeight' && (
              <div className="mt-3 flex items-center gap-2">
                <input
                  type="number"
                  min={16}
                  max={12000}
                  value={settings.maxHeight}
                  onChange={(e) =>
                    onChange({
                      maxHeight: Math.max(16, Number(e.target.value) || 1080),
                    })
                  }
                  aria-label="Maximum height in pixels"
                  className="w-full rounded-lg border border-[#D4DBE4] bg-[#F8F9FA] px-3 py-2 font-mono text-sm tabular-nums text-[#111827] focus:border-[#2563EB] focus:outline-none dark:border-[#2B3242] dark:bg-[#0C0E12] dark:text-[#F3F4F6]"
                />
                <span className="font-mono text-xs text-[#64748B] dark:text-[#94A3B8]">
                  px
                </span>
              </div>
            )}

            {settings.resizeMode === 'exact' && (
              <div className="mt-3 space-y-2.5">
                <div className="grid grid-cols-2 gap-2">
                  <div>
                    <label
                      htmlFor="exact-w"
                      className="mb-1 block text-xs text-[#64748B] dark:text-[#94A3B8]"
                    >
                      Width (px)
                    </label>
                    <input
                      id="exact-w"
                      type="number"
                      min={16}
                      max={12000}
                      value={settings.exactWidth}
                      onChange={(e) =>
                        onChange({
                          exactWidth: Math.max(16, Number(e.target.value) || 1200),
                        })
                      }
                      className="w-full rounded-lg border border-[#D4DBE4] bg-[#F8F9FA] px-2.5 py-1.5 font-mono text-sm tabular-nums text-[#111827] focus:border-[#2563EB] focus:outline-none dark:border-[#2B3242] dark:bg-[#0C0E12] dark:text-[#F3F4F6]"
                    />
                  </div>
                  <div>
                    <label
                      htmlFor="exact-h"
                      className="mb-1 block text-xs text-[#64748B] dark:text-[#94A3B8]"
                    >
                      Height (px)
                    </label>
                    <input
                      id="exact-h"
                      type="number"
                      min={16}
                      max={12000}
                      value={settings.exactHeight}
                      onChange={(e) =>
                        onChange({
                          exactHeight: Math.max(16, Number(e.target.value) || 1200),
                        })
                      }
                      className="w-full rounded-lg border border-[#D4DBE4] bg-[#F8F9FA] px-2.5 py-1.5 font-mono text-sm tabular-nums text-[#111827] focus:border-[#2563EB] focus:outline-none dark:border-[#2B3242] dark:bg-[#0C0E12] dark:text-[#F3F4F6]"
                    />
                  </div>
                </div>
                <label className="flex cursor-pointer items-center gap-2 text-xs text-[#475569] dark:text-[#94A3B8]">
                  <input
                    type="checkbox"
                    checked={settings.maintainAspect}
                    onChange={(e) =>
                      onChange({ maintainAspect: e.target.checked })
                    }
                    className="h-4 w-4 rounded border-[#CBD5E1] accent-[#2563EB]"
                  />
                  <span>Fit within box (preserve aspect ratio)</span>
                </label>
              </div>
            )}
          </div>

          {/* Section 4: Transparency Matte & Export Options */}
          <div className="p-5 space-y-4">
            <div>
              <div className="mb-2 flex items-center justify-between">
                <span className="font-display text-sm font-semibold text-[#111827] dark:text-[#F3F4F6]">
                  Alpha matte fill
                </span>
                <span className="font-mono text-xs text-[#64748B] dark:text-[#94A3B8]">
                  {settings.matteColor.toUpperCase()}
                </span>
              </div>
              <p className="mb-2.5 text-xs text-[#64748B] dark:text-[#94A3B8]">
                Background fill used when converting transparent images to JPEG.
              </p>
              <div className="flex items-center gap-2">
                {MATTE_SWATCHES.map((swatch) => {
                  const selected =
                    settings.matteColor.toLowerCase() === swatch.hex;
                  return (
                    <button
                      key={swatch.hex}
                      type="button"
                      title={swatch.label}
                      aria-label={`Set matte color to ${swatch.label}`}
                      onClick={() => onChange({ matteColor: swatch.hex })}
                      style={{ backgroundColor: swatch.hex }}
                      className={`h-7 w-7 rounded-md border transition-transform ${
                        selected
                          ? 'scale-105 border-[#2563EB] ring-2 ring-[#2563EB]/30'
                          : 'border-[#CBD5E1] dark:border-[#3B4254]'
                      }`}
                    />
                  );
                })}
                <label
                  title="Pick custom matte color"
                  className="ml-auto flex cursor-pointer items-center gap-1.5 rounded-md border border-[#D4DBE4] px-2.5 py-1 text-xs font-medium text-[#475569] hover:border-[#94A3B8] dark:border-[#2B3242] dark:text-[#CBD5E1]"
                >
                  <input
                    type="color"
                    value={settings.matteColor}
                    onChange={(e) => onChange({ matteColor: e.target.value })}
                    className="h-4 w-4 cursor-pointer border-0 bg-transparent p-0"
                  />
                  <span>Custom</span>
                </label>
              </div>
            </div>

            <div className="space-y-3 pt-1">
              <div>
                <label
                  htmlFor="filename-suffix"
                  className="mb-1.5 block text-xs font-medium text-[#475569] dark:text-[#94A3B8]"
                >
                  Filename suffix (optional)
                </label>
                <input
                  id="filename-suffix"
                  type="text"
                  value={settings.filenameSuffix}
                  placeholder="e.g. -min (leave blank to keep name)"
                  onChange={(e) => onChange({ filenameSuffix: e.target.value })}
                  className="w-full rounded-lg border border-[#D4DBE4] bg-[#F8F9FA] px-3 py-1.5 font-mono text-xs text-[#111827] placeholder:font-sans placeholder:text-[#94A3B8] focus:border-[#2563EB] focus:outline-none dark:border-[#2B3242] dark:bg-[#0C0E12] dark:text-[#F3F4F6]"
                />
              </div>

              <label className="flex cursor-pointer items-start gap-2.5 text-xs leading-relaxed text-[#475569] dark:text-[#94A3B8]">
                <input
                  type="checkbox"
                  checked={settings.keepSmallerIfSameFormat}
                  onChange={(e) =>
                    onChange({ keepSmallerIfSameFormat: e.target.checked })
                  }
                  className="mt-0.5 h-4 w-4 rounded border-[#CBD5E1] accent-[#2563EB]"
                />
                <span>
                  Keep original file if re-encoding in the same format yields a
                  larger size
                </span>
              </label>
            </div>
          </div>
        </div>

        {/* Bottom Workspace Preferences */}
        <div className="border-t border-[#E2E6EC] p-4 dark:border-[#232834]">
          <div className="flex items-center justify-between gap-2">
            <span className="text-xs text-[#64748B] dark:text-[#94A3B8]">
              {ENCODABLE_FORMAT_LIST.length} output codecs · Local browser engine
            </span>
            <button
              type="button"
              onClick={onToggleTheme}
              aria-label={isDark ? 'Switch to light studio' : 'Switch to darkroom'}
              className="inline-flex items-center gap-1.5 rounded-md border border-[#E2E6EC] px-2.5 py-1.5 text-xs font-medium text-[#475569] transition-colors hover:bg-[#F1F4F8] hover:text-[#111827] whitespace-nowrap shrink-0 dark:border-[#2B3242] dark:text-[#CBD5E1] dark:hover:bg-[#1E2430]"
            >
              {isDark ? (
                <>
                  <Sun className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>Light</span>
                </>
              ) : (
                <>
                  <Moon className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>Dark</span>
                </>
              )}
            </button>
          </div>
        </div>
      </div>
    </aside>
  );
}
