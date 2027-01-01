import { Plus } from 'lucide-react';

interface HeaderProps {
  onAddImagesClick: () => void;
}

export function Header({ onAddImagesClick }: HeaderProps) {
  return (
    <header className="sticky top-0 z-30 h-14 border-b border-[#E2E6EC] bg-[#FFFFFF]/95 backdrop-blur-sm dark:border-[#232834] dark:bg-[#14171F]/95">
      <div className="mx-auto flex h-full max-w-[1440px] items-center justify-between gap-8 px-4 sm:px-6">
        <span className="font-display text-lg font-bold tracking-tight text-[#111827] whitespace-nowrap shrink-0 dark:text-[#F3F4F6]">
          Kilo
        </span>

        <div className="flex items-center shrink-0">
          <button
            type="button"
            onClick={onAddImagesClick}
            className="inline-flex items-center gap-1.5 rounded-lg bg-[#2563EB] px-4 py-2 text-sm font-medium text-white transition-colors hover:bg-[#1D4ED8] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#2563EB] whitespace-nowrap shrink-0 dark:bg-[#2563EB] dark:hover:bg-[#3B82F6]"
          >
            <Plus className="h-4 w-4 shrink-0" aria-hidden="true" />
            <span>Add Images</span>
          </button>
        </div>
      </div>
    </header>
  );
}
