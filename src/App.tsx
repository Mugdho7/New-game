import { useCallback, useEffect, useRef, useState } from 'react';
import { ArmoryCodexModal } from './components/ArmoryCodexModal';
import { FreeFireHud } from './components/FreeFireHud';
import { SettingsModal } from './components/SettingsModal';
import { TitleAndOverlays } from './components/TitleAndOverlays';
import { UpgradeDraftOverlay } from './components/UpgradeDraftOverlay';
import {
  META_UPGRADE_SPECS,
  getMetaUpgradeCost,
  loadMetaProgress,
  saveMetaProgress,
} from './game/meta';
import { PHYSICS_MUTATORS } from './game/physicsMutators';
import { loadSettings, saveSettings } from './game/settings';
import { SnakeEngine } from './game/SnakeEngine';
import {
  BeamColorId,
  ControlInputState,
  GameMode,
  GamePhase,
  GameSettings,
  HudSnapshot,
  MetaProgressState,
  MetaUpgradeId,
} from './game/types';

const INITIAL_HUD: HudSnapshot = {
  mode: 'classic',
  score: 0,
  coinsEarned: 0,
  totalCoins: 0,
  armorHp: 100,
  maxArmorHp: 100,
  shieldHp: 0,
  maxShieldHp: 60,
  round: 1,
  enemiesAlive: 5,
  enemiesTotal: 5,
  mutantsEliminated: 0,
  level: 1,
  isBossLevel: false,
  biomeName: 'Sector 09: Bio-Containment Lab',
  biomeSubtitle: 'Bio-Containment Lab · Mutagen Vats & Blast Gates',
  waveEventName: '',
  orbsCollected: 0,
  orbsRequired: 7,
  portalActive: false,
  boss: null,
  mutator: PHYSICS_MUTATORS[0],
  mutatorTimeLeft: 60.0,
  effectivePhysics: {
    gravity: PHYSICS_MUTATORS[0].gravity,
    speedMult: PHYSICS_MUTATORS[0].speedMult,
    turnMult: PHYSICS_MUTATORS[0].turnMult,
    ecosystemTimeScale: PHYSICS_MUTATORS[0].ecosystemTimeScale,
    lateralDrift: PHYSICS_MUTATORS[0].lateralDrift,
    magnetRadius: PHYSICS_MUTATORS[0].magnetRadius,
  },
  physicsHistory: [],
  stamina: 100,
  beamHeat: 0,
  staticCharge: 0,
  phaseCooldown: 0,
  phaseActive: false,
  phaseDurationLeft: 0,
  altFireCooldown: 0,
  altFireMaxCooldown: 4.5,
  slideCooldown: 0,
  snortCooldown: 0,
  weaponMode: 'laser',
  weaponCooldown: 0,
  weaponLevels: { laser: 1, venom: 1, scatter: 1, rail: 1 },
  speedKmh: 0,
  isAirborne: false,
  airDashReady: true,
  cryoLeft: 0,
  targetVariantName: '',
  targetHpPct: 0,
  targetKind: '',
  calloutLabel: '',
  calloutColor: '#38bdf8',
  hazardKills: 0,
  hazardTriggers: 0,
  bankKills: 0,
  playerX: 0,
  playerZ: 0,
  playerHeading: 0,
  arenaRadius: 140,
  radarBlips: [],
  combo: 1,
  comboTimer: 0,
  hitmarkerActive: false,
  critHitActive: false,
  killHitActive: false,
  overdriveLeft: 0,
  damageFlash: 0,
  damageDirAngle: 0,
  recoilBloom: 0,
  roundClearPending: false,
  levelsUntilBoss: 4,
  physicsShiftsSurvived: 0,
  peakCombo: 1,
  bossesDefeated: 0,
  activeUpgrades: [],
  activeSynergies: [],
  draftChoices: [],
  draftRerollCost: 30,
  floatingNumbers: [],
  crashReason: '',
  defeatTip: '',
};

export default function App() {
  const canvasMountRef = useRef<HTMLDivElement>(null);
  const engineRef = useRef<SnakeEngine | null>(null);

  const inputRef = useRef<ControlInputState>({
    joyX: 0,
    joyY: 0,
    boost: false,
    coilBrake: false,
    leapQueued: false,
    phaseQueued: false,
    altFireQueued: false,
    slamQueued: false,
    snortQueued: false,
    shootHeld: false,
    shootQueued: false,
    weaponMode: 'laser',
    lookDeltaX: 0,
    lookDeltaY: 0,
  });

  const [phase, setPhase] = useState<GamePhase>('title');
  const [hud, setHud] = useState<HudSnapshot>(INITIAL_HUD);
  const [settings, setSettings] = useState<GameSettings>(() => loadSettings());
  const [meta, setMeta] = useState<MetaProgressState>(() => loadMetaProgress());
  const [gameMode, setGameMode] = useState<GameMode>('classic');
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [armoryOpen, setArmoryOpen] = useState(false);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [isMuted, setIsMuted] = useState(false);

  useEffect(() => {
    const mount = canvasMountRef.current;
    if (!mount) return;

    const engine = new SnakeEngine(mount, {
      onHudUpdate: (snapshot) => {
        setHud(snapshot);
      },
      onPhaseChange: (nextPhase, snapshot) => {
        setPhase(nextPhase);
        setHud(snapshot);
        if (nextPhase !== 'playing' && document.pointerLockElement) {
          document.exitPointerLock?.();
        }
        if (nextPhase === 'gameover' || nextPhase === 'draft' || nextPhase === 'title') {
          setMeta({ ...engine.getMetaProgress() });
        }
      },
      onEventBanner: () => {},
    });

    engine.input = inputRef.current;
    engine.updateSettings(loadSettings());
    engineRef.current = engine;
    setMeta({ ...engine.getMetaProgress() });

    const handleFsChange = () => {
      setIsFullscreen(Boolean(document.fullscreenElement));
    };
    document.addEventListener('fullscreenchange', handleFsChange);

    return () => {
      document.removeEventListener('fullscreenchange', handleFsChange);
      engine.dispose();
      engineRef.current = null;
    };
  }, []);

  const handleSettingsChange = useCallback((next: GameSettings) => {
    setSettings(next);
    saveSettings(next);
    engineRef.current?.updateSettings(next);
  }, []);

  const handleSelectBeamColor = useCallback(
    (beamColor: BeamColorId) => {
      const next = { ...settings, beamColor };
      setSettings(next);
      saveSettings(next);
      engineRef.current?.updateSettings(next);
    },
    [settings]
  );

  const handleSelectMode = useCallback((mode: GameMode) => {
    setGameMode(mode);
    engineRef.current?.setGameMode(mode);
  }, []);

  const handleBuyMetaUpgrade = useCallback((id: MetaUpgradeId) => {
    const spec = META_UPGRADE_SPECS.find((s) => s.id === id);
    if (!spec) return;
    const currentMeta = engineRef.current?.getMetaProgress() ?? loadMetaProgress();
    const lv = currentMeta.upgrades[id] ?? 0;
    if (lv >= spec.maxLevel) return;
    const cost = getMetaUpgradeCost(spec, lv);
    if (currentMeta.coins < cost) return;

    const nextMeta: MetaProgressState = {
      ...currentMeta,
      coins: currentMeta.coins - cost,
      upgrades: {
        ...currentMeta.upgrades,
        [id]: lv + 1,
      },
    };
    saveMetaProgress(nextMeta);
    engineRef.current?.setMetaProgress(nextMeta);
    setMeta(nextMeta);
  }, []);

  const handleOpenSettings = useCallback(() => {
    if (document.pointerLockElement) {
      document.exitPointerLock?.();
    }
    if (phase === 'playing') {
      engineRef.current?.setPaused(true);
    }
    engineRef.current?.setInputSuspended(true);
    setSettingsOpen(true);
  }, [phase]);

  const handleCloseSettings = useCallback(() => {
    engineRef.current?.setInputSuspended(false);
    setSettingsOpen(false);
  }, []);

  const handleOpenArmory = useCallback(() => {
    if (document.pointerLockElement) {
      document.exitPointerLock?.();
    }
    if (engineRef.current) {
      setMeta({ ...engineRef.current.getMetaProgress() });
    } else {
      setMeta(loadMetaProgress());
    }
    engineRef.current?.setInputSuspended(true);
    setArmoryOpen(true);
  }, []);

  const handleCloseArmory = useCallback(() => {
    engineRef.current?.setInputSuspended(false);
    setArmoryOpen(false);
  }, []);

  const handleToggleFullscreen = useCallback(() => {
    if (!document.fullscreenElement) {
      document.documentElement.requestFullscreen?.().catch(() => {});
    } else {
      document.exitFullscreen?.().catch(() => {});
    }
  }, []);

  const handleToggleMute = useCallback(() => {
    if (!engineRef.current) return;
    setIsMuted(engineRef.current.toggleMute());
  }, []);

  const handleStart = useCallback(() => {
    if (!document.fullscreenElement) {
      document.documentElement.requestFullscreen?.().catch(() => {});
    }
    engineRef.current?.setGameMode(gameMode);
    engineRef.current?.startNewRun();
  }, [gameMode]);

  const handlePause = useCallback(() => {
    engineRef.current?.setPaused(true);
  }, []);

  const handleResume = useCallback(() => {
    engineRef.current?.setPaused(false);
  }, []);

  const handleToggleWeapon = useCallback(() => {
    engineRef.current?.toggleWeaponMode();
  }, []);

  const handlePickUpgrade = useCallback((id: string) => {
    engineRef.current?.pickUpgrade(id);
  }, []);

  const handleRerollDraft = useCallback(() => {
    engineRef.current?.rerollDraft();
    if (engineRef.current) {
      setMeta({ ...engineRef.current.getMetaProgress() });
    }
  }, []);

  const handleSkipDraft = useCallback(() => {
    engineRef.current?.skipDraft();
    if (engineRef.current) {
      setMeta({ ...engineRef.current.getMetaProgress() });
    }
  }, []);

  return (
    <main className="relative w-screen h-screen overflow-hidden bg-slate-950">
      <div
        ref={canvasMountRef}
        className="fixed inset-0 z-0 w-full h-full"
        aria-label="3D Dreamscape Boar Commando Viewport"
      />

      {(phase === 'playing' || phase === 'paused') && (
        <FreeFireHud
          hud={hud}
          inputRef={inputRef}
          settings={settings}
          isFullscreen={isFullscreen}
          isMuted={isMuted}
          onToggleFullscreen={handleToggleFullscreen}
          onToggleMute={handleToggleMute}
          onToggleWeapon={handleToggleWeapon}
          onSelectWeapon={(mode) => engineRef.current?.setWeaponMode(mode)}
          onOpenSettings={handleOpenSettings}
          onPause={handlePause}
          onLeap={() => engineRef.current?.triggerLeap()}
          onPhase={() => engineRef.current?.triggerPhase()}
          onAltFire={() => engineRef.current?.triggerAltFire()}
          onSlam={() => engineRef.current?.triggerSlam()}
          onSnort={() => engineRef.current?.triggerSnort()}
        />
      )}

      {phase === 'draft' && (
        <UpgradeDraftOverlay
          hud={hud}
          onPick={handlePickUpgrade}
          onReroll={handleRerollDraft}
          onSkip={handleSkipDraft}
        />
      )}

      {phase !== 'playing' && phase !== 'draft' && (
        <TitleAndOverlays
          phase={phase}
          hud={hud}
          settings={settings}
          meta={meta}
          gameMode={gameMode}
          isMuted={isMuted}
          onStart={handleStart}
          onResume={handleResume}
          onSelectMode={handleSelectMode}
          onOpenArmory={handleOpenArmory}
          onOpenSettings={handleOpenSettings}
          onToggleFullscreen={handleToggleFullscreen}
          onToggleMute={handleToggleMute}
        />
      )}

      {settingsOpen && (
        <SettingsModal
          open={settingsOpen}
          settings={settings}
          onChange={handleSettingsChange}
          onClose={handleCloseSettings}
        />
      )}

      {armoryOpen && (
        <ArmoryCodexModal
          open={armoryOpen}
          meta={meta}
          settings={settings}
          onBuyUpgrade={handleBuyMetaUpgrade}
          onSelectBeamColor={handleSelectBeamColor}
          onClose={handleCloseArmory}
        />
      )}
    </main>
  );
}
