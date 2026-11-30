import { getUncompletedCodonCount } from '../game/constants';
import type { Player } from '../game/types';
import { MrnaCardBack } from './MrnaCard';
import { PolypeptideString } from './PolypeptideString';

interface OpponentTrayProps {
  opponents: Player[];
  activePlayerId: string;
}

export function OpponentTray({ opponents, activePlayerId }: OpponentTrayProps) {
  return (
    <section
      aria-label="Other Ribosomes at Table"
      className={`grid gap-3 ${
        opponents.length === 1
          ? 'grid-cols-1 max-w-xl'
          : opponents.length === 2
            ? 'grid-cols-1 md:grid-cols-2'
            : 'grid-cols-1 md:grid-cols-3'
      }`}
    >
      {opponents.map((opp) => {
        const isActing = opp.id === activePlayerId;
        const partialCount = getUncompletedCodonCount(opp);
        const cardCount = opp.handCount ?? opp.hand.length;
        const isDisconnected = opp.connected === false && !opp.isBot;

        return (
          <div
            key={opp.id}
            className={`rounded-2xl border p-3.5 transition-colors ${
              isActing
                ? 'border-[#EAB308] bg-[#163D35] shadow-[0_8px_22px_rgba(0,0,0,0.3)]'
                : 'border-white/12 bg-[#0F2C27]/90'
            }`}
          >
            {/* Header Row: Name + Unboxed Status Metadata */}
            <div className="flex items-baseline justify-between gap-2">
              <div className="min-w-0">
                <div className="flex items-baseline gap-2">
                  <h3 className="font-display text-sm font-bold text-[#FAF7F0] truncate">
                    {opp.name}
                  </h3>
                  {isActing && (
                    <span className="font-mono text-[11px] font-bold text-[#F5D27A] whitespace-nowrap">
                      Active Turn
                    </span>
                  )}
                  {isDisconnected && (
                    <span className="font-mono text-[11px] font-semibold text-amber-300 whitespace-nowrap">
                      Reconnecting
                    </span>
                  )}
                </div>
                <div className="text-[11px] text-[#B4CBC4]">
                  {opp.strip.label} · {opp.placedMrna.length}/12 bases · {cardCount} cards
                  {partialCount > 0 ? ` · ${partialCount} open codon` : ''}
                </div>
              </div>

              {/* Face-down card fan */}
              <div className="flex items-center -space-x-4 pr-1 shrink-0" aria-hidden="true">
                {Array.from({ length: Math.min(cardCount, 4) }).map((_, idx) => (
                  <MrnaCardBack key={`${opp.id}-back-${idx}`} size="xs" />
                ))}
              </div>
            </div>

            {/* Mini DNA strip progress (4 codon chunks of 3) + Compact bead string */}
            <div className="mt-3 flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-1.5" aria-label={`${opp.name} transcription progress`}>
                {[0, 1, 2, 3].map((codonIdx) => (
                  <div key={codonIdx} className="flex items-center gap-0.5">
                    {[0, 1, 2].map((offset) => {
                      const slotIdx = codonIdx * 3 + offset;
                      const filled = slotIdx < opp.placedMrna.length;
                      const locked = codonIdx < opp.beads.length;
                      return (
                        <span
                          key={slotIdx}
                          className={`h-2.5 w-2.5 rounded-[3px] border ${
                            locked
                              ? 'border-[#4ADE80]/60 bg-[#22C55E]'
                              : filled
                                ? 'border-[#FCD34D] bg-[#F59E0B]'
                                : 'border-white/15 bg-white/10'
                          }`}
                        />
                      );
                    })}
                  </div>
                ))}
              </div>

              <PolypeptideString beads={opp.beads} compact />
            </div>
          </div>
        );
      })}
    </section>
  );
}
