import React, { memo, useEffect } from 'react';
import {
  Coins,
  Flame,
  RefreshCw,
  ShieldCheck,
  SkipForward,
  Sparkles,
  Zap,
} from 'lucide-react';
import { HudSnapshot, SynergyTag, UpgradeRarity } from '../game/types';

interface UpgradeDraftOverlayProps {
  hud: HudSnapshot;
  onPick: (id: string) => void;
  onReroll: () => void;
  onSkip: () => void;
}

const RARITY_STYLES: Record<
  UpgradeRarity,
  { border: string; badge: string; accent: string; label: string }
> = {
  common: {
    border: 'border-slate-500/45 hover:border-teal-300/80',
    badge: 'bg-slate-800 text-slate-200 border-slate-600/50',
    accent: 'text-teal-300',
    label: 'COMMON',
  },
  rare: {
    border: 'border-cyan-400/55 hover:border-cyan-300',
    badge: 'bg-cyan-950/90 text-cyan-200 border-cyan-400/50',
    accent: 'text-cyan-300',
    label: 'RARE',
  },
  epic: {
    border: 'border-fuchsia-400/60 hover:border-fuchsia-300',
    badge: 'bg-fuchsia-950/90 text-fuchsia-200 border-fuchsia-400/55',
    accent: 'text-fuchsia-300',
    label: 'EPIC',
  },
  mythic: {
    border: 'border-amber-400/75 hover:border-amber-300',
    badge: 'bg-amber-950/90 text-amber-200 border-amber-400/60',
    accent: 'text-amber-300',
    label: 'MYTHIC',
  },
};

const TAG_LABELS: Record<SynergyTag, string> = {
  ricochet: 'Ricochet',
  heat: 'Thermal',
  siphon: 'Siphon',
  drone: 'Drone Tech',
  crowd: 'Crowd Control',
  overdrive: 'Overdrive',
};

const UpgradeDraftOverlayBase: React.FC<UpgradeDraftOverlayProps> = ({
  hud,
  onPick,
  onReroll,
  onSkip,
}) => {
  useEffect(() => {
    if (document.pointerLockElement) {
      document.exitPointerLock?.();
    }
    const handleKey = (e: KeyboardEvent) => {
      if (e.code === 'Digit1' && hud.draftChoices[0]) {
        e.preventDefault();
        onPick(hud.draftChoices[0].id);
      } else if (e.code === 'Digit2' && hud.draftChoices[1]) {
        e.preventDefault();
        onPick(hud.draftChoices[1].id);
      } else if (e.code === 'Digit3' && hud.draftChoices[2]) {
        e.preventDefault();
        onPick(hud.draftChoices[2].id);
      } else if (e.code === 'KeyR') {
        e.preventDefault();
        onReroll();
      }
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [hud.draftChoices, onPick, onReroll]);

  const stackMap = new Map<string, number>();
  for (const item of hud.activeUpgrades) {
    stackMap.set(item.id, item.stacks);
  }

  const canReroll = hud.totalCoins >= hud.draftRerollCost;

  return (
    <div className="fixed inset-0 z-40 flex items-center justify-center p-4 bg-slate-950/78 overflow-y-auto">
      <div className="hud-surface-strong rounded-2xl w-full max-w-4xl p-6 sm:p-8 my-auto">
        {/* Header */}
        <div className="flex flex-wrap items-center justify-between gap-4 pb-5 border-b border-white/10">
          <div>
            <div className="flex items-center gap-2 text-xs font-mono font-bold tracking-wider text-teal-300 uppercase">
              <Sparkles className="w-3.5 h-3.5" />
              <span>Round {String(hud.round).padStart(2, '0')} Cleared</span>
            </div>
            <h2 className="font-display text-2xl sm:text-3xl font-extrabold text-white mt-1">
              Choose a Tactical Mutation
            </h2>
          </div>

          <div className="flex items-center gap-3">
            <div className="px-3.5 py-2 rounded-xl bg-amber-950/60 border border-amber-400/40 flex items-center gap-2">
              <Coins className="w-4 h-4 text-amber-300" />
              <div className="text-right">
                <div className="text-[10px] font-mono text-amber-200/75 leading-none">
                  Truffle Coins
                </div>
                <div className="font-mono text-sm font-bold text-amber-300 tabular-nums">
                  {hud.totalCoins.toLocaleString()}
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Active Synergies & Loadout Summary */}
        {(hud.activeSynergies.length > 0 || hud.activeUpgrades.length > 0) && (
          <div className="mt-4 flex flex-wrap items-center justify-between gap-3 text-xs">
            <div className="flex flex-wrap items-center gap-2">
              <span className="text-slate-400 font-medium">
                Active Perks: {hud.activeUpgrades.reduce((acc, u) => acc + u.stacks, 0)}
              </span>
              {hud.activeSynergies.map((syn) => (
                <span
                  key={syn}
                  className="px-2.5 py-1 rounded-lg bg-teal-950/80 border border-teal-400/50 text-teal-200 font-mono text-[11px] font-bold flex items-center gap-1"
                >
                  <Zap className="w-3 h-3 text-teal-300" />
                  <span>{syn}</span>
                </span>
              ))}
            </div>
            <div className="text-[11px] font-mono text-slate-400">
              Press [1] [2] [3] to pick · [R] to reroll
            </div>
          </div>
        )}

        {/* 3 Draft Cards */}
        <div className="mt-5 grid grid-cols-1 md:grid-cols-3 gap-4">
          {hud.draftChoices.map((card, idx) => {
            const style = RARITY_STYLES[card.rarity];
            const currentStacks = stackMap.get(card.id) ?? 0;
            const nextStack = currentStacks + 1;

            return (
              <button
                key={card.id}
                type="button"
                onClick={() => onPick(card.id)}
                className={`group text-left rounded-2xl p-5 bg-slate-900/92 border-2 transition-transform duration-150 hover:-translate-y-1 cursor-pointer flex flex-col justify-between ${style.border}`}
              >
                <div>
                  <div className="flex items-center justify-between gap-2">
                    <span
                      className={`px-2 py-0.5 rounded-md border text-[10px] font-mono font-bold tracking-wider ${style.badge}`}
                    >
                      {style.label}
                    </span>
                    <span className="font-mono text-xs font-bold text-slate-400 group-hover:text-white">
                      [{idx + 1}]
                    </span>
                  </div>

                  <h3 className="font-display text-lg font-extrabold text-white mt-3 group-hover:text-teal-200 transition-colors">
                    {card.name}
                  </h3>

                  <div className="mt-1.5 flex items-center gap-2 text-[11px] font-mono">
                    <span className={style.accent}>{TAG_LABELS[card.tag]}</span>
                    <span className="text-slate-500">·</span>
                    <span className="text-slate-300">
                      Rank {nextStack}/{card.maxStacks}
                    </span>
                  </div>

                  <p className="mt-3 text-xs sm:text-sm text-slate-300 leading-relaxed">
                    {card.description}
                  </p>
                </div>

                <div className="mt-5 pt-3 border-t border-white/10 flex items-center justify-between text-xs font-display font-bold">
                  <span className={style.accent}>Equip Mutation</span>
                  <span className="text-slate-400 group-hover:translate-x-0.5 transition-transform">
                    Select →
                  </span>
                </div>
              </button>
            );
          })}
        </div>

        {/* Footer Actions */}
        <div className="mt-6 pt-4 border-t border-white/10 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2 text-xs text-slate-400">
            <ShieldCheck className="w-4 h-4 text-emerald-400 shrink-0" />
            <span>
              Armor {Math.ceil(hud.armorHp)}/{hud.maxArmorHp} · Shield{' '}
              {Math.ceil(hud.shieldHp)}/{hud.maxShieldHp}
            </span>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <button
              type="button"
              disabled={!canReroll}
              onClick={onReroll}
              className={`min-h-[42px] px-4 rounded-xl border text-xs font-display font-bold flex items-center gap-2 transition-colors whitespace-nowrap shrink-0 ${
                canReroll
                  ? 'bg-amber-400/15 hover:bg-amber-400/25 border-amber-400/60 text-amber-200 cursor-pointer'
                  : 'bg-slate-900/60 border-white/10 text-slate-500 cursor-not-allowed'
              }`}
            >
              <RefreshCw className="w-3.5 h-3.5" />
              <span>Reroll ({hud.draftRerollCost} Coins)</span>
            </button>

            <button
              type="button"
              onClick={onSkip}
              className="min-h-[42px] px-4 rounded-xl bg-white/6 hover:bg-white/12 border border-white/15 text-slate-200 text-xs font-display font-bold flex items-center gap-2 transition-colors cursor-pointer whitespace-nowrap shrink-0"
            >
              <SkipForward className="w-3.5 h-3.5 text-amber-300" />
              <span>Skip (+25 Coins)</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

export const UpgradeDraftOverlay = memo(UpgradeDraftOverlayBase);
