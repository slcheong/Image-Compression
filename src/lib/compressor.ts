import UPNG from 'upng-js';
import { GIFEncoder, quantize, applyPalette } from 'gifenc';
import UTIF from 'utif2';
import type {
  CompressionSettings,
  EncodableFormat,
  OutputFormatChoice,
  SourceFormat,
} from '../types/image';
import {
  decodeQOI,
  decodeTGA,
  encodeBMP,
  encodeICOFromPNG,
  encodeQOI,
  optimizeSVGMarkup,
  wrapRasterAsSVG,
} from './codecs';
import {
  buildOutputFilename,
  detectCodecCapabilities,
  detectSourceFormat,
  FORMAT_SPECS,
  isEncodableFormat,
} from './formats';

export interface DecodedSourceImage {
  canvas: HTMLCanvasElement;
  width: number;
  height: number;
  hasAlpha: boolean;
  sourceFormat: SourceFormat;
  previewUrl: string;
}

export interface CompressionResult {
  blob: Blob;
  url: string;
  previewUrl: string;
  size: number;
  format: EncodableFormat;
  width: number;
  height: number;
  filename: string;
  keptOriginal: boolean;
  autoFallbackNote?: string;
  durationMs: number;
}

/**
 * Checks whether an ImageData buffer contains any non-opaque pixels (alpha < 255).
 */
function detectAlphaChannel(imageData: ImageData): boolean {
  const data = imageData.data;
  // Sample stride for huge images while remaining exact for typical sizes
  const step = data.length > 4_000_000 ? 16 : 4;
  for (let i = 3; i < data.length; i += step) {
    if (data[i] < 255) return true;
  }
  return false;
}

function imageDataToCanvas(imageData: ImageData): HTMLCanvasElement {
  const canvas = document.createElement('canvas');
  canvas.width = imageData.width;
  canvas.height = imageData.height;
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('Canvas 2D context unavailable');
  ctx.putImageData(imageData, 0, 0);
  return canvas;
}

async function decodeViaHtmlImage(blob: Blob): Promise<HTMLCanvasElement> {
  const url = URL.createObjectURL(blob);
  try {
    const img = await new Promise<HTMLImageElement>((resolve, reject) => {
      const el = new Image();
      el.onload = () => resolve(el);
      el.onerror = () => reject(new Error('Browser could not decode this image'));
      el.src = url;
    });

    const width = img.naturalWidth || img.width || 512;
    const height = img.naturalHeight || img.height || 512;
    const canvas = document.createElement('canvas');
    canvas.width = width;
    canvas.height = height;
    const ctx = canvas.getContext('2d');
    if (!ctx) throw new Error('Canvas 2D context unavailable');
    ctx.drawImage(img, 0, 0, width, height);
    return canvas;
  } finally {
    URL.revokeObjectURL(url);
  }
}

async function canvasToBlob(
  canvas: HTMLCanvasElement,
  mime: string,
  quality?: number
): Promise<Blob> {
  return new Promise<Blob>((resolve, reject) => {
    canvas.toBlob(
      (blob) => {
        if (!blob) {
          reject(new Error(`Encoding failed for ${mime}`));
          return;
        }
        resolve(blob);
      },
      mime,
      quality
    );
  });
}

/**
 * Decodes ANY supported image file into an in-memory canvas and inspects alpha/dimensions.
 */
export async function decodeImageFile(file: File): Promise<DecodedSourceImage> {
  const sourceFormat = await detectSourceFormat(file);
  let canvas: HTMLCanvasElement;
  let previewUrl: string;

  if (sourceFormat === 'tiff') {
    const buf = await file.arrayBuffer();
    const ifds = UTIF.decode(buf);
    if (!ifds.length) throw new Error('TIFF file contains no readable pages');
    UTIF.decodeImage(buf, ifds[0]);
    const rgba = UTIF.toRGBA8(ifds[0]);
    const imageData = new ImageData(
      new Uint8ClampedArray(rgba),
      ifds[0].width,
      ifds[0].height
    );
    canvas = imageDataToCanvas(imageData);
    const previewBlob = await canvasToBlob(canvas, 'image/png');
    previewUrl = URL.createObjectURL(previewBlob);
  } else if (sourceFormat === 'heic') {
    const heicModule = await import('heic2any');
    const heic2any = heicModule.default;
    const converted = await heic2any({
      blob: file,
      toType: 'image/png',
      quality: 1,
    });
    const pngBlob = Array.isArray(converted) ? converted[0] : converted;
    canvas = await decodeViaHtmlImage(pngBlob);
    previewUrl = URL.createObjectURL(pngBlob);
  } else if (sourceFormat === 'qoi') {
    const buf = await file.arrayBuffer();
    const imageData = decodeQOI(buf);
    canvas = imageDataToCanvas(imageData);
    const previewBlob = await canvasToBlob(canvas, 'image/png');
    previewUrl = URL.createObjectURL(previewBlob);
  } else if (sourceFormat === 'tga') {
    const buf = await file.arrayBuffer();
    const imageData = decodeTGA(buf);
    canvas = imageDataToCanvas(imageData);
    const previewBlob = await canvasToBlob(canvas, 'image/png');
    previewUrl = URL.createObjectURL(previewBlob);
  } else {
    // Native decode: JPEG, PNG, WebP, AVIF, GIF, BMP, SVG, ICO
    try {
      canvas = await decodeViaHtmlImage(file);
      previewUrl = URL.createObjectURL(file);
    } catch (err) {
      // Fallback for PNG if browser rejects unusual PNG chunk
      if (sourceFormat === 'png') {
        const buf = await file.arrayBuffer();
        const decoded = UPNG.decode(buf);
        const rgba = new Uint8ClampedArray(UPNG.toRGBA8(decoded)[0]);
        const imageData = new ImageData(rgba, decoded.width, decoded.height);
        canvas = imageDataToCanvas(imageData);
        const previewBlob = await canvasToBlob(canvas, 'image/png');
        previewUrl = URL.createObjectURL(previewBlob);
      } else {
        throw err;
      }
    }
  }

  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('Canvas 2D context unavailable');
  const imageData = ctx.getImageData(0, 0, canvas.width, canvas.height);
  const hasAlpha = detectAlphaChannel(imageData);

  return {
    canvas,
    width: canvas.width,
    height: canvas.height,
    hasAlpha,
    sourceFormat,
    previewUrl,
  };
}

/**
 * Resolves the effective output format based on global/per-file choice and source format.
 * Default ('original') always keeps the exact same format whenever encodable.
 */
export async function resolveTargetFormat(
  choice: OutputFormatChoice,
  sourceFormat: SourceFormat,
  hasAlpha: boolean
): Promise<{ format: EncodableFormat; autoFallbackNote?: string }> {
  const caps = await detectCodecCapabilities();

  let target: EncodableFormat;
  let note: string | undefined;

  if (choice === 'original') {
    if (isEncodableFormat(sourceFormat)) {
      target = sourceFormat;
    } else if (sourceFormat === 'heic') {
      target = 'jpeg';
      note = 'HEIC auto-mapped to JPEG';
    } else if (sourceFormat === 'tga') {
      target = 'png';
      note = 'TGA auto-mapped to PNG';
    } else {
      target = hasAlpha ? 'png' : 'jpeg';
      note = `Auto-mapped to ${FORMAT_SPECS[target].label}`;
    }
  } else {
    target = choice;
  }

  // Graceful fallback if browser lacks native AVIF or WebP encoder
  if (target === 'avif' && !caps.avif) {
    target = 'webp';
    note = 'Browser lacks native AVIF encoder — saved as WebP';
  } else if (target === 'webp' && !caps.webp) {
    target = hasAlpha ? 'png' : 'jpeg';
    note = `Browser lacks native WebP encoder — saved as ${FORMAT_SPECS[target].label}`;
  }

  return { format: target, autoFallbackNote: note };
}

/**
 * Computes output dimensions based on resize settings.
 */
export function computeTargetDimensions(
  origWidth: number,
  origHeight: number,
  settings: CompressionSettings,
  targetFormat: EncodableFormat
): { width: number; height: number } {
  let width = origWidth;
  let height = origHeight;

  if (settings.resizeMode === 'scale') {
    const ratio = Math.max(0.05, Math.min(1, settings.scalePercent / 100));
    width = Math.max(1, Math.round(origWidth * ratio));
    height = Math.max(1, Math.round(origHeight * ratio));
  } else if (settings.resizeMode === 'maxWidth' && settings.maxWidth > 0) {
    if (origWidth > settings.maxWidth) {
      const ratio = settings.maxWidth / origWidth;
      width = settings.maxWidth;
      height = Math.max(1, Math.round(origHeight * ratio));
    }
  } else if (settings.resizeMode === 'maxHeight' && settings.maxHeight > 0) {
    if (origHeight > settings.maxHeight) {
      const ratio = settings.maxHeight / origHeight;
      height = settings.maxHeight;
      width = Math.max(1, Math.round(origWidth * ratio));
    }
  } else if (settings.resizeMode === 'exact') {
    const targetW = Math.max(1, settings.exactWidth || origWidth);
    const targetH = Math.max(1, settings.exactHeight || origHeight);
    if (settings.maintainAspect) {
      const ratio = Math.min(targetW / origWidth, targetH / origHeight);
      width = Math.max(1, Math.round(origWidth * ratio));
      height = Math.max(1, Math.round(origHeight * ratio));
    } else {
      width = targetW;
      height = targetH;
    }
  }

  // ICO specification supports up to 256×256 per directory entry
  if (targetFormat === 'ico' && (width > 256 || height > 256)) {
    const scale = Math.min(256 / width, 256 / height);
    width = Math.max(1, Math.round(width * scale));
    height = Math.max(1, Math.round(height * scale));
  }

  return { width, height };
}

/**
 * Renders the source canvas into a properly sized target canvas, applying matte background
 * when exporting to opaque formats (JPEG, or opaque BMP).
 */
function renderTargetCanvas(
  sourceCanvas: HTMLCanvasElement,
  targetWidth: number,
  targetHeight: number,
  fillMatte: boolean,
  matteColor: string
): HTMLCanvasElement {
  const out = document.createElement('canvas');
  out.width = targetWidth;
  out.height = targetHeight;
  const ctx = out.getContext('2d');
  if (!ctx) throw new Error('Canvas 2D context unavailable');

  if (fillMatte) {
    ctx.fillStyle = matteColor || '#ffffff';
    ctx.fillRect(0, 0, targetWidth, targetHeight);
  }

  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = 'high';
  ctx.drawImage(sourceCanvas, 0, 0, targetWidth, targetHeight);
  return out;
}

/**
 * Encodes PNG with real UPNG adaptive palette quantization when quality < 100%,
 * or lossless optimization comparing UPNG lossless vs native canvas PNG at 100%.
 */
async function encodeOptimizedPNG(
  canvas: HTMLCanvasElement,
  quality: number
): Promise<Blob> {
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('Canvas 2D context unavailable');
  const { width, height } = canvas;
  const imageData = ctx.getImageData(0, 0, width, height);
  const rgbaBuffer = imageData.data.buffer.slice(
    imageData.data.byteOffset,
    imageData.data.byteOffset + imageData.data.byteLength
  );

  if (quality >= 100) {
    // Compare lossless UPNG and native canvas PNG and pick whichever is smaller
    const upngBuf = UPNG.encode([rgbaBuffer], width, height, 0);
    const upngBlob = new Blob([upngBuf], { type: 'image/png' });
    const nativeBlob = await canvasToBlob(canvas, 'image/png');
    return upngBlob.size <= nativeBlob.size ? upngBlob : nativeBlob;
  }

  // Map quality 1..99 to quantized color count (12..256 colors)
  // Higher quality -> up to 256 colors; lower quality -> tighter palette for dramatic byte savings
  const cnum = Math.max(8, Math.min(256, Math.round(8 + (quality / 99) * 248)));
  const quantized = UPNG.encode([rgbaBuffer], width, height, cnum);
  return new Blob([quantized], { type: 'image/png' });
}

/**
 * Encodes GIF89a with adaptive color quantization and optional 1-bit transparency.
 */
function encodeOptimizedGIF(
  canvas: HTMLCanvasElement,
  quality: number,
  hasAlpha: boolean
): Blob {
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('Canvas 2D context unavailable');
  const { width, height } = canvas;
  const imageData = ctx.getImageData(0, 0, width, height);
  const maxColors = Math.max(16, Math.min(256, Math.round(16 + (quality / 100) * 240)));

  const format = hasAlpha ? 'rgba4444' : 'rgb565';
  const palette = quantize(imageData.data, maxColors, {
    format,
    oneBitAlpha: hasAlpha,
    clearAlpha: hasAlpha,
    clearAlphaThreshold: 128,
  });

  const index = applyPalette(imageData.data, palette, format);

  let transparentIndex = -1;
  if (hasAlpha) {
    transparentIndex = palette.findIndex((c) => c.length >= 4 && c[3] === 0);
  }

  const gif = GIFEncoder();
  gif.writeFrame(index, width, height, {
    palette,
    transparent: transparentIndex >= 0,
    transparentIndex: transparentIndex >= 0 ? transparentIndex : 0,
  });
  gif.finish();

  const bytes = gif.bytes();
  const copy = new Uint8Array(bytes.byteLength);
  copy.set(bytes);
  return new Blob([copy], { type: 'image/gif' });
}

/**
 * Main universal compression & conversion entrypoint.
 */
export async function compressDecodedImage(
  file: File,
  decoded: DecodedSourceImage,
  settings: CompressionSettings,
  formatOverride: 'inherit' | OutputFormatChoice = 'inherit'
): Promise<CompressionResult> {
  const startedAt = performance.now();

  const effectiveChoice: OutputFormatChoice =
    formatOverride === 'inherit' ? settings.outputFormat : formatOverride;

  const { format: targetFormat, autoFallbackNote } = await resolveTargetFormat(
    effectiveChoice,
    decoded.sourceFormat,
    decoded.hasAlpha
  );

  // Special vector-to-vector path: SVG -> SVG preserves crisp vectors and minifies XML markup!
  if (
    decoded.sourceFormat === 'svg' &&
    targetFormat === 'svg' &&
    settings.resizeMode === 'none'
  ) {
    const rawSvg = await file.text();
    let outBlob = optimizeSVGMarkup(rawSvg, settings.quality);
    let keptOriginal = false;

    if (settings.keepSmallerIfSameFormat && outBlob.size >= file.size) {
      outBlob = file.slice(0, file.size, 'image/svg+xml');
      keptOriginal = true;
    }

    const durationMs = Math.max(1, Math.round(performance.now() - startedAt));
    const svgUrl = URL.createObjectURL(outBlob);
    return {
      blob: outBlob,
      url: svgUrl,
      previewUrl: svgUrl,
      size: outBlob.size,
      format: 'svg',
      width: decoded.width,
      height: decoded.height,
      filename: buildOutputFilename(file.name, 'svg', settings.filenameSuffix),
      keptOriginal,
      autoFallbackNote,
      durationMs,
    };
  }

  const { width, height } = computeTargetDimensions(
    decoded.width,
    decoded.height,
    settings,
    targetFormat
  );

  const needsMatte = targetFormat === 'jpeg' && decoded.hasAlpha;
  const targetCanvas = renderTargetCanvas(
    decoded.canvas,
    width,
    height,
    needsMatte,
    settings.matteColor
  );

  const q = Math.max(0.01, Math.min(1, settings.quality / 100));
  let outBlob: Blob;

  switch (targetFormat) {
    case 'jpeg': {
      outBlob = await canvasToBlob(targetCanvas, 'image/jpeg', q);
      break;
    }
    case 'webp': {
      outBlob = await canvasToBlob(targetCanvas, 'image/webp', q);
      break;
    }
    case 'avif': {
      outBlob = await canvasToBlob(targetCanvas, 'image/avif', q);
      break;
    }
    case 'png': {
      outBlob = await encodeOptimizedPNG(targetCanvas, settings.quality);
      break;
    }
    case 'gif': {
      outBlob = encodeOptimizedGIF(targetCanvas, settings.quality, decoded.hasAlpha);
      break;
    }
    case 'bmp': {
      const ctx = targetCanvas.getContext('2d');
      if (!ctx) throw new Error('Canvas 2D context unavailable');
      const imgData = ctx.getImageData(0, 0, width, height);
      outBlob = encodeBMP(imgData, decoded.hasAlpha);
      break;
    }
    case 'ico': {
      const pngBlob = await encodeOptimizedPNG(targetCanvas, settings.quality);
      const pngBytes = new Uint8Array(await pngBlob.arrayBuffer());
      outBlob = encodeICOFromPNG(pngBytes, width, height);
      break;
    }
    case 'tiff': {
      const ctx = targetCanvas.getContext('2d');
      if (!ctx) throw new Error('Canvas 2D context unavailable');
      const imgData = ctx.getImageData(0, 0, width, height);
      const tiffBuf = UTIF.encodeImage(imgData.data, width, height);
      outBlob = new Blob([tiffBuf], { type: 'image/tiff' });
      break;
    }
    case 'qoi': {
      const ctx = targetCanvas.getContext('2d');
      if (!ctx) throw new Error('Canvas 2D context unavailable');
      const imgData = ctx.getImageData(0, 0, width, height);
      outBlob = encodeQOI(imgData, decoded.hasAlpha);
      break;
    }
    case 'svg': {
      // Raster -> SVG: compress raster using WebP/PNG first and wrap cleanly in responsive SVG
      const innerBlob = decoded.hasAlpha
        ? await encodeOptimizedPNG(targetCanvas, settings.quality)
        : await canvasToBlob(targetCanvas, 'image/webp', q).catch(() =>
            canvasToBlob(targetCanvas, 'image/jpeg', q)
          );
      outBlob = await wrapRasterAsSVG(innerBlob, width, height);
      break;
    }
  }

  let keptOriginal = false;
  const isSameFormatAndSize =
    decoded.sourceFormat === targetFormat &&
    width === decoded.width &&
    height === decoded.height;

  if (
    settings.keepSmallerIfSameFormat &&
    isSameFormatAndSize &&
    outBlob.size >= file.size
  ) {
    outBlob = file.slice(0, file.size, FORMAT_SPECS[targetFormat].mime);
    keptOriginal = true;
  }

  const durationMs = Math.max(1, Math.round(performance.now() - startedAt));
  const outputUrl = URL.createObjectURL(outBlob);
  let previewUrl = outputUrl;

  // Browsers cannot render TIFF or QOI blobs directly in <img> tags; provide an exact canvas preview
  if (targetFormat === 'tiff' || targetFormat === 'qoi') {
    const previewBlob = await canvasToBlob(targetCanvas, 'image/png');
    previewUrl = URL.createObjectURL(previewBlob);
  }

  return {
    blob: outBlob,
    url: outputUrl,
    previewUrl,
    size: outBlob.size,
    format: targetFormat,
    width,
    height,
    filename: buildOutputFilename(file.name, targetFormat, settings.filenameSuffix),
    keptOriginal,
    autoFallbackNote,
    durationMs,
  };
}
