declare module 'upng-js' {
  interface DecodedPNG {
    width: number;
    height: number;
    depth: number;
    ctype: number;
    data: Uint8Array;
    frames: Array<{ delay: number }>;
  }
  const UPNG: {
    decode(buffer: ArrayBuffer): DecodedPNG;
    toRGBA8(img: DecodedPNG): ArrayBuffer[];
    encode(
      imgs: ArrayBuffer[],
      w: number,
      h: number,
      cnum: number,
      dels?: number[]
    ): ArrayBuffer;
  };
  export default UPNG;
}

declare module 'gifenc' {
  export interface GIFEncoderInstance {
    writeFrame(
      index: Uint8Array,
      width: number,
      height: number,
      opts?: {
        palette?: number[][];
        transparent?: boolean;
        transparentIndex?: number;
        delay?: number;
        repeat?: number;
        dispose?: number;
      }
    ): void;
    finish(): void;
    bytes(): Uint8Array;
  }
  export function GIFEncoder(): GIFEncoderInstance;
  export function quantize(
    rgba: Uint8Array | Uint8ClampedArray,
    maxColors: number,
    options?: {
      format?: 'rgb565' | 'rgb444' | 'rgba4444';
      oneBitAlpha?: boolean | number;
      clearAlpha?: boolean;
      clearAlphaThreshold?: number;
    }
  ): number[][];
  export function applyPalette(
    rgba: Uint8Array | Uint8ClampedArray,
    palette: number[][],
    format?: 'rgb565' | 'rgb444' | 'rgba4444'
  ): Uint8Array;
}

declare module 'utif2' {
  export interface IFD {
    width: number;
    height: number;
    [key: string]: unknown;
  }
  const UTIF: {
    decode(buffer: ArrayBuffer): IFD[];
    decodeImage(buffer: ArrayBuffer, ifd: IFD): void;
    toRGBA8(ifd: IFD): Uint8Array;
    encodeImage(
      rgba: Uint8Array | Uint8ClampedArray | ArrayBuffer,
      w: number,
      h: number
    ): ArrayBuffer;
  };
  export default UTIF;
}
