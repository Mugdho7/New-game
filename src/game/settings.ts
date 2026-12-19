import { ControlAction, GameSettings, KeyBindings } from './types';

const STORAGE_KEY = 'oneiria_fps_settings_v1';

export const DEFAULT_KEY_BINDINGS: KeyBindings = {
  moveForward: 'KeyW',
  moveBackward: 'KeyS',
  moveLeft: 'KeyA',
  moveRight: 'KeyD',
  sprint: 'ShiftLeft',
  jump: 'Space',
  phase: 'KeyE',
  fire: 'KeyF',
  swapWeapon: 'KeyQ',
};

export const DEFAULT_SETTINGS: GameSettings = {
  sensitivity: 1.0,
  verticalSensRatio: 0.85,
  touchSensitivity: 1.4,
  invertY: false,
  lookSmoothing: 0.15,
  fov: 74,
  pointerLock: false,
  sprintMode: 'hold',
  touchControls: 'auto',
  screenShake: 1.0,
  aimAssist: false,
  showDamageNumbers: true,
  crtFilter: false,
  beamColor: 'cyan',
  keyBindings: { ...DEFAULT_KEY_BINDINGS },
};

export const CONTROL_ACTION_LABELS: Record<ControlAction, string> = {
  moveForward: 'Move Forward',
  moveBackward: 'Move Backward',
  moveLeft: 'Strafe Left',
  moveRight: 'Strafe Right',
  sprint: 'Sprint',
  jump: 'Jump',
  phase: 'Phase Shift',
  fire: 'Fire Weapon',
  swapWeapon: 'Swap Weapon',
};

export function formatKeyCode(code: string): string {
  if (!code) return 'Unbound';
  if (code.startsWith('Key')) return code.slice(3);
  if (code.startsWith('Digit')) return code.slice(5);
  switch (code) {
    case 'Space':
      return 'Space';
    case 'ShiftLeft':
    case 'ShiftRight':
      return 'Shift';
    case 'ControlLeft':
    case 'ControlRight':
      return 'Ctrl';
    case 'AltLeft':
    case 'AltRight':
      return 'Alt';
    case 'ArrowUp':
      return 'Up';
    case 'ArrowDown':
      return 'Down';
    case 'ArrowLeft':
      return 'Left';
    case 'ArrowRight':
      return 'Right';
    case 'Tab':
      return 'Tab';
    case 'Enter':
      return 'Enter';
    default:
      return code;
  }
}

function clamp(v: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, v));
}

export function loadSettings(): GameSettings {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return cloneDefaultSettings();
    const parsed = JSON.parse(raw) as Partial<GameSettings>;
    const validBeam =
      parsed.beamColor === 'cyan' ||
      parsed.beamColor === 'crimson' ||
      parsed.beamColor === 'acid' ||
      parsed.beamColor === 'violet' ||
      parsed.beamColor === 'solar' ||
      parsed.beamColor === 'prism'
        ? parsed.beamColor
        : 'cyan';
    return {
      sensitivity: clamp(Number(parsed.sensitivity ?? DEFAULT_SETTINGS.sensitivity), 0.2, 3.0),
      verticalSensRatio: clamp(
        Number(parsed.verticalSensRatio ?? DEFAULT_SETTINGS.verticalSensRatio),
        0.4,
        1.5
      ),
      touchSensitivity: clamp(
        Number(parsed.touchSensitivity ?? DEFAULT_SETTINGS.touchSensitivity),
        0.4,
        3.0
      ),
      invertY: Boolean(parsed.invertY),
      lookSmoothing: clamp(
        Number(parsed.lookSmoothing ?? DEFAULT_SETTINGS.lookSmoothing),
        0,
        1
      ),
      fov: clamp(Math.round(Number(parsed.fov ?? DEFAULT_SETTINGS.fov)), 60, 105),
      pointerLock: Boolean(parsed.pointerLock),
      sprintMode: parsed.sprintMode === 'toggle' ? 'toggle' : 'hold',
      touchControls:
        parsed.touchControls === 'always' || parsed.touchControls === 'hidden'
          ? parsed.touchControls
          : 'auto',
      screenShake: clamp(Number(parsed.screenShake ?? DEFAULT_SETTINGS.screenShake), 0, 1.5),
      aimAssist: Boolean(parsed.aimAssist),
      showDamageNumbers:
        parsed.showDamageNumbers === undefined ? true : Boolean(parsed.showDamageNumbers),
      crtFilter: Boolean(parsed.crtFilter),
      beamColor: validBeam,
      keyBindings: {
        ...DEFAULT_KEY_BINDINGS,
        ...(parsed.keyBindings ?? {}),
      },
    };
  } catch {
    return cloneDefaultSettings();
  }
}

export function saveSettings(settings: GameSettings): void {
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(settings));
  } catch {
    // Ignore storage quota or sandbox restriction
  }
}

export function cloneDefaultSettings(): GameSettings {
  return {
    ...DEFAULT_SETTINGS,
    keyBindings: { ...DEFAULT_KEY_BINDINGS },
  };
}
