import React, { memo } from 'react';
import {
  Coins,
  Maximize2,
  Play,
  RotateCcw,
  Settings,
  Shield,
  Volume2,
  VolumeX,
} from 'lucide-react';
import { getPlayerRankTitle } from '../game/meta';
import { formatKeyCode } from '../game/settings';
import {
  GameMode,
  GamePhase,
  GameSettings,
  HudSnapshot,
  MetaProgressState,
} from '../game/types';

interface TitleAndOverlaysProps {
  phase: GamePhase;
  hud: HudSnapshot;
  settings: GameSettings;
  meta: MetaProgressState;
  gameMode: GameMode;
  isMuted: boolean;
  onStart: () => void;
  onResume: () => void;
  onSelectMode: (mode: GameMode) => void;
  onOpenArmory: () => void;
  onOpenSettings: () => void;
  onToggleFullscreen: () => void;
  onToggleMute: () => void;
}

const MODE_OPTIONS: { id: GameMode; label: string; hint: string }[] = [
  { id: 'classic', label: 'Classic', hint: 'Endless waves & R5 bosses' },
  { id: 'boss_rush', label: 'Boss Rush', hint: 'Every round is a Boss' },
  { id: 'chaos_ricochet', label: 'Chaos Prism', hint: 'Bonus wall ricochets' },
];

const TitleAndOverlaysBase: React.FC<TitleAndOverlaysProps> = ({
  phase,
  hud,
  settings,
  meta,
  gameMode,
  isMuted,
  onStart,
  onResume,
  onSelectMode,
  onOpenArmory,
  onOpenSettings,
  onToggleFullscreen,
  onToggleMute,
}) => {
  if (phase === 'playing' || phase === 'draft') return null;

  const kb = settings.keyBindings;
  const moveKeys = `${formatKeyCode(kb.moveForward)}${formatKeyCode(kb.moveLeft)}${formatKeyCode(kb.moveBackward)}${formatKeyCode(kb.moveRight)}`;
  const rankTitle = getPlayerRankTitle(meta);

  if (phase === 'title') {
    return (
      <div className="fixed inset-0 z-30 flex flex-col justify-between p-6 sm:p-10 pointer-events-none">
        {/* Clean Minimal Top Strip */}
        <div className="flex flex-wrap items-center justify-between gap-3 pointer-events-auto">
          <div className="flex items-center gap-3">
            <div className="font-display text-base font-bold tracking-wide text-white">
              Oneiria
            </div>
            <div className="hud-surface rounded-lg px-2.5 py-1 flex items-center gap-2 text-xs font-mono">
              <span className="text-teal-300 font-semibold">{rankTitle}</span>
              <span className="text-slate-500">·</span>
              <span className="flex items-center gap-1 text-amber-300 font-bold tabular-nums">
                <Coins className="w-3.5 h-3.5" />
                {meta.coins.toLocaleString()}
              </span>
            </div>
          </div>

          <div className="hud-surface rounded-xl flex items-center divide-x divide-white/10 overflow-hidden">
            <button
              type="button"
              onClick={onOpenArmory}
              title="Armory & Mutant Codex"
              className="hover:bg-white/10 px-3 py-2.5 text-amber-200 text-xs font-display font-bold flex items-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap shrink-0"
            >
              <Shield className="w-4 h-4 text-amber-300" />
              <span>Armory</span>
            </button>
            <button
              type="button"
              onClick={onOpenSettings}
              title="Settings"
              className="hover:bg-white/10 p-2.5 text-slate-200 transition-colors cursor-pointer"
            >
              <Settings className="w-4 h-4 text-teal-300" />
            </button>
            <button
              type="button"
              onClick={onToggleMute}
              title={isMuted ? 'Sound Off' : 'Sound On'}
              className="hover:bg-white/10 p-2.5 text-slate-200 transition-colors cursor-pointer"
            >
              {isMuted ? (
                <VolumeX className="w-4 h-4 text-slate-400" />
              ) : (
                <Volume2 className="w-4 h-4 text-teal-300" />
              )}
            </button>
            <button
              type="button"
              onClick={onToggleFullscreen}
              title="Fullscreen"
              className="hover:bg-white/10 p-2.5 text-slate-200 transition-colors cursor-pointer"
            >
              <Maximize2 className="w-4 h-4 text-slate-200" />
            </button>
          </div>
        </div>

        {/* Clean Left Editorial Hero */}
        <div className="max-w-lg my-auto pointer-events-auto">
          <div className="hud-surface-strong rounded-2xl p-6 sm:p-8">
            <div className="text-xs text-teal-300 font-medium">
              1st-Person Roguelike Wave Shooter
            </div>

            <h1
              className="font-display text-3xl sm:text-5xl font-extrabold text-white tracking-tight mt-2 leading-tight"
              style={{ textWrap: 'balance' }}
            >
              Iron Boar of the Fracture
            </h1>

            <p className="text-sm text-slate-300 mt-3 leading-relaxed">
              Lock and load twin laser cannons against 100 mutant human strains
              and 5 Biome Bosses. Draft synergistic mutations between waves and
              detonate arena traps.
            </p>

            {/* Game Mode Selector */}
            <div className="mt-5">
              <div className="text-[11px] font-mono text-slate-400 mb-1.5">
                Combat Mode
              </div>
              <div className="grid grid-cols-3 gap-1.5 p-1 rounded-xl bg-slate-950/75 border border-white/10">
                {MODE_OPTIONS.map((m) => {
                  const selected = gameMode === m.id;
                  return (
                    <button
                      key={m.id}
                      type="button"
                      onClick={() => onSelectMode(m.id)}
                      title={m.hint}
                      className={`py-2 px-2 rounded-lg text-center transition-colors cursor-pointer ${
                        selected
                          ? 'bg-teal-400 text-slate-950 font-bold'
                          : 'text-slate-300 hover:text-white hover:bg-white/5'
                      }`}
                    >
                      <div className="font-display text-xs font-bold whitespace-nowrap">
                        {m.label}
                      </div>
                    </button>
                  );
                })}
              </div>
              <div className="text-[11px] text-slate-400 mt-1.5">
                {MODE_OPTIONS.find((m) => m.id === gameMode)?.hint}
              </div>
            </div>

            <div className="mt-5 flex flex-wrap items-center gap-3">
              <button
                type="button"
                onClick={onStart}
                className="px-6 py-3 rounded-xl bg-teal-400 hover:bg-teal-300 text-slate-950 font-display text-sm font-bold tracking-wide flex items-center gap-2 transition-colors cursor-pointer whitespace-nowrap shrink-0"
              >
                <Play className="w-4 h-4 fill-slate-950" />
                <span>Play Now</span>
              </button>

              <button
                type="button"
                onClick={onOpenArmory}
                className="px-4 py-3 rounded-xl bg-amber-400/15 hover:bg-amber-400/25 text-amber-200 border border-amber-400/45 font-display text-sm font-bold flex items-center gap-2 transition-colors cursor-pointer whitespace-nowrap shrink-0"
              >
                <Shield className="w-4 h-4 text-amber-300" />
                <span>Armory &amp; Codex</span>
              </button>

              <button
                type="button"
                onClick={onOpenSettings}
                className="px-4 py-3 rounded-xl bg-white/5 hover:bg-white/10 text-white border border-white/12 font-sans text-sm font-medium flex items-center gap-2 transition-colors cursor-pointer whitespace-nowrap shrink-0"
              >
                <Settings className="w-4 h-4 text-teal-300" />
                <span>Settings</span>
              </button>
            </div>
          </div>
        </div>

        {/* Quiet Single-Line Controls Summary reflecting live keybindings */}
        <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-slate-300/80 pointer-events-none">
          <span>{moveKeys} · Move &amp; Strafe</span>
          <span aria-hidden="true">·</span>
          <span>LMB / Drag · Shoot</span>
          <span aria-hidden="true">·</span>
          <span>RMB / R · Arc Pulse</span>
          <span aria-hidden="true">·</span>
          <span>V · Tactical Snort</span>
          <span aria-hidden="true">·</span>
          <span>C / Ctrl · Slide &amp; Slam</span>
          <span aria-hidden="true">·</span>
          <span>1–4 / {formatKeyCode(kb.swapWeapon)} · 4 Weapons</span>
          <span aria-hidden="true">·</span>
          <span>{formatKeyCode(kb.phase)} · Phase</span>
        </div>
      </div>
    );
  }

  if (phase === 'paused') {
    return (
      <div className="fixed inset-0 z-30 flex items-center justify-center p-4 bg-slate-950/60">
        <div className="hud-surface-strong rounded-2xl p-6 sm:p-8 max-w-sm w-full text-center">
          <div className="text-xs font-medium text-amber-300">Paused</div>
          <h2 className="font-display text-2xl font-bold text-white mt-1">
            {hud.isBossLevel
              ? hud.boss?.name ?? `Round ${String(hud.round).padStart(2, '0')}`
              : `Round ${String(hud.round).padStart(2, '0')}`}
          </h2>
          <p className="text-xs text-slate-400 mt-1">
            {hud.enemiesAlive} of {hud.enemiesTotal} mutants remaining
          </p>

          <div className="mt-6 flex flex-col gap-2.5">
            <button
              type="button"
              onClick={onResume}
              className="w-full py-3 rounded-xl bg-teal-400 hover:bg-teal-300 text-slate-950 font-display text-sm font-bold flex items-center justify-center gap-2 transition-colors cursor-pointer whitespace-nowrap"
            >
              <Play className="w-4 h-4 fill-slate-950" />
              <span>Resume</span>
            </button>
            <button
              type="button"
              onClick={onOpenSettings}
              className="w-full py-2.5 rounded-xl bg-white/5 hover:bg-white/10 text-white border border-white/12 text-sm font-medium flex items-center justify-center gap-2 transition-colors cursor-pointer whitespace-nowrap"
            >
              <Settings className="w-4 h-4 text-teal-300" />
              <span>Settings</span>
            </button>
            <button
              type="button"
              onClick={onStart}
              className="w-full py-2.5 rounded-xl text-slate-300 hover:text-white hover:bg-white/5 text-sm font-medium flex items-center justify-center gap-2 transition-colors cursor-pointer whitespace-nowrap"
            >
              <RotateCcw className="w-4 h-4" />
              <span>Restart</span>
            </button>
          </div>
        </div>
      </div>
    );
  }

  // Game Over Overlay
  return (
    <div className="fixed inset-0 z-30 flex items-center justify-center p-4 bg-slate-950/75">
      <div className="hud-surface-strong rounded-2xl p-6 sm:p-8 max-w-md w-full">
        <div className="flex items-center justify-between gap-2">
          <div className="text-xs font-medium text-rose-400">Run Ended</div>
          <div className="text-xs font-mono text-amber-300 flex items-center gap-1">
            <Coins className="w-3.5 h-3.5" />
            <span>+{hud.coinsEarned} Coins Earned</span>
          </div>
        </div>
        <h2 className="font-display text-2xl font-bold text-white mt-1">
          {hud.crashReason || 'Armor Breached'}
        </h2>
        <p className="text-xs text-slate-400 mt-1">
          Round {String(hud.round).padStart(2, '0')} · {hud.biomeName}
        </p>

        <div className="mt-5 pt-4 border-t border-white/10 grid grid-cols-2 sm:grid-cols-3 gap-y-4 gap-x-4 text-left">
          <div>
            <div className="text-[11px] text-slate-400">Score</div>
            <div className="font-display text-xl font-bold text-white tabular-nums">
              {hud.score.toLocaleString()}
            </div>
          </div>
          <div>
            <div className="text-[11px] text-slate-400">Mutants</div>
            <div className="font-display text-xl font-bold text-lime-300 tabular-nums">
              {hud.mutantsEliminated}
            </div>
          </div>
          <div>
            <div className="text-[11px] text-slate-400">Bosses</div>
            <div className="font-display text-xl font-bold text-rose-300 tabular-nums">
              {hud.bossesDefeated}
            </div>
          </div>
          <div>
            <div className="text-[11px] text-slate-400">Bank Kills</div>
            <div className="font-display text-base font-bold text-cyan-300 tabular-nums">
              {hud.bankKills}
            </div>
          </div>
          <div>
            <div className="text-[11px] text-slate-400">Hazard Kills</div>
            <div className="font-display text-base font-bold text-amber-300 tabular-nums">
              {hud.hazardKills}
            </div>
          </div>
          <div>
            <div className="text-[11px] text-slate-400">Peak Combo</div>
            <div className="font-display text-base font-bold text-teal-300 tabular-nums">
              x{hud.peakCombo}
            </div>
          </div>
        </div>

        {hud.defeatTip && (
          <div className="mt-4 p-3 rounded-xl bg-slate-900/80 border border-white/10 text-xs text-slate-300 leading-relaxed">
            {hud.defeatTip}
          </div>
        )}

        <div className="mt-5 flex flex-wrap gap-2.5">
          <button
            type="button"
            onClick={onStart}
            className="flex-1 py-3 px-4 rounded-xl bg-teal-400 hover:bg-teal-300 text-slate-950 font-display text-sm font-bold flex items-center justify-center gap-2 transition-colors cursor-pointer whitespace-nowrap shrink-0"
          >
            <RotateCcw className="w-4 h-4" />
            <span>Play Again</span>
          </button>
          <button
            type="button"
            onClick={onOpenArmory}
            className="px-4 py-3 rounded-xl bg-amber-400/15 hover:bg-amber-400/25 text-amber-200 border border-amber-400/45 font-display text-sm font-bold flex items-center justify-center gap-2 transition-colors cursor-pointer whitespace-nowrap shrink-0"
          >
            <Shield className="w-4 h-4 text-amber-300" />
            <span>Armory</span>
          </button>
          <button
            type="button"
            onClick={onOpenSettings}
            className="px-4 py-3 rounded-xl bg-white/5 hover:bg-white/10 text-white border border-white/12 text-sm font-medium flex items-center justify-center gap-2 transition-colors cursor-pointer whitespace-nowrap shrink-0"
          >
            <Settings className="w-4 h-4 text-teal-300" />
            <span>Settings</span>
          </button>
        </div>
      </div>
    </div>
  );
};

export const TitleAndOverlays = memo(TitleAndOverlaysBase);
