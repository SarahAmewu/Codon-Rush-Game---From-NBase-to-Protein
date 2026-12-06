import { useState } from 'react';
import {
  Bot,
  Check,
  Clock,
  Copy,
  Link2,
  LogOut,
  Music,
  Play,
  Trash2,
  UserPlus,
} from 'lucide-react';
import type { OnlineRoomSettings, OnlineRoomSnapshot } from '../game/multiplayerTypes';
import type { ConnectionStatus } from '../game/onlineClient';
import type { DifficultyMode, ThemeId, TurnTimerOption } from '../game/types';
import { ThemeSwitcher } from './ThemeSwitcher';

interface OnlineLobbyProps {
  room: OnlineRoomSnapshot;
  connectionStatus: ConnectionStatus;
  errorMessage: string | null;
  theme: ThemeId;
  onChangeTheme: (theme: ThemeId) => void;
  musicMuted?: boolean;
  onToggleMusic?: () => void;
  onUpdateSettings: (settings: OnlineRoomSettings) => void;
  onAddBot: () => void;
  onRemoveBot: (botId: string) => void;
  onStartMatch: () => void;
  onLeaveRoom: () => void;
}

export function OnlineLobby({
  room,
  connectionStatus,
  errorMessage,
  theme,
  onChangeTheme,
  musicMuted = false,
  onToggleMusic,
  onUpdateSettings,
  onAddBot,
  onRemoveBot,
  onStartMatch,
  onLeaveRoom,
}: OnlineLobbyProps) {
  const [copiedMode, setCopiedMode] = useState<'code' | 'link' | null>(null);

  const isHost = room.selfPlayerId === room.hostPlayerId;
  const canStart = isHost && room.players.length >= 2;
  const inviteUrl =
    typeof window !== 'undefined'
      ? `${window.location.origin}${window.location.pathname}?room=${room.roomCode}`
      : `?room=${room.roomCode}`;

  const copyText = async (text: string, mode: 'code' | 'link') => {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedMode(mode);
      window.setTimeout(() => setCopiedMode(null), 2000);
    } catch {
      // Ignore if clipboard is blocked
    }
  };

  return (
    <div className="min-h-screen text-[var(--rr-text)]">
      {/* Top Bar */}
      <header className="border-b border-[var(--rr-border)] bg-[var(--rr-header-bg)] backdrop-blur-xs">
        <div className="mx-auto flex max-w-5xl items-center justify-between gap-4 px-6 py-4">
          <span className="font-display text-xl font-extrabold tracking-tight text-[var(--rr-text)] whitespace-nowrap shrink-0">
            Ribosome Race
          </span>

          <div className="hidden sm:flex items-center gap-3 text-xs font-medium text-[var(--rr-text-muted)]">
            <span className="font-mono whitespace-nowrap">Online Room · {room.roomCode}</span>
            <span aria-hidden="true">·</span>
            <span className="whitespace-nowrap">
              {connectionStatus === 'connected'
                ? 'Live Sync Ready'
                : connectionStatus === 'reconnecting'
                  ? 'Reconnecting...'
                  : 'Connecting...'}
            </span>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <ThemeSwitcher theme={theme} onChange={onChangeTheme} compact />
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
                <span>Music: {musicMuted ? 'Off' : 'On'}</span>
              </button>
            )}
            <button
              type="button"
              onClick={onLeaveRoom}
              className="inline-flex items-center gap-1.5 rounded-lg border border-[var(--rr-border)] bg-[var(--rr-surface)] px-3 py-1.5 text-xs font-semibold text-[var(--rr-text)] hover:brightness-110 transition whitespace-nowrap shrink-0 cursor-pointer"
            >
              <LogOut className="h-3.5 w-3.5" aria-hidden="true" />
              Leave
            </button>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-5xl px-6 py-10">
        {errorMessage && (
          <div
            role="alert"
            className="mb-6 rounded-xl border border-amber-400/50 bg-[#3B2610] px-4 py-3 text-sm text-[#FEF3C7]"
          >
            {errorMessage}
          </div>
        )}

        <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
          {/* Left: Shareable Room Code & Invite Card */}
          <section className="rounded-2xl border border-[var(--rr-board-border)] bg-[var(--rr-board-bg)] p-6 text-[var(--rr-board-text)] shadow-xl lg:col-span-5">
            <p className="text-xs font-semibold text-[var(--rr-board-muted)]">
              Invite Friends From Any Phone or Laptop
            </p>
            <h1 className="mt-1 font-display text-2xl font-extrabold tracking-tight">
              Waiting Room Lobby
            </h1>
            <p className="mt-1.5 text-xs leading-relaxed text-[var(--rr-board-muted)]">
              Share this 5-character room code or direct link with 1 to 3 friends. Each player gets
              their own private hand and DNA template strip.
            </p>

            {/* Big Room Code Display */}
            <div className="mt-5 rounded-xl border border-[#D8CBB0] bg-[#EFE9DA] px-4 py-5 text-center">
              <div className="text-[11px] font-semibold text-[#586762]">Room Code</div>
              <div className="mt-1 font-mono text-4xl font-extrabold tracking-[0.22em] text-[#11332B] select-all">
                {room.roomCode}
              </div>
            </div>

            <div className="mt-4 grid grid-cols-2 gap-2.5">
              <button
                type="button"
                onClick={() => void copyText(room.roomCode, 'code')}
                className="inline-flex items-center justify-center gap-1.5 rounded-xl border border-[#D2C5AA] bg-white px-3.5 py-2.5 text-xs font-bold text-[#18221F] hover:bg-[#F3EEE1] transition-colors whitespace-nowrap cursor-pointer"
              >
                {copiedMode === 'code' ? (
                  <Check className="h-4 w-4 text-[#15803D]" aria-hidden="true" />
                ) : (
                  <Copy className="h-4 w-4" aria-hidden="true" />
                )}
                {copiedMode === 'code' ? 'Code Copied' : 'Copy Code'}
              </button>

              <button
                type="button"
                onClick={() => void copyText(inviteUrl, 'link')}
                className="inline-flex items-center justify-center gap-1.5 rounded-xl bg-[#133830] px-3.5 py-2.5 text-xs font-bold text-white hover:bg-[#1B4C41] transition-colors whitespace-nowrap cursor-pointer"
              >
                {copiedMode === 'link' ? (
                  <Check className="h-4 w-4 text-[#86EFAC]" aria-hidden="true" />
                ) : (
                  <Link2 className="h-4 w-4" aria-hidden="true" />
                )}
                {copiedMode === 'link' ? 'Link Copied' : 'Copy Invite Link'}
              </button>
            </div>

            {/* Room Settings */}
            <div className="mt-6 border-t border-[var(--rr-board-border)] pt-4 space-y-3.5">
              <div className="flex items-baseline justify-between">
                <h2 className="font-display text-sm font-bold">Room Rules</h2>
                <span className="text-[11px] text-[var(--rr-board-muted)]">
                  {isHost ? 'Host controls' : 'Controlled by host'}
                </span>
              </div>

              {/* Difficulty Tier */}
              <div>
                <span className="block text-[11px] font-semibold text-[var(--rr-board-muted)] mb-1.5">
                  Difficulty Tier
                </span>
                <div className="grid grid-cols-2 gap-1.5 rounded-lg bg-[#EAE3D2] p-1">
                  {(
                    [
                      ['STANDARD', 'Standard · 12 Bases'],
                      ['CHALLENGE', 'Challenge · 15 Bases'],
                    ] as [DifficultyMode, string][]
                  ).map(([val, label]) => (
                    <button
                      key={val}
                      type="button"
                      disabled={!isHost}
                      onClick={() => onUpdateSettings({ ...room.settings, difficulty: val })}
                      className={`rounded-md px-2.5 py-1.5 text-[11px] font-bold transition whitespace-nowrap ${
                        room.settings.difficulty === val
                          ? 'bg-[#133830] text-white shadow-xs'
                          : 'text-[#3C4A45]'
                      } ${isHost ? 'cursor-pointer' : 'opacity-80 cursor-default'}`}
                    >
                      {label}
                    </button>
                  ))}
                </div>
              </div>

              {/* Per-Turn Timer */}
              <div>
                <span className="flex items-center gap-1 text-[11px] font-semibold text-[var(--rr-board-muted)] mb-1.5">
                  <Clock className="h-3 w-3" aria-hidden="true" />
                  Per-Turn Timer (Anti-Stall)
                </span>
                <div className="grid grid-cols-3 gap-1.5 rounded-lg bg-[#EAE3D2] p-1">
                  {([0, 30, 60] as TurnTimerOption[]).map((sec) => (
                    <button
                      key={sec}
                      type="button"
                      disabled={!isHost}
                      onClick={() => onUpdateSettings({ ...room.settings, turnTimerSeconds: sec })}
                      className={`rounded-md px-2 py-1.5 text-[11px] font-bold transition whitespace-nowrap tabular-nums ${
                        room.settings.turnTimerSeconds === sec
                          ? 'bg-[#133830] text-white shadow-xs'
                          : 'text-[#3C4A45]'
                      } ${isHost ? 'cursor-pointer' : 'opacity-80 cursor-default'}`}
                    >
                      {sec === 0 ? 'Off' : `${sec}s`}
                    </button>
                  ))}
                </div>
              </div>

              <div className="space-y-2">
                <label
                  className={`flex items-start gap-3 rounded-xl border border-[#E2DAC7] bg-white p-3 ${
                    isHost ? 'cursor-pointer hover:border-[#C5B798]' : 'opacity-80'
                  }`}
                >
                  <input
                    type="checkbox"
                    disabled={!isHost}
                    checked={room.settings.includeMutations}
                    onChange={(e) =>
                      onUpdateSettings({
                        ...room.settings,
                        includeMutations: e.target.checked,
                      })
                    }
                    className="mt-0.5 h-4 w-4 accent-[#133830]"
                  />
                  <div>
                    <div className="text-xs font-bold text-[#17221E]">
                      Mutations &amp; Proofread Enzyme
                    </div>
                    <div className="text-[11px] text-[#566560]">
                      Point Mutation, Frameshift &amp; Proofread shield cards included in deck.
                    </div>
                  </div>
                </label>

                <label
                  className={`flex items-start gap-3 rounded-xl border border-[#E2DAC7] bg-white p-3 ${
                    isHost ? 'cursor-pointer hover:border-[#C5B798]' : 'opacity-80'
                  }`}
                >
                  <input
                    type="checkbox"
                    disabled={!isHost}
                    checked={room.settings.guidedHints}
                    onChange={(e) =>
                      onUpdateSettings({
                        ...room.settings,
                        guidedHints: e.target.checked,
                      })
                    }
                    className="mt-0.5 h-4 w-4 accent-[#133830]"
                  />
                  <div>
                    <div className="text-xs font-bold text-[#17221E]">Guided Base-Pair Hints</div>
                    <div className="text-[11px] text-[#566560]">
                      Highlight valid playable mRNA cards on each player&apos;s turn.
                    </div>
                  </div>
                </label>
              </div>
            </div>
          </section>

          {/* Right: Seated Players & Start Controls */}
          <section className="flex flex-col justify-between rounded-2xl border border-[var(--rr-border)] bg-[var(--rr-surface)] p-6 shadow-xl lg:col-span-7">
            <div>
              <div className="flex flex-wrap items-baseline justify-between gap-2 border-b border-[var(--rr-border)] pb-3">
                <div>
                  <h2 className="font-display text-xl font-bold text-[var(--rr-text)]">
                    Players at Table ({room.players.length}/4)
                  </h2>
                  <p className="text-xs text-[var(--rr-text-muted)]">
                    2 to 4 players needed to deal DNA strips and start the race.
                  </p>
                </div>

                {isHost && room.players.length < 4 && (
                  <button
                    type="button"
                    onClick={onAddBot}
                    className="inline-flex items-center gap-1.5 rounded-lg border border-[var(--rr-border)] bg-[var(--rr-surface-subtle)] px-3 py-1.5 text-xs font-semibold text-[var(--rr-text)] hover:brightness-110 transition whitespace-nowrap cursor-pointer"
                  >
                    <Bot className="h-3.5 w-3.5" aria-hidden="true" />
                    Add Lab Bot
                  </button>
                )}
              </div>

              {/* 4 Table Seats */}
              <div className="mt-4 space-y-2.5">
                {[0, 1, 2, 3].map((seatIdx) => {
                  const player = room.players[seatIdx];
                  if (!player) {
                    return (
                      <div
                        key={seatIdx}
                        className="flex items-center justify-between rounded-xl border border-dashed border-[var(--rr-border)] bg-[var(--rr-surface-subtle)] px-4 py-3.5 text-xs text-[var(--rr-text-muted)]"
                      >
                        <div className="flex items-center gap-2.5">
                          <UserPlus className="h-4 w-4 opacity-70" aria-hidden="true" />
                          <span>Open Seat {seatIdx + 1} — Waiting for a friend to join...</span>
                        </div>
                        <span className="font-mono text-[11px] opacity-75">
                          Strip {seatIdx + 1}
                        </span>
                      </div>
                    );
                  }

                  const isYou = player.id === room.selfPlayerId;
                  return (
                    <div
                      key={player.id}
                      className={`flex items-center justify-between gap-3 rounded-xl border px-4 py-3.5 ${
                        isYou
                          ? 'border-[var(--rr-accent)] bg-[var(--rr-surface-subtle)] ring-1 ring-[var(--rr-accent)]/30'
                          : 'border-[var(--rr-border)] bg-[var(--rr-surface-subtle)]'
                      }`}
                    >
                      <div className="min-w-0">
                        <div className="flex items-baseline gap-2">
                          <span className="font-display text-base font-bold text-[var(--rr-text)] truncate">
                            {player.name}
                          </span>
                          <span className="font-mono text-[11px] font-semibold text-[var(--rr-accent)] whitespace-nowrap">
                            {[
                              isYou ? 'You' : null,
                              player.isHost ? 'Host' : null,
                              player.isBot ? 'Lab Bot' : null,
                            ]
                              .filter(Boolean)
                              .join(' · ')}
                          </span>
                        </div>
                        <div className="mt-0.5 text-xs text-[var(--rr-text-muted)]">
                          {player.isBot
                            ? 'Automated ribosome opponent'
                            : player.connected
                              ? 'Connected and ready'
                              : 'Reconnecting...'}
                        </div>
                      </div>

                      {isHost && player.isBot && (
                        <button
                          type="button"
                          onClick={() => onRemoveBot(player.id)}
                          aria-label={`Remove ${player.name}`}
                          className="inline-flex items-center gap-1 rounded-lg border border-[var(--rr-border)] px-2.5 py-1.5 text-xs font-medium text-[var(--rr-text-muted)] hover:text-[var(--rr-text)] cursor-pointer"
                        >
                          <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                          Remove
                        </button>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>

            {/* Bottom Start CTA */}
            <div className="mt-6 border-t border-[var(--rr-border)] pt-5">
              {isHost ? (
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <p className="text-xs text-[var(--rr-text-muted)]">
                    {room.players.length < 2
                      ? 'Share the room code with a friend or click Add Lab Bot to start.'
                      : 'Everyone ready? Click Start Online Race to deal strips and cards.'}
                  </p>
                  <button
                    type="button"
                    disabled={!canStart}
                    onClick={onStartMatch}
                    className="inline-flex items-center gap-2 rounded-xl bg-[var(--rr-accent)] px-6 py-3 text-sm font-extrabold text-[var(--rr-accent-text)] shadow-md hover:bg-[var(--rr-accent-hover)] disabled:opacity-45 disabled:cursor-not-allowed transition-colors whitespace-nowrap cursor-pointer"
                  >
                    <Play className="h-4 w-4 fill-current" aria-hidden="true" />
                    Start Online Race
                  </button>
                </div>
              ) : (
                <p className="text-sm font-medium text-[var(--rr-text-muted)]">
                  Waiting for the host to deal DNA template strips and start the match...
                </p>
              )}
            </div>
          </section>
        </div>
      </main>
    </div>
  );
}
