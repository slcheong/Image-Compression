import type {
  CodecCapabilityMap,
  EncodableFormat,
  FormatSpec,
  SourceFormat,
} from '../types/image';

export const FORMAT_SPECS: Record<EncodableFormat, FormatSpec> = {
  jpeg: {
    id: 'jpeg',
    label: 'JPEG',
    extension: 'jpg',
    mime: 'image/jpeg',
    supportsAlpha: false,
    compressionType: 'Lossy',
    qualityAdjustable: true,
    summary: 'Universal photographic format with compact file sizes and broad compatibility.',
    bestFor: 'Photos, editorial imagery, legacy web compatibility',
  },
  png: {
    id: 'png',
    label: 'PNG',
    extension: 'png',
    mime: 'image/png',
    supportsAlpha: true,
    compressionType: 'Lossy & Lossless',
    qualityAdjustable: true,
    summary: 'Alpha-ready raster format. Quality < 100% applies adaptive palette quantization (like pngquant).',
    bestFor: 'UI screenshots, transparent assets, crisp typography',
  },
  webp: {
    id: 'webp',
    label: 'WebP',
    extension: 'webp',
    mime: 'image/webp',
    supportsAlpha: true,
    compressionType: 'Lossy & Lossless',
    qualityAdjustable: true,
    summary: 'Modern web standard offering 25–35% smaller files than JPEG and PNG with full alpha.',
    bestFor: 'Web delivery, e-commerce catalogs, responsive hero images',
  },
  avif: {
    id: 'avif',
    label: 'AVIF',
    extension: 'avif',
    mime: 'image/avif',
    supportsAlpha: true,
    compressionType: 'Lossy & Lossless',
    qualityAdjustable: true,
    summary: 'Next-generation AV1-based image codec delivering superior compression ratios.',
    bestFor: 'High-efficiency web photography and ultra-low bandwidth delivery',
  },
  gif: {
    id: 'gif',
    label: 'GIF',
    extension: 'gif',
    mime: 'image/gif',
    supportsAlpha: true,
    compressionType: 'Lossy',
    qualityAdjustable: true,
    summary: 'Indexed-color GIF89a with adaptive 16–256 color palette and 1-bit transparency.',
    bestFor: 'Flat graphics, retro sprites, universal email embeds',
  },
  bmp: {
    id: 'bmp',
    label: 'BMP',
    extension: 'bmp',
    mime: 'image/bmp',
    supportsAlpha: true,
    compressionType: 'Lossless',
    qualityAdjustable: false,
    summary: 'Uncompressed Windows DIB bitmap (24-bit RGB or 32-bit BGRA).',
    bestFor: 'Raw pixel interchange, desktop applications, embedded systems',
  },
  ico: {
    id: 'ico',
    label: 'ICO',
    extension: 'ico',
    mime: 'image/x-icon',
    supportsAlpha: true,
    compressionType: 'Lossy & Lossless',
    qualityAdjustable: true,
    summary: 'Windows icon container with embedded compressed PNG (auto-scaled to 256×256 max).',
    bestFor: 'Website favicons, desktop application shortcuts',
  },
  tiff: {
    id: 'tiff',
    label: 'TIFF',
    extension: 'tiff',
    mime: 'image/tiff',
    supportsAlpha: true,
    compressionType: 'Lossless',
    qualityAdjustable: false,
    summary: 'Archival baseline RGBA TIFF used in print workflows and photography pipelines.',
    bestFor: 'Print prepress, archival masters, desktop publishing',
  },
  svg: {
    id: 'svg',
    label: 'SVG',
    extension: 'svg',
    mime: 'image/svg+xml',
    supportsAlpha: true,
    compressionType: 'Vector / Hybrid',
    qualityAdjustable: true,
    summary: 'Minifies SVG vector markup directly; wraps raster sources inside a responsive SVG frame.',
    bestFor: 'Logos, icons, scalable vector illustrations',
  },
  qoi: {
    id: 'qoi',
    label: 'QOI',
    extension: 'qoi',
    mime: 'image/qoi',
    supportsAlpha: true,
    compressionType: 'Lossless',
    qualityAdjustable: false,
    summary: 'Quite OK Image — fast, modern lossless raster codec with compact binary encoding.',
    bestFor: 'Game engines, fast lossless textures, real-time asset pipelines',
  },
};

export const ENCODABLE_FORMAT_LIST: FormatSpec[] = [
  FORMAT_SPECS.jpeg,
  FORMAT_SPECS.png,
  FORMAT_SPECS.webp,
  FORMAT_SPECS.avif,
  FORMAT_SPECS.gif,
  FORMAT_SPECS.ico,
  FORMAT_SPECS.tiff,
  FORMAT_SPECS.bmp,
  FORMAT_SPECS.svg,
  FORMAT_SPECS.qoi,
];

export const INPUT_ONLY_FORMATS = [
  {
    id: 'heic' as const,
    label: 'HEIC / HEIF',
    extensions: '.heic, .heif',
    summary: 'Apple iPhone & modern camera High Efficiency photos (decoded locally via heic2any).',
    autoFallback: 'JPEG',
  },
  {
    id: 'tga' as const,
    label: 'TGA',
    extensions: '.tga',
    summary: 'Truevision TARGA texture format (uncompressed & RLE decoded in pure TypeScript).',
    autoFallback: 'PNG',
  },
];

export const ACCEPT_ATTRIBUTE = [
  'image/*',
  '.jpg',
  '.jpeg',
  '.jfif',
  '.png',
  '.webp',
  '.avif',
  '.gif',
  '.bmp',
  '.ico',
  '.tif',
  '.tiff',
  '.svg',
  '.heic',
  '.heif',
  '.tga',
  '.qoi',
].join(',');

export function isEncodableFormat(format: SourceFormat): format is EncodableFormat {
  return format in FORMAT_SPECS;
}

export function getFormatLabel(format: SourceFormat): string {
  if (format in FORMAT_SPECS) {
    return FORMAT_SPECS[format as EncodableFormat].label;
  }
  if (format === 'heic') return 'HEIC';
  if (format === 'tga') return 'TGA';
  return 'IMG';
}

/**
 * Detects an image's true format using file magic bytes first, then MIME type and extension.
 */
export async function detectSourceFormat(file: File): Promise<SourceFormat> {
  const head = new Uint8Array(await file.slice(0, 64).arrayBuffer());

  // JPEG: FF D8 FF
  if (head.length >= 3 && head[0] === 0xff && head[1] === 0xd8 && head[2] === 0xff) {
    return 'jpeg';
  }
  // PNG: 89 50 4E 47 0D 0A 1A 0A
  if (
    head.length >= 8 &&
    head[0] === 0x89 &&
    head[1] === 0x50 &&
    head[2] === 0x4e &&
    head[3] === 0x47
  ) {
    return 'png';
  }
  // GIF: GIF87a / GIF89a
  if (
    head.length >= 6 &&
    head[0] === 0x47 &&
    head[1] === 0x49 &&
    head[2] === 0x46 &&
    head[3] === 0x38
  ) {
    return 'gif';
  }
  // WebP: RIFF....WEBP
  if (
    head.length >= 12 &&
    head[0] === 0x52 &&
    head[1] === 0x49 &&
    head[2] === 0x46 &&
    head[3] === 0x46 &&
    head[8] === 0x57 &&
    head[9] === 0x45 &&
    head[10] === 0x42 &&
    head[11] === 0x50
  ) {
    return 'webp';
  }
  // BMP: BM
  if (head.length >= 2 && head[0] === 0x42 && head[1] === 0x4d) {
    return 'bmp';
  }
  // ICO: 00 00 01 00
  if (
    head.length >= 4 &&
    head[0] === 0x00 &&
    head[1] === 0x00 &&
    head[2] === 0x01 &&
    head[3] === 0x00
  ) {
    return 'ico';
  }
  // TIFF: II 2A 00 or MM 00 2A
  if (
    head.length >= 4 &&
    ((head[0] === 0x49 && head[1] === 0x49 && head[2] === 0x2a && head[3] === 0x00) ||
      (head[0] === 0x4d && head[1] === 0x4d && head[2] === 0x00 && head[3] === 0x2a))
  ) {
    return 'tiff';
  }
  // QOI: qoif
  if (
    head.length >= 4 &&
    head[0] === 0x71 &&
    head[1] === 0x6f &&
    head[2] === 0x69 &&
    head[3] === 0x66
  ) {
    return 'qoi';
  }
  // ISO BMFF (AVIF / HEIC / HEIF): ....ftyp
  if (
    head.length >= 12 &&
    head[4] === 0x66 &&
    head[5] === 0x74 &&
    head[6] === 0x79 &&
    head[7] === 0x70
  ) {
    const brand = String.fromCharCode(head[8], head[9], head[10], head[11]);
    if (brand === 'avif' || brand === 'avis') return 'avif';
    if (
      brand === 'heic' ||
      brand === 'heix' ||
      brand === 'hevc' ||
      brand === 'hevx' ||
      brand === 'mif1' ||
      brand === 'msf1'
    ) {
      // Check compatible brands for avif too
      const ascii = new TextDecoder().decode(head);
      if (ascii.includes('avif')) return 'avif';
      return 'heic';
    }
  }
  // SVG text check
  const headText = new TextDecoder().decode(head).trimStart();
  if (headText.startsWith('<svg') || headText.startsWith('<?xml')) {
    const ext = file.name.split('.').pop()?.toLowerCase();
    if (file.type === 'image/svg+xml' || ext === 'svg' || headText.includes('<svg')) {
      return 'svg';
    }
  }

  // Fallback to MIME type & file extension
  const mime = file.type.toLowerCase();
  const ext = file.name.split('.').pop()?.toLowerCase() ?? '';

  if (mime === 'image/jpeg' || mime === 'image/jpg' || ext === 'jpg' || ext === 'jpeg' || ext === 'jfif') return 'jpeg';
  if (mime === 'image/png' || ext === 'png') return 'png';
  if (mime === 'image/webp' || ext === 'webp') return 'webp';
  if (mime === 'image/avif' || ext === 'avif') return 'avif';
  if (mime === 'image/gif' || ext === 'gif') return 'gif';
  if (mime === 'image/bmp' || ext === 'bmp') return 'bmp';
  if (mime === 'image/x-icon' || mime === 'image/vnd.microsoft.icon' || ext === 'ico') return 'ico';
  if (mime === 'image/tiff' || ext === 'tif' || ext === 'tiff') return 'tiff';
  if (mime === 'image/svg+xml' || ext === 'svg') return 'svg';
  if (mime === 'image/heic' || mime === 'image/heif' || ext === 'heic' || ext === 'heif') return 'heic';
  if (ext === 'tga') return 'tga';
  if (ext === 'qoi') return 'qoi';

  return 'unknown';
}

/**
 * Tests actual browser encoding support for native canvas codecs (WebP, AVIF, JPEG, PNG)
 * and combines with our built-in pure JS/TS codecs.
 */
let cachedCapabilities: CodecCapabilityMap | null = null;

async function testCanvasEncode(mime: string): Promise<boolean> {
  if (typeof document === 'undefined') return false;
  const canvas = document.createElement('canvas');
  canvas.width = 4;
  canvas.height = 4;
  const ctx = canvas.getContext('2d');
  if (!ctx) return false;
  ctx.fillStyle = '#2563eb';
  ctx.fillRect(0, 0, 4, 4);

  return new Promise<boolean>((resolve) => {
    try {
      canvas.toBlob(
        (blob) => {
          resolve(Boolean(blob && blob.type === mime && blob.size > 0));
        },
        mime,
        0.8
      );
    } catch {
      resolve(false);
    }
  });
}

export async function detectCodecCapabilities(): Promise<CodecCapabilityMap> {
  if (cachedCapabilities) return cachedCapabilities;

  const [jpeg, png, webp, avif] = await Promise.all([
    testCanvasEncode('image/jpeg'),
    testCanvasEncode('image/png'),
    testCanvasEncode('image/webp'),
    testCanvasEncode('image/avif'),
  ]);

  cachedCapabilities = {
    jpeg,
    png: true, // Always supported via UPNG + Canvas
    webp,
    avif,
    gif: true, // Built-in gifenc
    bmp: true, // Built-in BMP encoder
    ico: true, // Built-in ICO encoder
    tiff: true, // Built-in UTIF encoder
    svg: true, // Built-in SVG optimizer/wrapper
    qoi: true, // Built-in QOI encoder
  };

  return cachedCapabilities;
}

export function formatBytes(bytes: number): string {
  if (!Number.isFinite(bytes) || bytes < 0) return '0 B';
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

export function formatSavings(original: number, compressed: number): {
  deltaBytes: number;
  percent: number;
  label: string;
  isSmaller: boolean;
  isSame: boolean;
} {
  if (original <= 0) {
    return { deltaBytes: 0, percent: 0, label: '0%', isSmaller: false, isSame: true };
  }
  const deltaBytes = original - compressed;
  const percent = (deltaBytes / original) * 100;
  if (Math.abs(deltaBytes) < 1) {
    return { deltaBytes: 0, percent: 0, label: '0.0%', isSmaller: false, isSame: true };
  }
  if (deltaBytes > 0) {
    return {
      deltaBytes,
      percent,
      label: `-${percent.toFixed(1)}%`,
      isSmaller: true,
      isSame: false,
    };
  }
  return {
    deltaBytes,
    percent,
    label: `+${Math.abs(percent).toFixed(1)}%`,
    isSmaller: false,
    isSame: false,
  };
}

export function buildOutputFilename(
  originalName: string,
  targetFormat: EncodableFormat,
  suffix: string
): string {
  const lastDot = originalName.lastIndexOf('.');
  const base = lastDot > 0 ? originalName.slice(0, lastDot) : originalName;
  const cleanSuffix = suffix.trim();
  const ext = FORMAT_SPECS[targetFormat].extension;
  return `${base}${cleanSuffix}.${ext}`;
}
