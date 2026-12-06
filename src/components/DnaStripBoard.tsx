import { Check } from 'lucide-react';
import { motion } from 'motion/react';
import {
  CODON_BY_ID,
  DNA_BASE_INFO,
  DNA_TO_MRNA,
  MRNA_CARD_STYLE,
  getUnclaimedCodonIndex,
} from '../game/constants';
import type { Player } from '../game/types';

interface DnaStripBoardProps {
  player: Player;
  isActiveTurn: boolean;
  guidedHints: boolean;
  canPlaceCardNow: boolean;
  onPromptDecode?: () => void;
}

export function DnaStripBoard({
  player,
  isActiveTurn,
  guidedHints,
  canPlaceCardNow,
  onPromptDecode,
}: DnaStripBoardProps) {
  const totalBases = player.strip.dnaBases.length;
  const totalCodons = player.strip.codons.length;
  const nextSlot = player.placedMrna.length < totalBases ? player.placedMrna.length : null;
  const unclaimedCodonIndex = getUnclaimedCodonIndex(player);

  return (
    <div className="rounded-2xl border border-[var(--rr-board-border)] bg-[var(--rr-board-bg)] p-4 sm:p-5 text-[var(--rr-board-text)] shadow-[0_12px_28px_rgba(0,0,0,0.22)]">
      {/* Strip header row */}
      <div className="mb-3 flex flex-wrap items-baseline justify-between gap-2 border-b border-[var(--rr-board-border)] pb-2.5">
        <div className="flex flex-wrap items-baseline gap-2.5">
          <h2 className="font-display text-lg font-bold tracking-tight text-[var(--rr-board-text)]">
            DNA Template Strip
          </h2>
          <span className="text-xs font-medium text-[var(--rr-board-muted)] tabular-nums">
            {player.strip.label} · 3&prime; → 5&prime; Template · {player.placedMrna.length}/
            {totalBases} transcribed
          </span>
        </div>

        {nextSlot !== null && isActiveTurn && unclaimedCodonIndex === null && (
          <div className="text-xs font-semibold text-[#1E4A3D]">
            Next DNA base:{' '}
            <span className="font-mono font-bold text-[#0F2C24]">
              {player.strip.dnaBases[nextSlot]} (
              {DNA_BASE_INFO[player.strip.dnaBases[nextSlot]].fullName})
            </span>
            {guidedHints && (
              <>
                {' · '}
                <span>
                  Needs mRNA{' '}
                  <strong className="font-mono font-bold text-[#15803D]">
                    {DNA_TO_MRNA[player.strip.dnaBases[nextSlot]]}
                  </strong>
                </span>
              </>
            )}
          </div>
        )}
      </div>

      {player.strip.ghanaContext && (
        <p className="mb-3 text-xs text-[#4C5C57]">
          <strong className="font-semibold text-[#133830]">
            Mission · {player.strip.proteinTitle ?? player.strip.label}:
          </strong>{' '}
          {player.strip.ghanaContext}
        </p>
      )}

      {/* 4 or 5 Codon Groups */}
      <div
        className={`grid grid-cols-1 gap-3 sm:grid-cols-2 ${
          totalCodons >= 5 ? 'xl:grid-cols-5 lg:grid-cols-3' : 'lg:grid-cols-4'
        }`}
      >
        {player.strip.codons.map((codonDna, codonIdx) => {
          const beadClaimed = player.beads[codonIdx];
          const beadInfo = beadClaimed ? CODON_BY_ID[beadClaimed] : null;
          const isAwaitingDecode = unclaimedCodonIndex === codonIdx;
          const isCurrentCodon =
            nextSlot !== null &&
            Math.floor(nextSlot / 3) === codonIdx &&
            unclaimedCodonIndex === null;
          const isLastCodon = codonIdx === totalCodons - 1;

          return (
            <div
              key={codonIdx}
              className={`rounded-xl border p-2.5 transition-colors ${
                isAwaitingDecode
                  ? 'border-[#B45309] bg-[#FEF3C7]/80'
                  : beadInfo
                    ? 'border-[#15803D]/35 bg-[#ECFDF5]/70'
                    : isCurrentCodon && isActiveTurn
                      ? 'border-[#1E5647]/55 bg-white'
                      : 'border-[var(--rr-board-border)] bg-black/[0.03]'
              }`}
            >
              {/* Codon header */}
              <div className="mb-2 flex items-center justify-between text-[11px]">
                <span className="font-mono font-semibold text-[var(--rr-board-muted)]">
                  Codon {codonIdx + 1}
                  {codonIdx === 0 ? ' · Start' : isLastCodon ? ' · Stop' : ''}
                </span>
                {beadInfo ? (
                  <span className="inline-flex items-center gap-1 font-mono font-bold text-[#14532D]">
                    <Check className="h-3 w-3" aria-hidden="true" />
                    {beadInfo.id}
                  </span>
                ) : isAwaitingDecode ? (
                  <button
                    type="button"
                    onClick={onPromptDecode}
                    className="font-semibold text-[#92400E] underline underline-offset-2 hover:text-[#78350F] cursor-pointer"
                  >
                    Decode →
                  </button>
                ) : (
                  <span className="font-mono text-[var(--rr-board-muted)] tabular-nums">
                    {Math.max(0, Math.min(3, player.placedMrna.length - codonIdx * 3))}/3
                  </span>
                )}
              </div>

              {/* 3 DNA Bases Top Row + 3 mRNA Slots Bottom Row */}
              <div className="grid grid-cols-3 gap-1.5">
                {codonDna.map((dnaLetter, offset) => {
                  const globalIdx = codonIdx * 3 + offset;
                  const placedCard = player.placedMrna[globalIdx];
                  const isNextTarget =
                    isActiveTurn &&
                    canPlaceCardNow &&
                    unclaimedCodonIndex === null &&
                    nextSlot === globalIdx;
                  const dnaMeta = DNA_BASE_INFO[dnaLetter];

                  return (
                    <div key={globalIdx} className="flex flex-col items-center gap-1.5">
                      {/* DNA cardboard letter tile */}
                      <div
                        title={`DNA ${dnaLetter} (${dnaMeta.fullName})`}
                        className={`flex h-11 w-full flex-col items-center justify-center rounded-lg border font-mono ${dnaMeta.badgeBg} ${dnaMeta.badgeText}`}
                      >
                        <span className="text-lg font-bold leading-none">{dnaLetter}</span>
                        <span className="mt-0.5 text-[9px] font-medium opacity-75">DNA</span>
                      </div>

                      {/* Complementary connector tick */}
                      <div
                        aria-hidden="true"
                        className={`h-2 w-0.5 rounded-full ${
                          placedCard
                            ? 'bg-[#15803D]'
                            : isNextTarget
                              ? 'bg-[#D97706]'
                              : 'bg-[#C9BEA6]'
                        }`}
                      />

                      {/* mRNA paired slot underneath */}
                      {placedCard ? (
                        <motion.div
                          key={placedCard.id}
                          initial={{ scale: 0.76, y: 12, opacity: 0 }}
                          animate={{ scale: 1, y: 0, opacity: 1 }}
                          transition={{ type: 'spring', stiffness: 460, damping: 24 }}
                          title={`Transcribed mRNA ${placedCard.base} (${MRNA_CARD_STYLE[placedCard.base].name})`}
                          className={`flex h-12 w-full flex-col items-center justify-center rounded-lg border text-white shadow-sm ${MRNA_CARD_STYLE[placedCard.base].cardBg} ${MRNA_CARD_STYLE[placedCard.base].cardBorder}`}
                        >
                          <span className="font-mono text-lg font-bold leading-none">
                            {placedCard.base}
                          </span>
                          <span className="mt-0.5 font-mono text-[9px] opacity-90">mRNA</span>
                        </motion.div>
                      ) : (
                        <div
                          className={`flex h-12 w-full flex-col items-center justify-center rounded-lg border-2 border-dashed transition-colors ${
                            isNextTarget
                              ? 'border-[#C2410C] bg-[#FFF7ED] text-[#9A3412]'
                              : 'border-[#C8BEA7] bg-black/[0.04] text-[#6B7671]'
                          }`}
                        >
                          <span className="font-mono text-sm font-bold leading-none">
                            {isNextTarget ? (guidedHints ? DNA_TO_MRNA[dnaLetter] : '?') : '·'}
                          </span>
                          <span className="mt-0.5 text-[9px] font-medium">
                            {isNextTarget ? 'Next' : 'mRNA'}
                          </span>
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
