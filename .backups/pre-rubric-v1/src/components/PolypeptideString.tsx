import { motion } from 'motion/react';
import { CODON_BY_ID } from '../game/constants';
import type { AminoAcidId } from '../game/types';

interface PolypeptideStringProps {
  beads: AminoAcidId[];
  totalSlots?: number;
  compact?: boolean;
  highlightNextSlot?: boolean;
}

export function PolypeptideString({
  beads,
  totalSlots = 4,
  compact = false,
  highlightNextSlot = false,
}: PolypeptideStringProps) {
  const slots = Array.from({ length: totalSlots }, (_, idx) => idx);

  return (
    <div
      className="relative flex items-center"
      aria-label={`Polypeptide chain: ${beads.length} of ${totalSlots} amino acid beads`}
    >
      {/* Braided yarn / laboratory string running through all bead slots */}
      <div
        aria-hidden="true"
        style={{ backgroundColor: 'var(--rr-cord)' }}
        className={`pointer-events-none absolute left-2 right-2 top-1/2 -translate-y-1/2 rounded-full opacity-85 shadow-inner ${
          compact ? 'h-1' : 'h-1.5'
        }`}
      />

      <div
        className={`relative z-10 flex items-center ${
          compact
            ? totalSlots >= 5
              ? 'gap-1.5'
              : 'gap-2.5'
            : totalSlots >= 5
              ? 'gap-2.5 sm:gap-3.5'
              : 'gap-4 sm:gap-5'
        }`}
      >
        {slots.map((slotIndex) => {
          const beadId = beads[slotIndex];
          const entry = beadId ? CODON_BY_ID[beadId] : null;
          const isNextDecodeSlot = highlightNextSlot && slotIndex === beads.length;
          const isLastSlot = slotIndex === totalSlots - 1;

          if (entry) {
            return (
              <div
                key={slotIndex}
                title={`${entry.name} (${entry.id}) — Codon ${entry.codon}`}
                className="flex flex-col items-center"
              >
                <motion.div
                  initial={{ scale: 0.45, opacity: 0 }}
                  animate={{ scale: 1, opacity: 1 }}
                  transition={{ type: 'spring', stiffness: 460, damping: 20 }}
                  style={{
                    background: `radial-gradient(circle at 32% 28%, ${entry.beadHighlight}, ${entry.beadBg} 64%, ${entry.beadBorder} 100%)`,
                    borderColor: entry.beadBorder,
                    color: entry.beadText,
                  }}
                  className={`flex items-center justify-center rounded-full border-2 font-mono font-bold shadow-[0_4px_10px_rgba(0,0,0,0.32)] ${
                    compact
                      ? 'h-8 w-8 text-[10px]'
                      : 'h-12 w-12 sm:h-14 sm:w-14 text-xs sm:text-sm'
                  }`}
                >
                  {entry.id}
                </motion.div>
                {!compact && (
                  <span className="mt-1 font-sans text-[11px] font-semibold text-[var(--rr-text)] whitespace-nowrap">
                    {entry.id === 'STOP' ? 'Stop' : entry.name}
                  </span>
                )}
              </div>
            );
          }

          return (
            <div key={slotIndex} className="flex flex-col items-center">
              <div
                style={
                  isNextDecodeSlot
                    ? undefined
                    : {
                        backgroundColor: 'var(--rr-bead-empty-bg)',
                        borderColor: 'var(--rr-bead-empty-border)',
                        color: 'var(--rr-bead-empty-text)',
                      }
                }
                className={`flex items-center justify-center rounded-full border-2 border-dashed font-mono font-semibold transition-colors ${
                  compact ? 'h-8 w-8 text-[10px]' : 'h-12 w-12 sm:h-14 sm:w-14 text-xs'
                } ${
                  isNextDecodeSlot
                    ? 'border-[var(--rr-accent)] bg-[var(--rr-accent)]/20 text-[var(--rr-accent)]'
                    : ''
                }`}
              >
                {slotIndex + 1}
              </div>
              {!compact && (
                <span className="mt-1 font-sans text-[11px] text-[var(--rr-text-muted)] whitespace-nowrap">
                  {isNextDecodeSlot
                    ? 'Decode now'
                    : isLastSlot
                      ? 'Stop bead'
                      : `Bead ${slotIndex + 1}`}
                </span>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}
