import { DNA_TO_MRNA, getCodonMenuForDifficulty } from '../game/constants';
import type { CodonEntry, DifficultyMode, DnaBase, MrnaBase } from '../game/types';

interface DecoderMenuProps {
  pendingCodonBases: [MrnaBase, MrnaBase, MrnaBase] | null;
  onSelectAminoAcid: (entry: CodonEntry) => void;
  wrongCodonId: string | null;
  difficulty?: DifficultyMode;
}

const PAIRING_ROWS: { dna: DnaBase; dnaName: string; mrna: MrnaBase; mrnaName: string }[] = [
  { dna: 'T', dnaName: 'Thymine', mrna: DNA_TO_MRNA.T, mrnaName: 'Adenine' },
  { dna: 'A', dnaName: 'Adenine', mrna: DNA_TO_MRNA.A, mrnaName: 'Uracil' },
  { dna: 'G', dnaName: 'Guanine', mrna: DNA_TO_MRNA.G, mrnaName: 'Cytosine' },
  { dna: 'C', dnaName: 'Cytosine', mrna: DNA_TO_MRNA.C, mrnaName: 'Guanine' },
];

export function DecoderMenu({
  pendingCodonBases,
  onSelectAminoAcid,
  wrongCodonId,
  difficulty = 'STANDARD',
}: DecoderMenuProps) {
  const isDecoding = pendingCodonBases !== null;
  const codons = getCodonMenuForDifficulty(difficulty);

  return (
    <aside
      aria-label="Shared Mini Decoder Menu and Base-Pairing Guide"
      className={`flex flex-col rounded-2xl border bg-[var(--rr-board-bg)] p-4 text-[var(--rr-board-text)] shadow-[0_12px_28px_rgba(0,0,0,0.22)] transition-colors ${
        isDecoding
          ? 'border-[#D97706] ring-3 ring-[#F5D27A]/80'
          : 'border-[var(--rr-board-border)]'
      }`}
    >
      {/* Header */}
      <div className="border-b border-[var(--rr-board-border)] pb-2.5">
        <div className="flex items-center justify-between gap-2">
          <h2 className="font-display text-base font-bold tracking-tight text-[var(--rr-board-text)]">
            Mini Decoder Menu
          </h2>
          <span className="font-mono text-xs font-semibold text-[var(--rr-board-muted)]">
            {isDecoding
              ? 'Translation Active'
              : difficulty === 'CHALLENGE'
                ? '8 Codons'
                : 'Codon Chart'}
          </span>
        </div>

        {isDecoding ? (
          <p className="mt-1.5 text-xs font-medium text-[#9A3412]">
            Match your completed codon{' '}
            <strong className="font-mono text-sm font-bold text-[#7C2D12]">
              {pendingCodonBases.join(' - ')}
            </strong>{' '}
            below to snap the Amino Acid bead onto your string.
          </p>
        ) : (
          <p className="mt-1 text-xs text-[var(--rr-board-muted)]">
            Complete 3 mRNA cards in a codon to unlock Translation here.
          </p>
        )}
      </div>

      {/* Codon table rows */}
      <div className="mt-3 space-y-1.5">
        {codons.map((entry) => {
          const isShaking = wrongCodonId === entry.id;
          return (
            <button
              key={entry.id}
              type="button"
              data-sfx="custom"
              disabled={!isDecoding}
              onClick={() => onSelectAminoAcid(entry)}
              className={`flex w-full items-center justify-between gap-2 rounded-xl border px-3 py-2 text-left transition-all duration-150 ${
                isDecoding
                  ? 'cursor-pointer border-[#D9C8A4] bg-white hover:border-[#1E5647] hover:bg-[#F2F8F5] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1E5647]'
                  : 'cursor-default border-[#E6DFCE] bg-[#F4F0E5]/70'
              } ${isShaking ? 'animate-shake border-[#DC2626] bg-[#FEF2F2]' : ''}`}
            >
              <div className="flex items-center gap-2.5 min-w-0">
                <span className="font-mono text-sm font-bold tracking-wider text-[#15211D] whitespace-nowrap">
                  {entry.bases.join('-')}
                </span>
                <div className="min-w-0">
                  <div className="text-xs font-semibold text-[#1B2A25] truncate">
                    {entry.name}
                  </div>
                  <div className="text-[11px] text-[#5D6C67] truncate">{entry.roleNote}</div>
                </div>
              </div>

              {/* Ceramic bead preview with explicit text label */}
              <div className="flex items-center gap-2 shrink-0">
                <span
                  style={{
                    background: `radial-gradient(circle at 30% 28%, ${entry.beadHighlight}, ${entry.beadBg} 65%, ${entry.beadBorder} 100%)`,
                    borderColor: entry.beadBorder,
                    color: entry.beadText,
                  }}
                  className="flex h-8 w-8 items-center justify-center rounded-full border font-mono text-[10px] font-bold shadow-sm"
                >
                  {entry.id}
                </span>
              </div>
            </button>
          );
        })}
      </div>

      {/* Golden Base-Pairing Rule */}
      <div className="mt-4 border-t border-[#E1D8C5] pt-3">
        <div className="flex items-baseline justify-between">
          <h3 className="font-display text-sm font-bold text-[#15211D]">
            Golden Base-Pairing Rule
          </h3>
          <span className="font-mono text-[11px] text-[#5B6B65]">DNA → mRNA</span>
        </div>
        <p className="mt-0.5 text-[11px] text-[#586762]">
          Uracil (U) replaces Thymine (T) in mRNA transcription.
        </p>

        <div className="mt-2 grid grid-cols-2 gap-1.5">
          {PAIRING_ROWS.map((row) => (
            <div
              key={row.dna}
              className="flex items-center justify-between rounded-lg border border-[#E4DCCA] bg-white/85 px-2.5 py-1.5 text-xs"
            >
              <span className="font-mono font-bold text-[#374151]">DNA {row.dna}</span>
              <span aria-hidden="true" className="text-[#8B9792]">
                →
              </span>
              <span className="font-mono font-bold text-[#14532D]">mRNA {row.mrna}</span>
            </div>
          ))}
        </div>
      </div>
    </aside>
  );
}
