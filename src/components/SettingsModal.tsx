import React, { memo, useEffect, useState } from 'react';
import { RotateCcw, SlidersHorizontal, X } from 'lucide-react';
import { BEAM_PALETTES } from '../game/meta';
import {
  CONTROL_ACTION_LABELS,
  cloneDefaultSettings,
  formatKeyCode,
} from '../game/settings';
import {
  BeamColorId,
  ControlAction,
  GameSettings,
  SprintMode,
  TouchControlsMode,
} from '../game/types';

interface SettingsModalProps {
  open: boolean;
  settings: GameSettings;
  onChange: (next: GameSettings) => void;
  onClose: () => void;
}

type SettingsTab = 'sensitivity' | 'controls';

const CONTROL_ORDER: ControlAction[] = [
  'moveForward',
  'moveBackward',
  'moveLeft',
  'moveRight',
  'sprint',
  'jump',
  'phase',
  'fire',
  'swapWeapon',
];

const SettingsModalBase: React.FC<SettingsModalProps> = ({
  open,
  settings,
  onChange,
  onClose,
}) => {
  const [tab, setTab] = useState<SettingsTab>('sensitivity');
  const [listeningAction, setListeningAction] = useState<ControlAction | null>(
    null
  );

  useEffect(() => {
    if (!open) {
      setListeningAction(null);
      return;
    }

    const handleKeyDown = (e: KeyboardEvent) => {
      if (listeningAction) {
        e.preventDefault();
        e.stopPropagation();

        if (e.code === 'Escape') {
          setListeningAction(null);
          return;
        }

        const prevCode = settings.keyBindings[listeningAction];
        const nextBindings = { ...settings.keyBindings };

        // Swap cleanly if another action already uses this key
        for (const action of CONTROL_ORDER) {
          if (action !== listeningAction && nextBindings[action] === e.code) {
            nextBindings[action] = prevCode;
          }
        }
        nextBindings[listeningAction] = e.code;

        onChange({
          ...settings,
          keyBindings: nextBindings,
        });
        setListeningAction(null);
        return;
      }

      if (e.code === 'Escape') {
        e.preventDefault();
        e.stopPropagation();
        onClose();
      }
    };

    window.addEventListener('keydown', handleKeyDown, true);
    return () => {
      window.removeEventListener('keydown', handleKeyDown, true);
    };
  }, [open, listeningAction, settings, onChange, onClose]);

  if (!open) return null;

  const updateField = <K extends keyof GameSettings>(
    key: K,
    value: GameSettings[K]
  ) => {
    onChange({ ...settings, [key]: value });
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/75"
      onClick={(e) => {
        if (e.target === e.currentTarget) {
          setListeningAction(null);
          onClose();
        }
      }}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="settings-modal-title"
        className="hud-surface-strong rounded-2xl w-full max-w-xl max-h-[90vh] flex flex-col overflow-hidden"
      >
        {/* Header */}
        <div className="flex items-center justify-between gap-4 px-6 py-4 border-b border-white/10">
          <div className="flex items-center gap-2.5 min-w-0">
            <SlidersHorizontal className="w-4 h-4 text-teal-300 shrink-0" />
            <h2
              id="settings-modal-title"
              className="font-display text-lg font-bold text-white truncate"
            >
              Settings
            </h2>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Close Settings"
            className="w-10 h-10 rounded-lg hover:bg-white/10 text-slate-300 hover:text-white flex items-center justify-center transition-colors cursor-pointer shrink-0"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Segmented Tabs */}
        <div className="px-6 pt-4">
          <div className="grid grid-cols-2 gap-1 p-1 rounded-xl bg-slate-900/90 border border-white/10">
            <button
              type="button"
              onClick={() => {
                setListeningAction(null);
                setTab('sensitivity');
              }}
              className={`min-h-[40px] px-4 py-2 rounded-lg font-display text-xs font-bold tracking-wide transition-colors cursor-pointer whitespace-nowrap ${
                tab === 'sensitivity'
                  ? 'bg-teal-400 text-slate-950'
                  : 'text-slate-300 hover:text-white'
              }`}
            >
              Screen Sensitivity
            </button>
            <button
              type="button"
              onClick={() => {
                setListeningAction(null);
                setTab('controls');
              }}
              className={`min-h-[40px] px-4 py-2 rounded-lg font-display text-xs font-bold tracking-wide transition-colors cursor-pointer whitespace-nowrap ${
                tab === 'controls'
                  ? 'bg-teal-400 text-slate-950'
                  : 'text-slate-300 hover:text-white'
              }`}
            >
              Controls &amp; Keybinds
            </button>
          </div>
        </div>

        {/* Body */}
        <div className="p-6 overflow-y-auto prompt-scroll space-y-5">
          {tab === 'sensitivity' ? (
            <>
              <div>
                <div className="flex items-center justify-between text-sm mb-2">
                  <label
                    htmlFor="sens-main"
                    className="font-medium text-slate-200"
                  >
                    Mouse &amp; Look Sensitivity
                  </label>
                  <span className="font-mono text-xs font-semibold text-teal-300 tabular-nums">
                    {settings.sensitivity.toFixed(2)}x
                  </span>
                </div>
                <input
                  id="sens-main"
                  type="range"
                  min={0.2}
                  max={3.0}
                  step={0.05}
                  value={settings.sensitivity}
                  onChange={(e) =>
                    updateField('sensitivity', parseFloat(e.target.value))
                  }
                  className="w-full accent-teal-400 cursor-pointer h-2 rounded-lg bg-slate-800"
                />
                <div className="flex justify-between text-[11px] text-slate-400 mt-1">
                  <span>Precise (0.20x)</span>
                  <span>Balanced (1.00x)</span>
                  <span>Fast (3.00x)</span>
                </div>
              </div>

              <div>
                <div className="flex items-center justify-between text-sm mb-2">
                  <label
                    htmlFor="sens-vertical"
                    className="font-medium text-slate-200"
                  >
                    Vertical Pitch Ratio
                  </label>
                  <span className="font-mono text-xs font-semibold text-teal-300 tabular-nums">
                    {settings.verticalSensRatio.toFixed(2)}x
                  </span>
                </div>
                <input
                  id="sens-vertical"
                  type="range"
                  min={0.4}
                  max={1.5}
                  step={0.05}
                  value={settings.verticalSensRatio}
                  onChange={(e) =>
                    updateField('verticalSensRatio', parseFloat(e.target.value))
                  }
                  className="w-full accent-teal-400 cursor-pointer h-2 rounded-lg bg-slate-800"
                />
              </div>

              <div>
                <div className="flex items-center justify-between text-sm mb-2">
                  <label
                    htmlFor="sens-touch"
                    className="font-medium text-slate-200"
                  >
                    Touch / Drag Look Multiplier
                  </label>
                  <span className="font-mono text-xs font-semibold text-teal-300 tabular-nums">
                    {settings.touchSensitivity.toFixed(1)}x
                  </span>
                </div>
                <input
                  id="sens-touch"
                  type="range"
                  min={0.4}
                  max={3.0}
                  step={0.1}
                  value={settings.touchSensitivity}
                  onChange={(e) =>
                    updateField('touchSensitivity', parseFloat(e.target.value))
                  }
                  className="w-full accent-teal-400 cursor-pointer h-2 rounded-lg bg-slate-800"
                />
              </div>

              <div>
                <div className="flex items-center justify-between text-sm mb-2">
                  <label
                    htmlFor="sens-smooth"
                    className="font-medium text-slate-200"
                  >
                    Look Smoothing
                  </label>
                  <span className="font-mono text-xs font-semibold text-teal-300 tabular-nums">
                    {Math.round(settings.lookSmoothing * 100)}%
                  </span>
                </div>
                <input
                  id="sens-smooth"
                  type="range"
                  min={0}
                  max={1}
                  step={0.05}
                  value={settings.lookSmoothing}
                  onChange={(e) =>
                    updateField('lookSmoothing', parseFloat(e.target.value))
                  }
                  className="w-full accent-teal-400 cursor-pointer h-2 rounded-lg bg-slate-800"
                />
              </div>

              <div>
                <div className="flex items-center justify-between text-sm mb-2">
                  <label
                    htmlFor="sens-fov"
                    className="font-medium text-slate-200"
                  >
                    Field of View
                  </label>
                  <span className="font-mono text-xs font-semibold text-teal-300 tabular-nums">
                    {settings.fov}°
                  </span>
                </div>
                <input
                  id="sens-fov"
                  type="range"
                  min={60}
                  max={105}
                  step={1}
                  value={settings.fov}
                  onChange={(e) =>
                    updateField('fov', parseInt(e.target.value, 10))
                  }
                  className="w-full accent-teal-400 cursor-pointer h-2 rounded-lg bg-slate-800"
                />
              </div>

              <div>
                <div className="flex items-center justify-between text-sm mb-2">
                  <label
                    htmlFor="sens-shake"
                    className="font-medium text-slate-200"
                  >
                    Screen Shake Intensity
                  </label>
                  <span className="font-mono text-xs font-semibold text-teal-300 tabular-nums">
                    {Math.round(settings.screenShake * 100)}%
                  </span>
                </div>
                <input
                  id="sens-shake"
                  type="range"
                  min={0}
                  max={1.5}
                  step={0.05}
                  value={settings.screenShake}
                  onChange={(e) =>
                    updateField('screenShake', parseFloat(e.target.value))
                  }
                  className="w-full accent-teal-400 cursor-pointer h-2 rounded-lg bg-slate-800"
                />
              </div>

              <div className="pt-2 border-t border-white/10">
                <div className="text-sm font-medium text-slate-200 mb-2">
                  Laser Beam Spectrum
                </div>
                <div className="grid grid-cols-3 sm:grid-cols-6 gap-2">
                  {(Object.keys(BEAM_PALETTES) as BeamColorId[]).map((id) => {
                    const pal = BEAM_PALETTES[id];
                    const active = settings.beamColor === id;
                    return (
                      <button
                        key={id}
                        type="button"
                        onClick={() => updateField('beamColor', id)}
                        className={`px-2 py-2 rounded-lg border text-[11px] font-display font-bold flex flex-col items-center gap-1.5 transition-colors cursor-pointer ${
                          active
                            ? 'bg-slate-800 border-teal-400 text-white'
                            : 'bg-white/5 border-white/10 text-slate-300 hover:bg-white/10'
                        }`}
                      >
                        <span
                          className="w-5 h-5 rounded-full border border-white/30"
                          style={{
                            background:
                              id === 'prism'
                                ? 'linear-gradient(135deg, #22d3ee, #e879f9, #fbbf24)'
                                : pal.cssColor,
                          }}
                        />
                        <span className="truncate max-w-full">
                          {pal.label.split(' ')[1] ?? pal.label}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="pt-2 border-t border-white/10 space-y-3">
                <div className="flex items-center justify-between gap-4">
                  <div>
                    <div className="text-sm font-medium text-slate-200">
                      Invert Vertical Look
                    </div>
                    <div className="text-xs text-slate-400">
                      Flip up and down camera pitch input
                    </div>
                  </div>
                  <button
                    type="button"
                    role="switch"
                    aria-checked={settings.invertY}
                    onClick={() => updateField('invertY', !settings.invertY)}
                    className={`min-h-[40px] px-4 rounded-lg text-xs font-display font-bold transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                      settings.invertY
                        ? 'bg-teal-400 text-slate-950'
                        : 'bg-white/5 text-slate-300 border border-white/12 hover:bg-white/10'
                    }`}
                  >
                    {settings.invertY ? 'Inverted' : 'Standard'}
                  </button>
                </div>

                <div className="flex items-center justify-between gap-4">
                  <div>
                    <div className="text-sm font-medium text-slate-200">
                      Subtle Aim Magnetism
                    </div>
                    <div className="text-xs text-slate-400">
                      Gentle reticle snap toward nearby mutants
                    </div>
                  </div>
                  <button
                    type="button"
                    role="switch"
                    aria-checked={settings.aimAssist}
                    onClick={() => updateField('aimAssist', !settings.aimAssist)}
                    className={`min-h-[40px] px-4 rounded-lg text-xs font-display font-bold transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                      settings.aimAssist
                        ? 'bg-teal-400 text-slate-950'
                        : 'bg-white/5 text-slate-300 border border-white/12 hover:bg-white/10'
                    }`}
                  >
                    {settings.aimAssist ? 'Assisted' : 'Pure Manual'}
                  </button>
                </div>

                <div className="flex items-center justify-between gap-4">
                  <div>
                    <div className="text-sm font-medium text-slate-200">
                      Floating Damage Numbers
                    </div>
                    <div className="text-xs text-slate-400">
                      Show world-space hit &amp; crit numbers
                    </div>
                  </div>
                  <button
                    type="button"
                    role="switch"
                    aria-checked={settings.showDamageNumbers}
                    onClick={() =>
                      updateField('showDamageNumbers', !settings.showDamageNumbers)
                    }
                    className={`min-h-[40px] px-4 rounded-lg text-xs font-display font-bold transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                      settings.showDamageNumbers
                        ? 'bg-teal-400 text-slate-950'
                        : 'bg-white/5 text-slate-300 border border-white/12 hover:bg-white/10'
                    }`}
                  >
                    {settings.showDamageNumbers ? 'Shown' : 'Hidden'}
                  </button>
                </div>

                <div className="flex items-center justify-between gap-4">
                  <div>
                    <div className="text-sm font-medium text-slate-200">
                      Retro CRT Scanlines
                    </div>
                    <div className="text-xs text-slate-400">
                      Classic arcade phosphor overlay
                    </div>
                  </div>
                  <button
                    type="button"
                    role="switch"
                    aria-checked={settings.crtFilter}
                    onClick={() => updateField('crtFilter', !settings.crtFilter)}
                    className={`min-h-[40px] px-4 rounded-lg text-xs font-display font-bold transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                      settings.crtFilter
                        ? 'bg-teal-400 text-slate-950'
                        : 'bg-white/5 text-slate-300 border border-white/12 hover:bg-white/10'
                    }`}
                  >
                    {settings.crtFilter ? 'Enabled' : 'Off'}
                  </button>
                </div>
              </div>
            </>
          ) : (
            <>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <div className="text-xs font-medium text-slate-300 mb-2">
                    Sprint Input
                  </div>
                  <div className="grid grid-cols-2 gap-1 p-1 rounded-xl bg-slate-900/90 border border-white/10">
                    {(['hold', 'toggle'] as SprintMode[]).map((mode) => (
                      <button
                        key={mode}
                        type="button"
                        onClick={() => updateField('sprintMode', mode)}
                        className={`min-h-[40px] px-3 rounded-lg text-xs font-semibold capitalize transition-colors cursor-pointer whitespace-nowrap ${
                          settings.sprintMode === mode
                            ? 'bg-teal-400 text-slate-950'
                            : 'text-slate-300 hover:text-white'
                        }`}
                      >
                        {mode}
                      </button>
                    ))}
                  </div>
                </div>

                <div>
                  <div className="text-xs font-medium text-slate-300 mb-2">
                    On-Screen Touch Buttons
                  </div>
                  <div className="grid grid-cols-3 gap-1 p-1 rounded-xl bg-slate-900/90 border border-white/10">
                    {(
                      [
                        { id: 'auto', label: 'Auto' },
                        { id: 'always', label: 'Show' },
                        { id: 'hidden', label: 'Hide' },
                      ] as { id: TouchControlsMode; label: string }[]
                    ).map((opt) => (
                      <button
                        key={opt.id}
                        type="button"
                        onClick={() => updateField('touchControls', opt.id)}
                        className={`min-h-[40px] px-2 rounded-lg text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap ${
                          settings.touchControls === opt.id
                            ? 'bg-teal-400 text-slate-950'
                            : 'text-slate-300 hover:text-white'
                        }`}
                      >
                        {opt.label}
                      </button>
                    ))}
                  </div>
                </div>
              </div>

              <div className="pt-3 border-t border-white/10 flex items-center justify-between gap-4">
                <div>
                  <div className="text-sm font-medium text-slate-200">
                    Pointer Lock Aim
                  </div>
                  <div className="text-xs text-slate-400">
                    Lock mouse cursor to center when clicking viewport
                  </div>
                </div>
                <button
                  type="button"
                  role="switch"
                  aria-checked={settings.pointerLock}
                  onClick={() => updateField('pointerLock', !settings.pointerLock)}
                  className={`min-h-[40px] px-4 rounded-lg text-xs font-display font-bold transition-colors cursor-pointer whitespace-nowrap ${
                    settings.pointerLock
                      ? 'bg-teal-400 text-slate-950'
                      : 'bg-white/5 text-slate-300 border border-white/12 hover:bg-white/10'
                  }`}
                >
                  {settings.pointerLock ? 'Locked Cursor' : 'Off (Free Aim)'}
                </button>
              </div>

              <div className="pt-3 border-t border-white/10">
                <div className="flex items-center justify-between mb-3">
                  <div className="text-xs font-medium text-slate-300">
                    Keyboard Bindings
                  </div>
                  <div className="text-[11px] text-slate-400">
                    {listeningAction
                      ? 'Press any key (Esc to cancel)'
                      : 'Click a key to rebind'}
                  </div>
                </div>

                <div className="divide-y divide-white/8">
                  {CONTROL_ORDER.map((action) => {
                    const isListening = listeningAction === action;
                    const code = settings.keyBindings[action];
                    return (
                      <div
                        key={action}
                        className="py-2 flex items-center justify-between gap-4"
                      >
                        <span className="text-sm text-slate-200">
                          {CONTROL_ACTION_LABELS[action]}
                        </span>
                        <button
                          type="button"
                          onClick={() =>
                            setListeningAction(isListening ? null : action)
                          }
                          className={`min-w-[104px] min-h-[40px] px-3.5 rounded-lg font-mono text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap ${
                            isListening
                              ? 'bg-amber-400 text-slate-950'
                              : 'bg-white/6 hover:bg-white/12 text-white border border-white/12'
                          }`}
                        >
                          {isListening ? 'Press Key...' : formatKeyCode(code)}
                        </button>
                      </div>
                    );
                  })}
                </div>
              </div>
            </>
          )}
        </div>

        {/* Footer */}
        <div className="px-6 py-4 border-t border-white/10 flex items-center justify-between gap-3">
          <button
            type="button"
            onClick={() => {
              setListeningAction(null);
              onChange(cloneDefaultSettings());
            }}
            className="min-h-[42px] px-4 rounded-xl bg-white/5 hover:bg-white/10 text-slate-200 border border-white/12 text-xs font-semibold flex items-center gap-2 transition-colors cursor-pointer whitespace-nowrap"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            <span>Reset Defaults</span>
          </button>

          <button
            type="button"
            onClick={() => {
              setListeningAction(null);
              onClose();
            }}
            className="min-h-[42px] px-6 rounded-xl bg-teal-400 hover:bg-teal-300 text-slate-950 font-display text-sm font-bold transition-colors cursor-pointer whitespace-nowrap"
          >
            Done
          </button>
        </div>
      </div>
    </div>
  );
};

export const SettingsModal = memo(SettingsModalBase);
