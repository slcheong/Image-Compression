import sampleArchitectureUrl from '../assets/images/sample_architecture_1798768649962.jpg';
import sampleCeramicUrl from '../assets/images/sample_ceramic_1798768649512.jpg';
import sampleBotanicalUrl from '../assets/images/sample_botanical_1798768650281.jpg';

/**
 * Generates a realistic mixed-format sample pack (JPEG, PNG, WebP) from our
 * bundled studio photography so users can immediately test same-format default
 * compression and cross-format conversion in one click.
 */

const SAMPLE_SOURCES = [
  {
    url: sampleArchitectureUrl,
    filename: 'concrete-pavilion.jpg',
    targetMime: 'image/jpeg',
    quality: 0.96,
  },
  {
    url: sampleCeramicUrl,
    filename: 'ceramic-vessel.png',
    targetMime: 'image/png',
    quality: 1.0,
  },
  {
    url: sampleBotanicalUrl,
    filename: 'monstera-macro.webp',
    targetMime: 'image/webp',
    quality: 0.96,
  },
] as const;

async function fetchAsSampleFile(
  url: string,
  filename: string,
  targetMime: string,
  quality: number
): Promise<File> {
  const res = await fetch(url);
  if (!res.ok) {
    throw new Error(`Failed to fetch sample image: ${filename}`);
  }
  const rawBlob = await res.blob();

  // For JPEG we can re-encode at high quality 0.96 so compression savings are clearly visible,
  // and for PNG/WebP convert the studio asset into an authentic high-bitrate PNG / WebP file.
  const imgUrl = URL.createObjectURL(rawBlob);
  try {
    const img = await new Promise<HTMLImageElement>((resolve, reject) => {
      const el = new Image();
      el.onload = () => resolve(el);
      el.onerror = () => reject(new Error(`Could not load sample ${filename}`));
      el.src = imgUrl;
    });

    const canvas = document.createElement('canvas');
    canvas.width = img.naturalWidth;
    canvas.height = img.naturalHeight;
    const ctx = canvas.getContext('2d');
    if (!ctx) return new File([rawBlob], filename, { type: rawBlob.type });
    ctx.drawImage(img, 0, 0);

    const blob = await new Promise<Blob>((resolve) => {
      canvas.toBlob(
        (b) => resolve(b ?? rawBlob),
        targetMime,
        quality
      );
    });

    return new File([blob], filename, { type: blob.type || targetMime });
  } finally {
    URL.revokeObjectURL(imgUrl);
  }
}

export async function loadSamplePack(): Promise<File[]> {
  return Promise.all(
    SAMPLE_SOURCES.map((s) =>
      fetchAsSampleFile(s.url, s.filename, s.targetMime, s.quality)
    )
  );
}
