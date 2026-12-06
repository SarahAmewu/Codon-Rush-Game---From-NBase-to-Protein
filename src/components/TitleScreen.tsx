import { useState } from 'react';
import {
  ArrowRight,
  BookOpen,
  Bot,
  Clock,
  Download,
  Globe,
  GraduationCap,
  Home,
  Music,
  Play,
  Printer,
  SlidersHorizontal,
  Users,
} from 'lucide-react';
import {
  ASSETS,
  CHALLENGE_DNA_STRIPS,
  DNA_STRIPS,
  MUTATION_INFO,
  getCodonMenuForDifficulty,
} from '../game/constants';
import {
  FACILITATOR_GUIDE_DATA,
  MEASURABLE_LEARNING_OUTCOMES,
  SAMPLE_TURN_STEPS,
} from '../game/outreachData';
import type {
  DifficultyMode,
  GameConfig,
  GameMode,
  ThemeId,
  TurnTimerOption,
} from '../game/types';
import { LearningCheckPanel } from './LearningCheckPanel';
import { ThemeSwitcher } from './ThemeSwitcher';

type HubTab = 'home' | 'setup' | 'howto' | 'outreach';

interface TitleScreenProps {
  config: GameConfig;
  onChangeConfig: (next: GameConfig) => void;
  onStartGame: () => void;
  onCreateOnlineRoom: (playerName: string) => void;
  onJoinOnlineRoom: (roomCode: string, playerName: string) => void;
  initialJoinCode?: string;
  onlineError?: string | null;
  onlineBusy?: boolean;
  theme: ThemeId;
  onChangeTheme: (theme: ThemeId) => void;
  musicMuted?: boolean;
  onToggleMusic?: () => void;
  onOpenRules: () => void;
  onOpenPrintableKit: () => void;
  onOpenDownloadPackage: () => void;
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
  theme,
  onChangeTheme,
  musicMuted = false,
  onToggleMusic,
  onOpenRules,
  onOpenPrintableKit,
  onOpenDownloadPackage,
}: TitleScreenProps) {
  const [activeTab, setActiveTab] = useState<HubTab>(initialJoinCode ? 'setup' : 'home');
  const [heroImgFailed, setHeroImgFailed] = useState(false);
  const [joinCode, setJoinCode] = useState(initialJoinCode);

  const setMode = (mode: GameMode) => {
    onChangeConfig({ ...config, mode });
  };

  const setPlayerCount = (playerCount: 2 | 3 | 4) => {
    onChangeConfig({ ...config, playerCount });
  };

  const selectStudentPreset = (tier: DifficultyMode) => {
    if (tier === 'STANDARD') {
      onChangeConfig({
        ...config,
        difficulty: 'STANDARD',
        guidedHints: true,
        showWalkthrough: true,
      });
    } else {
      onChangeConfig({
        ...config,
        difficulty: 'CHALLENGE',
        includeMutations: true,
        guidedHints: false,
      });
    }
  };

  const updatePlayerName = (index: number, value: string) => {
    const names = [...config.playerNames];
    names[index] = value;
    onChangeConfig({ ...config, playerNames: names });
  };

  const humanSlots = config.mode === 'VS_BOTS' ? 1 : config.playerCount;
  const primaryOnlineName = config.playerNames[0] || 'Ribosome Player';
  const previewCodons = getCodonMenuForDifficulty(config.difficulty);
  const activeStrips = config.difficulty === 'CHALLENGE' ? CHALLENGE_DNA_STRIPS : DNA_STRIPS;

  const handlePrimaryPlayAction = () => {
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
    <div className="min-h-screen flex flex-col text-[var(--rr-text)] pb-20">
      {/* Clean 3-zone top bar */}
      <header className="sticky top-0 z-30 border-b border-[var(--rr-border)] bg-[var(--rr-header-bg)] backdrop-blur-xs">
        <div className="mx-auto flex max-w-6xl items-center justify-between gap-4 px-5 py-3.5">
          <button
            type="button"
            onClick={() => setActiveTab('home')}
            className="font-display text-xl font-extrabold tracking-tight text-[var(--rr-text)] whitespace-nowrap shrink-0 cursor-pointer"
          >
            Ribosome Race
          </button>

          <div className="hidden md:flex items-center gap-2 text-xs font-medium text-[var(--rr-text-muted)]">
            <span>
              {config.difficulty === 'CHALLENGE' ? 'SHS Challenge (5 Codons)' : 'JHS Standard (4 Codons)'}
            </span>
            <span aria-hidden="true">·</span>
            <span>5–10 Min Outreach Round</span>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            {onToggleMusic && (
              <button
                type="button"
                onClick={onToggleMusic}
                aria-pressed={!musicMuted}
                aria-label={musicMuted ? 'Turn on background music' : 'Turn off background music'}
                title={musicMuted ? 'Turn on background music' : 'Turn off background music'}
                className={`inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1.5 text-xs font-semibold transition whitespace-nowrap shrink-0 cursor-pointer ${
                  musicMuted
                    ? 'border-[var(--rr-border)] bg-[var(--rr-surface-subtle)] text-[var(--rr-text-muted)] hover:text-[var(--rr-text)]'
                    : 'border-[var(--rr-accent)]/60 bg-[var(--rr-surface)] text-[var(--rr-text)] hover:brightness-110'
                }`}
              >
                <Music
                  className={`h-3.5 w-3.5 ${musicMuted ? 'opacity-50' : 'text-[var(--rr-accent)]'}`}
                  aria-hidden="true"
                />
                <span className="hidden sm:inline">Music: {musicMuted ? 'Off' : 'On'}</span>
              </button>
            )}
            <ThemeSwitcher theme={theme} onChange={onChangeTheme} compact />
            <button
              type="button"
              onClick={() => {
                if (activeTab !== 'setup') {
                  setActiveTab('setup');
                } else {
                  handlePrimaryPlayAction();
                }
              }}
              disabled={onlineBusy}
              className="inline-flex items-center gap-1.5 rounded-lg bg-[var(--rr-accent)] px-3.5 py-2 text-xs sm:text-sm font-bold text-[var(--rr-accent-text)] hover:bg-[var(--rr-accent-hover)] disabled:opacity-50 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Play className="h-3.5 w-3.5 fill-current" aria-hidden="true" />
              {activeTab === 'setup'
                ? config.mode === 'ONLINE'
                  ? 'Open Room'
                  : 'Start Game'
                : 'Play'}
            </button>
          </div>
        </div>
      </header>

      {/* Main Active Section (no endless vertical page!) */}
      <main className="mx-auto w-full max-w-6xl flex-1 px-5 py-6 lg:py-8">
        {/* ================= TAB 1: HOME ================= */}
        {activeTab === 'home' && (
          <section className="grid grid-cols-1 items-stretch gap-7 lg:grid-cols-12">
            {/* Left Copy & Quick Actions */}
            <div className="flex flex-col justify-between lg:col-span-6">
              <div>
                <p className="text-xs font-medium tracking-wide text-[var(--rr-text-muted)]">
                  Ghana Biology Outreach Game · JHS &amp; SHS · 2–4 Players · 5–10 Minutes
                </p>
                <h1
                  style={{ textWrap: 'balance' }}
                  className="mt-2.5 font-display text-4xl font-extrabold tracking-tight text-[var(--rr-text)] sm:text-5xl leading-[1.08]"
                >
                  Match mRNA cards, decode codons, and race to build a protein.
                </h1>
                <p className="mt-3.5 max-w-xl text-sm sm:text-base leading-relaxed text-[var(--rr-text-muted)]">
                  Play like UNO while exploring how living cells build real proteins—from{' '}
                  <strong className="font-semibold text-[var(--rr-text)]">
                    Healthy Hemoglobin
                  </strong>{' '}
                  (linked to Sickle Cell in Ghana) to{' '}
                  <strong className="font-semibold text-[var(--rr-text)]">
                    Ghanaian Pawpaw Papain
                  </strong>
                  . First ribosome to lock in the Red STOP bead and shout{' '}
                  <strong className="font-semibold text-[var(--rr-text)]">PROTEIN!</strong> wins.
                </p>

                {/* Simple JHS vs SHS Quick Selector */}
                <div className="mt-5">
                  <div className="text-xs font-semibold text-[var(--rr-text-muted)]">
                    Step 1 · Pick your school level
                  </div>
                  <div className="mt-2 grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                    <button
                      type="button"
                      onClick={() => selectStudentPreset('STANDARD')}
                      className={`rounded-xl border p-3.5 text-left transition cursor-pointer ${
                        config.difficulty === 'STANDARD'
                          ? 'border-[var(--rr-accent)] bg-[var(--rr-surface)] shadow-md'
                          : 'border-[var(--rr-border)] bg-[var(--rr-surface-subtle)] hover:brightness-110'
                      }`}
                    >
                      <div className="flex items-baseline justify-between gap-2">
                        <span className="font-display text-sm font-bold text-[var(--rr-text)]">
                          JHS Level (Standard)
                        </span>
                        <span className="font-mono text-[11px] text-[var(--rr-accent)]">
                          5–8 min
                        </span>
                      </div>
                      <p className="mt-1 text-xs leading-snug text-[var(--rr-text-muted)]">
                        4 codons (12 bases), 5 amino acids, helpful base-pair hints &amp; Turn-1
                        guide ON.
                      </p>
                    </button>

                    <button
                      type="button"
                      onClick={() => selectStudentPreset('CHALLENGE')}
                      className={`rounded-xl border p-3.5 text-left transition cursor-pointer ${
                        config.difficulty === 'CHALLENGE'
                          ? 'border-[var(--rr-accent)] bg-[var(--rr-surface)] shadow-md'
                          : 'border-[var(--rr-border)] bg-[var(--rr-surface-subtle)] hover:brightness-110'
                      }`}
                    >
                      <div className="flex items-baseline justify-between gap-2">
                        <span className="font-display text-sm font-bold text-[var(--rr-text)]">
                          SHS Level (Challenge)
                        </span>
                        <span className="font-mono text-[11px] text-[var(--rr-accent)]">
                          8–10 min
                        </span>
                      </div>
                      <p className="mt-1 text-xs leading-snug text-[var(--rr-text-muted)]">
                        5 codons (15 bases), 8 amino acids (+GLY, ALA, SER), quiz recall &amp;
                        Mutations ON.
                      </p>
                    </button>
                  </div>
                </div>
              </div>

              {/* Primary Home Actions */}
              <div className="mt-6 flex flex-wrap items-center gap-3">
                <button
                  type="button"
                  onClick={() => setActiveTab('setup')}
                  className="inline-flex items-center gap-2 rounded-xl bg-[var(--rr-accent)] px-6 py-3 text-sm sm:text-base font-bold text-[var(--rr-accent-text)] shadow-md hover:bg-[var(--rr-accent-hover)] transition-colors whitespace-nowrap cursor-pointer"
                >
                  <SlidersHorizontal className="h-4 w-4" aria-hidden="true" />
                  Choose Players &amp; Play
                  <ArrowRight className="h-4 w-4" aria-hidden="true" />
                </button>
                <button
                  type="button"
                  onClick={() => {
                    onChangeConfig({ ...config, mode: 'VS_BOTS' });
                    onStartGame();
                  }}
                  className="inline-flex items-center gap-2 rounded-xl border border-[var(--rr-border)] bg-[var(--rr-surface)] px-4 py-3 text-sm font-semibold text-[var(--rr-text)] hover:brightness-110 transition whitespace-nowrap cursor-pointer"
                >
                  <Play className="h-4 w-4 fill-current" aria-hidden="true" />
                  Quick Start Solo
                </button>
                <button
                  type="button"
                  onClick={() => setActiveTab('howto')}
                  className="inline-flex items-center gap-2 rounded-xl border border-[var(--rr-border)] bg-[var(--rr-surface-subtle)] px-4 py-3 text-sm font-semibold text-[var(--rr-text)] hover:brightness-110 transition whitespace-nowrap cursor-pointer"
                >
                  <BookOpen className="h-4 w-4" aria-hidden="true" />
                  How to Play
                </button>
              </div>
            </div>

            {/* Right Visual Card + Golden Pairing Rule */}
            <div className="flex flex-col gap-4 lg:col-span-6">
              <div className="relative flex-1 min-h-[240px] overflow-hidden rounded-2xl border border-[var(--rr-border)] bg-[#12332D] shadow-[0_18px_40px_rgba(0,0,0,0.32)]">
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
                <div className="pointer-events-none absolute inset-x-0 bottom-0 bg-gradient-to-t from-[#081916]/90 via-[#081916]/40 to-transparent p-4">
                  <p className="font-mono text-xs font-semibold text-[#F5E7C4]">
                    Solo vs Bots · Pass &amp; Play · Live Online Rooms · Printable Classroom Kit
                  </p>
                </div>
              </div>

              {/* Always-clear 4-pair rule strip */}
              <div className="rounded-xl border border-[var(--rr-border)] bg-[var(--rr-surface)] p-4">
                <div className="flex items-baseline justify-between gap-2">
                  <span className="font-display text-sm font-bold text-[var(--rr-text)]">
                    The Only Rule You Need to Start (DNA → mRNA)
                  </span>
                  <span className="text-[11px] text-[var(--rr-text-muted)]">
                    Uracil (U) replaces Thymine (T)
                  </span>
                </div>
                <div className="mt-2.5 grid grid-cols-4 gap-2 text-center font-mono text-xs font-bold">
                  {[
                    ['T → A', 'Thymine → Adenine'],
                    ['A → U', 'Adenine → Uracil'],
                    ['G → C', 'Guanine → Cytosine'],
                    ['C → G', 'Cytosine → Guanine'],
                  ].map(([pair, names]) => (
                    <div
                      key={pair}
                      className="rounded-lg border border-[var(--rr-border)] bg-[var(--rr-surface-subtle)] px-2 py-2"
                    >
                      <div className="text-sm text-[var(--rr-accent)]">{pair}</div>
                      <div className="mt-0.5 text-[10px] font-sans font-normal text-[var(--rr-text-muted)] truncate">
                        {names}
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </section>
        )}

        {/* ================= TAB 2: PLAY & SETUP ================= */}
        {activeTab === 'setup' && (
          <section className="grid grid-cols-1 gap-6 lg:grid-cols-12">
            {/* Setup Controls */}
            <div className="rounded-2xl border border-[var(--rr-board-border)] bg-[var(--rr-board-bg)] p-5 sm:p-6 text-[var(--rr-board-text)] shadow-lg lg:col-span-7">
              <div className="flex flex-wrap items-baseline justify-between gap-2 border-b border-[var(--rr-board-border)] pb-3">
                <h2 className="font-display text-xl font-bold">Play &amp; Game Settings</h2>
                <span className="text-xs font-medium text-[var(--rr-board-muted)]">
                  Pick level, mode &amp; players — then press Deal Cards
                </span>
              </div>

              {/* 1. Student Level (JHS / SHS) & Per-Turn Timer */}
              <div className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div>
                  <label className="block text-xs font-semibold text-[#3C4A45]">
                    1. Student Level (Age Adaptation)
                  </label>
                  <div className="mt-1.5 grid grid-cols-2 gap-1 rounded-xl bg-[#EAE3D2] p-1">
                    {(
                      [
                        ['STANDARD', 'JHS · Standard'],
                        ['CHALLENGE', 'SHS · Challenge'],
                      ] as [DifficultyMode, string][]
                    ).map(([tier, label]) => (
                      <button
                        key={tier}
                        type="button"
                        onClick={() => selectStudentPreset(tier)}
                        className={`rounded-lg px-2 py-2 text-xs font-bold transition-colors whitespace-nowrap cursor-pointer ${
                          config.difficulty === tier
                            ? 'bg-[#133830] text-white shadow-sm'
                            : 'text-[#3C4A45] hover:text-[#14201C]'
                        }`}
                      >
                        {label}
                      </button>
                    ))}
                  </div>
                </div>

                <div>
                  <label className="flex items-center gap-1 text-xs font-semibold text-[#3C4A45]">
                    <Clock className="h-3.5 w-3.5" aria-hidden="true" />
                    Turn Timer (Optional)
                  </label>
                  <div className="mt-1.5 grid grid-cols-3 gap-1 rounded-xl bg-[#EAE3D2] p-1">
                    {([0, 30, 60] as TurnTimerOption[]).map((sec) => (
                      <button
                        key={sec}
                        type="button"
                        onClick={() => onChangeConfig({ ...config, turnTimerSeconds: sec })}
                        className={`rounded-lg px-2 py-2 text-xs font-bold transition-colors whitespace-nowrap cursor-pointer tabular-nums ${
                          config.turnTimerSeconds === sec
                            ? 'bg-[#133830] text-white shadow-sm'
                            : 'text-[#3C4A45] hover:text-[#14201C]'
                        }`}
                      >
                        {sec === 0 ? 'Off' : `${sec}s`}
                      </button>
                    ))}
                  </div>
                </div>
              </div>

              {/* 2. Play Mode */}
              <div className="mt-4">
                <label className="block text-xs font-semibold text-[#3C4A45]">2. How to Play</label>
                <div className="mt-1.5 grid grid-cols-3 gap-1.5 rounded-xl bg-[#EAE3D2] p-1">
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

              {/* 3. Mode-Specific Controls */}
              {config.mode === 'ONLINE' ? (
                <div className="mt-4 space-y-3.5">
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
                      Your Name
                    </label>
                    <input
                      id="online-player-name"
                      type="text"
                      value={config.playerNames[0] ?? ''}
                      maxLength={18}
                      onChange={(e) => updatePlayerName(0, e.target.value)}
                      placeholder="e.g. Ama"
                      className="mt-1 w-full rounded-lg border border-[#D4C8AE] bg-white px-3 py-2 text-sm font-medium text-[#17221E] placeholder:text-[#86928E] focus:border-[#133830] focus:outline-none focus:ring-2 focus:ring-[#133830]/20"
                    />
                  </div>

                  <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                    <div className="flex flex-col justify-between rounded-xl border border-[#DFD5BE] bg-white p-3.5">
                      <div>
                        <div className="font-display text-sm font-bold text-[#14201C]">
                          Host a New Room
                        </div>
                        <p className="mt-1 text-xs leading-snug text-[#55645F]">
                          Get a 5-letter Room Code to invite up to 3 friends.
                        </p>
                      </div>
                      <button
                        type="button"
                        disabled={onlineBusy}
                        onClick={() => onCreateOnlineRoom(primaryOnlineName)}
                        className="mt-3 w-full rounded-lg bg-[#133830] px-4 py-2.5 text-xs font-bold text-white hover:bg-[#1B4C41] disabled:opacity-50 transition-colors cursor-pointer"
                      >
                        {onlineBusy ? 'Connecting...' : 'Create Online Room'}
                      </button>
                    </div>

                    <div className="flex flex-col justify-between rounded-xl border border-[#DFD5BE] bg-white p-3.5">
                      <div>
                        <div className="font-display text-sm font-bold text-[#14201C]">
                          Join with Room Code
                        </div>
                        <input
                          type="text"
                          value={joinCode}
                          maxLength={5}
                          onChange={(e) =>
                            setJoinCode(e.target.value.toUpperCase().replace(/[^A-Z2-9]/g, ''))
                          }
                          placeholder="e.g. K7M4P"
                          aria-label="5-character room code"
                          className="mt-2 w-full rounded-lg border border-[#D4C8AE] bg-[#FAF8F2] px-3 py-2 text-center font-mono text-base font-bold tracking-[0.22em] text-[#14201C] placeholder:tracking-normal placeholder:font-sans placeholder:text-xs placeholder:font-normal focus:border-[#133830] focus:outline-none focus:ring-2 focus:ring-[#133830]/20"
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
                  <div className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-2">
                    <div>
                      <label className="block text-xs font-semibold text-[#3C4A45]">
                        3. Number of Players
                      </label>
                      <div className="mt-1.5 grid grid-cols-3 gap-1 rounded-xl bg-[#EAE3D2] p-1">
                        {([2, 3, 4] as const).map((count) => (
                          <button
                            key={count}
                            type="button"
                            onClick={() => setPlayerCount(count)}
                            className={`rounded-lg px-2 py-2 text-xs font-semibold transition-colors whitespace-nowrap cursor-pointer tabular-nums ${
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

                    <div>
                      <label className="block text-xs font-semibold text-[#3C4A45]">
                        {config.mode === 'VS_BOTS' ? 'Your Name' : 'Player 1 Name'}
                      </label>
                      <input
                        type="text"
                        value={config.playerNames[0] ?? ''}
                        maxLength={18}
                        onChange={(e) => updatePlayerName(0, e.target.value)}
                        placeholder="Player 1"
                        aria-label="Player 1 name"
                        className="mt-1.5 w-full rounded-lg border border-[#D4C8AE] bg-white px-3 py-2 text-sm font-medium text-[#17221E] placeholder:text-[#86928E] focus:border-[#133830] focus:outline-none focus:ring-2 focus:ring-[#133830]/20"
                      />
                    </div>
                  </div>

                  {humanSlots > 1 && (
                    <div className="mt-3 grid grid-cols-1 gap-2 sm:grid-cols-3">
                      {Array.from({ length: humanSlots - 1 }).map((_, offset) => {
                        const idx = offset + 1;
                        return (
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
                        );
                      })}
                    </div>
                  )}
                </>
              )}

              {/* 4. Helpful Classroom Toggles */}
              <div className="mt-4 grid grid-cols-1 gap-2.5 border-t border-[var(--rr-board-border)] pt-4 sm:grid-cols-3">
                <label className="flex cursor-pointer items-start gap-2 rounded-xl border border-[#E2DAC7] bg-white p-2.5 hover:border-[#C7BA9C]">
                  <input
                    type="checkbox"
                    checked={config.includeMutations}
                    onChange={(e) =>
                      onChangeConfig({ ...config, includeMutations: e.target.checked })
                    }
                    className="mt-0.5 h-4 w-4 accent-[#133830]"
                  />
                  <div>
                    <div className="text-xs font-bold text-[#17221E]">Action Cards</div>
                    <div className="text-[11px] leading-snug text-[#55645F]">
                      Mutations &amp; Proofread shield.
                    </div>
                  </div>
                </label>

                <label className="flex cursor-pointer items-start gap-2 rounded-xl border border-[#E2DAC7] bg-white p-2.5 hover:border-[#C7BA9C]">
                  <input
                    type="checkbox"
                    checked={config.guidedHints}
                    onChange={(e) => onChangeConfig({ ...config, guidedHints: e.target.checked })}
                    className="mt-0.5 h-4 w-4 accent-[#133830]"
                  />
                  <div>
                    <div className="text-xs font-bold text-[#17221E]">Base-Pair Hints</div>
                    <div className="text-[11px] leading-snug text-[#55645F]">
                      Glow matching cards (great for JHS).
                    </div>
                  </div>
                </label>

                <label className="flex cursor-pointer items-start gap-2 rounded-xl border border-[#E2DAC7] bg-white p-2.5 hover:border-[#C7BA9C]">
                  <input
                    type="checkbox"
                    checked={config.showWalkthrough}
                    onChange={(e) =>
                      onChangeConfig({ ...config, showWalkthrough: e.target.checked })
                    }
                    className="mt-0.5 h-4 w-4 accent-[#133830]"
                  />
                  <div>
                    <div className="text-xs font-bold text-[#17221E]">Turn-1 Guide</div>
                    <div className="text-[11px] leading-snug text-[#55645F]">
                      Step-by-step help on Turn 1.
                    </div>
                  </div>
                </label>
              </div>

              {/* Start Button right inside the card — zero scrolling! */}
              {config.mode !== 'ONLINE' && (
                <div className="mt-5 flex flex-wrap items-center justify-between gap-3 border-t border-[var(--rr-board-border)] pt-4">
                  <span className="text-xs text-[#4B5A55]">
                    {config.difficulty === 'CHALLENGE'
                      ? 'SHS Mode · 15 bases · 5 beads to win'
                      : 'JHS Mode · 12 bases · 4 beads to win'}
                  </span>
                  <button
                    type="button"
                    onClick={onStartGame}
                    className="inline-flex items-center gap-2 rounded-xl bg-[#133830] px-6 py-3 text-sm font-bold text-white shadow-md hover:bg-[#1B4C41] transition-colors whitespace-nowrap cursor-pointer"
                  >
                    <Play className="h-4 w-4 fill-current" aria-hidden="true" />
                    Deal Cards &amp; Start Game
                  </button>
                </div>
              )}
            </div>

            {/* Right Column: Live Decoder & Ghanaian Protein Missions Preview */}
            <div className="space-y-4 lg:col-span-5">
              <div className="rounded-2xl border border-[var(--rr-border)] bg-[var(--rr-surface)] p-5">
                <div className="flex items-baseline justify-between gap-2 border-b border-[var(--rr-border)] pb-2.5">
                  <h3 className="font-display text-base font-bold text-[var(--rr-text)]">
                    Decoder Menu Preview
                  </h3>
                  <span className="font-mono text-xs text-[var(--rr-accent)]">
                    {config.difficulty === 'CHALLENGE' ? 'SHS · 8 Codons' : 'JHS · 5 Codons'}
                  </span>
                </div>
                <div className="mt-2.5 divide-y divide-[var(--rr-border)]">
                  {previewCodons.map((entry) => (
                    <div key={entry.id} className="flex items-center justify-between py-1.5">
                      <div className="flex items-center gap-2.5">
                        <span className="font-mono text-xs font-bold tracking-wider text-[var(--rr-accent)] w-14">
                          {entry.bases.join('-')}
                        </span>
                        <span className="text-xs font-semibold text-[var(--rr-text)]">
                          {entry.name}
                        </span>
                      </div>
                      <span
                        style={{
                          background: `radial-gradient(circle at 30% 28%, ${entry.beadHighlight}, ${entry.beadBg} 65%, ${entry.beadBorder} 100%)`,
                          borderColor: entry.beadBorder,
                          color: entry.beadText,
                        }}
                        className="flex h-6 w-11 items-center justify-center rounded-full border font-mono text-[10px] font-bold shadow-xs"
                      >
                        {entry.id}
                      </span>
                    </div>
                  ))}
                </div>
              </div>

              <div className="rounded-2xl border border-[var(--rr-border)] bg-[var(--rr-surface)] p-5">
                <h3 className="font-display text-base font-bold text-[var(--rr-text)]">
                  Ghanaian Protein Strips in This Mode
                </h3>
                <ul className="mt-2.5 space-y-2 text-xs">
                  {activeStrips.map((strip) => (
                    <li
                      key={strip.id}
                      className="border-b border-[var(--rr-border)] pb-2 last:border-b-0 last:pb-0"
                    >
                      <div className="flex items-baseline justify-between gap-2">
                        <span className="font-semibold text-[var(--rr-text)]">
                          {strip.proteinTitle ?? strip.label}
                        </span>
                        <span className="font-mono text-[10px] text-[var(--rr-accent)]">
                          {strip.expectedProtein.join('-')}
                        </span>
                      </div>
                      {strip.ghanaContext && (
                        <p className="mt-0.5 text-[11px] leading-snug text-[var(--rr-text-muted)]">
                          {strip.ghanaContext}
                        </p>
                      )}
                    </li>
                  ))}
                </ul>
              </div>
            </div>
          </section>
        )}

        {/* ================= TAB 3: HOW TO PLAY (JHS & SHS FRIENDLY) ================= */}
        {activeTab === 'howto' && (
          <section className="space-y-6">
            <div className="rounded-2xl border border-[var(--rr-board-border)] bg-[var(--rr-board-bg)] p-6 text-[var(--rr-board-text)] shadow-lg">
              <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[var(--rr-board-border)] pb-3">
                <div>
                  <h2 className="font-display text-2xl font-bold">
                    Quick-Start Guide (Easy for JHS &amp; SHS)
                  </h2>
                  <p className="text-xs text-[#4C5C57]">
                    Goal: First player to finish their DNA strip, snap the Red STOP bead, and shout{' '}
                    <strong>&ldquo;PROTEIN!&rdquo;</strong> wins. Player 1 goes first; play moves
                    clockwise.
                  </p>
                </div>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={onOpenRules}
                    className="rounded-lg border border-[#D4C8AE] bg-white px-3 py-2 text-xs font-bold text-[#17221E] hover:bg-[#F3EDE0] cursor-pointer whitespace-nowrap"
                  >
                    Full Reference
                  </button>
                  <button
                    type="button"
                    onClick={() => setActiveTab('setup')}
                    className="inline-flex items-center gap-1.5 rounded-lg bg-[#133830] px-4 py-2 text-xs font-bold text-white hover:bg-[#1B4C41] cursor-pointer whitespace-nowrap"
                  >
                    <Play className="h-3.5 w-3.5 fill-current" aria-hidden="true" />
                    Go to Setup
                  </button>
                </div>
              </div>

              {/* 3 Simple Steps */}
              <div className="mt-5 grid grid-cols-1 gap-4 md:grid-cols-3">
                <div className="rounded-xl border border-[#DFD5BE] bg-white p-4">
                  <div className="font-mono text-xs font-bold text-[#15803D]">
                    Step 1 · Draw 1 Card
                  </div>
                  <p className="mt-1.5 text-xs leading-relaxed text-[#374842]">
                    Tap the Draw Deck to pick 1 mRNA card (now you hold 4). Stuck with unhelpful
                    cards? Tap <strong>Mulligan</strong> before drawing to swap all 3 cards for 3
                    fresh ones.
                  </p>
                </div>

                <div className="rounded-xl border border-[#DFD5BE] bg-white p-4">
                  <div className="font-mono text-xs font-bold text-[#15803D]">
                    Step 2 · Pair &amp; Claim Beads
                  </div>
                  <p className="mt-1.5 text-xs leading-relaxed text-[#374842]">
                    Match the next empty DNA letter left-to-right (
                    <strong>T→A, A→U, G→C, C→G</strong>). Play 1, 2, or 3+ matching cards in a row!
                    Every 3 cards completes a codon—tap it on the Decoder Menu to snap your bead.
                  </p>
                </div>

                <div className="rounded-xl border border-[#DFD5BE] bg-white p-4">
                  <div className="font-mono text-xs font-bold text-[#15803D]">
                    Step 3 · End at Max 3 Cards
                  </div>
                  <p className="mt-1.5 text-xs leading-relaxed text-[#374842]">
                    Played at least 1 card? Your turn ends! Still holding 4 cards? Discard 1 card
                    you don&apos;t need. Finish the Red <strong>STOP</strong> bead and tap{' '}
                    <strong>SHOUT PROTEIN!</strong> to win (reset takes 1 click).
                  </p>
                </div>
              </div>

              {/* Concrete Sample Turn (Rubric Requirement!) */}
              <div className="mt-5 rounded-xl border border-[#C6D8D1] bg-[#EEF6F3] p-4">
                <div className="font-display text-sm font-bold text-[#133830]">
                  Sample Turn · Watch How Easy Turn 1 Is!
                </div>
                <div className="mt-2.5 grid grid-cols-1 gap-3 md:grid-cols-3">
                  {SAMPLE_TURN_STEPS.map((s) => (
                    <div
                      key={s.step}
                      className="rounded-lg border border-[#D4E2DC] bg-white p-3 text-xs"
                    >
                      <div className="font-mono font-bold text-[#133830]">
                        {s.step} · {s.actor}
                      </div>
                      <p className="mt-1 leading-relaxed text-[#354640]">{s.detail}</p>
                    </div>
                  ))}
                </div>
              </div>

              {/* Action Cards Mini Explainer */}
              <div className="mt-5 grid grid-cols-1 gap-3 md:grid-cols-3">
                {(['POINT_MUTATION', 'FRAMESHIFT', 'REPAIR_ENZYME'] as const).map((key) => {
                  const card = MUTATION_INFO[key];
                  return (
                    <div
                      key={key}
                      className="rounded-xl border border-[#DFD5BE] bg-white p-3.5 text-xs"
                    >
                      <div className="font-display text-sm font-bold text-[#14201C]">
                        {card.title}
                      </div>
                      <p className="mt-1 text-[#374842]">{card.description}</p>
                      <p className="mt-1.5 text-[11px] text-[#5B6B65]">{card.biologyNote}</p>
                    </div>
                  );
                })}
              </div>
            </div>
          </section>
        )}

        {/* ================= TAB 4: OUTREACH, LEARNING CHECK & KIT ================= */}
        {activeTab === 'outreach' && (
          <section className="space-y-6">
            {/* Interactive Quick Learning Check */}
            <div className="rounded-2xl border border-[var(--rr-board-border)] bg-[var(--rr-board-bg)] p-6 text-[var(--rr-board-text)] shadow-lg">
              <div className="flex flex-wrap items-baseline justify-between gap-2 border-b border-[var(--rr-board-border)] pb-3">
                <div>
                  <h2 className="font-display text-xl font-bold">
                    Quick Learning Check (JHS &amp; SHS)
                  </h2>
                  <p className="text-xs text-[#4C5C57]">
                    Test what players learned after a 5–10 minute round, with instant explanations
                    and a facilitator answer key.
                  </p>
                </div>
                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    onClick={onOpenPrintableKit}
                    className="inline-flex items-center gap-1.5 rounded-lg bg-[#133830] px-3.5 py-2 text-xs font-bold text-white hover:bg-[#1B4C41] cursor-pointer whitespace-nowrap"
                  >
                    <Printer className="h-3.5 w-3.5" aria-hidden="true" />
                    Printable Kit &amp; PDFs
                  </button>
                  <button
                    type="button"
                    onClick={onOpenDownloadPackage}
                    className="inline-flex items-center gap-1.5 rounded-lg border border-[#133830] bg-white px-3.5 py-2 text-xs font-bold text-[#133830] hover:bg-[#F3EDE0] cursor-pointer whitespace-nowrap"
                  >
                    <Download className="h-3.5 w-3.5" aria-hidden="true" />
                    PC ZIP &amp; Word Guide
                  </button>
                </div>
              </div>

              <div className="mt-4">
                <LearningCheckPanel />
              </div>
            </div>

            {/* Measurable Outcomes + Facilitator Brief & Ghana Cost */}
            <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
              <div className="rounded-2xl border border-[var(--rr-border)] bg-[var(--rr-surface)] p-5 lg:col-span-6">
                <h3 className="font-display text-base font-bold text-[var(--rr-text)]">
                  Measurable Learning Outcomes &amp; Age Adaptations
                </h3>
                <ul className="mt-3 space-y-2.5 text-xs text-[var(--rr-text-muted)]">
                  {MEASURABLE_LEARNING_OUTCOMES.map((item, idx) => (
                    <li key={idx} className="leading-relaxed">
                      <span className="font-mono font-bold text-[var(--rr-accent)]">
                        0{idx + 1}. {item.level}:{' '}
                      </span>
                      {item.text}
                    </li>
                  ))}
                </ul>

                <div className="mt-4 space-y-2.5 border-t border-[var(--rr-border)] pt-3.5 text-xs">
                  {FACILITATOR_GUIDE_DATA.ageAdaptations.map((a) => (
                    <div key={a.tier}>
                      <div className="font-semibold text-[var(--rr-text)]">{a.tier}</div>
                      <p className="mt-0.5 leading-relaxed text-[var(--rr-text-muted)]">
                        {a.summary}
                      </p>
                    </div>
                  ))}
                </div>
              </div>

              <div className="rounded-2xl border border-[var(--rr-border)] bg-[var(--rr-surface)] p-5 lg:col-span-6">
                <h3 className="font-display text-base font-bold text-[var(--rr-text)]">
                  Facilitator Brief &amp; Physical Kit Cost (Ghana)
                </h3>
                <dl className="mt-3 grid grid-cols-2 gap-3 text-xs">
                  <div>
                    <dt className="text-[11px] text-[var(--rr-text-muted)]">Round Length</dt>
                    <dd className="font-semibold text-[var(--rr-text)]">
                      {FACILITATOR_GUIDE_DATA.roundTime}
                    </dd>
                  </div>
                  <div>
                    <dt className="text-[11px] text-[var(--rr-text-muted)]">Reset Time</dt>
                    <dd className="font-semibold text-[var(--rr-text)]">
                      {FACILITATOR_GUIDE_DATA.resetTime}
                    </dd>
                  </div>
                  <div className="col-span-2">
                    <dt className="text-[11px] text-[var(--rr-text-muted)]">
                      Equipment &amp; Internet
                    </dt>
                    <dd className="text-[var(--rr-text)]">
                      {FACILITATOR_GUIDE_DATA.equipmentNeeds}
                    </dd>
                  </div>
                </dl>

                <div className="mt-3.5 border-t border-[var(--rr-border)] pt-3">
                  <div className="text-xs font-semibold text-[var(--rr-text)]">
                    Estimated Physical Kit Budget (Ghana Cedis)
                  </div>
                  <div className="mt-2 divide-y divide-[var(--rr-border)] text-xs">
                    {FACILITATOR_GUIDE_DATA.estimatedCostGhs.map((row) => (
                      <div
                        key={row.item}
                        className="flex items-baseline justify-between gap-3 py-1.5"
                      >
                        <span className="text-[var(--rr-text-muted)]">{row.item}</span>
                        <span className="font-mono font-bold text-[var(--rr-accent)] whitespace-nowrap tabular-nums">
                          {row.cost}
                        </span>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            </div>
          </section>
        )}
      </main>

      {/* Bottom Game Tab Bar (always within easy thumb/click reach — zero scrolling!) */}
      <nav
        aria-label="Game menu sections"
        className="fixed inset-x-0 bottom-0 z-30 border-t border-[var(--rr-border)] bg-[var(--rr-header-bg)] backdrop-blur-md"
      >
        <div className="mx-auto grid max-w-3xl grid-cols-4 gap-1 px-3 py-2">
          {(
            [
              { id: 'home', label: 'Home', icon: Home },
              { id: 'setup', label: 'Play & Setup', icon: SlidersHorizontal },
              { id: 'howto', label: 'How to Play', icon: BookOpen },
              { id: 'outreach', label: 'Outreach & Kit', icon: GraduationCap },
            ] as const
          ).map((item) => {
            const Icon = item.icon;
            const active = activeTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setActiveTab(item.id)}
                aria-current={active ? 'page' : undefined}
                className={`flex flex-col items-center justify-center gap-0.5 rounded-xl py-1.5 px-2 text-xs font-bold transition-colors whitespace-nowrap cursor-pointer ${
                  active
                    ? 'bg-[var(--rr-accent)] text-[var(--rr-accent-text)] shadow-sm'
                    : 'text-[var(--rr-text-muted)] hover:bg-[var(--rr-surface)] hover:text-[var(--rr-text)]'
                }`}
              >
                <Icon className="h-4 w-4" aria-hidden="true" />
                <span className="text-[11px] sm:text-xs">{item.label}</span>
              </button>
            );
          })}
        </div>
      </nav>
    </div>
  );
}
