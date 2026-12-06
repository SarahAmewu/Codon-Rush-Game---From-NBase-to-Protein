import { useEffect, useRef, useState } from 'react';
import { Check, Palette } from 'lucide-react';
import { THEMES } from '../game/constants';
import type { ThemeId } from '../game/types';

interface ThemeSwitcherProps {
  theme: ThemeId;
  onChange: (theme: ThemeId) => void;
  compact?: boolean;
}

export function ThemeSwitcher({ theme, onChange, compact = false }: ThemeSwitcherProps) {
  const [open, setOpen] = useState(false);
  const containerRef = useRef<HTMLDivElement | null>(null);
  const current = THEMES.find((t) => t.id === theme) ?? THEMES[0];

  useEffect(() => {
    if (!open) return;
    const handleOutside = (event: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(event.target as Node)) {
        setOpen(false);
      }
    };
    const handleKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setOpen(false);
    };
    document.addEventListener('mousedown', handleOutside);
    document.addEventListener('keydown', handleKey);
    return () => {
      document.removeEventListener('mousedown', handleOutside);
      document.removeEventListener('keydown', handleKey);
    };
  }, [open]);

  return (
    <div ref={containerRef} className="relative">
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        aria-expanded={open}
        aria-haspopup="listbox"
        title="Switch tabletop theme"
        className="whitespace-nowrap shrink-0 inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg border border-[var(--rr-border)] bg-[var(--rr-surface)] text-[var(--rr-text)] hover:brightness-110 transition text-xs font-semibold cursor-pointer"
      >
        <Palette className="w-3.5 h-3.5 text-[var(--rr-accent)]" />
        <span className={compact ? 'hidden md:inline' : 'inline'}>{current.name}</span>
      </button>

      {open && (
        <div
          role="listbox"
          aria-label="Tabletop themes"
          className="absolute right-0 mt-2 w-72 rounded-xl bg-[var(--rr-board-bg)] text-[var(--rr-board-text)] border border-[var(--rr-board-border)] shadow-2xl p-2 z-50"
        >
          <p className="px-2.5 pt-1 pb-2 text-[11px] font-mono uppercase tracking-[0.14em] text-[var(--rr-board-muted)]">
            Tabletop Theme
          </p>
          <div className="space-y-1">
            {THEMES.map((option) => {
              const selected = option.id === theme;
              return (
                <button
                  key={option.id}
                  type="button"
                  role="option"
                  aria-selected={selected}
                  onClick={() => {
                    onChange(option.id);
                    setOpen(false);
                  }}
                  className={[
                    'w-full text-left px-2.5 py-2 rounded-lg border transition flex items-center gap-3 cursor-pointer',
                    selected
                      ? 'bg-emerald-950/10 border-emerald-700/60'
                      : 'border-transparent hover:bg-black/5',
                  ].join(' ')}
                >
                  <div className="flex items-center -space-x-1 shrink-0" aria-hidden="true">
                    {option.swatches.map((hex, i) => (
                      <span
                        key={`${option.id}-${i}`}
                        className="w-4 h-4 rounded-full border border-black/25 shadow-xs"
                        style={{ backgroundColor: hex }}
                      />
                    ))}
                  </div>
                  <div className="min-w-0 flex-1">
                    <div className="text-xs font-bold leading-tight text-[#141916]">
                      {option.name}
                    </div>
                    <div className="text-[11px] text-[#4b554e] leading-snug">
                      {option.subtitle}
                    </div>
                  </div>
                  {selected && (
                    <Check className="w-4 h-4 text-[#15803D] shrink-0" aria-hidden="true" />
                  )}
                </button>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
}
