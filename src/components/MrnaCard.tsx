import { useState } from 'react';
import { ArrowLeftRight, Scissors, ShieldCheck } from 'lucide-react';
import { ASSETS, MRNA_CARD_STYLE, MUTATION_INFO } from '../game/constants';
import type { GameCard } from '../game/types';

interface CardBackProps {
  size?: 'xs' | 'sm' | 'md';
  className?: string;
}

export function MrnaCardBack({ size = 'md', className = '' }: CardBackProps) {
  const [imgFailed, setImgFailed] = useState(false);

  const sizeClass =
    size === 'xs'
      ? 'w-8 h-11 rounded-md'
      : size === 'sm'
        ? 'w-14 h-20 rounded-lg'
        : 'w-24 h-36 rounded-xl';

  return (
    <div
      className={`relative overflow-hidden border border-[#C8A962]/60 bg-[#0D3A3B] shadow-md select-none ${sizeClass} ${className}`}
    >
      {!imgFailed ? (
        <img
          src={ASSETS.cardBack}
          alt="mRNA Draw Deck Card Back"
          referrerPolicy="no-referrer"
          onError={() => setImgFailed(true)}
          className="h-full w-full object-cover scale-[1.24]"
        />
      ) : (
        <div className="flex h-full w-full flex-col items-center justify-center border-2 border-[#D4B56A]/50 p-1 text-[#E9D59E]">
          <span className="font-mono text-[10px] font-bold tracking-wider">mRNA</span>
        </div>
      )}
    </div>
  );
}

interface MrnaCardProps {
  card: GameCard;
  onClick?: () => void;
  disabled?: boolean;
  highlightMatch?: boolean;
  isDiscardMode?: boolean;
  isSelected?: boolean;
  isShaking?: boolean;
  size?: 'sm' | 'md' | 'lg';
  showPairHint?: boolean;
}

export function MrnaCard({
  card,
  onClick,
  disabled = false,
  highlightMatch = false,
  isDiscardMode = false,
  isSelected = false,
  isShaking = false,
  size = 'lg',
  showPairHint = true,
}: MrnaCardProps) {
  const dimensions =
    size === 'sm'
      ? 'w-16 h-24 rounded-lg p-1.5'
      : size === 'md'
        ? 'w-24 h-36 rounded-xl p-2'
        : 'w-[126px] h-[176px] sm:w-[138px] sm:h-[192px] rounded-2xl p-2.5';

  const interactiveClasses = onClick && !disabled
    ? 'cursor-pointer transition-transform duration-150 ease-[cubic-bezier(0.16,1,0.3,1)] hover:-translate-y-2.5 focus-visible:outline-none focus-visible:ring-3 focus-visible:ring-[#F5D27A] focus-visible:ring-offset-2 focus-visible:ring-offset-[#0E2824]'
    : 'cursor-default';

  const stateClasses = isSelected
    ? '-translate-y-3 ring-3 ring-[#F5D27A] shadow-[0_14px_28px_rgba(0,0,0,0.45)]'
    : isDiscardMode && !disabled
      ? 'ring-2 ring-amber-400/90 shadow-lg hover:ring-rose-400'
      : highlightMatch && !disabled
        ? '-translate-y-1.5 ring-3 ring-[#86EFAC] shadow-[0_12px_24px_rgba(16,185,129,0.28)]'
        : 'shadow-[0_8px_18px_rgba(0,0,0,0.34)]';

  const opacityClass = disabled ? 'opacity-70' : 'opacity-100';

  if (card.kind === 'BASE') {
    const style = MRNA_CARD_STYLE[card.base];

    return (
      <button
        type="button"
        data-sfx="custom"
        onClick={onClick}
        disabled={disabled && !onClick}
        aria-label={`mRNA card ${card.base} (${style.name})`}
        className={`group relative flex flex-col text-left bg-[#FAF8F2] border-2 border-[#E5DEC9] select-none ${dimensions} ${interactiveClasses} ${stateClasses} ${opacityClass} ${
          isShaking ? 'animate-shake' : ''
        }`}
      >
        <div
          className={`flex h-full w-full flex-col justify-between overflow-hidden rounded-[10px] border ${style.cardBg} ${style.cardBorder} p-2 text-white`}
        >
          {/* Top corner index */}
          <div className="flex items-start justify-between leading-none">
            <span className="font-mono text-base sm:text-lg font-bold tracking-tight">
              {card.base}
            </span>
            <span className="font-mono text-[10px] font-semibold opacity-90">mRNA</span>
          </div>

          {/* Center Emblem */}
          <div className="flex flex-col items-center justify-center my-auto">
            <div
              className={`flex items-center justify-center rounded-full border-2 border-white/30 ${
                size === 'sm' ? 'h-9 w-9' : size === 'md' ? 'h-12 w-12' : 'h-16 w-16'
              } bg-white/15`}
            >
              <span
                className={`font-display font-extrabold leading-none tracking-tight ${
                  size === 'sm' ? 'text-xl' : size === 'md' ? 'text-3xl' : 'text-4xl'
                }`}
              >
                {card.base}
              </span>
            </div>
            {size !== 'sm' && (
              <span className="mt-1.5 font-sans text-xs sm:text-[13px] font-semibold tracking-tight text-white">
                {style.name}
              </span>
            )}
          </div>

          {/* Bottom info strip */}
          {size === 'lg' ? (
            <div className={`rounded-md px-1.5 py-1 text-center ${style.accentBg} ${style.accentText}`}>
              <span className="block font-mono text-[10px] font-bold leading-tight">
                {isDiscardMode
                  ? 'Click to Discard'
                  : showPairHint
                    ? style.pillText
                    : 'mRNA Base'}
              </span>
            </div>
          ) : (
            <div className="flex items-center justify-end leading-none">
              <span className="font-mono text-xs font-bold opacity-90">{card.base}</span>
            </div>
          )}
        </div>
      </button>
    );
  }

  // Mutation or Proofread Repair Action Card
  const mut = MUTATION_INFO[card.mutation];
  const isRepair = card.mutation === 'REPAIR_ENZYME';
  const Icon =
    card.mutation === 'POINT_MUTATION'
      ? ArrowLeftRight
      : card.mutation === 'FRAMESHIFT'
        ? Scissors
        : ShieldCheck;

  const shortBlurb =
    card.mutation === 'POINT_MUTATION'
      ? 'Swap 1 card with opponent'
      : card.mutation === 'FRAMESHIFT'
        ? 'Discard 1 partial codon'
        : 'Blocks Mutation · Recover Base';

  return (
    <button
      type="button"
      data-sfx="custom"
      onClick={onClick}
      disabled={disabled && !onClick}
      aria-label={`${isRepair ? 'Repair' : 'Mutation'} card: ${mut.title}. ${mut.description}`}
      className={`group relative flex flex-col text-left bg-[#FAF8F2] border-2 border-[#E5DEC9] select-none ${dimensions} ${interactiveClasses} ${stateClasses} ${opacityClass} ${
        isShaking ? 'animate-shake' : ''
      }`}
    >
      <div
        className={`flex h-full w-full flex-col justify-between overflow-hidden rounded-[10px] border ${mut.cardBg} ${mut.cardBorder} p-2 text-white`}
      >
        <div className="flex items-center justify-between leading-none">
          <Icon className="h-3.5 w-3.5 text-white/95" aria-hidden="true" />
          <span className="font-mono text-[10px] font-semibold text-white/90">
            {isRepair ? 'Shield' : 'Action'}
          </span>
        </div>

        <div className="my-auto flex flex-col items-center text-center px-0.5">
          <div className="flex h-11 w-11 items-center justify-center rounded-full border border-white/30 bg-white/15">
            <Icon className="h-5 w-5 text-white" aria-hidden="true" />
          </div>
          <span className="mt-1.5 font-display text-xs sm:text-sm font-bold leading-tight text-white">
            {mut.title}
          </span>
          {size === 'lg' && (
            <span className="mt-1 text-[10px] leading-snug text-white/90">{shortBlurb}</span>
          )}
        </div>

        {size === 'lg' && (
          <div className={`rounded-md px-1.5 py-1 text-center ${mut.accentBg} ${mut.accentText}`}>
            <span className="block font-mono text-[10px] font-bold leading-tight">
              {isDiscardMode ? 'Click to Discard' : isRepair ? 'Repair Card' : 'Mutation Card'}
            </span>
          </div>
        )}
      </div>
    </button>
  );
}
