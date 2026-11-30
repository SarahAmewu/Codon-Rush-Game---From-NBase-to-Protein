import { useState } from 'react';
import { ArrowLeftRight, Scissors, X } from 'lucide-react';
import {
  MRNA_CARD_STYLE,
  MUTATION_INFO,
  getUncompletedCodonCount,
} from '../game/constants';
import type { GameCard, MutationCard, Player } from '../game/types';

interface MutationModalProps {
  mutationCard: MutationCard | null;
  activePlayer: Player;
  opponents: Player[];
  onCancel: () => void;
  onConfirmFrameshift: (targetPlayerId: string) => void;
  onConfirmPointMutation: (targetPlayerId: string, giveCardId: string | null) => void;
}

export function MutationModal({
  mutationCard,
  activePlayer,
  opponents,
  onCancel,
  onConfirmFrameshift,
  onConfirmPointMutation,
}: MutationModalProps) {
  const [selectedTargetId, setSelectedTargetId] = useState<string>('');
  const [selectedGiveCardId, setSelectedGiveCardId] = useState<string>('');

  if (!mutationCard) return null;

  const isFrameshift = mutationCard.mutation === 'FRAMESHIFT';
  const info = MUTATION_INFO[mutationCard.mutation];

  const validTargets = isFrameshift
    ? opponents.filter((opp) => getUncompletedCodonCount(opp) > 0)
    : opponents.filter((opp) => (opp.handCount ?? opp.hand.length) > 0);

  const remainingHand: GameCard[] = activePlayer.hand.filter((c) => c.id !== mutationCard.id);
  const resolvedTargetId =
    selectedTargetId && validTargets.some((t) => t.id === selectedTargetId)
      ? selectedTargetId
      : validTargets[0]?.id ?? '';

  const resolvedGiveId =
    selectedGiveCardId && remainingHand.some((c) => c.id === selectedGiveCardId)
      ? selectedGiveCardId
      : remainingHand[0]?.id ?? '';

  const canConfirm = Boolean(resolvedTargetId);

  const handleConfirm = () => {
    if (!resolvedTargetId) return;
    if (isFrameshift) {
      onConfirmFrameshift(resolvedTargetId);
    } else {
      onConfirmPointMutation(resolvedTargetId, resolvedGiveId || null);
    }
    setSelectedTargetId('');
    setSelectedGiveCardId('');
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="mutation-modal-title"
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4 backdrop-blur-xs"
      onClick={onCancel}
    >
      <div
        className="w-full max-w-lg overflow-hidden rounded-2xl border border-[#D8CBB0] bg-[#FAF8F2] text-[#18221F] shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between border-b border-[#E1D8C5] px-6 py-4">
          <div className="flex items-center gap-2.5">
            <div
              className={`flex h-9 w-9 items-center justify-center rounded-lg text-white ${info.cardBg}`}
            >
              {isFrameshift ? (
                <Scissors className="h-4 w-4" aria-hidden="true" />
              ) : (
                <ArrowLeftRight className="h-4 w-4" aria-hidden="true" />
              )}
            </div>
            <div>
              <h2 id="mutation-modal-title" className="font-display text-lg font-bold text-[#14201C]">
                Play {info.title}
              </h2>
              <p className="text-xs text-[#54635E]">{info.description}</p>
            </div>
          </div>

          <button
            type="button"
            onClick={onCancel}
            aria-label="Cancel mutation card"
            className="flex h-9 w-9 items-center justify-center rounded-lg border border-[#DCD2BC] text-[#35443F] hover:bg-[#EFEAE0] cursor-pointer"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="space-y-5 px-6 py-5">
          {/* Step 1: Select Opponent */}
          <div>
            <div className="text-xs font-bold text-[#374641]">
              1. Choose Target Ribosome
            </div>
            {validTargets.length === 0 ? (
              <p className="mt-2 rounded-xl border border-[#E2DAC7] bg-white p-3 text-xs text-[#61706B]">
                {isFrameshift
                  ? 'No opponent currently has an uncompleted codon (1 or 2 cards) to disrupt.'
                  : 'No opponent currently holds cards to swap.'}
              </p>
            ) : (
              <div className="mt-2 space-y-2">
                {validTargets.map((opp) => {
                  const partial = getUncompletedCodonCount(opp);
                  const active = resolvedTargetId === opp.id;
                  return (
                    <button
                      key={opp.id}
                      type="button"
                      onClick={() => setSelectedTargetId(opp.id)}
                      className={`flex w-full items-center justify-between rounded-xl border px-4 py-3 text-left transition-colors cursor-pointer ${
                        active
                          ? 'border-[#133830] bg-[#EDF5F2] ring-1 ring-[#133830]'
                          : 'border-[#DDD3BE] bg-white hover:border-[#B4A78A]'
                      }`}
                    >
                      <div>
                        <div className="text-sm font-bold text-[#14201C]">{opp.name}</div>
                        <div className="text-xs text-[#54635E]">
                          {opp.beads.length}/{opp.strip.codons.length} beads ·{' '}
                          {opp.handCount ?? opp.hand.length} cards in hand
                        </div>
                      </div>
                      <div className="text-right font-mono text-xs font-semibold text-[#1E4A3D]">
                        {isFrameshift
                          ? `Discards ${partial} base${partial === 1 ? '' : 's'}`
                          : 'Swaps 1 hidden card'}
                      </div>
                    </button>
                  );
                })}
              </div>
            )}
          </div>

          {/* Step 2 (Point Mutation only): Choose which card to give */}
          {!isFrameshift && validTargets.length > 0 && remainingHand.length > 0 && (
            <div>
              <div className="text-xs font-bold text-[#374641]">
                2. Choose 1 Card From Your Hand to Trade Away
              </div>
              <div className="mt-2 grid grid-cols-3 gap-2">
                {remainingHand.map((card) => {
                  const selected = resolvedGiveId === card.id;
                  const label =
                    card.kind === 'BASE'
                      ? `${card.base} · ${MRNA_CARD_STYLE[card.base].name}`
                      : MUTATION_INFO[card.mutation].shortTitle;
                  return (
                    <button
                      key={card.id}
                      type="button"
                      onClick={() => setSelectedGiveCardId(card.id)}
                      className={`rounded-xl border px-3 py-2.5 text-center text-xs font-bold transition-colors cursor-pointer ${
                        selected
                          ? 'border-[#6B21A8] bg-[#F3E8FF] text-[#581C87] ring-1 ring-[#6B21A8]'
                          : 'border-[#DDD3BE] bg-white text-[#2A3733] hover:border-[#B4A78A]'
                      }`}
                    >
                      {label}
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          <p className="text-[11px] text-[#5C6C66]">Biology note: {info.biologyNote}</p>
        </div>

        <div className="flex items-center justify-end gap-2.5 border-t border-[#E1D8C5] bg-[#F5F0E3] px-6 py-3.5">
          <button
            type="button"
            onClick={onCancel}
            className="rounded-lg border border-[#D4C8AE] bg-white px-4 py-2 text-xs font-semibold text-[#2E3C37] hover:bg-[#EFEAE0] cursor-pointer"
          >
            Cancel
          </button>
          <button
            type="button"
            disabled={!canConfirm}
            onClick={handleConfirm}
            className="rounded-lg bg-[#133830] px-5 py-2 text-xs font-bold text-white hover:bg-[#1B4C41] disabled:opacity-45 disabled:cursor-not-allowed cursor-pointer"
          >
            {isFrameshift ? 'Apply Frameshift' : 'Swap Card'}
          </button>
        </div>
      </div>
    </div>
  );
}
