import JSZip from 'jszip';
import type { ImageJob } from '../types/image';

export function downloadBlob(blob: Blob, filename: string): void {
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export async function downloadAllAsZip(jobs: ImageJob[]): Promise<void> {
  const completed = jobs.filter(
    (j): j is ImageJob & { outputBlob: Blob; outputFilename: string } =>
      j.status === 'done' && Boolean(j.outputBlob) && Boolean(j.outputFilename)
  );
  if (completed.length === 0) return;

  if (completed.length === 1) {
    downloadBlob(completed[0].outputBlob, completed[0].outputFilename);
    return;
  }

  const zip = new JSZip();
  const usedNames = new Map<string, number>();

  for (const job of completed) {
    let name = job.outputFilename;
    const count = usedNames.get(name) ?? 0;
    if (count > 0) {
      const dot = name.lastIndexOf('.');
      if (dot > 0) {
        name = `${name.slice(0, dot)}-${count + 1}${name.slice(dot)}`;
      } else {
        name = `${name}-${count + 1}`;
      }
    }
    usedNames.set(job.outputFilename, count + 1);
    zip.file(name, job.outputBlob);
  }

  const zipBlob = await zip.generateAsync({
    type: 'blob',
    compression: 'STORE', // Images are already compressed; STORE is instant
  });
  downloadBlob(zipBlob, `kilo-compressed-${completed.length}-images.zip`);
}
