export type EncodableFormat =
  | 'jpeg'
  | 'png'
  | 'webp'
  | 'avif'
  | 'gif'
  | 'bmp'
  | 'ico'
  | 'tiff'
  | 'svg'
  | 'qoi';

export type InputOnlyFormat = 'heic' | 'tga' | 'unknown';

export type SourceFormat = EncodableFormat | InputOnlyFormat;

export type OutputFormatChoice = 'original' | EncodableFormat;

export type ResizeMode = 'none' | 'scale' | 'maxWidth' | 'maxHeight' | 'exact';

export interface CompressionSettings {
  outputFormat: OutputFormatChoice;
  quality: number; // 1 to 100
  resizeMode: ResizeMode;
  scalePercent: number; // 10 to 100
  maxWidth: number;
  maxHeight: number;
  exactWidth: number;
  exactHeight: number;
  maintainAspect: boolean;
  matteColor: string; // hex color for transparent -> opaque formats
  keepSmallerIfSameFormat: boolean;
  filenameSuffix: string;
}

export type JobStatus = 'pending' | 'compressing' | 'done' | 'error';

export interface ImageJob {
  id: string;
  file: File;
  name: string;
  originalSize: number;
  sourceFormat: SourceFormat;
  originalUrl: string;
  originalWidth: number;
  originalHeight: number;
  hasAlpha: boolean;
  /** Optional per-file override; 'inherit' uses global settings.outputFormat */
  formatOverride: 'inherit' | OutputFormatChoice;
  status: JobStatus;
  error?: string;
  /** Compression output */
  outputBlob?: Blob;
  outputUrl?: string;
  /** Browser-renderable preview URL (matches outputUrl for web formats, PNG render for TIFF/QOI) */
  outputPreviewUrl?: string;
  outputSize?: number;
  outputFormat?: EncodableFormat;
  outputWidth?: number;
  outputHeight?: number;
  outputFilename?: string;
  keptOriginal?: boolean;
  autoFallbackNote?: string;
  durationMs?: number;
}

export interface FormatSpec {
  id: EncodableFormat;
  label: string;
  extension: string;
  mime: string;
  supportsAlpha: boolean;
  compressionType: 'Lossy' | 'Lossless' | 'Lossy & Lossless' | 'Vector / Hybrid';
  qualityAdjustable: boolean;
  summary: string;
  bestFor: string;
}

export interface CodecCapabilityMap {
  jpeg: boolean;
  png: boolean;
  webp: boolean;
  avif: boolean;
  gif: boolean;
  bmp: boolean;
  ico: boolean;
  tiff: boolean;
  svg: boolean;
  qoi: boolean;
}
