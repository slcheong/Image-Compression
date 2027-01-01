/**
 * Pure TypeScript binary codecs for BMP, ICO, QOI, TGA, and SVG optimization.
 * Zero external dependencies; spec-compliant binary encoders and decoders.
 */

/**
 * Encodes RGBA pixel data into a 24-bit (opaque) or 32-bit (with alpha) Windows BMP.
 */
export function encodeBMP(imageData: ImageData, preserveAlpha: boolean): Blob {
  const { width, height, data } = imageData;
  const bytesPerPixel = preserveAlpha ? 4 : 3;
  const rowStride = Math.ceil((width * bytesPerPixel) / 4) * 4;
  const pixelArraySize = rowStride * height;
  const headerSize = 14 + 40;
  const fileSize = headerSize + pixelArraySize;

  const buffer = new ArrayBuffer(fileSize);
  const view = new DataView(buffer);
  const bytes = new Uint8Array(buffer);

  // BITMAPFILEHEADER (14 bytes)
  view.setUint8(0, 0x42); // 'B'
  view.setUint8(1, 0x4d); // 'M'
  view.setUint32(2, fileSize, true);
  view.setUint16(6, 0, true);
  view.setUint16(8, 0, true);
  view.setUint32(10, headerSize, true);

  // BITMAPINFOHEADER (40 bytes)
  view.setUint32(14, 40, true);
  view.setInt32(18, width, true);
  view.setInt32(22, -height, true); // top-down DIB
  view.setUint16(26, 1, true); // color planes
  view.setUint16(28, bytesPerPixel * 8, true); // bpp
  view.setUint32(30, 0, true); // BI_RGB (uncompressed)
  view.setUint32(34, pixelArraySize, true);
  view.setInt32(38, 2835, true); // 72 DPI X
  view.setInt32(42, 2835, true); // 72 DPI Y
  view.setUint32(46, 0, true);
  view.setUint32(50, 0, true);

  for (let y = 0; y < height; y++) {
    const rowStart = headerSize + y * rowStride;
    for (let x = 0; x < width; x++) {
      const srcIdx = (y * width + x) * 4;
      const dstIdx = rowStart + x * bytesPerPixel;
      bytes[dstIdx] = data[srcIdx + 2]; // B
      bytes[dstIdx + 1] = data[srcIdx + 1]; // G
      bytes[dstIdx + 2] = data[srcIdx]; // R
      if (preserveAlpha) {
        bytes[dstIdx + 3] = data[srcIdx + 3]; // A
      }
    }
  }

  return new Blob([buffer], { type: 'image/bmp' });
}

/**
 * Wraps a PNG payload into a spec-compliant Windows ICO file.
 * Width and height must be 1..256 (256 is encoded as 0 in the ICO directory).
 */
export function encodeICOFromPNG(
  pngBytes: Uint8Array,
  width: number,
  height: number
): Blob {
  const headerSize = 6;
  const entrySize = 16;
  const totalSize = headerSize + entrySize + pngBytes.byteLength;
  const buffer = new ArrayBuffer(totalSize);
  const view = new DataView(buffer);
  const out = new Uint8Array(buffer);

  // ICONDIR (6 bytes)
  view.setUint16(0, 0, true); // reserved
  view.setUint16(2, 1, true); // type: 1 = ICO
  view.setUint16(4, 1, true); // image count: 1

  // ICONDIRENTRY (16 bytes)
  view.setUint8(6, width >= 256 ? 0 : width);
  view.setUint8(7, height >= 256 ? 0 : height);
  view.setUint8(8, 0); // palette count
  view.setUint8(9, 0); // reserved
  view.setUint16(10, 1, true); // color planes
  view.setUint16(12, 32, true); // bits per pixel
  view.setUint32(14, pngBytes.byteLength, true); // bytes in resource
  view.setUint32(18, headerSize + entrySize, true); // offset

  out.set(pngBytes, headerSize + entrySize);
  return new Blob([buffer], { type: 'image/x-icon' });
}

/**
 * Encodes ImageData into QOI (Quite OK Image) lossless binary format.
 * Full QOI specification: header + OP_RUN / OP_INDEX / OP_DIFF / OP_LUMA / OP_RGB / OP_RGBA + end marker.
 */
export function encodeQOI(imageData: ImageData, hasAlpha: boolean): Blob {
  const { width, height, data } = imageData;
  const channels = hasAlpha ? 4 : 3;
  const maxSize = width * height * (channels + 1) + 14 + 8;
  const bytes = new Uint8Array(maxSize);
  const view = new DataView(bytes.buffer);

  // Magic 'qoif'
  bytes[0] = 0x71;
  bytes[1] = 0x6f;
  bytes[2] = 0x69;
  bytes[3] = 0x66;
  view.setUint32(4, width, false);
  view.setUint32(8, height, false);
  bytes[12] = channels;
  bytes[13] = 0; // sRGB with linear alpha

  let p = 14;
  const index = new Uint8Array(64 * 4);

  let pr = 0;
  let pg = 0;
  let pb = 0;
  let pa = 255;
  let run = 0;

  const pixelCount = width * height;
  const lastPixel = pixelCount - 1;

  for (let i = 0; i < pixelCount; i++) {
    const o = i * 4;
    const r = data[o];
    const g = data[o + 1];
    const b = data[o + 2];
    const a = hasAlpha ? data[o + 3] : 255;

    if (r === pr && g === pg && b === pb && a === pa) {
      run++;
      if (run === 62 || i === lastPixel) {
        bytes[p++] = 0xc0 | (run - 1);
        run = 0;
      }
    } else {
      if (run > 0) {
        bytes[p++] = 0xc0 | (run - 1);
        run = 0;
      }

      const hash = ((r * 3 + g * 5 + b * 7 + a * 11) & 63) * 4;
      if (
        index[hash] === r &&
        index[hash + 1] === g &&
        index[hash + 2] === b &&
        index[hash + 3] === a
      ) {
        bytes[p++] = hash >> 2;
      } else {
        index[hash] = r;
        index[hash + 1] = g;
        index[hash + 2] = b;
        index[hash + 3] = a;

        if (a === pa) {
          const vr = ((r - pr + 128) & 255) - 128;
          const vg = ((g - pg + 128) & 255) - 128;
          const vb = ((b - pb + 128) & 255) - 128;

          const vgR = vr - vg;
          const vgB = vb - vg;

          if (vr > -3 && vr < 2 && vg > -3 && vg < 2 && vb > -3 && vb < 2) {
            bytes[p++] = 0x40 | ((vr + 2) << 4) | ((vg + 2) << 2) | (vb + 2);
          } else if (
            vgR > -9 &&
            vgR < 8 &&
            vg > -33 &&
            vg < 32 &&
            vgB > -9 &&
            vgB < 8
          ) {
            bytes[p++] = 0x80 | (vg + 32);
            bytes[p++] = ((vgR + 8) << 4) | (vgB + 8);
          } else {
            bytes[p++] = 0xfe;
            bytes[p++] = r;
            bytes[p++] = g;
            bytes[p++] = b;
          }
        } else {
          bytes[p++] = 0xff;
          bytes[p++] = r;
          bytes[p++] = g;
          bytes[p++] = b;
          bytes[p++] = a;
        }
      }
    }

    pr = r;
    pg = g;
    pb = b;
    pa = a;
  }

  // 8-byte end marker: 00 00 00 00 00 00 00 01
  for (let k = 0; k < 7; k++) bytes[p++] = 0;
  bytes[p++] = 1;

  return new Blob([bytes.subarray(0, p)], { type: 'image/qoi' });
}

/**
 * Decodes a QOI binary buffer into an ImageData object.
 */
export function decodeQOI(buffer: ArrayBuffer): ImageData {
  const bytes = new Uint8Array(buffer);
  const view = new DataView(buffer);

  if (
    bytes.length < 22 ||
    bytes[0] !== 0x71 ||
    bytes[1] !== 0x6f ||
    bytes[2] !== 0x69 ||
    bytes[3] !== 0x66
  ) {
    throw new Error('Invalid QOI image header');
  }

  const width = view.getUint32(4, false);
  const height = view.getUint32(8, false);
  if (width === 0 || height === 0 || width > 32768 || height > 32768) {
    throw new Error('Unsupported QOI image dimensions');
  }

  const out = new Uint8ClampedArray(width * height * 4);
  const index = new Uint8Array(64 * 4);

  let r = 0;
  let g = 0;
  let b = 0;
  let a = 255;
  let run = 0;
  let p = 14;
  const end = bytes.length - 8;

  for (let px = 0; px < out.length; px += 4) {
    if (run > 0) {
      run--;
    } else if (p < end) {
      const b1 = bytes[p++];
      if (b1 === 0xfe) {
        r = bytes[p++];
        g = bytes[p++];
        b = bytes[p++];
      } else if (b1 === 0xff) {
        r = bytes[p++];
        g = bytes[p++];
        b = bytes[p++];
        a = bytes[p++];
      } else if ((b1 & 0xc0) === 0x00) {
        const idx = (b1 & 0x3f) * 4;
        r = index[idx];
        g = index[idx + 1];
        b = index[idx + 2];
        a = index[idx + 3];
      } else if ((b1 & 0xc0) === 0x40) {
        r = (r + ((b1 >> 4) & 0x03) - 2) & 255;
        g = (g + ((b1 >> 2) & 0x03) - 2) & 255;
        b = (b + (b1 & 0x03) - 2) & 255;
      } else if ((b1 & 0xc0) === 0x80) {
        const b2 = bytes[p++];
        const vg = (b1 & 0x3f) - 32;
        r = (r + vg - 8 + ((b2 >> 4) & 0x0f)) & 255;
        g = (g + vg) & 255;
        b = (b + vg - 8 + (b2 & 0x0f)) & 255;
      } else if ((b1 & 0xc0) === 0xc0) {
        run = b1 & 0x3f;
      }

      const hash = ((r * 3 + g * 5 + b * 7 + a * 11) & 63) * 4;
      index[hash] = r;
      index[hash + 1] = g;
      index[hash + 2] = b;
      index[hash + 3] = a;
    }

    out[px] = r;
    out[px + 1] = g;
    out[px + 2] = b;
    out[px + 3] = a;
  }

  return new ImageData(out, width, height);
}

/**
 * Decodes Truevision TGA images (uncompressed & RLE, 24/32-bit truecolor or 8-bit grayscale).
 */
export function decodeTGA(buffer: ArrayBuffer): ImageData {
  const bytes = new Uint8Array(buffer);
  const view = new DataView(buffer);

  if (bytes.length < 18) {
    throw new Error('Invalid TGA file');
  }

  const idLength = bytes[0];
  const colorMapType = bytes[1];
  const imageType = bytes[2];
  const colorMapLength = view.getUint16(5, true);
  const colorMapDepth = bytes[7];
  const width = view.getUint16(12, true);
  const height = view.getUint16(14, true);
  const pixelDepth = bytes[16];
  const descriptor = bytes[17];

  if (width === 0 || height === 0) {
    throw new Error('Invalid TGA dimensions');
  }

  const topToBottom = (descriptor & 0x20) !== 0;
  const bytesPerPixel = pixelDepth >> 3;
  let offset = 18 + idLength;

  if (colorMapType === 1) {
    offset += colorMapLength * Math.ceil(colorMapDepth / 8);
  }

  const raw = new Uint8Array(width * height * bytesPerPixel);
  const isRLE = imageType === 9 || imageType === 10 || imageType === 11;

  if (isRLE) {
    let dst = 0;
    while (dst < raw.length && offset < bytes.length) {
      const packet = bytes[offset++];
      const count = (packet & 0x7f) + 1;
      if ((packet & 0x80) !== 0) {
        const px = bytes.subarray(offset, offset + bytesPerPixel);
        offset += bytesPerPixel;
        for (let i = 0; i < count && dst < raw.length; i++) {
          raw.set(px, dst);
          dst += bytesPerPixel;
        }
      } else {
        const byteCount = count * bytesPerPixel;
        raw.set(bytes.subarray(offset, offset + byteCount), dst);
        offset += byteCount;
        dst += byteCount;
      }
    }
  } else {
    raw.set(bytes.subarray(offset, offset + raw.length));
  }

  const out = new Uint8ClampedArray(width * height * 4);
  for (let y = 0; y < height; y++) {
    const srcY = topToBottom ? y : height - 1 - y;
    for (let x = 0; x < width; x++) {
      const srcIdx = (srcY * width + x) * bytesPerPixel;
      const dstIdx = (y * width + x) * 4;
      if (bytesPerPixel === 1) {
        const v = raw[srcIdx];
        out[dstIdx] = v;
        out[dstIdx + 1] = v;
        out[dstIdx + 2] = v;
        out[dstIdx + 3] = 255;
      } else if (bytesPerPixel === 3) {
        out[dstIdx] = raw[srcIdx + 2];
        out[dstIdx + 1] = raw[srcIdx + 1];
        out[dstIdx + 2] = raw[srcIdx];
        out[dstIdx + 3] = 255;
      } else if (bytesPerPixel === 4) {
        out[dstIdx] = raw[srcIdx + 2];
        out[dstIdx + 1] = raw[srcIdx + 1];
        out[dstIdx + 2] = raw[srcIdx];
        out[dstIdx + 3] = raw[srcIdx + 3];
      } else {
        throw new Error(`Unsupported TGA bit depth: ${pixelDepth}`);
      }
    }
  }

  return new ImageData(out, width, height);
}

/**
 * Minifies an SVG source string while preserving vector fidelity.
 * Precision scales with quality (100 = 3 decimals, 75 = 2 decimals, <=50 = 1 decimal).
 */
export function optimizeSVGMarkup(svgText: string, quality: number): Blob {
  const decimals = quality >= 90 ? 3 : quality >= 65 ? 2 : 1;

  let cleaned = svgText
    // Remove XML prolog & DOCTYPE
    .replace(/<\?xml[\s\S]*?\?>/gi, '')
    .replace(/<!DOCTYPE[\s\S]*?>/gi, '')
    // Remove comments
    .replace(/<!--[\s\S]*?-->/g, '')
    // Remove editor metadata blocks
    .replace(/<metadata[\s\S]*?<\/metadata>/gi, '')
    .replace(/<sodipodi:namedview[\s\S]*?\/>/gi, '')
    .replace(/<sodipodi:namedview[\s\S]*?<\/sodipodi:namedview>/gi, '')
    // Strip Inkscape/Sodipodi/Illustrator namespaced attributes
    .replace(/\s+(?:xmlns:)?(?:inkscape|sodipodi|sketch|illustrator|i):[a-z0-9_-]+="[^"]*"/gi, '')
    // Collapse whitespace between tags
    .replace(/>\s+</g, '><')
    // Collapse internal whitespace
    .replace(/\s{2,}/g, ' ')
    .trim();

  // Round overly precise floating-point numbers inside path/coordinate attributes
  const factor = Math.pow(10, decimals);
  cleaned = cleaned.replace(/(\d+\.\d{3,})/g, (match) => {
    const n = Number(match);
    if (!Number.isFinite(n)) return match;
    return String(Math.round(n * factor) / factor);
  });

  return new Blob([cleaned], { type: 'image/svg+xml' });
}

/**
 * Wraps a compressed raster image blob cleanly into a responsive SVG container.
 */
export async function wrapRasterAsSVG(
  compressedBlob: Blob,
  width: number,
  height: number
): Promise<Blob> {
  const dataUrl = await new Promise<string>((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result));
    reader.onerror = () => reject(new Error('Failed to encode raster into SVG'));
    reader.readAsDataURL(compressedBlob);
  });

  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}" viewBox="0 0 ${width} ${height}"><image width="${width}" height="${height}" href="${dataUrl}"/></svg>`;
  return new Blob([svg], { type: 'image/svg+xml' });
}
