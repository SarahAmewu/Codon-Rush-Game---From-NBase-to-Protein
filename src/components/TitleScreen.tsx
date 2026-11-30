import { useState } from 'react';
import { BookOpen, Bot, Globe, Music, Play, Users } from 'lucide-react';
import { ASSETS, CODON_MENU } from '../game/constants';
import type { GameConfig, GameMode } from '../game/types';

interface TitleScreenProps {
  config: GameConfig;
  onChangeConfig: (next: GameConfig) => void;
  onStartGame: () => void;
  onCreateOnlineRoom: (playerName: string) => void;
  onJoinOnlineRoom: (roomCode: string, playerName: string) => void;
  initialJoinCode?: string;
  onlineError?: string | null;
  onlineBusy?: boolean;
  musicMuted?: boolean;
  onToggleMusic?: () => void;
  onOpenRules: () => void;
}

export function TitleScreen({
  config,
  onChangeConfig,
  onStartGame,
  onCreateOnlineRoom,
  onJoinOnlineRoom,
  initialJoinCode = '',
  onlineError = null,
  onlineBusy = false,
  musicMuted = false,
  onToggleMusic,
  onOpenRules,
}: TitleScreenProps) {
  const [heroImgFailed, setHeroImgFailed] = useState(false);
  const [joinCode, setJoinCode] = useState(initialJoinCode);

  const setMode = (mode: GameMode) => {
    onChangeConfig({ ...config, mode });
  };

  const setPlayerCount = (playerCount: 2 | 3 | 4) => {
    onChangeConfig({ ...config, playerCount });
  };

  const updatePlayerName = (index: number, value: string) => {
    const names = [...config.playerNames];
    names[index] = value;
    onChangeConfig({ ...config, playerNames: names });
  };

  const humanSlots = config.mode === 'VS_BOTS' ? 1 : config.playerCount;
  const primaryOnlineName = config.playerNames[0] || 'Ribosome Player';

  const handleHeroPrimaryAction = () => {
    if (config.mode === 'ONLINE') {
      if (joinCode.trim().length === 5) {
        onJoinOnlineRoom(joinCode.trim().toUpperCase(), primaryOnlineName);
      } else {
        onCreateOnlineRoom(primaryOnlineName);
      }
      return;
    }
    onStartGame();
  };

  return (
    <div className="min-h-screen bg-[#0D2622] text-[#F7F4EC]">
      {/* Clean 3-zone top bar */}
      <header className="mx-auto flex max-w-6xl items-center justify-between gap-8 border-b border-white/10 px-6 py-4">
        <span className="font-display text-xl font-extrabold tracking-tight text-[#FAF6EC] whitespace-nowrap shrink-0">
          Ribosome Race
        </span>

        <nav className="hidden md:flex items-center gap-6 text-sm font-medium text-[#C8D6D1]">
          <button
            type="button"
            onClick={onOpenRules}
            className="hover:text-white transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            Rules &amp; Guide
          </button>
          <a
            href="#setup-table"
            className="hover:text-white transition-colors whitespace-nowrap shrink-0"
          >
            Table Setup
          </a>
          <a
            href="#codon-preview"
            className="hover:text-white transition-colors whitespace-nowrap shrink-0"
          >
            Codon Chart
          </a>
          {onToggleMusic && (
            <button
              type="button"
              onClick={onToggleMusic}
              className="inline-flex items-center gap-1.5 hover:text-white transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Music className="h-3.5 w-3.5" aria-hidden="true" />
              Music: {musicMuted ? 'Off' : 'On'}
            </button>
          )}
        </nav>

        <div className="flex items-center shrink-0">
          <button
            type="button"
            onClick={handleHeroPrimaryAction}
            disabled={onlineBusy}
            className="inline-flex items-center gap-2 rounded-lg bg-[#EAB308] px-4 py-2 text-sm font-bold text-[#1E1A08] hover:bg-[#FACC15] disabled:opacity-50 transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#FEF08A]"
          >
            <Play className="h-4 w-4 fill-current" aria-hidden="true" />
            {config.mode === 'ONLINE' ? 'Open Online Room' : 'Start Game'}
          </button>
        </div>
      </header>

      <main className="mx-auto max-w-6xl px-6 py-10 lg:py-12">
        {/* Hero 2-column split */}
        <section className="grid grid-cols-1 items-stretch gap-8 lg:grid-cols-12">
          {/* Left copy + setup panel */}
          <div className="flex flex-col justify-between lg:col-span-6">
            <div>
              <p className="text-xs font-medium tracking-wide text-[#B7CEC7]">
                Cell &amp; Molecular Biology · Central Dogma Tabletop Card Game · 2–4 Players
              </p>
              <h1
                style={{ textWrap: 'balance' }}
                className="mt-3 font-display text-4xl font-extrabold tracking-tight text-[#FAF7F0] sm:text-5xl leading-[1.08]"
              >
                Transcribe DNA, decode codons, and build the first protein.
              </h1>
              <p className="mt-4 max-w-xl text-base leading-relaxed text-[#CFE0DA]">
                Race as rival cellular ribosomes. Draw mRNA nucleotide cards to pair with your
                12-base DNA template strip, translate every three-letter codon on the Mini Decoder
                Menu, and snap all 4 Amino Acid beads onto your string to shout{' '}
                <strong className="font-semibold text-[#FAF6EC]">PROTEIN!</strong>
              </p>

              {/* 3-step Central Dogma loop */}
              <div className="mt-6 grid grid-cols-3 gap-4 border-y border-white/12 py-4">
                <div>
                  <div className="font-mono text-xs font-semibold text-[#EAB308]">01. Transcribe</div>
                  <p className="mt-1 text-xs leading-snug text-[#D4E3DE]">
                    Pair DNA bases with complementary mRNA cards (A→U, T→A, G→C, C→G).
                  </p>
                </div>
                <div>
                  <div className="font-mono text-xs font-semibold text-[#EAB308]">02. Translate</div>
                  <p className="mt-1 text-xs leading-snug text-[#D4E3DE]">
                    Read each 3-base codon on the shared Decoder Menu to identify its amino acid.
                  </p>
                </div>
                <div>
                  <div className="font-mono text-xs font-semibold text-[#EAB308]">03. Synthesize</div>
                  <p className="mt-1 text-xs leading-snug text-[#D4E3DE]">
                    Link MET through the Red STOP bead before rival ribosomes finish.
                  </p>
                </div>
              </div>
            </div>

            <div className="mt-6 flex flex-wrap items-center gap-3">
              <button
                type="button"
                onClick={handleHeroPrimaryAction}
                disabled={onlineBusy}
                className="inline-flex items-center gap-2 rounded-xl bg-[#EAB308] px-6 py-3 text-base font-bold text-[#1E1A08] shadow-md hover:bg-[#FACC15] disabled:opacity-50 transition-colors whitespace-nowrap cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#FEF08A]"
              >
                <Play className="h-4 w-4 fill-current" aria-hidden="true" />
                {config.mode === 'ONLINE'
                  ? joinCode.trim().length === 5
                    ? `Join Room ${joinCode.trim().toUpperCase()}`
                    : 'Create Online Room'
                  : 'Deal Cards & Play'}
              </button>
              <button
                type="button"
                onClick={onOpenRules}
                className="inline-flex items-center gap-2 rounded-xl border border-white/20 bg-white/5 px-5 py-3 text-sm font-semibold text-[#F5F2EA] hover:bg-white/10 transition-colors whitespace-nowrap cursor-pointer"
              >
                <BookOpen className="h-4 w-4" aria-hidden="true" />
                Read Full Rules
              </button>
            </div>
          </div>

          {/* Right hero tabletop visual */}
          <div className="lg:col-span-6">
            <div className="relative h-full min-h-[280px] overflow-hidden rounded-2xl border border-[#C8B894]/30 bg-[#12332D] shadow-[0_18px_40px_rgba(0,0,0,0.4)]">
              {!heroImgFailed ? (
                <img
                  src={ASSETS.heroTabletop}
                  alt="Overhead view of Ribosome Race tabletop card game with DNA template strips, mRNA nucleotide cards, and colored amino acid beads on a braided string"
                  referrerPolicy="no-referrer"
                  onError={() => setHeroImgFailed(true)}
                  className="h-full w-full object-cover"
                />
              ) : (
                <div className="flex h-full flex-col items-center justify-center p-8 text-center">
                  <span className="font-mono text-2xl font-bold text-[#EAB308]">
                    T-A-C → A-U-G → MET
                  </span>
                  <p className="mt-2 text-sm text-[#CBE0D9]">
                    Ribosome Race Tabletop Card &amp; Bead Game
                  </p>
                </div>
              )}
              <div className="pointer-events-none absolute inset-x-0 bottom-0 bg-gradient-to-t from-[#081916]/90 via-[#081916]/40 to-transparent p-5">
                <p className="font-mono text-xs font-semibold text-[#F5E7C4]">
                  4 DNA Template Strips · 60-Card mRNA Deck · Solo, Pass &amp; Play, or Online Rooms
                </p>
              </div>
            </div>
          </div>
        </section>

        {/* Table Setup & Codon Preview */}
        <section
          id="setup-table"
          className="mt-10 grid grid-cols-1 gap-8 lg:grid-cols-12"
        >
          {/* Setup Controls */}
          <div className="rounded-2xl border border-[#D8CBB0] bg-[#FAF8F2] p-6 text-[#18221F] shadow-lg lg:col-span-7">
            <div className="flex flex-wrap items-baseline justify-between gap-2 border-b border-[#E1D8C5] pb-3">
              <h2 className="font-display text-xl font-bold text-[#14201C]">Table Setup</h2>
              <span className="text-xs font-medium text-[#54635E]">
                Play solo, pass one device, or host a live online room
              </span>
            </div>

            {/* Game Mode Segmented Control */}
            <div className="mt-5">
              <label className="block text-xs font-semibold text-[#3C4A45]">Play Mode</label>
              <div className="mt-2 grid grid-cols-3 gap-1.5 rounded-xl bg-[#EAE3D2] p-1">
                <button
                  type="button"
                  onClick={() => setMode('VS_BOTS')}
                  className={`flex items-center justify-center gap-1.5 rounded-lg px-3 py-2 text-xs font-semibold transition-colors whitespace-nowrap cursor-pointer ${
                    config.mode === 'VS_BOTS'
                      ? 'bg-[#133830] text-white shadow-sm'
                      : 'text-[#3C4A45] hover:text-[#14201C]'
                  }`}
                >
                  <Bot className="h-3.5 w-3.5" aria-hidden="true" />
                  Solo vs Bots
                </button>
                <button
                  type="button"
                  onClick={() => setMode('PASS_AND_PLAY')}
                  className={`flex items-center justify-center gap-1.5 rounded-lg px-3 py-2 text-xs font-semibold transition-colors whitespace-nowrap cursor-pointer ${
                    config.mode === 'PASS_AND_PLAY'
                      ? 'bg-[#133830] text-white shadow-sm'
                      : 'text-[#3C4A45] hover:text-[#14201C]'
                  }`}
                >
                  <Users className="h-3.5 w-3.5" aria-hidden="true" />
                  Pass &amp; Play
                </button>
                <button
                  type="button"
                  onClick={() => setMode('ONLINE')}
                  className={`flex items-center justify-center gap-1.5 rounded-lg px-3 py-2 text-xs font-semibold transition-colors whitespace-nowrap cursor-pointer ${
                    config.mode === 'ONLINE'
                      ? 'bg-[#133830] text-white shadow-sm'
                      : 'text-[#3C4A45] hover:text-[#14201C]'
                  }`}
                >
                  <Globe className="h-3.5 w-3.5" aria-hidden="true" />
                  Online Room
                </button>
              </div>
            </div>

            {/* Mode-Specific Panel */}
            {config.mode === 'ONLINE' ? (
              <div className="mt-5 space-y-4">
                {onlineError && (
                  <div
                    role="alert"
                    className="rounded-xl border border-rose-300 bg-rose-50 px-3.5 py-2.5 text-xs font-semibold text-rose-900"
                  >
                    {onlineError}
                  </div>
                )}

                <div>
                  <label
                    htmlFor="online-player-name"
                    className="block text-xs font-semibold text-[#3C4A45]"
                  >
                    Your Display Name
                  </label>
                  <input
                    id="online-player-name"
                    type="text"
                    value={config.playerNames[0] ?? ''}
                    maxLength={18}
                    onChange={(e) => updatePlayerName(0, e.target.value)}
                    placeholder="Your name"
                    className="mt-1.5 w-full rounded-lg border border-[#D4C8AE] bg-white px-3 py-2 text-sm font-medium text-[#17221E] placeholder:text-[#86928E] focus:border-[#133830] focus:outline-none focus:ring-2 focus:ring-[#133830]/20"
                  />
                </div>

                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                  {/* Host a New Room */}
                  <div className="flex flex-col justify-between rounded-xl border border-[#DFD5BE] bg-white p-4">
                    <div>
                      <div className="font-display text-sm font-bold text-[#14201C]">
                        Host a New Table
                      </div>
                      <p className="mt-1 text-xs leading-snug text-[#55645F]">
                        Generate a 5-character Room Code and invite link for up to 4 friends.
                      </p>
                    </div>
                    <button
                      type="button"
                      disabled={onlineBusy}
                      onClick={() => onCreateOnlineRoom(primaryOnlineName)}
                      className="mt-3.5 w-full rounded-lg bg-[#133830] px-4 py-2.5 text-xs font-bold text-white hover:bg-[#1B4C41] disabled:opacity-50 transition-colors cursor-pointer"
                    >
                      {onlineBusy ? 'Connecting...' : 'Create Online Room'}
                    </button>
                  </div>

                  {/* Join by Room Code */}
                  <div className="flex flex-col justify-between rounded-xl border border-[#DFD5BE] bg-white p-4">
                    <div>
                      <div className="font-display text-sm font-bold text-[#14201C]">
                        Join with Room Code
                      </div>
                      <p className="mt-1 text-xs leading-snug text-[#55645F]">
                        Enter the 5-character code shared by your friend.
                      </p>
                      <input
                        type="text"
                        value={joinCode}
                        maxLength={5}
                        onChange={(e) =>
                          setJoinCode(e.target.value.toUpperCase().replace(/[^A-Z2-9]/g, ''))
                        }
                        placeholder="e.g. K7M4P"
                        aria-label="5-character room code"
                        className="mt-2.5 w-full rounded-lg border border-[#D4C8AE] bg-[#FAF8F2] px-3 py-2 text-center font-mono text-base font-bold tracking-[0.22em] text-[#14201C] placeholder:tracking-normal placeholder:font-sans placeholder:text-xs placeholder:font-normal focus:border-[#133830] focus:outline-none focus:ring-2 focus:ring-[#133830]/20"
                      />
                    </div>
                    <button
                      type="button"
                      disabled={onlineBusy || joinCode.trim().length < 5}
                      onClick={() =>
                        onJoinOnlineRoom(joinCode.trim().toUpperCase(), primaryOnlineName)
                      }
                      className="mt-3 w-full rounded-lg bg-[#EAB308] px-4 py-2.5 text-xs font-extrabold text-[#1E1A08] hover:bg-[#FACC15] disabled:opacity-45 disabled:cursor-not-allowed transition-colors cursor-pointer"
                    >
                      Join Room
                    </button>
                  </div>
                </div>
              </div>
            ) : (
              <>
                <div className="mt-5">
                  <label className="block text-xs font-semibold text-[#3C4A45]">
                    Players at Table
                  </label>
                  <div className="mt-2 grid grid-cols-3 gap-1.5 rounded-xl bg-[#EAE3D2] p-1">
                    {([2, 3, 4] as const).map((count) => (
                      <button
                        key={count}
                        type="button"
                        onClick={() => setPlayerCount(count)}
                        className={`rounded-lg px-3 py-2 text-xs font-semibold transition-colors whitespace-nowrap cursor-pointer tabular-nums ${
                          config.playerCount === count
                            ? 'bg-[#133830] text-white shadow-sm'
                            : 'text-[#3C4A45] hover:text-[#14201C]'
                        }`}
                      >
                        {count} Players
                      </button>
                    ))}
                  </div>
                </div>

                {/* Player Name Inputs */}
                <div className="mt-5">
                  <label className="block text-xs font-semibold text-[#3C4A45]">
                    {config.mode === 'VS_BOTS' ? 'Your Ribosome Name' : 'Player Names'}
                  </label>
                  <div className="mt-2 grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                    {Array.from({ length: humanSlots }).map((_, idx) => (
                      <input
                        key={idx}
                        type="text"
                        value={config.playerNames[idx] ?? ''}
                        maxLength={18}
                        onChange={(e) => updatePlayerName(idx, e.target.value)}
                        placeholder={`Player ${idx + 1}`}
                        aria-label={`Player ${idx + 1} name`}
                        className="w-full rounded-lg border border-[#D4C8AE] bg-white px-3 py-2 text-sm font-medium text-[#17221E] placeholder:text-[#86928E] focus:border-[#133830] focus:outline-none focus:ring-2 focus:ring-[#133830]/20"
                      />
                    ))}
                  </div>
                </div>
              </>
            )}

            {/* Rules Toggles */}
            <div className="mt-5 grid grid-cols-1 gap-3 border-t border-[#E1D8C5] pt-4 sm:grid-cols-2">
              <label className="flex cursor-pointer items-start gap-3 rounded-xl border border-[#E2DAC7] bg-white/80 p-3 hover:border-[#C7BA9C]">
                <input
                  type="checkbox"
                  checked={config.includeMutations}
                  onChange={(e) =>
                    onChangeConfig({ ...config, includeMutations: e.target.checked })
                  }
                  className="mt-0.5 h-4 w-4 accent-[#133830]"
                />
                <div>
                  <div className="text-xs font-bold text-[#17221E]">Mutation Action Cards</div>
                  <div className="mt-0.5 text-[11px] leading-snug text-[#55645F]">
                    Include Point Mutation (swap card) &amp; Frameshift (discard partial codon).
                  </div>
                </div>
              </label>

              <label className="flex cursor-pointer items-start gap-3 rounded-xl border border-[#E2DAC7] bg-white/80 p-3 hover:border-[#C7BA9C]">
                <input
                  type="checkbox"
                  checked={config.guidedHints}
                  onChange={(e) => onChangeConfig({ ...config, guidedHints: e.target.checked })}
                  className="mt-0.5 h-4 w-4 accent-[#133830]"
                />
                <div>
                  <div className="text-xs font-bold text-[#17221E]">Guided Base-Pair Hints</div>
                  <div className="mt-0.5 text-[11px] leading-snug text-[#55645F]">
                    Highlight playable matching cards. Turn off for quiz-mode practice.
                  </div>
                </div>
              </label>
            </div>
          </div>

          {/* Mini Decoder Menu Preview */}
          <div
            id="codon-preview"
            className="rounded-2xl border border-white/14 bg-[#12332D] p-6 lg:col-span-5"
          >
            <div className="flex items-baseline justify-between gap-2 border-b border-white/12 pb-3">
              <h2 className="font-display text-xl font-bold text-[#FAF6EC]">
                Shared Decoder Menu
              </h2>
              <span className="font-mono text-xs text-[#B6CCC5]">mRNA → Bead</span>
            </div>
            <p className="mt-2.5 text-xs leading-relaxed text-[#CBE0D9]">
              Every DNA strip starts with <span className="font-mono font-bold text-white">T-A-C</span>{' '}
              (Start) and ends with <span className="font-mono font-bold text-white">A-T-T</span>{' '}
              (Stop) so all players have a fair, solvable race.
            </p>

            <div className="mt-4 divide-y divide-white/10">
              {CODON_MENU.map((entry) => (
                <div key={entry.id} className="flex items-center justify-between py-2.5">
                  <div className="flex items-center gap-3">
                    <span className="font-mono text-sm font-bold tracking-wider text-[#F5D27A] w-16">
                      {entry.bases.join('-')}
                    </span>
                    <div>
                      <div className="text-sm font-semibold text-[#FAF7F0]">{entry.name}</div>
                      <div className="text-[11px] text-[#B7CEC7]">{entry.roleNote}</div>
                    </div>
                  </div>
                  <span
                    style={{
                      background: `radial-gradient(circle at 30% 28%, ${entry.beadHighlight}, ${entry.beadBg} 65%, ${entry.beadBorder} 100%)`,
                      borderColor: entry.beadBorder,
                      color: entry.beadText,
                    }}
                    className="flex h-8 w-8 items-center justify-center rounded-full border font-mono text-[10px] font-bold shadow"
                  >
                    {entry.id}
                  </span>
                </div>
              ))}
            </div>
          </div>
        </section>
      </main>
    </div>
  );
}
