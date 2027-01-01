import { Plus } from 'lucide-react';

export type AppView = 'workspace' | 'compare' | 'formats';

interface HeaderProps {
  activeView: AppView;
  onSelectView: (view: AppView) => void;
  onAddImagesClick: () => void;
  jobCount: number;
}

export function Header({
  activeView,
  onSelectView,
  onAddImagesClick,
  jobCount,
}: HeaderProps) {
  const navItems: Array<{ id: AppView; label: string }> = [
    { id: 'workspace', label: 'Workspace' },
    { id: 'compare', label: 'Compare' },
    { id: 'formats', label: 'Formats' },
  ];

  return (
    <header className="sticky top-0 z-30 h-14 border-b border-[#E2E6EC] bg-[#FFFFFF]/95 backdrop-blur-sm dark:border-[#232834] dark:bg-[#14171F]/95">
      <div className="mx-auto flex h-full max-w-[1440px] items-center justify-between gap-8 px-4 sm:px-6">
        {/* Zone 1: Single-element brand wordmark */}
        <button
          type="button"
          onClick={() => onSelectView('workspace')}
          className="font-display text-lg font-bold tracking-tight text-[#111827] transition-opacity hover:opacity-80 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#2563EB] whitespace-nowrap shrink-0 dark:text-[#F3F4F6]"
        >
          Kilo
        </button>

        {/* Zone 2: Clean single-line text navigation links */}
        <nav
          aria-label="Primary"
          className="flex items-center gap-6 text-sm font-medium"
        >
          {navItems.map((item) => {
            const isActive = activeView === item.id;
            const label =
              item.id === 'workspace' && jobCount > 0
                ? `Workspace (${jobCount})`
                : item.label;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => onSelectView(item.id)}
                className={`relative py-4 text-sm transition-colors whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#2563EB] ${
                  isActive
                    ? 'text-[#111827] dark:text-[#F3F4F6]'
                    : 'text-[#64748B] hover:text-[#111827] dark:text-[#94A3B8] dark:hover:text-[#F3F4F6]'
                }`}
              >
                {label}
                {isActive && (
                  <span
                    aria-hidden="true"
                    className="absolute inset-x-0 bottom-0 h-[2px] bg-[#2563EB] dark:bg-[#3B82F6]"
                  />
                )}
              </button>
            );
          })}
        </nav>

        {/* Zone 3: Single primary action */}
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
