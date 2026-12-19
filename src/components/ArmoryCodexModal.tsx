import React, { memo, useMemo, useState } from 'react';
import {
  Award,
  BookOpen,
  CheckCircle2,
  Coins,
  Lock,
  Palette,
  Shield,
  Skull,
  Sparkles,
  Trophy,
  X,
} from 'lucide-react';
import {
  ACHIEVEMENT_LABELS,
  BEAM_PALETTES,
  META_UPGRADE_SPECS,
  getMetaUpgradeCost,
  getPlayerRankTitle,
} from '../game/meta';
import {
  BeamColorId,
  GameSettings,
  MetaProgressState,
  MetaUpgradeId,
} from '../game/types';
import { MUTANT_VARIANTS } from '../game/variants';

interface ArmoryCodexModalProps {
  open: boolean;
  meta: MetaProgressState;
  settings: GameSettings;
  onBuyUpgrade: (id: MetaUpgradeId) => void;
  onSelectBeamColor: (color: BeamColorId) => void;
  onClose: () => void;
}

type ArmoryTab = 'armory' | 'beams' | 'codex' | 'trophies';

const BOSS_ROSTER = [
  { tier: 1, name: 'THE MEAT-GRINDER', title: 'Industrial Bio-Behemoth' },
  { tier: 2, name: 'THE VOLT-MUTANT', title: 'Overcharged Prism Warden' },
  { tier: 3, name: 'THE CRYO-COLOSSUS', title: 'Glacial Hive Matron' },
  { tier: 4, name: 'THE PLAGUE LORD', title: 'Corrosive Blitz Tyrant' },
  { tier: 5, name: 'THE APEX PIG-HUNTER', title: 'Omega Amalgam Nemesis' },
];

const BEAM_LIST = Object.values(BEAM_PALETTES);

const ArmoryCodexModalBase: React.FC<ArmoryCodexModalProps> = ({
  open,
  meta,
  settings,
  onBuyUpgrade,
  onSelectBeamColor,
  onClose,
}) => {
  const [tab, setTab] = useState<ArmoryTab>('armory');
  const [archFilter, setArchFilter] = useState<'all' | 'stalker' | 'brute' | 'phantom'>('all');

  const discoveredSet = useMemo(
    () => new Set(meta.discoveredVariants),
    [meta.discoveredVariants]
  );
  const achievedSet = useMemo(
    () => new Set(meta.achievements),
    [meta.achievements]
  );

  const filteredVariants = useMemo(() => {
    if (archFilter === 'all') return MUTANT_VARIANTS;
    return MUTANT_VARIANTS.filter((v) => v.archetype === archFilter);
  }, [archFilter]);

  if (!open) return null;

  const rankTitle = getPlayerRankTitle(meta);

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/80"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="armory-modal-title"
        className="hud-surface-strong rounded-2xl w-full max-w-4xl max-h-[90vh] flex flex-col overflow-hidden"
      >
        {/* Header */}
        <div className="flex flex-wrap items-center justify-between gap-4 px-6 py-4 border-b border-white/10">
          <div className="flex items-center gap-3 min-w-0">
            <Shield className="w-5 h-5 text-teal-300 shrink-0" />
            <div>
              <h2
                id="armory-modal-title"
                className="font-display text-lg font-extrabold text-white"
              >
                Pig Armory &amp; Mutant Codex
              </h2>
              <div className="text-xs font-mono text-teal-300">
                Rank: {rankTitle} · Best Round {meta.bestRound} · Best Score{' '}
                {meta.bestScore.toLocaleString()}
              </div>
            </div>
          </div>

          <div className="flex items-center gap-3">
            <div className="px-3.5 py-1.5 rounded-xl bg-amber-950/70 border border-amber-400/45 flex items-center gap-2">
              <Coins className="w-4 h-4 text-amber-300" />
              <span className="font-mono text-sm font-bold text-amber-300 tabular-nums">
                {meta.coins.toLocaleString()}
              </span>
            </div>
            <button
              type="button"
              onClick={onClose}
              aria-label="Close Armory"
              className="w-10 h-10 rounded-lg hover:bg-white/10 text-slate-300 hover:text-white flex items-center justify-center transition-colors cursor-pointer shrink-0"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Navigation Tabs */}
        <div className="px-6 pt-4">
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-1.5 p-1 rounded-xl bg-slate-900/90 border border-white/10">
            <button
              type="button"
              onClick={() => setTab('armory')}
              className={`min-h-[40px] px-3 rounded-lg font-display text-xs font-bold flex items-center justify-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap ${
                tab === 'armory'
                  ? 'bg-teal-400 text-slate-950'
                  : 'text-slate-300 hover:text-white'
              }`}
            >
              <Sparkles className="w-3.5 h-3.5" />
              <span>Armory</span>
            </button>
            <button
              type="button"
              onClick={() => setTab('beams')}
              className={`min-h-[40px] px-3 rounded-lg font-display text-xs font-bold flex items-center justify-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap ${
                tab === 'beams'
                  ? 'bg-teal-400 text-slate-950'
                  : 'text-slate-300 hover:text-white'
              }`}
            >
              <Palette className="w-3.5 h-3.5" />
              <span>Beam Optics</span>
            </button>
            <button
              type="button"
              onClick={() => setTab('codex')}
              className={`min-h-[40px] px-3 rounded-lg font-display text-xs font-bold flex items-center justify-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap ${
                tab === 'codex'
                  ? 'bg-teal-400 text-slate-950'
                  : 'text-slate-300 hover:text-white'
              }`}
            >
              <BookOpen className="w-3.5 h-3.5" />
              <span>Codex ({discoveredSet.size}/100)</span>
            </button>
            <button
              type="button"
              onClick={() => setTab('trophies')}
              className={`min-h-[40px] px-3 rounded-lg font-display text-xs font-bold flex items-center justify-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap ${
                tab === 'trophies'
                  ? 'bg-teal-400 text-slate-950'
                  : 'text-slate-300 hover:text-white'
              }`}
            >
              <Trophy className="w-3.5 h-3.5" />
              <span>Trophies</span>
            </button>
          </div>
        </div>

        {/* Body */}
        <div className="p-6 overflow-y-auto prompt-scroll flex-1">
          {tab === 'armory' && (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {META_UPGRADE_SPECS.map((spec) => {
                const currentLv = meta.upgrades[spec.id] ?? 0;
                const maxed = currentLv >= spec.maxLevel;
                const cost = getMetaUpgradeCost(spec, currentLv);
                const canAfford = !maxed && meta.coins >= cost;

                return (
                  <div
                    key={spec.id}
                    className="rounded-xl p-4 bg-slate-900/85 border border-white/10 flex flex-col justify-between gap-4"
                  >
                    <div>
                      <div className="flex items-center justify-between gap-2">
                        <h3 className="font-display text-base font-bold text-white">
                          {spec.name}
                        </h3>
                        <span className="font-mono text-xs font-bold text-teal-300">
                          Rank {currentLv}/{spec.maxLevel}
                        </span>
                      </div>
                      <p className="text-xs text-slate-300 mt-1.5 leading-relaxed">
                        {spec.description}
                      </p>
                      <div className="mt-2.5 flex gap-1">
                        {Array.from({ length: spec.maxLevel }).map((_, i) => (
                          <div
                            key={i}
                            className={`h-1.5 flex-1 rounded-full ${
                              i < currentLv ? 'bg-teal-400' : 'bg-white/10'
                            }`}
                          />
                        ))}
                      </div>
                    </div>

                    <div className="flex items-center justify-between gap-3 pt-2 border-t border-white/8">
                      <span className="font-mono text-xs text-emerald-300">
                        {currentLv > 0 ? spec.bonusLabel(currentLv) : 'Base Rank'}
                      </span>

                      <button
                        type="button"
                        disabled={!canAfford}
                        onClick={() => onBuyUpgrade(spec.id)}
                        className={`min-h-[38px] px-3.5 rounded-lg font-display text-xs font-bold flex items-center gap-1.5 transition-colors whitespace-nowrap shrink-0 ${
                          maxed
                            ? 'bg-emerald-950/70 text-emerald-300 border border-emerald-400/40 cursor-default'
                            : canAfford
                            ? 'bg-amber-400 hover:bg-amber-300 text-slate-950 cursor-pointer'
                            : 'bg-slate-800 text-slate-500 border border-white/10 cursor-not-allowed'
                        }`}
                      >
                        {maxed ? (
                          <span>MAXED</span>
                        ) : (
                          <>
                            <Coins className="w-3.5 h-3.5" />
                            <span>Upgrade ({cost})</span>
                          </>
                        )}
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}

          {tab === 'beams' && (
            <div className="space-y-4">
              <p className="text-xs text-slate-300">
                Customize your pig&apos;s optic laser spectrum, orbital halo blades, and micro-drone plasma bolts.
              </p>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3.5">
                {BEAM_LIST.map((pal) => {
                  const selected = settings.beamColor === pal.id;
                  return (
                    <button
                      key={pal.id}
                      type="button"
                      onClick={() => onSelectBeamColor(pal.id)}
                      className={`p-4 rounded-xl border text-left transition-colors cursor-pointer flex items-center justify-between gap-3 ${
                        selected
                          ? 'bg-slate-900 border-teal-400'
                          : 'bg-slate-900/70 border-white/10 hover:border-white/25'
                      }`}
                    >
                      <div className="flex items-center gap-3">
                        <span
                          className="w-7 h-7 rounded-lg border border-white/30 shrink-0"
                          style={{
                            background:
                              pal.id === 'prism'
                                ? 'linear-gradient(135deg, #22d3ee, #e879f9, #fbbf24)'
                                : pal.cssColor,
                          }}
                        />
                        <div>
                          <div className="font-display text-sm font-bold text-white">
                            {pal.label}
                          </div>
                          <div className="font-mono text-[10px] text-slate-400 uppercase">
                            {selected ? 'Equipped' : 'Click to Equip'}
                          </div>
                        </div>
                      </div>
                      {selected && (
                        <CheckCircle2 className="w-4 h-4 text-teal-300 shrink-0" />
                      )}
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          {tab === 'codex' && (
            <div className="space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="text-xs text-slate-300">
                  Discovered{' '}
                  <span className="font-mono font-bold text-teal-300">
                    {discoveredSet.size} / 100
                  </span>{' '}
                  Mutant Human Strains
                </div>
                <div className="flex items-center gap-1.5">
                  {(['all', 'stalker', 'brute', 'phantom'] as const).map((f) => (
                    <button
                      key={f}
                      type="button"
                      onClick={() => setArchFilter(f)}
                      className={`px-3 py-1.5 rounded-lg font-display text-[11px] font-bold capitalize cursor-pointer whitespace-nowrap ${
                        archFilter === f
                          ? 'bg-teal-400 text-slate-950'
                          : 'bg-slate-900 text-slate-300 border border-white/10 hover:text-white'
                      }`}
                    >
                      {f}
                    </button>
                  ))}
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5">
                {filteredVariants.map((v) => {
                  const seen = discoveredSet.has(v.id);
                  const accentCss = `#${v.accentHex.toString(16).padStart(6, '0')}`;
                  return (
                    <div
                      key={v.id}
                      className={`p-3 rounded-xl border ${
                        seen
                          ? 'bg-slate-900/90 border-white/12'
                          : 'bg-slate-950/70 border-white/6 opacity-65'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2">
                        <div className="flex items-center gap-2 min-w-0">
                          <span
                            className="w-3.5 h-3.5 rounded-sm border border-white/25 shrink-0"
                            style={{ backgroundColor: seen ? accentCss : '#1e293b' }}
                          />
                          <span className="font-display text-xs font-bold text-white truncate">
                            {seen ? v.name : `Unlogged Strain #${v.id}`}
                          </span>
                        </div>
                        {!seen && <Lock className="w-3 h-3 text-slate-500 shrink-0" />}
                      </div>
                      <div className="mt-1.5 flex items-center justify-between text-[10px] font-mono text-slate-400">
                        <span className="uppercase">{v.strain}</span>
                        <span>
                          {seen
                            ? [
                                v.splitter && 'Splitter',
                                v.sniperSight && 'Sniper',
                                v.bufferAura && 'Buffer',
                                v.wallCharger && 'Charger',
                                v.strain === 'spitter' && 'Spitter',
                              ]
                                .filter(Boolean)
                                .join(' · ') || `${v.affix} ${v.element}`
                            : 'Encounter in combat'}
                        </span>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {tab === 'trophies' && (
            <div className="space-y-6">
              <div>
                <h3 className="font-display text-sm font-bold text-white mb-3 flex items-center gap-2">
                  <Skull className="w-4 h-4 text-rose-400" />
                  <span>Biome Boss Trophies</span>
                </h3>
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
                  {BOSS_ROSTER.map((b) => {
                    const rec = meta.bossTrophies[b.tier];
                    return (
                      <div
                        key={b.tier}
                        className={`p-4 rounded-xl border ${
                          rec
                            ? 'bg-slate-900/90 border-rose-400/40'
                            : 'bg-slate-950/65 border-white/8 opacity-65'
                        }`}
                      >
                        <div className="flex items-center justify-between gap-2">
                          <span className="font-mono text-[10px] font-bold text-rose-300">
                            TIER {b.tier}
                          </span>
                          {rec && rec.noHitClears > 0 && (
                            <span className="px-2 py-0.5 rounded bg-amber-400/20 border border-amber-300/50 font-mono text-[10px] font-bold text-amber-300">
                              NO-HIT
                            </span>
                          )}
                        </div>
                        <div className="font-display text-sm font-bold text-white mt-1">
                          {b.name}
                        </div>
                        <div className="text-[11px] text-slate-400">{b.title}</div>
                        <div className="mt-3 pt-2 border-t border-white/10 font-mono text-[11px] flex justify-between text-slate-300">
                          <span>Defeated: {rec?.kills ?? 0}x</span>
                          <span>
                            Best:{' '}
                            {rec && rec.fastestSec !== null
                              ? `${rec.fastestSec.toFixed(1)}s`
                              : '--'}
                          </span>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>

              <div>
                <h3 className="font-display text-sm font-bold text-white mb-3 flex items-center gap-2">
                  <Award className="w-4 h-4 text-amber-300" />
                  <span>Combat Feats ({achievedSet.size}/{ACHIEVEMENT_LABELS.length})</span>
                </h3>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  {ACHIEVEMENT_LABELS.map((ach) => {
                    const unlocked = achievedSet.has(ach.id);
                    return (
                      <div
                        key={ach.id}
                        className={`p-3.5 rounded-xl border flex items-center justify-between gap-3 ${
                          unlocked
                            ? 'bg-slate-900/90 border-amber-400/45'
                            : 'bg-slate-950/65 border-white/8 opacity-65'
                        }`}
                      >
                        <div>
                          <div className="font-display text-sm font-bold text-white">
                            {ach.name}
                          </div>
                          <div className="text-xs text-slate-400 mt-0.5">{ach.desc}</div>
                        </div>
                        {unlocked ? (
                          <CheckCircle2 className="w-5 h-5 text-amber-300 shrink-0" />
                        ) : (
                          <Lock className="w-4 h-4 text-slate-500 shrink-0" />
                        )}
                      </div>
                    );
                  })}
                </div>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export const ArmoryCodexModal = memo(ArmoryCodexModalBase);
