import React, { memo, useEffect, useRef, useState } from 'react';
import {
  ArrowUp,
  Coins,
  Crosshair,
  Droplets,
  Flame,
  Ghost,
  Maximize2,
  Minimize2,
  Pause,
  Settings,
  Shield,
  Skull,
  Snowflake,
  Volume2,
  VolumeX,
  Wind,
  Zap,
} from 'lucide-react';
import {
  ControlInputState,
  GameSettings,
  HudSnapshot,
  WeaponMode,
} from '../game/types';

interface FreeFireHudProps {
  hud: HudSnapshot;
  inputRef: React.MutableRefObject<ControlInputState>;
  settings: GameSettings;
  isFullscreen: boolean;
  isMuted: boolean;
  onToggleFullscreen: () => void;
  onToggleMute: () => void;
  onToggleWeapon: () => void;
  onSelectWeapon: (mode: WeaponMode) => void;
  onOpenSettings: () => void;
  onPause: () => void;
  onLeap: () => void;
  onPhase: () => void;
  onAltFire: () => void;
  onSlam: () => void;
  onSnort: () => void;
}

const WEAPON_META: Record<
  WeaponMode,
  { label: string; dotClass: string; textClass: string; borderClass: string; bgGrad: string }
> = {
  laser: {
    label: 'LASER',
    dotClass: 'bg-cyan-300',
    textClass: 'text-cyan-200',
    borderClass: 'border-cyan-400/75',
    bgGrad:
      'radial-gradient(circle at 35% 30%, rgba(34, 211, 238, 0.9), rgba(14, 116, 144, 0.88))',
  },
  venom: {
    label: 'VENOM',
    dotClass: 'bg-emerald-400',
    textClass: 'text-emerald-300',
    borderClass: 'border-emerald-400/75',
    bgGrad:
      'radial-gradient(circle at 35% 30%, rgba(74, 222, 128, 0.9), rgba(21, 128, 61, 0.88))',
  },
  scatter: {
    label: 'SCATTER',
    dotClass: 'bg-orange-400',
    textClass: 'text-orange-300',
    borderClass: 'border-orange-400/75',
    bgGrad:
      'radial-gradient(circle at 35% 30%, rgba(251, 146, 60, 0.9), rgba(194, 65, 12, 0.88))',
  },
  rail: {
    label: 'RAIL',
    dotClass: 'bg-yellow-300',
    textClass: 'text-yellow-200',
    borderClass: 'border-yellow-400/75',
    bgGrad:
      'radial-gradient(circle at 35% 30%, rgba(250, 204, 21, 0.92), rgba(161, 98, 7, 0.88))',
  },
};

const WEAPON_ORDER: WeaponMode[] = ['laser', 'venom', 'scatter', 'rail'];

const FreeFireHudBase: React.FC<FreeFireHudProps> = ({
  hud,
  inputRef,
  settings,
  isFullscreen,
  isMuted,
  onToggleFullscreen,
  onToggleMute,
  onToggleWeapon,
  onSelectWeapon,
  onOpenSettings,
  onPause,
  onLeap,
  onPhase,
  onAltFire,
  onSlam,
  onSnort,
}) => {
  const [radarFullMap, setRadarFullMap] = useState(false);
  const joyBaseRef = useRef<HTMLDivElement>(null);
  const lookZoneRef = useRef<HTMLDivElement>(null);
  const [joyKnob, setJoyKnob] = useState({ x: 0, y: 0, active: false });
  const joyPointerId = useRef<number | null>(null);

  const [kbMirror, setKbMirror] = useState({
    x: 0,
    y: 0,
    boost: false,
    fire: false,
  });

  const lookPointerId = useRef<number | null>(null);
  const lastLookPos = useRef({ x: 0, y: 0 });
  const lookDragDist = useRef(0);
  const firePointerId = useRef<number | null>(null);
  const lastFirePos = useRef({ x: 0, y: 0 });

  useEffect(() => {
    const activeKeys = new Set<string>();
    const kb = settings.keyBindings;
    const syncMirror = () => {
      let x = 0;
      let y = 0;
      if (activeKeys.has(kb.moveLeft) || activeKeys.has('ArrowLeft')) x -= 1;
      if (activeKeys.has(kb.moveRight) || activeKeys.has('ArrowRight')) x += 1;
      if (activeKeys.has(kb.moveForward) || activeKeys.has('ArrowUp')) y -= 1;
      if (activeKeys.has(kb.moveBackward) || activeKeys.has('ArrowDown')) y += 1;
      const sprintActive =
        activeKeys.has(kb.sprint) ||
        (kb.sprint === 'ShiftLeft' && activeKeys.has('ShiftRight'));
      setKbMirror({
        x,
        y,
        boost: sprintActive,
        fire: activeKeys.has(kb.fire) || activeKeys.has('KeyJ'),
      });
    };
    const down = (e: KeyboardEvent) => {
      activeKeys.add(e.code);
      syncMirror();
    };
    const up = (e: KeyboardEvent) => {
      activeKeys.delete(e.code);
      syncMirror();
    };
    window.addEventListener('keydown', down);
    window.addEventListener('keyup', up);
    return () => {
      window.removeEventListener('keydown', down);
      window.removeEventListener('keyup', up);
    };
  }, [settings.keyBindings]);

  // Exit pointer lock immediately if user turns it off
  useEffect(() => {
    if (!settings.pointerLock && document.pointerLockElement) {
      document.exitPointerLock?.();
    }
  }, [settings.pointerLock]);

  // Pointer Lock mouse look & fire support (opt-in) + pointer deadlock guards
  useEffect(() => {
    const clearStuckPointers = () => {
      lookPointerId.current = null;
      firePointerId.current = null;
      joyPointerId.current = null;
      inputRef.current.shootHeld = false;
      inputRef.current.boost = false;
      inputRef.current.joyX = 0;
      inputRef.current.joyY = 0;
      setJoyKnob({ x: 0, y: 0, active: false });
    };

    const onDocMouseMove = (e: MouseEvent) => {
      if (document.pointerLockElement) {
        if (Math.abs(e.movementX) > 220 || Math.abs(e.movementY) > 220) {
          return;
        }
        inputRef.current.lookDeltaX += e.movementX;
        inputRef.current.lookDeltaY += e.movementY;
      }
    };
    const onDocMouseDown = (e: MouseEvent) => {
      if (document.pointerLockElement) {
        if (e.button === 0) {
          inputRef.current.shootHeld = true;
          inputRef.current.shootQueued = true;
        } else if (e.button === 2) {
          inputRef.current.altFireQueued = true;
        }
      }
    };
    const onDocMouseUp = (e: MouseEvent) => {
      if (e.button === 0 && document.pointerLockElement) {
        inputRef.current.shootHeld = false;
      }
    };
    const onPointerLockChange = () => {
      lookPointerId.current = null;
      firePointerId.current = null;
      if (!document.pointerLockElement) {
        inputRef.current.shootHeld = false;
      }
    };

    document.addEventListener('mousemove', onDocMouseMove);
    document.addEventListener('mousedown', onDocMouseDown);
    document.addEventListener('mouseup', onDocMouseUp);
    document.addEventListener('pointerlockchange', onPointerLockChange);
    document.addEventListener('pointerlockerror', onPointerLockChange);
    window.addEventListener('blur', clearStuckPointers);
    return () => {
      document.removeEventListener('mousemove', onDocMouseMove);
      document.removeEventListener('mousedown', onDocMouseDown);
      document.removeEventListener('mouseup', onDocMouseUp);
      document.removeEventListener('pointerlockchange', onPointerLockChange);
      document.removeEventListener('pointerlockerror', onPointerLockChange);
      window.removeEventListener('blur', clearStuckPointers);
      if (document.pointerLockElement) {
        document.exitPointerLock?.();
      }
    };
  }, [inputRef]);

  const updateJoystick = (clientX: number, clientY: number) => {
    const el = joyBaseRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    const cx = rect.left + rect.width / 2;
    const cy = rect.top + rect.height / 2;
    const maxR = rect.width * 0.38;
    let dx = clientX - cx;
    let dy = clientY - cy;
    const dist = Math.hypot(dx, dy);
    if (dist > maxR) {
      dx = (dx / dist) * maxR;
      dy = (dy / dist) * maxR;
    }
    inputRef.current.joyX = dx / maxR;
    inputRef.current.joyY = dy / maxR;
    setJoyKnob({ x: dx, y: dy, active: true });
  };

  const resetJoystick = () => {
    joyPointerId.current = null;
    inputRef.current.joyX = 0;
    inputRef.current.joyY = 0;
    setJoyKnob({ x: 0, y: 0, active: false });
  };

  const knobX = joyKnob.active ? joyKnob.x : kbMirror.x * 30;
  const knobY = joyKnob.active ? joyKnob.y : kbMirror.y * 30;

  const boostCirc = 2 * Math.PI * 25;
  const boostOffset = boostCirc * (1 - hud.stamina / 100);

  const phaseReady = hud.phaseCooldown <= 0 && !hud.phaseActive;
  const phasePct = hud.phaseActive
    ? hud.phaseDurationLeft / 2.6
    : Math.max(0, 1 - hud.phaseCooldown / 8.0);
  const phaseCirc = 2 * Math.PI * 22;
  const phaseOffset = phaseCirc * (1 - phasePct);

  // Mini-radar coordinate rotation
  const radarRange = radarFullMap ? hud.arenaRadius * 1.15 : 110;
  const radarScale = 44 / radarRange;
  const cosH = Math.cos(hud.playerHeading);
  const sinH = Math.sin(hud.playerHeading);

  const originDx = -hud.playerX;
  const originDz = -hud.playerZ;
  const arenaCenterRx = (originDx * cosH - originDz * sinH) * radarScale;
  const arenaCenterRy = (originDx * sinH + originDz * cosH) * radarScale;
  const arenaScreenR = hud.arenaRadius * radarScale;

  const cardinals = [
    { label: 'N', wx: 0, wz: -1, color: '#2dd4bf' },
    { label: 'E', wx: 1, wz: 0, color: 'rgba(203,213,225,0.65)' },
    { label: 'S', wx: 0, wz: 1, color: 'rgba(203,213,225,0.65)' },
    { label: 'W', wx: -1, wz: 0, color: 'rgba(203,213,225,0.65)' },
  ];

  const waveTotal = Math.max(1, hud.enemiesTotal);
  const waveCleared = Math.max(0, waveTotal - hud.enemiesAlive);
  const wavePct = Math.min(100, (waveCleared / waveTotal) * 100);
  const armorPct = Math.max(
    0,
    Math.min(100, (hud.armorHp / Math.max(1, hud.maxArmorHp)) * 100)
  );
  const shieldPct = Math.max(
    0,
    Math.min(100, (hud.shieldHp / Math.max(1, hud.maxShieldHp)) * 100)
  );
  const weaponMeta = WEAPON_META[hud.weaponMode];
  const showTouchControls = settings.touchControls !== 'hidden';
  const bloomPx = Math.min(10, Math.max(0, hud.recoilBloom * 6));
  const overdrivePct = Math.max(0, Math.min(100, (hud.overdriveLeft / 6.5) * 100));
  const overdriveActive = hud.overdriveLeft > 0;
  const hitTickColor = hud.killHitActive
    ? 'bg-rose-400'
    : hud.critHitActive
    ? 'bg-amber-300'
    : 'bg-amber-200';
  const hitTickLen = hud.killHitActive ? 'w-2.5 h-[2px]' : 'w-2 h-[1.5px]';

  const renderWeaponIcon = (mode: WeaponMode, cls: string) => {
    if (mode === 'venom') return <Droplets className={cls} />;
    if (mode === 'scatter') return <Flame className={cls} />;
    if (mode === 'rail') return <Zap className={cls} />;
    return <Crosshair className={cls} />;
  };

  return (
    <div
      className="fixed inset-0 z-20 select-none pointer-events-none overflow-hidden"
      style={{ touchAction: 'none' }}
    >
      {/* Compositor-Fast Cryo Stasis Edge Tint */}
      <div
        className="absolute inset-0 pointer-events-none transition-opacity duration-200 will-change-[opacity]"
        style={{
          opacity: hud.cryoLeft > 0 ? 1 : 0,
          background:
            'radial-gradient(ellipse at center, rgba(125,211,252,0) 60%, rgba(56,189,248,0.2) 100%)',
        }}
      />

      {/* Compositor-Fast Phase Shift Edge Tint */}
      <div
        className="absolute inset-0 pointer-events-none transition-opacity duration-200 will-change-[opacity]"
        style={{
          opacity: hud.phaseActive ? 1 : 0,
          background:
            'radial-gradient(ellipse at center, rgba(34,211,238,0) 58%, rgba(34,211,238,0.22) 100%)',
        }}
      />

      {/* Compositor-Fast Overdrive Edge Glow */}
      <div
        className="absolute inset-0 pointer-events-none transition-opacity duration-200 will-change-[opacity]"
        style={{
          opacity: overdriveActive ? 1 : 0,
          background:
            'radial-gradient(ellipse at center, rgba(251,191,36,0) 60%, rgba(251,191,36,0.2) 100%)',
        }}
      />

      {/* Compositor-Fast Crimson Damage Vignette */}
      <div
        className="absolute inset-0 pointer-events-none will-change-[opacity]"
        style={{
          opacity: hud.damageFlash * 0.65,
          background:
            'radial-gradient(ellipse at center, rgba(244,63,94,0) 52%, rgba(244,63,94,0.68) 100%)',
        }}
      />

      {/* Optional Retro CRT Scanline Overlay */}
      {settings.crtFilter && (
        <div className="crt-scanlines absolute inset-0 pointer-events-none opacity-65" />
      )}

      {/* World-Projected Floating Damage Numbers */}
      {settings.showDamageNumbers && hud.floatingNumbers.length > 0 && (
        <div className="absolute inset-0 pointer-events-none overflow-hidden">
          {hud.floatingNumbers.map((fn) => (
            <div
              key={fn.id}
              className={`absolute font-mono font-extrabold tabular-nums whitespace-nowrap will-change-transform ${
                fn.isCrit ? 'text-sm sm:text-base' : 'text-xs'
              }`}
              style={{
                left: `${fn.screenX}%`,
                top: `${fn.screenY}%`,
                transform: 'translate3d(-50%, -50%, 0)',
                color: fn.color,
                textShadow: '0 1px 4px rgba(2, 6, 23, 0.95)',
              }}
            >
              {fn.label ? `${fn.label} ` : ''}
              {fn.value}
              {fn.isCrit ? '!' : ''}
            </div>
          ))}
        </div>
      )}

      {/* Compositor-Fast High-Velocity Edge Speed Lines */}
      <svg
        viewBox="0 0 100 100"
        preserveAspectRatio="none"
        className="absolute inset-0 w-full h-full pointer-events-none transition-opacity duration-200 will-change-[opacity]"
        style={{
          opacity:
            hud.phaseActive
              ? 0.45
              : hud.speedKmh >= 70 || hud.isAirborne
              ? 0.25
              : 0,
        }}
      >
        <g
          stroke={hud.phaseActive ? '#67e8f9' : '#e2e8f0'}
          strokeWidth="0.18"
          strokeLinecap="round"
        >
          <line x1="2" y1="8" x2="10" y2="16" />
          <line x1="98" y1="8" x2="90" y2="16" />
          <line x1="2" y1="92" x2="10" y2="84" />
          <line x1="98" y1="92" x2="90" y2="84" />
          <line x1="1" y1="36" x2="7" y2="40" />
          <line x1="99" y1="36" x2="93" y2="40" />
          <line x1="1" y1="64" x2="7" y2="60" />
          <line x1="99" y1="64" x2="93" y2="60" />
          <line x1="22" y1="2" x2="27" y2="8" />
          <line x1="78" y1="2" x2="73" y2="8" />
          <line x1="22" y1="98" x2="27" y2="92" />
          <line x1="78" y1="98" x2="73" y2="92" />
        </g>
      </svg>

      {/* Open Viewport 1st-Person Look-Drag & Tap/Click Shoot Zone (Never auto-locks cursor) */}
      <div
        ref={lookZoneRef}
        className="absolute inset-0 pointer-events-auto cursor-crosshair"
        onContextMenu={(e) => e.preventDefault()}
        onPointerDown={(e) => {
          if (e.button === 2) {
            e.preventDefault();
            inputRef.current.altFireQueued = true;
            return;
          }
          if (
            settings.pointerLock &&
            e.pointerType === 'mouse' &&
            e.button === 0 &&
            !document.pointerLockElement
          ) {
            try {
              const maybePromise = lookZoneRef.current?.requestPointerLock?.() as
                | Promise<void>
                | undefined;
              if (maybePromise && typeof maybePromise.catch === 'function') {
                maybePromise.catch(() => {});
              }
            } catch {
              // Ignore if blocked in embedded iframe
            }
            inputRef.current.shootHeld = true;
            inputRef.current.shootQueued = true;
            return;
          }

          if (!document.pointerLockElement && lookPointerId.current === null) {
            try {
              e.currentTarget.setPointerCapture?.(e.pointerId);
            } catch {
              // Ignore if pointer capture unavailable
            }
            lookPointerId.current = e.pointerId;
            lastLookPos.current = { x: e.clientX, y: e.clientY };
            lookDragDist.current = 0;
          }
        }}
        onPointerMove={(e) => {
          if (!document.pointerLockElement && lookPointerId.current === e.pointerId) {
            const dx = e.clientX - lastLookPos.current.x;
            const dy = e.clientY - lastLookPos.current.y;
            lookDragDist.current += Math.hypot(dx, dy);
            lastLookPos.current = { x: e.clientX, y: e.clientY };
            const mult = e.pointerType === 'mouse' ? 1 : settings.touchSensitivity;
            inputRef.current.lookDeltaX += dx * mult;
            inputRef.current.lookDeltaY += dy * mult;
          }
        }}
        onPointerUp={(e) => {
          if (lookPointerId.current === e.pointerId) {
            if (lookDragDist.current < 8) {
              inputRef.current.shootQueued = true;
            }
            lookPointerId.current = null;
          }
        }}
        onPointerCancel={(e) => {
          if (lookPointerId.current === e.pointerId) {
            lookPointerId.current = null;
          }
        }}
        onLostPointerCapture={(e) => {
          if (lookPointerId.current === e.pointerId) {
            lookPointerId.current = null;
          }
        }}
      />

      {/* True Center 1st-Person Crosshair + Recoil Bloom + Hitmarker + Directional Hit Arc */}
      <div className="absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 pointer-events-none flex items-center justify-center">
        {/* Directional Incoming Damage Arc */}
        {hud.damageFlash > 0.02 && (
          <svg
            viewBox="-44 -44 88 88"
            className="absolute w-24 h-24 pointer-events-none"
            style={{
              opacity: Math.min(1, hud.damageFlash * 1.15),
              transform: `rotate(${hud.damageDirAngle}rad)`,
            }}
          >
            <path
              d="M -18 -34 A 38 38 0 0 1 18 -34"
              fill="none"
              stroke="#fb7185"
              strokeWidth="3.5"
              strokeLinecap="round"
            />
          </svg>
        )}

        {/* Overdrive Micro-Arc Under Crosshair */}
        {overdriveActive && (
          <svg
            viewBox="-26 -26 52 52"
            className="absolute w-14 h-14 pointer-events-none opacity-85"
          >
            <circle
              cx="0"
              cy="0"
              r="21"
              fill="none"
              stroke="rgba(251, 191, 36, 0.22)"
              strokeWidth="1.5"
            />
            <circle
              cx="0"
              cy="0"
              r="21"
              fill="none"
              stroke="#fbbf24"
              strokeWidth="1.8"
              strokeLinecap="round"
              strokeDasharray={2 * Math.PI * 21}
              strokeDashoffset={2 * Math.PI * 21 * (1 - overdrivePct / 100)}
              transform="rotate(-90)"
            />
          </svg>
        )}

        <div className="relative w-9 h-9 flex items-center justify-center opacity-90">
          <div
            className={`w-1.5 h-1.5 rounded-full transition-transform duration-100 ${
              hud.killHitActive
                ? 'scale-150 bg-rose-400'
                : hud.critHitActive
                ? 'scale-150 bg-amber-300'
                : hud.hitmarkerActive
                ? 'scale-125 bg-amber-300'
                : overdriveActive
                ? 'bg-amber-300'
                : weaponMeta.dotClass
            }`}
          />
          <div
            className="absolute top-0.5 left-1/2 w-[1.5px] h-2 bg-white/75 will-change-transform"
            style={{ transform: `translate3d(-50%, ${-bloomPx}px, 0)` }}
          />
          <div
            className="absolute bottom-0.5 left-1/2 w-[1.5px] h-2 bg-white/75 will-change-transform"
            style={{ transform: `translate3d(-50%, ${bloomPx}px, 0)` }}
          />
          <div
            className="absolute left-0.5 top-1/2 h-[1.5px] w-2 bg-white/75 will-change-transform"
            style={{ transform: `translate3d(${-bloomPx}px, -50%, 0)` }}
          />
          <div
            className="absolute right-0.5 top-1/2 h-[1.5px] w-2 bg-white/75 will-change-transform"
            style={{ transform: `translate3d(${bloomPx}px, -50%, 0)` }}
          />

          {(hud.hitmarkerActive || hud.critHitActive || hud.killHitActive) && (
            <div
              className={`absolute inset-0 pointer-events-none transition-transform duration-100 will-change-transform ${
                hud.killHitActive
                  ? 'scale-125'
                  : hud.critHitActive
                  ? 'scale-115'
                  : 'scale-100'
              }`}
            >
              <div
                className={`absolute top-1 left-1 ${hitTickLen} ${hitTickColor} rotate-45`}
              />
              <div
                className={`absolute top-1 right-1 ${hitTickLen} ${hitTickColor} -rotate-45`}
              />
              <div
                className={`absolute bottom-1 left-1 ${hitTickLen} ${hitTickColor} -rotate-45`}
              />
              <div
                className={`absolute bottom-1 right-1 ${hitTickLen} ${hitTickColor} rotate-45`}
              />
            </div>
          )}
        </div>

        {hud.calloutLabel && (
          <div
            className="absolute -top-11 font-display text-xs font-extrabold tracking-wider whitespace-nowrap pointer-events-none"
            style={{ color: hud.calloutColor }}
          >
            {hud.calloutLabel}
          </div>
        )}

        {hud.critHitActive && (
          <span className="absolute top-9 font-mono text-[9px] font-bold tracking-wider text-amber-300 transition-transform duration-100 scale-105 whitespace-nowrap">
            {hud.weaponMode === 'rail' ? 'CRIT 3x' : 'CRIT 2x'}
          </span>
        )}

        {hud.targetVariantName && (
          <div className="absolute top-14 flex flex-col items-center pointer-events-none">
            <span
              className={`font-mono text-[10px] font-semibold tracking-wide whitespace-nowrap ${
                hud.targetKind === 'hazard' ? 'text-amber-300' : 'text-slate-100'
              }`}
            >
              {hud.targetVariantName}
            </span>
            {hud.targetKind === 'hazard' ? (
              <span className="font-mono text-[9px] text-cyan-300 tracking-wider whitespace-nowrap">
                SHOOT TO DETONATE
              </span>
            ) : (
              <div className="mt-0.5 w-24 h-1 rounded-full bg-slate-950/80 overflow-hidden">
                <div
                  className="h-full bg-lime-400 transition-all duration-75"
                  style={{ width: `${Math.round(hud.targetHpPct * 100)}%` }}
                />
              </div>
            )}
          </div>
        )}
      </div>

      {/* TOP-LEFT: Clean Round, Mutant Count, Score & Armor Telemetry */}
      <div className="absolute top-4 left-4 pointer-events-none">
        <div className="hud-surface rounded-xl px-4 py-3 min-w-[214px] sm:min-w-[232px] pointer-events-auto">
          <div className="flex items-center justify-between gap-4 text-[11px]">
            <span
              className={`font-display font-bold tracking-wide ${
                hud.isBossLevel ? 'text-rose-400' : 'text-teal-300'
              }`}
            >
              {hud.isBossLevel
                ? `Boss Round ${String(hud.round).padStart(2, '0')}`
                : `Round ${String(hud.round).padStart(2, '0')}`}
            </span>
            <span
              className={`font-mono font-semibold tabular-nums ${
                hud.roundClearPending ? 'text-teal-300' : 'text-lime-300'
              }`}
            >
              {hud.roundClearPending
                ? 'Next Wave...'
                : `${hud.enemiesAlive} / ${hud.enemiesTotal} Mutants`}
            </span>
          </div>

          <div className="mt-1.5 h-1 w-full rounded-full bg-white/10 overflow-hidden">
            <div
              className="h-full rounded-full transition-all duration-150 bg-lime-400"
              style={{ width: `${hud.roundClearPending ? 100 : wavePct}%` }}
            />
          </div>

          <div className="mt-2.5 pt-2 border-t border-white/10 grid grid-cols-2 gap-4">
            <div>
              <div className="flex items-baseline gap-1.5 text-[11px] text-slate-400">
                <span>Score</span>
                {hud.combo > 1 && (
                  <span
                    className={`font-mono text-[11px] font-bold text-amber-300 tabular-nums transition-transform duration-150 inline-block ${
                      hud.killHitActive ? 'scale-125' : 'scale-100'
                    }`}
                  >
                    x{hud.combo}
                  </span>
                )}
              </div>
              <div className="font-display text-base font-bold text-white tabular-nums leading-tight">
                {hud.score.toLocaleString()}
              </div>
              {hud.combo > 1 && (
                <div className="mt-1 h-[2px] w-full bg-white/10 overflow-hidden">
                  <div
                    className="h-full bg-amber-400"
                    style={{
                      width: `${Math.min(100, (hud.comboTimer / 4.8) * 100)}%`,
                    }}
                  />
                </div>
              )}
            </div>
            <div>
              <div className="text-[11px] text-slate-400">Armor</div>
              <div
                className={`font-display text-base font-bold tabular-nums leading-tight ${
                  hud.armorHp <= 25
                    ? 'text-rose-400'
                    : hud.armorHp <= 50
                    ? 'text-amber-300'
                    : 'text-emerald-300'
                }`}
              >
                {hud.armorHp}%
              </div>
              <div className="mt-1 h-1 w-full rounded-full bg-white/10 overflow-hidden">
                <div
                  className={`h-full rounded-full transition-all duration-150 ${
                    hud.armorHp <= 25
                      ? 'bg-rose-400'
                      : hud.armorHp <= 50
                      ? 'bg-amber-300'
                      : 'bg-emerald-400'
                  }`}
                  style={{ width: `${armorPct}%` }}
                />
              </div>
            </div>
          </div>

          {hud.shieldHp > 0 && (
            <div className="mt-2 pt-1.5 border-t border-white/10">
              <div className="flex items-center justify-between text-[11px] font-mono">
                <span className="font-semibold text-purple-300 flex items-center gap-1">
                  <Shield className="w-3 h-3" />
                  Overshield
                </span>
                <span className="text-purple-200 tabular-nums">{Math.ceil(hud.shieldHp)}</span>
              </div>
              <div className="mt-1 h-1 w-full rounded-full bg-white/10 overflow-hidden">
                <div
                  className="h-full rounded-full bg-purple-400 transition-all duration-100"
                  style={{ width: `${shieldPct}%` }}
                />
              </div>
            </div>
          )}

          {hud.waveEventName && (
            <div className="mt-2 pt-1.5 border-t border-white/10 flex items-center justify-between text-[10px] font-mono">
              <span className="text-slate-400">Wave Mod</span>
              <span className="font-bold text-amber-300">{hud.waveEventName}</span>
            </div>
          )}

          <div className="mt-2 pt-1.5 border-t border-white/10 flex items-center justify-between text-[11px] font-mono">
            <span className="text-slate-400 flex items-center gap-1">
              <Coins className="w-3 h-3 text-amber-300" />
              <span>Coins</span>
            </span>
            <span className="font-bold text-amber-300 tabular-nums">
              {hud.totalCoins.toLocaleString()}
              {hud.coinsEarned > 0 ? ` (+${hud.coinsEarned})` : ''}
            </span>
          </div>

          {hud.beamHeat > 3 && (
            <div className="mt-2 pt-1.5 border-t border-white/10">
              <div className="flex items-center justify-between text-[10px] font-mono">
                <span className="font-semibold text-orange-300">Beam Heat</span>
                <span className="text-orange-200 tabular-nums">
                  {Math.round(hud.beamHeat)}%
                </span>
              </div>
              <div className="mt-1 h-1 w-full rounded-full bg-white/10 overflow-hidden">
                <div
                  className="h-full rounded-full bg-gradient-to-r from-amber-400 to-rose-500 transition-all duration-75"
                  style={{ width: `${Math.min(100, hud.beamHeat)}%` }}
                />
              </div>
            </div>
          )}

          {hud.staticCharge > 3 && (
            <div className="mt-2 pt-1.5 border-t border-white/10">
              <div className="flex items-center justify-between text-[10px] font-mono">
                <span className="font-semibold text-cyan-300">Static Charge</span>
                <span className="text-cyan-200 tabular-nums">
                  {Math.round(hud.staticCharge)}%
                </span>
              </div>
              <div className="mt-1 h-1 w-full rounded-full bg-white/10 overflow-hidden">
                <div
                  className="h-full rounded-full bg-cyan-400 transition-all duration-75"
                  style={{ width: `${Math.min(100, hud.staticCharge)}%` }}
                />
              </div>
            </div>
          )}

          {hud.cryoLeft > 0 && (
            <div className="mt-2 pt-1.5 border-t border-white/10 flex items-center justify-between text-[11px] font-mono">
              <span className="font-semibold text-sky-300 flex items-center gap-1">
                <Snowflake className="w-3 h-3" />
                Cryo Freeze
              </span>
              <span className="text-sky-200 tabular-nums">{hud.cryoLeft.toFixed(1)}s</span>
            </div>
          )}

          {overdriveActive && (
            <div className="mt-2 pt-1.5 border-t border-white/10">
              <div className="flex items-center justify-between text-[11px] font-mono">
                <span className="font-bold text-amber-300">Overdrive</span>
                <span className="text-amber-200 tabular-nums">
                  {hud.overdriveLeft.toFixed(1)}s
                </span>
              </div>
              <div className="mt-1 h-1 w-full rounded-full bg-white/10 overflow-hidden">
                <div
                  className="h-full rounded-full bg-amber-400"
                  style={{ width: `${overdrivePct}%` }}
                />
              </div>
            </div>
          )}
        </div>
      </div>

      {/* TOP-CENTER: 3-Phase Boss Health & Stagger Bar */}
      {hud.boss && (
        <div className="absolute top-4 left-1/2 -translate-x-1/2 pointer-events-none w-[275px] sm:w-[360px]">
          <div className="hud-surface-strong rounded-xl px-3.5 py-2.5 w-full border-rose-500/40">
            <div className="flex items-center justify-between gap-2 text-xs">
              <div className="flex items-center gap-1.5 min-w-0">
                <Skull className="w-3.5 h-3.5 text-rose-400 shrink-0" />
                <span className="font-mono text-[10px] font-bold text-amber-300 shrink-0">
                  P{hud.boss.phase}
                </span>
                <span className="font-display font-bold text-white truncate">
                  {hud.boss.name}
                </span>
                {hud.boss.staggeredLeft > 0 ? (
                  <span className="text-[10px] font-mono font-bold text-amber-300 shrink-0">
                    · STAGGERED 1.5x
                  </span>
                ) : hud.boss.shielded ? (
                  <span className="text-[10px] font-mono font-semibold text-purple-300 shrink-0">
                    · Shielded
                  </span>
                ) : hud.boss.enraged ? (
                  <span className="text-[10px] font-mono font-semibold text-rose-400 shrink-0">
                    · Enraged
                  </span>
                ) : null}
              </div>
              <span className="font-mono text-[11px] text-rose-200 tabular-nums shrink-0">
                {Math.ceil(hud.boss.hp)}
              </span>
            </div>
            <div className="relative mt-1.5 h-1.5 w-full rounded-full bg-slate-950/90 overflow-hidden">
              <div
                className="h-full rounded-full transition-all duration-100"
                style={{
                  width: `${Math.max(0, Math.min(100, (hud.boss.hp / hud.boss.maxHp) * 100))}%`,
                  background: hud.boss.shielded
                    ? 'linear-gradient(90deg, #c084fc, #38bdf8)'
                    : hud.boss.poisonTicksLeft > 0
                    ? 'linear-gradient(90deg, #22c55e, #f43f5e)'
                    : 'linear-gradient(90deg, #f43f5e, #fb923c)',
                }}
              />
              <div className="absolute top-0 bottom-0 left-[30%] w-[1.5px] bg-white/50" />
              <div className="absolute top-0 bottom-0 left-[65%] w-[1.5px] bg-white/50" />
            </div>

            <div className="mt-1.5 flex items-center justify-between gap-2 text-[9px] font-mono text-slate-400">
              <span>{hud.boss.modifierTag}</span>
              <span>
                {hud.boss.staggeredLeft > 0
                  ? `Stun ${hud.boss.staggeredLeft.toFixed(1)}s`
                  : `Stagger ${Math.round((hud.boss.stagger / Math.max(1, hud.boss.maxStagger)) * 100)}%`}
              </span>
            </div>
            <div className="mt-0.5 h-1 w-full rounded-full bg-slate-950/90 overflow-hidden">
              <div
                className={`h-full rounded-full transition-all duration-100 ${
                  hud.boss.staggeredLeft > 0 ? 'bg-amber-300' : 'bg-amber-500/80'
                }`}
                style={{
                  width: `${
                    hud.boss.staggeredLeft > 0
                      ? Math.min(100, (hud.boss.staggeredLeft / 3.2) * 100)
                      : Math.min(100, (hud.boss.stagger / Math.max(1, hud.boss.maxStagger)) * 100)
                  }%`,
                }}
              />
            </div>
          </div>
        </div>
      )}

      {/* TOP-RIGHT: Minimal Utility Controls & Circular Mini-Radar */}
      <div className="absolute top-4 right-4 flex items-start gap-3 pointer-events-auto">
        <div className="hud-surface rounded-xl flex items-center divide-x divide-white/10 overflow-hidden">
          <button
            type="button"
            onClick={() => {
              if (document.pointerLockElement) {
                document.exitPointerLock?.();
              }
              onOpenSettings();
            }}
            title="Settings"
            className="hover:bg-white/10 text-slate-200 p-2.5 transition-colors cursor-pointer"
          >
            <Settings className="w-4 h-4 text-teal-300" />
          </button>
          <button
            type="button"
            onClick={onToggleMute}
            title={isMuted ? 'Unmute Audio' : 'Mute Audio'}
            className="hover:bg-white/10 text-slate-200 p-2.5 transition-colors cursor-pointer"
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
            title={isFullscreen ? 'Exit Fullscreen' : 'Enter Fullscreen'}
            className="hover:bg-white/10 text-slate-200 p-2.5 transition-colors cursor-pointer"
          >
            {isFullscreen ? (
              <Minimize2 className="w-4 h-4 text-slate-200" />
            ) : (
              <Maximize2 className="w-4 h-4 text-slate-200" />
            )}
          </button>
          <button
            type="button"
            onClick={() => {
              if (document.pointerLockElement) {
                document.exitPointerLock?.();
              }
              onPause();
            }}
            title="Pause Game"
            className="hover:bg-white/10 text-slate-200 p-2.5 transition-colors cursor-pointer"
          >
            <Pause className="w-4 h-4 text-amber-300" />
          </button>
        </div>

        {/* Circular Mini-Radar */}
        <button
          type="button"
          onClick={() => setRadarFullMap((v) => !v)}
          title="Toggle Radar Scale"
          className="hud-surface rounded-full p-1 relative w-26 h-26 sm:w-28 sm:h-28 shrink-0 cursor-pointer hover:border-teal-300/50 transition-colors"
        >
          <svg viewBox="-52 -52 104 104" className="w-full h-full">
            <defs>
              <clipPath id="radar-clip">
                <circle cx="0" cy="0" r="44" />
              </clipPath>
            </defs>

            <circle
              cx="0"
              cy="0"
              r="45"
              fill="rgba(7, 12, 22, 0.85)"
              stroke="rgba(148, 210, 235, 0.22)"
              strokeWidth="1"
            />

            <g clipPath="url(#radar-clip)">
              <circle
                cx={arenaCenterRx}
                cy={arenaCenterRy}
                r={arenaScreenR}
                fill="rgba(20, 46, 68, 0.35)"
                stroke="rgba(45, 212, 191, 0.58)"
                strokeWidth="1.2"
                strokeDasharray="3 2"
              />
              <polygon
                points="0,0 -18,-44 18,-44"
                fill="rgba(45, 212, 191, 0.11)"
              />

              {hud.radarBlips.map((b, idx) => {
                if (b.kind === 'portal' || b.kind === 'boss') return null;
                const rx = (b.dx * cosH - b.dz * sinH) * radarScale;
                const ry = (b.dx * sinH + b.dz * cosH) * radarScale;

                if (b.kind === 'golden') {
                  return (
                    <circle
                      key={`gd-${idx}`}
                      cx={rx}
                      cy={ry}
                      r="3.2"
                      fill="#fbbf24"
                      stroke="#ffffff"
                      strokeWidth="0.9"
                    />
                  );
                }

                if (b.kind === 'brute') {
                  return (
                    <circle
                      key={`br-${idx}`}
                      cx={rx}
                      cy={ry}
                      r="2.9"
                      fill="#fb923c"
                    />
                  );
                }

                if (b.kind === 'phantom') {
                  return (
                    <circle
                      key={`ph-${idx}`}
                      cx={rx}
                      cy={ry}
                      r="2.6"
                      fill="#e879f9"
                    />
                  );
                }

                if (b.kind === 'enemy') {
                  return (
                    <circle
                      key={`e-${idx}`}
                      cx={rx}
                      cy={ry}
                      r="2.3"
                      fill="#a3e635"
                    />
                  );
                }

                if (b.kind === 'pickup') {
                  return (
                    <circle
                      key={`pk-${idx}`}
                      cx={rx}
                      cy={ry}
                      r="2.1"
                      fill="#38bdf8"
                    />
                  );
                }

                if (b.kind === 'orb') {
                  return (
                    <circle
                      key={`o-${idx}`}
                      cx={rx}
                      cy={ry}
                      r="1.7"
                      fill="#fbbf24"
                    />
                  );
                }

                if (b.kind === 'healpad') {
                  return (
                    <circle
                      key={`hp-${idx}`}
                      cx={rx}
                      cy={ry}
                      r="2.5"
                      fill="#34d399"
                      stroke="#ecfdf5"
                      strokeWidth="0.8"
                    />
                  );
                }

                if (b.kind === 'jumppad') {
                  return (
                    <circle
                      key={`jp-${idx}`}
                      cx={rx}
                      cy={ry}
                      r="2.4"
                      fill="none"
                      stroke="#38bdf8"
                      strokeWidth="1.2"
                    />
                  );
                }

                if (
                  b.kind === 'shock_node' ||
                  b.kind === 'unstable_plate' ||
                  b.kind === 'cryo_vent' ||
                  b.kind === 'plasma_pod'
                ) {
                  const hazCol =
                    b.kind === 'shock_node'
                      ? '#22d3ee'
                      : b.kind === 'unstable_plate'
                      ? '#fb923c'
                      : b.kind === 'cryo_vent'
                      ? '#7dd3fc'
                      : '#4ade80';
                  return (
                    <rect
                      key={`hz-${idx}`}
                      x={rx - 1.9}
                      y={ry - 1.9}
                      width="3.8"
                      height="3.8"
                      transform={`rotate(45 ${rx} ${ry})`}
                      fill={hazCol}
                      stroke="#0f172a"
                      strokeWidth="0.7"
                    />
                  );
                }

                const obsR = Math.max(1.4, (b.radius ?? 1.6) * radarScale);
                return (
                  <circle
                    key={`h-${idx}`}
                    cx={rx}
                    cy={ry}
                    r={obsR}
                    fill="rgba(148, 163, 184, 0.38)"
                  />
                );
              })}
            </g>

            {/* Boss Marker */}
            {hud.radarBlips
              .filter((b) => b.kind === 'boss')
              .map((b, idx) => {
                const rx = (b.dx * cosH - b.dz * sinH) * radarScale;
                const ry = (b.dx * sinH + b.dz * cosH) * radarScale;
                const dist = Math.hypot(rx, ry);
                const clampedR = Math.min(dist, 40);
                const px = dist > 0.01 ? (rx / dist) * clampedR : 0;
                const py = dist > 0.01 ? (ry / dist) * clampedR : 0;
                return (
                  <g key={`boss-${idx}`} transform={`translate(${px}, ${py})`}>
                    <polygon
                      points="0,-5 5,0 0,5 -5,0"
                      fill="#f43f5e"
                      stroke="#fde047"
                      strokeWidth="1"
                    />
                  </g>
                );
              })}

            {cardinals.map((c) => {
              const cx = (c.wx * cosH - c.wz * sinH) * 47.6;
              const cy = (c.wx * sinH + c.wz * cosH) * 47.6;
              return (
                <text
                  key={c.label}
                  x={cx}
                  y={cy + 2.2}
                  textAnchor="middle"
                  fontSize="6"
                  fontWeight="700"
                  fontFamily="Oxanium, sans-serif"
                  fill={c.color}
                >
                  {c.label}
                </text>
              );
            })}

            <polygon points="0,-5 3.6,3.4 0,1.2 -3.6,3.4" fill="#ffffff" />
            <text
              x="0"
              y="39"
              textAnchor="middle"
              fontSize="5.5"
              fontFamily="JetBrains Mono, monospace"
              fill="rgba(226, 232, 240, 0.72)"
            >
              {radarFullMap ? 'FULL' : '110M'}
            </text>
          </svg>
        </button>
      </div>

      {showTouchControls && (
        <>
          {/* BOTTOM-LEFT: Virtual Movement Joystick */}
          <div className="absolute bottom-5 left-5 sm:bottom-7 sm:left-7 pointer-events-auto">
            <div
              ref={joyBaseRef}
              onPointerDown={(e) => {
                e.stopPropagation();
                e.currentTarget.setPointerCapture(e.pointerId);
                joyPointerId.current = e.pointerId;
                updateJoystick(e.clientX, e.clientY);
              }}
              onPointerMove={(e) => {
                if (joyPointerId.current === e.pointerId) {
                  e.stopPropagation();
                  updateJoystick(e.clientX, e.clientY);
                }
              }}
              onPointerUp={(e) => {
                if (joyPointerId.current === e.pointerId) {
                  e.stopPropagation();
                  resetJoystick();
                }
              }}
              onPointerCancel={resetJoystick}
              className="relative w-28 h-28 sm:w-32 sm:h-32 rounded-full cursor-grab active:cursor-grabbing flex items-center justify-center"
              style={{
                backgroundColor: 'rgba(7, 11, 20, 0.48)',
                border: '1.5px solid rgba(255, 255, 255, 0.16)',
              }}
            >
              <div className="absolute inset-3 rounded-full border border-white/10 pointer-events-none" />
              <div
                className="w-11 h-11 sm:w-12 sm:h-12 rounded-full pointer-events-none flex items-center justify-center will-change-transform"
                style={{
                  transform: `translate3d(${knobX}px, ${knobY}px, 0)`,
                  background:
                    'radial-gradient(circle at 35% 35%, rgba(94, 234, 212, 0.88), rgba(15, 118, 110, 0.82))',
                  border: '1.5px solid rgba(255, 255, 255, 0.6)',
                }}
              >
                <div className="w-2.5 h-2.5 rounded-full bg-white/80" />
              </div>
            </div>
          </div>

          {/* BOTTOM-RIGHT: Clean Combat Cluster */}
          <div className="absolute bottom-5 right-5 sm:bottom-7 sm:right-7 pointer-events-auto">
            <div className="relative w-48 h-48 sm:w-56 sm:h-56">
              {/* JUMP / AIR-DASH */}
              <button
                type="button"
                onPointerDown={(e) => {
                  e.stopPropagation();
                  onLeap();
                }}
                className={`absolute top-3 left-3 w-12 h-12 sm:w-13 sm:h-13 rounded-full hud-surface active:scale-95 transition-transform duration-100 flex flex-col items-center justify-center cursor-pointer ${
                  hud.isAirborne && hud.airDashReady
                    ? 'border-sky-300/80'
                    : 'hover:border-teal-300/60'
                }`}
              >
                <ArrowUp
                  className={`w-4 h-4 ${
                    hud.isAirborne && hud.airDashReady ? 'text-sky-300' : 'text-teal-300'
                  }`}
                />
                <span className="font-display text-[9px] font-bold text-white leading-none mt-0.5">
                  {hud.isAirborne && hud.airDashReady ? 'DASH' : 'JUMP'}
                </span>
              </button>

              {/* PHASE */}
              <button
                type="button"
                onPointerDown={(e) => {
                  e.stopPropagation();
                  onPhase();
                }}
                className={`absolute top-0 left-18 sm:left-21 w-12 h-12 sm:w-13 sm:h-13 rounded-full hud-surface active:scale-95 transition-transform duration-100 flex flex-col items-center justify-center cursor-pointer ${
                  hud.phaseActive
                    ? 'border-cyan-300 bg-cyan-950/70'
                    : phaseReady
                    ? 'hover:border-cyan-300/60'
                    : 'opacity-70'
                }`}
              >
                <svg
                  className="absolute inset-0 w-full h-full -rotate-90 pointer-events-none"
                  viewBox="0 0 50 50"
                >
                  <circle
                    cx="25"
                    cy="25"
                    r="22"
                    fill="none"
                    stroke={hud.phaseActive ? '#22d3ee' : 'rgba(56,189,248,0.6)'}
                    strokeWidth="2.4"
                    strokeDasharray={phaseCirc}
                    strokeDashoffset={phaseOffset}
                  />
                </svg>
                <Ghost
                  className={`w-4 h-4 ${
                    hud.phaseActive ? 'text-cyan-200' : 'text-sky-300'
                  }`}
                />
                <span className="font-display text-[9px] font-bold text-white leading-none mt-0.5">
                  {hud.phaseActive
                    ? `${hud.phaseDurationLeft.toFixed(1)}s`
                    : hud.phaseCooldown > 0
                    ? `${Math.ceil(hud.phaseCooldown)}s`
                    : 'PHASE'}
                </span>
              </button>

              {/* SPRINT */}
              <button
                type="button"
                onPointerDown={(e) => {
                  e.stopPropagation();
                  try {
                    e.currentTarget.setPointerCapture?.(e.pointerId);
                  } catch {
                    // Ignore
                  }
                  inputRef.current.boost = true;
                }}
                onPointerUp={(e) => {
                  e.stopPropagation();
                  inputRef.current.boost = false;
                }}
                onPointerCancel={() => {
                  inputRef.current.boost = false;
                }}
                onLostPointerCapture={() => {
                  inputRef.current.boost = false;
                }}
                className={`absolute top-4 right-1 w-14 h-14 sm:w-15 sm:h-15 rounded-full active:scale-95 transition-transform duration-100 flex flex-col items-center justify-center cursor-pointer ${
                  kbMirror.boost ? 'scale-95' : ''
                }`}
                style={{
                  background:
                    'radial-gradient(circle at 35% 30%, rgba(245, 158, 11, 0.85), rgba(180, 83, 9, 0.82))',
                  border: '1.5px solid rgba(254, 243, 199, 0.55)',
                }}
              >
                <svg
                  className="absolute -inset-1 w-[calc(100%+8px)] h-[calc(100%+8px)] -rotate-90 pointer-events-none"
                  viewBox="0 0 56 56"
                >
                  <circle
                    cx="28"
                    cy="28"
                    r="25"
                    fill="none"
                    stroke="rgba(255,255,255,0.2)"
                    strokeWidth="2.4"
                  />
                  <circle
                    cx="28"
                    cy="28"
                    r="25"
                    fill="none"
                    stroke="#fef3c7"
                    strokeWidth="2.4"
                    strokeDasharray={boostCirc}
                    strokeDashoffset={boostOffset}
                    strokeLinecap="round"
                  />
                </svg>
                <Zap className="w-4 h-4 text-amber-50 fill-amber-100" />
                <span className="font-display text-[9px] font-bold text-white leading-none mt-0.5">
                  SPRINT
                </span>
              </button>

              {/* WEAPON MODE TOGGLE */}
              <button
                type="button"
                onPointerDown={(e) => {
                  e.stopPropagation();
                  onToggleWeapon();
                }}
                className={`absolute bottom-2 left-5 sm:left-7 w-13 h-13 sm:w-14 sm:h-14 rounded-full hud-surface active:scale-95 transition-transform duration-100 flex flex-col items-center justify-center cursor-pointer ${weaponMeta.borderClass}`}
              >
                {renderWeaponIcon(hud.weaponMode, `w-4 h-4 ${weaponMeta.textClass}`)}
                <span
                  className={`font-display text-[8px] font-bold leading-none mt-0.5 ${weaponMeta.textClass}`}
                >
                  {weaponMeta.label}
                </span>
              </button>

              {/* ALT-FIRE ARC PULSE (Touch Button) */}
              <button
                type="button"
                onPointerDown={(e) => {
                  e.stopPropagation();
                  onAltFire();
                }}
                className={`absolute bottom-17 left-0 w-11 h-11 rounded-full hud-surface active:scale-95 transition-transform duration-100 flex flex-col items-center justify-center cursor-pointer ${
                  hud.altFireCooldown <= 0 ? 'border-cyan-300/80' : 'opacity-65'
                }`}
              >
                <Zap className="w-3.5 h-3.5 text-cyan-300" />
                <span className="font-display text-[8px] font-bold text-white leading-none mt-0.5">
                  {hud.altFireCooldown > 0
                    ? `${hud.altFireCooldown.toFixed(1)}`
                    : 'PULSE'}
                </span>
              </button>

              {/* SLIDE / AIR SLAM (Touch Button) */}
              <button
                type="button"
                onPointerDown={(e) => {
                  e.stopPropagation();
                  onSlam();
                }}
                className={`absolute top-16 right-16 w-11 h-11 rounded-full hud-surface active:scale-95 transition-transform duration-100 flex flex-col items-center justify-center cursor-pointer ${
                  hud.isAirborne || hud.slideCooldown <= 0
                    ? 'border-amber-300/75'
                    : 'opacity-65'
                }`}
              >
                <span className="font-display text-[8px] font-extrabold text-amber-300 leading-none">
                  {hud.isAirborne ? 'SLAM' : 'SLIDE'}
                </span>
              </button>

              {/* PRIMARY FIRE TRIGGER (Hold + Drag to Aim & Fire Simultaneously) */}
              <button
                type="button"
                onPointerDown={(e) => {
                  e.stopPropagation();
                  try {
                    e.currentTarget.setPointerCapture?.(e.pointerId);
                  } catch {
                    // Ignore
                  }
                  firePointerId.current = e.pointerId;
                  lastFirePos.current = { x: e.clientX, y: e.clientY };
                  inputRef.current.shootHeld = true;
                  inputRef.current.shootQueued = true;
                }}
                onPointerMove={(e) => {
                  if (firePointerId.current === e.pointerId) {
                    e.stopPropagation();
                    const dx = e.clientX - lastFirePos.current.x;
                    const dy = e.clientY - lastFirePos.current.y;
                    lastFirePos.current = { x: e.clientX, y: e.clientY };
                    const mult = e.pointerType === 'mouse' ? 1 : settings.touchSensitivity;
                    inputRef.current.lookDeltaX += dx * mult;
                    inputRef.current.lookDeltaY += dy * mult;
                  }
                }}
                onPointerUp={(e) => {
                  e.stopPropagation();
                  if (firePointerId.current === e.pointerId) {
                    firePointerId.current = null;
                  }
                  inputRef.current.shootHeld = false;
                }}
                onPointerCancel={(e) => {
                  if (firePointerId.current === e.pointerId) {
                    firePointerId.current = null;
                  }
                  inputRef.current.shootHeld = false;
                }}
                onLostPointerCapture={(e) => {
                  if (firePointerId.current === e.pointerId) {
                    firePointerId.current = null;
                    inputRef.current.shootHeld = false;
                  }
                }}
                className={`absolute bottom-0 right-0 w-18 h-18 sm:w-20 sm:h-20 rounded-full active:scale-95 transition-transform duration-100 flex flex-col items-center justify-center cursor-pointer ${
                  kbMirror.fire ? 'scale-95' : ''
                }`}
                style={{
                  background: weaponMeta.bgGrad,
                  border: '2px solid rgba(255, 255, 255, 0.72)',
                }}
              >
                {renderWeaponIcon(hud.weaponMode, 'w-5 h-5 text-white')}
                <span className="font-display text-xs font-extrabold tracking-wider text-white mt-0.5">
                  FIRE
                </span>
              </button>
            </div>
          </div>
        </>
      )}

      {/* BOTTOM-CENTER: Compact 4-Weapon Tactical Dock + Arc Pulse Status */}
      <div className="hidden sm:flex absolute bottom-4 left-1/2 -translate-x-1/2 items-center gap-2 pointer-events-auto">
        <div className="hud-surface rounded-xl p-1 flex items-center gap-1">
          {WEAPON_ORDER.map((mode, idx) => {
            const meta = WEAPON_META[mode];
            const active = hud.weaponMode === mode;
            const rank = hud.weaponLevels[mode] ?? 1;
            return (
              <button
                key={mode}
                type="button"
                onClick={() => onSelectWeapon(mode)}
                className={`px-2.5 py-1.5 rounded-lg flex items-center gap-1.5 text-[10px] font-display font-bold tracking-wide transition-colors cursor-pointer whitespace-nowrap ${
                  active
                    ? `bg-white/12 ${meta.textClass} border ${meta.borderClass}`
                    : 'text-slate-400 hover:text-slate-200 hover:bg-white/5 border border-transparent'
                }`}
              >
                <span className="font-mono text-[9px] opacity-75">{idx + 1}</span>
                {renderWeaponIcon(mode, 'w-3 h-3')}
                <span>{meta.label}</span>
                <span className="font-mono text-[8px] opacity-75">L{rank}</span>
              </button>
            );
          })}
        </div>

        <button
          type="button"
          onClick={onAltFire}
          title="Arc Pulse (Right-Click or R)"
          className={`hud-surface rounded-xl px-3 py-2 flex items-center gap-1.5 text-[10px] font-display font-bold tracking-wide cursor-pointer whitespace-nowrap transition-colors ${
            hud.altFireCooldown <= 0
              ? 'text-cyan-300 border-cyan-400/50 hover:bg-white/10'
              : 'text-slate-400 opacity-75'
          }`}
        >
          <Zap className="w-3 h-3" />
          <span>
            {hud.altFireCooldown > 0
              ? `PULSE ${hud.altFireCooldown.toFixed(1)}s`
              : 'PULSE [RMB]'}
          </span>
        </button>

        <button
          type="button"
          onClick={onSnort}
          title="Tactical Snort Shockwave (V)"
          className={`hud-surface rounded-xl px-3 py-2 flex items-center gap-1.5 text-[10px] font-display font-bold tracking-wide cursor-pointer whitespace-nowrap transition-colors ${
            hud.snortCooldown <= 0
              ? 'text-amber-300 border-amber-400/50 hover:bg-white/10'
              : 'text-slate-400 opacity-75'
          }`}
        >
          <Wind className="w-3 h-3" />
          <span>
            {hud.snortCooldown > 0
              ? `SNORT ${hud.snortCooldown.toFixed(1)}s`
              : 'SNORT [V]'}
          </span>
        </button>
      </div>
    </div>
  );
};

export const FreeFireHud = memo(FreeFireHudBase);
