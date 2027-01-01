/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { useCallback, useEffect, useRef, useState } from 'react';
import { CompareView } from './components/CompareView';
import { DropZone } from './components/DropZone';
import { FormatsMatrix } from './components/FormatsMatrix';
import { Header, type AppView } from './components/Header';
import { QueueList } from './components/QueueList';
import { SettingsSidebar } from './components/SettingsSidebar';
import {
  compressDecodedImage,
  decodeImageFile,
  type DecodedSourceImage,
} from './lib/compressor';
import { downloadAllAsZip, downloadBlob } from './lib/download';
import {
  ACCEPT_ATTRIBUTE,
  detectCodecCapabilities,
  detectSourceFormat,
} from './lib/formats';
import { loadSamplePack } from './lib/samples';
import type {
  CodecCapabilityMap,
  CompressionSettings,
  ImageJob,
  OutputFormatChoice,
} from './types/image';

const DEFAULT_SETTINGS: CompressionSettings = {
  outputFormat: 'original', // Default is strictly the same format as each input image
  quality: 78,
  resizeMode: 'none',
  scalePercent: 75,
  maxWidth: 1920,
  maxHeight: 1080,
  exactWidth: 1200,
  exactHeight: 1200,
  maintainAspect: true,
  matteColor: '#ffffff',
  keepSmallerIfSameFormat: true,
  filenameSuffix: '',
};

const INITIAL_CAPABILITIES: CodecCapabilityMap = {
  jpeg: true,
  png: true,
  webp: true,
  avif: false,
  gif: true,
  bmp: true,
  ico: true,
  tiff: true,
  svg: true,
  qoi: true,
};

function makeId(): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return crypto.randomUUID();
  }
  return `${Date.now()}-${Math.random().toString(36).slice(2, 9)}`;
}

function revokeJobOutputUrls(job: ImageJob): void {
  if (job.outputUrl) {
    URL.revokeObjectURL(job.outputUrl);
  }
  if (job.outputPreviewUrl && job.outputPreviewUrl !== job.outputUrl) {
    URL.revokeObjectURL(job.outputPreviewUrl);
  }
}

export default function App() {
  const [activeView, setActiveView] = useState<AppView>('workspace');
  const [settings, setSettings] = useState<CompressionSettings>(DEFAULT_SETTINGS);
  const [jobs, setJobs] = useState<ImageJob[]>([]);
  const [selectedCompareId, setSelectedCompareId] = useState<string | null>(null);
  const [capabilities, setCapabilities] =
    useState<CodecCapabilityMap>(INITIAL_CAPABILITIES);
  const [isLoadingSamples, setIsLoadingSamples] = useState(false);
  const [isZipping, setIsZipping] = useState(false);
  const [windowDragActive, setWindowDragActive] = useState(false);
  const [isDark, setIsDark] = useState<boolean>(() => {
    try {
      return localStorage.getItem('kilo-theme') === 'dark';
    } catch {
      return false;
    }
  });

  const fileInputRef = useRef<HTMLInputElement>(null);
  const decodedCacheRef = useRef<Map<string, DecodedSourceImage>>(new Map());
  const jobsRef = useRef<ImageJob[]>(jobs);
  const settingsRef = useRef<CompressionSettings>(settings);
  const runGenerationRef = useRef<Map<string, number>>(new Map());

  jobsRef.current = jobs;
  settingsRef.current = settings;

  // Sync theme class on <html>
  useEffect(() => {
    const root = document.documentElement;
    if (isDark) {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
    }
    try {
      localStorage.setItem('kilo-theme', isDark ? 'dark' : 'light');
    } catch {
      // Ignore storage failures in restricted contexts
    }
  }, [isDark]);

  // Detect live browser encoder capabilities on mount
  useEffect(() => {
    let active = true;
    detectCodecCapabilities().then((caps) => {
      if (active) setCapabilities(caps);
    });
    return () => {
      active = false;
    };
  }, []);

  // Cleanup all Object URLs on unmount
  useEffect(() => {
    return () => {
      for (const job of jobsRef.current) {
        if (job.originalUrl) URL.revokeObjectURL(job.originalUrl);
        revokeJobOutputUrls(job);
      }
      decodedCacheRef.current.clear();
    };
  }, []);

  /**
   * Compresses a single already-decoded job using the provided settings and override.
   */
  const runCompressionForJob = useCallback(
    async (
      jobId: string,
      file: File,
      formatOverride: 'inherit' | OutputFormatChoice,
      activeSettings: CompressionSettings
    ) => {
      const nextGen = (runGenerationRef.current.get(jobId) ?? 0) + 1;
      runGenerationRef.current.set(jobId, nextGen);

      setJobs((prev) =>
        prev.map((j) =>
          j.id === jobId ? { ...j, status: 'compressing', error: undefined } : j
        )
      );

      try {
        let decoded = decodedCacheRef.current.get(jobId);
        if (!decoded) {
          decoded = await decodeImageFile(file);
          decodedCacheRef.current.set(jobId, decoded);
          // Populate decoded dimensions & preview URL immediately
          setJobs((prev) =>
            prev.map((j) =>
              j.id === jobId
                ? {
                    ...j,
                    sourceFormat: decoded!.sourceFormat,
                    originalUrl: decoded!.previewUrl,
                    originalWidth: decoded!.width,
                    originalHeight: decoded!.height,
                    hasAlpha: decoded!.hasAlpha,
                  }
                : j
            )
          );
        }

        const result = await compressDecodedImage(
          file,
          decoded,
          activeSettings,
          formatOverride
        );

        // Discard stale result if a newer compression run started for this job
        if (runGenerationRef.current.get(jobId) !== nextGen) {
          URL.revokeObjectURL(result.url);
          if (result.previewUrl !== result.url) {
            URL.revokeObjectURL(result.previewUrl);
          }
          return;
        }

        setJobs((prev) =>
          prev.map((j) => {
            if (j.id !== jobId) return j;
            revokeJobOutputUrls(j);
            return {
              ...j,
              status: 'done',
              error: undefined,
              outputBlob: result.blob,
              outputUrl: result.url,
              outputPreviewUrl: result.previewUrl,
              outputSize: result.size,
              outputFormat: result.format,
              outputWidth: result.width,
              outputHeight: result.height,
              outputFilename: result.filename,
              keptOriginal: result.keptOriginal,
              autoFallbackNote: result.autoFallbackNote,
              durationMs: result.durationMs,
            };
          })
        );
      } catch (err) {
        if (runGenerationRef.current.get(jobId) !== nextGen) return;
        const message =
          err instanceof Error
            ? err.message
            : 'Unable to decode or compress this image';
        setJobs((prev) =>
          prev.map((j) =>
            j.id === jobId ? { ...j, status: 'error', error: message } : j
          )
        );
      }
    },
    []
  );

  /**
   * Adds one or more files to the queue and immediately begins compression.
   */
  const handleAddFiles = useCallback(
    async (incoming: File[]) => {
      if (incoming.length === 0) return;

      const prepared = await Promise.all(
        incoming.map(async (file) => {
          const sourceFormat = await detectSourceFormat(file);
          const id = makeId();
          const job: ImageJob = {
            id,
            file,
            name: file.name || `image-${id.slice(0, 6)}.png`,
            originalSize: file.size,
            sourceFormat,
            originalUrl: '',
            originalWidth: 0,
            originalHeight: 0,
            hasAlpha: false,
            formatOverride: 'inherit',
            status: 'pending',
          };
          return job;
        })
      );

      setJobs((prev) => [...prev, ...prepared]);
      if (!selectedCompareId && prepared[0]) {
        setSelectedCompareId(prepared[0].id);
      }

      // Process sequentially in small batches to keep UI responsive
      const currentSettings = settingsRef.current;
      for (const job of prepared) {
        await runCompressionForJob(job.id, job.file, 'inherit', currentSettings);
      }
    },
    [runCompressionForJob, selectedCompareId]
  );

  // Re-compress all existing jobs cleanly whenever global settings change (debounced 180ms)
  const settingsVersionRef = useRef(0);
  useEffect(() => {
    settingsVersionRef.current += 1;
    if (settingsVersionRef.current === 1) return; // Skip initial mount

    const currentJobs = jobsRef.current;
    if (currentJobs.length === 0) return;

    const timer = window.setTimeout(() => {
      const snapshot = jobsRef.current;
      for (const job of snapshot) {
        void runCompressionForJob(
          job.id,
          job.file,
          job.formatOverride,
          settings
        );
      }
    }, 180);

    return () => window.clearTimeout(timer);
  }, [settings, runCompressionForJob]);

  // Global clipboard paste support (Ctrl+V / Cmd+V)
  useEffect(() => {
    const onPaste = (e: ClipboardEvent) => {
      const items = e.clipboardData?.items;
      if (!items) return;
      const files: File[] = [];
      for (const item of Array.from(items)) {
        if (item.kind === 'file' && item.type.startsWith('image/')) {
          const file = item.getAsFile();
          if (file) {
            const ext = file.type.split('/')[1]?.replace('jpeg', 'jpg') || 'png';
            const named =
              file.name && file.name !== 'image.png'
                ? file
                : new File(
                    [file],
                    `clipboard-${new Date().toISOString().slice(11, 19).replace(/:/g, '-')}.${ext}`,
                    { type: file.type }
                  );
            files.push(named);
          }
        }
      }
      if (files.length > 0) {
        e.preventDefault();
        setActiveView('workspace');
        void handleAddFiles(files);
      }
    };

    window.addEventListener('paste', onPaste);
    return () => window.removeEventListener('paste', onPaste);
  }, [handleAddFiles]);

  // Global window drag-and-drop so files can be dropped anywhere on the screen
  useEffect(() => {
    let dragCounter = 0;
    const onDragEnter = (e: DragEvent) => {
      if (!e.dataTransfer?.types.includes('Files')) return;
      e.preventDefault();
      dragCounter += 1;
      setWindowDragActive(true);
    };
    const onDragOver = (e: DragEvent) => {
      if (!e.dataTransfer?.types.includes('Files')) return;
      e.preventDefault();
    };
    const onDragLeave = (e: DragEvent) => {
      if (!e.dataTransfer?.types.includes('Files')) return;
      e.preventDefault();
      dragCounter = Math.max(0, dragCounter - 1);
      if (dragCounter === 0) setWindowDragActive(false);
    };
    const onDrop = (e: DragEvent) => {
      if (!e.dataTransfer?.files.length) return;
      e.preventDefault();
      dragCounter = 0;
      setWindowDragActive(false);
      const files = Array.from(e.dataTransfer.files);
      if (files.length > 0) {
        setActiveView('workspace');
        void handleAddFiles(files);
      }
    };

    window.addEventListener('dragenter', onDragEnter);
    window.addEventListener('dragover', onDragOver);
    window.addEventListener('dragleave', onDragLeave);
    window.addEventListener('drop', onDrop);
    return () => {
      window.removeEventListener('dragenter', onDragEnter);
      window.removeEventListener('dragover', onDragOver);
      window.removeEventListener('dragleave', onDragLeave);
      window.removeEventListener('drop', onDrop);
    };
  }, [handleAddFiles]);

  const handleTriggerFilePicker = useCallback(() => {
    fileInputRef.current?.click();
  }, []);

  const handleLoadSamples = useCallback(async () => {
    if (isLoadingSamples) return;
    setIsLoadingSamples(true);
    try {
      const sampleFiles = await loadSamplePack();
      await handleAddFiles(sampleFiles);
    } catch (err) {
      console.error('Failed to load sample pack:', err);
    } finally {
      setIsLoadingSamples(false);
    }
  }, [handleAddFiles, isLoadingSamples]);

  const handleUpdateSettings = useCallback(
    (patch: Partial<CompressionSettings>) => {
      setSettings((prev) => ({ ...prev, ...patch }));
    },
    []
  );

  const handleResetSettings = useCallback(() => {
    setSettings(DEFAULT_SETTINGS);
  }, []);

  const handleOverrideFormat = useCallback(
    (jobId: string, formatOverride: 'inherit' | OutputFormatChoice) => {
      setJobs((prev) =>
        prev.map((j) => (j.id === jobId ? { ...j, formatOverride } : j))
      );
      const target = jobsRef.current.find((j) => j.id === jobId);
      if (target) {
        void runCompressionForJob(
          target.id,
          target.file,
          formatOverride,
          settingsRef.current
        );
      }
    },
    [runCompressionForJob]
  );

  const handleInspect = useCallback((jobId: string) => {
    setSelectedCompareId(jobId);
    setActiveView('compare');
  }, []);

  const handleDownloadOne = useCallback((job: ImageJob) => {
    if (job.outputBlob && job.outputFilename) {
      downloadBlob(job.outputBlob, job.outputFilename);
    }
  }, []);

  const handleDownloadAll = useCallback(async () => {
    setIsZipping(true);
    try {
      await downloadAllAsZip(jobsRef.current);
    } finally {
      setIsZipping(false);
    }
  }, []);

  const handleRemoveOne = useCallback((jobId: string) => {
    setJobs((prev) => {
      const target = prev.find((j) => j.id === jobId);
      if (target) {
        if (target.originalUrl) URL.revokeObjectURL(target.originalUrl);
        revokeJobOutputUrls(target);
      }
      decodedCacheRef.current.delete(jobId);
      runGenerationRef.current.delete(jobId);
      const remaining = prev.filter((j) => j.id !== jobId);
      setSelectedCompareId((curr) =>
        curr === jobId ? (remaining[0]?.id ?? null) : curr
      );
      return remaining;
    });
  }, []);

  const handleClearAll = useCallback(() => {
    for (const job of jobsRef.current) {
      if (job.originalUrl) URL.revokeObjectURL(job.originalUrl);
      revokeJobOutputUrls(job);
    }
    decodedCacheRef.current.clear();
    runGenerationRef.current.clear();
    setJobs([]);
    setSelectedCompareId(null);
  }, []);

  return (
    <div className="flex min-h-screen flex-col bg-[#F8F9FA] text-[#111827] dark:bg-[#0C0E12] dark:text-[#F3F4F6]">
      {/* Hidden universal file input */}
      <input
        ref={fileInputRef}
        type="file"
        multiple
        accept={ACCEPT_ATTRIBUTE}
        onChange={(e) => {
          const files = Array.from(e.target.files ?? []);
          if (files.length > 0) {
            setActiveView('workspace');
            void handleAddFiles(files);
          }
          e.target.value = '';
        }}
        className="hidden"
      />

      {/* Full-window drag overlay */}
      {windowDragActive && (
        <div className="pointer-events-none fixed inset-0 z-50 flex items-center justify-center bg-[#2563EB]/10 backdrop-blur-[2px]">
          <div className="rounded-xl border-2 border-dashed border-[#2563EB] bg-[#FFFFFF] px-8 py-6 text-center shadow-lg dark:bg-[#14171F]">
            <p className="font-display text-base font-semibold text-[#111827] dark:text-[#F3F4F6]">
              Drop images to compress
            </p>
            <p className="mt-1 text-xs text-[#64748B] dark:text-[#94A3B8]">
              Any format supported · Defaults to original format
            </p>
          </div>
        </div>
      )}

      <Header
        activeView={activeView}
        onSelectView={setActiveView}
        onAddImagesClick={handleTriggerFilePicker}
        jobCount={jobs.length}
      />

      {/* Main Studio Shell */}
      <div className="mx-auto flex w-full max-w-[1440px] flex-1 flex-col lg:flex-row">
        {activeView !== 'formats' && (
          <SettingsSidebar
            settings={settings}
            onChange={handleUpdateSettings}
            onReset={handleResetSettings}
            capabilities={capabilities}
            isDark={isDark}
            onToggleTheme={() => setIsDark((d) => !d)}
          />
        )}

        <main className="min-w-0 flex-1 p-4 sm:p-6 lg:p-8">
          {activeView === 'workspace' && (
            <>
              {jobs.length === 0 ? (
                <DropZone
                  onFilesSelected={(files) => void handleAddFiles(files)}
                  onTriggerFilePicker={handleTriggerFilePicker}
                  onLoadSamples={() => void handleLoadSamples()}
                  isLoadingSamples={isLoadingSamples}
                />
              ) : (
                <div className="space-y-4">
                  <QueueList
                    jobs={jobs}
                    settings={settings}
                    onOverrideFormat={handleOverrideFormat}
                    onInspect={handleInspect}
                    onDownloadOne={handleDownloadOne}
                    onDownloadAll={() => void handleDownloadAll()}
                    onRemoveOne={handleRemoveOne}
                    onClearAll={handleClearAll}
                    isZipping={isZipping}
                  />
                  <DropZone
                    compact
                    onFilesSelected={(files) => void handleAddFiles(files)}
                    onTriggerFilePicker={handleTriggerFilePicker}
                    onLoadSamples={() => void handleLoadSamples()}
                    isLoadingSamples={isLoadingSamples}
                  />
                </div>
              )}
            </>
          )}

          {activeView === 'compare' && (
            <CompareView
              jobs={jobs}
              selectedJobId={selectedCompareId}
              onSelectJob={setSelectedCompareId}
              onDownloadOne={handleDownloadOne}
              onBackToWorkspace={() => setActiveView('workspace')}
              onAddImagesClick={handleTriggerFilePicker}
            />
          )}

          {activeView === 'formats' && (
            <FormatsMatrix
              capabilities={capabilities}
              currentOutputFormat={settings.outputFormat}
              onSelectTargetFormat={(fmt) => {
                handleUpdateSettings({ outputFormat: fmt });
                setActiveView('workspace');
              }}
            />
          )}
        </main>
      </div>
    </div>
  );
}
