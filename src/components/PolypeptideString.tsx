import { CODON_BY_ID } from '../game/constants';
import type { AminoAcidId } from '../game/types';

interface PolypeptideStringProps {
  beads: AminoAcidId[];
  compact?: boolean;
  highlightNextSlot?: boolean;
}

export function PolypeptideString({
  beads,
  compact = false,
  highlightNextSlot = false,
}: PolypeptideStringProps) {
  const slots = [0, 1, 2, 3];

  return (
    <div className="relative flex items-center" aria-label={`Polypeptide chain: ${beads.length} of 4 amino acid beads`}>
      {/* Braided yarn / laboratory string running through all 4 bead slots */}
      <div
        aria-hidden="true"
        className={`pointer-events-none absolute left-2 right-2 top-1/2 -translate-y-1/2 rounded-full ${
          compact ? 'h-1' : 'h-1.5'
        } bg-gradient-to-r from-[#D8C7A2] via-[#EFE3C8] to-[#C8B48B] shadow-inner`}
      />

      <div className={`relative z-10 flex items-center ${compact ? 'gap-2.5' : 'gap-4 sm:gap-5'}`}>
        {slots.map((slotIndex) => {
          const beadId = beads[slotIndex];
          const entry = beadId ? CODON_BY_ID[beadId] : null;
          const isNextDecodeSlot = highlightNextSlot && slotIndex === beads.length;

          if (entry) {
            return (
              <div
                key={slotIndex}
                title={`${entry.name} (${entry.id}) — Codon ${entry.codon}`}
                className="flex flex-col items-center"
              >
                <div
                  style={{
                    background: `radial-gradient(circle at 32% 28%, ${entry.beadHighlight}, ${entry.beadBg} 64%, ${entry.beadBorder} 100%)`,
                    borderColor: entry.beadBorder,
                    color: entry.beadText,
                  }}
                  className={`flex items-center justify-center rounded-full border-2 font-mono font-bold shadow-[0_4px_10px_rgba(0,0,0,0.35)] transition-transform duration-200 ${
                    compact
                      ? 'h-8 w-8 text-[10px]'
                      : 'h-12 w-12 sm:h-14 sm:w-14 text-xs sm:text-sm'
                  }`}
                >
                  {entry.id}
                </div>
                {!compact && (
                  <span className="mt-1 font-sans text-[11px] font-medium text-[#E5E0D5] whitespace-nowrap">
                    {entry.id === 'STOP' ? 'Stop' : entry.name}
                  </span>
                )}
              </div>
            );
          }

          return (
            <div key={slotIndex} className="flex flex-col items-center">
              <div
                className={`flex items-center justify-center rounded-full border-2 border-dashed font-mono font-semibold transition-colors ${
                  compact ? 'h-8 w-8 text-[10px]' : 'h-12 w-12 sm:h-14 sm:w-14 text-xs'
                } ${
                  isNextDecodeSlot
                    ? 'border-[#F5D27A] bg-[#F5D27A]/20 text-[#F5D27A]'
                    : 'border-[#E5DEC9]/35 bg-[#0D2723] text-[#A8B8B3]'
                }`}
              >
                {slotIndex + 1}
              </div>
              {!compact && (
                <span className="mt-1 font-sans text-[11px] text-[#A8B8B3] whitespace-nowrap">
                  {isNextDecodeSlot ? 'Decode now' : slotIndex === 3 ? 'Stop bead' : `Bead ${slotIndex + 1}`}
                </span>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}
