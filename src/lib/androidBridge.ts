// Capability detection for PWA / Android WebView / Capacitor bridge readiness

export interface BridgeCapability {
  id: string;
  label: string;
  status: 'ready' | 'permission' | 'native_only' | 'unavailable';
  detail: string;
}

interface ShamboAndroidNativeBridge {
  isAvailable?: () => boolean;
  isDefaultLauncher?: () => boolean;
  requestDefaultLauncher?: () => string;
  openHomeSettings?: () => void;
}

function getNativeBridge(): ShamboAndroidNativeBridge | null {
  if (typeof window === 'undefined') return null;
  const candidate = (window as unknown as { ShamboAndroid?: ShamboAndroidNativeBridge }).ShamboAndroid;
  return candidate && typeof candidate === 'object' ? candidate : null;
}

export function isNativeLauncherBridgeAvailable(): boolean {
  const bridge = getNativeBridge();
  if (!bridge) return false;
  try {
    return typeof bridge.isAvailable === 'function' ? Boolean(bridge.isAvailable()) : true;
  } catch {
    return false;
  }
}

export function isDefaultHomeLauncher(): boolean {
  const bridge = getNativeBridge();
  if (!bridge || typeof bridge.isDefaultLauncher !== 'function') return false;
  try {
    return Boolean(bridge.isDefaultLauncher());
  } catch {
    return false;
  }
}

export function requestDefaultHomeLauncher(): 'already_default' | 'prompted' | 'settings' | 'unavailable' {
  const bridge = getNativeBridge();
  if (!bridge || typeof bridge.requestDefaultLauncher !== 'function') return 'unavailable';
  try {
    const result = bridge.requestDefaultLauncher();
    if (result === 'already_default' || result === 'prompted' || result === 'settings') return result;
    return 'settings';
  } catch {
    return 'unavailable';
  }
}

export function openHomeAppSettings(): boolean {
  const bridge = getNativeBridge();
  if (!bridge || typeof bridge.openHomeSettings !== 'function') return false;
  try {
    bridge.openHomeSettings();
    return true;
  } catch {
    return false;
  }
}

export function probeBridgeCapabilities(): BridgeCapability[] {
  const w = typeof window !== 'undefined' ? (window as unknown as Record<string, unknown>) : {};
  const nav = typeof navigator !== 'undefined' ? (navigator as unknown as Record<string, unknown>) : {};
  const isStandalone =
    typeof window !== 'undefined' &&
    (window.matchMedia?.('(display-mode: standalone)').matches ||
      (nav as { standalone?: boolean }).standalone === true);

  const notifPerm =
    typeof Notification !== 'undefined' ? Notification.permission : 'unsupported';
  const hasNativeHomeBridge = isNativeLauncherBridgeAvailable();
  const isHomeDefault = hasNativeHomeBridge && isDefaultHomeLauncher();

  return [
    {
      id: 'standalone',
      label: 'Installed PWA / Home Screen',
      status: isStandalone ? 'ready' : 'permission',
      detail: isStandalone ? 'Running in standalone app window.' : 'Install via app menu for full-screen Android mode.',
    },
    {
      id: 'sw',
      label: 'Offline Service Worker',
      status: 'serviceWorker' in nav ? 'ready' : 'unavailable',
      detail: 'serviceWorker' in nav ? 'Shell caching enabled via Workbox.' : 'Service Worker unsupported in this browser.',
    },
    {
      id: 'share',
      label: 'Web Share & Share Target',
      status: typeof nav.share === 'function' ? 'ready' : 'unavailable',
      detail: typeof nav.share === 'function' ? 'Can share captures & links natively.' : 'Web Share requires mobile HTTPS/installed PWA.',
    },
    {
      id: 'notif',
      label: 'System Notifications',
      status: notifPerm === 'granted' ? 'ready' : notifPerm === 'default' ? 'permission' : 'unavailable',
      detail:
        notifPerm === 'granted'
          ? 'Browser notifications allowed for digests & timers.'
          : notifPerm === 'default'
          ? 'Tap Enable in Notification Inbox to allow alerts.'
          : 'Blocked or unsupported by browser.',
    },
    {
      id: 'speech',
      label: 'Omaracle Voice Input',
      status: 'SpeechRecognition' in w || 'webkitSpeechRecognition' in w ? 'ready' : 'unavailable',
      detail: 'SpeechRecognition' in w || 'webkitSpeechRecognition' in w ? 'Local browser dictation supported.' : 'Fallback text input active.',
    },
    {
      id: 'crypto',
      label: 'AES-256-GCM Vault Crypto',
      status: typeof crypto !== 'undefined' && 'subtle' in crypto ? 'ready' : 'unavailable',
      detail: typeof crypto !== 'undefined' && 'subtle' in crypto ? 'Hardware-accelerated Web Crypto ready.' : 'Requires HTTPS or localhost.',
    },
    {
      id: 'haptics',
      label: 'Haptic Vibration',
      status: typeof nav.vibrate === 'function' ? 'ready' : 'unavailable',
      detail: typeof nav.vibrate === 'function' ? 'Subtle tactile pulse on radial wheel & actions.' : 'Unsupported on this device/browser.',
    },
    {
      id: 'wakelock',
      label: 'Screen Wake Lock',
      status: 'wakeLock' in nav ? 'ready' : 'unavailable',
      detail: 'wakeLock' in nav ? 'Available for GymMane workouts & focus sprints.' : 'Unsupported on this browser.',
    },
    {
      id: 'android_home',
      label: 'Default Home Role & Launcher',
      status: isHomeDefault ? 'ready' : hasNativeHomeBridge ? 'permission' : 'native_only',
      detail: isHomeDefault
        ? 'SHAMBO is currently set as your Android default home app.'
        : hasNativeHomeBridge
        ? 'Bridge active — tap Set as default home in Settings or Omarchy Menu.'
        : 'Apply android-overrides/ files after npx cap add android to register HOME intent.',
    },
  ];
}

export function triggerHaptic(ms = 12): void {
  try {
    if (typeof navigator !== 'undefined' && typeof navigator.vibrate === 'function') {
      navigator.vibrate(ms);
    }
  } catch {
    // Ignore haptic errors
  }
}

export async function shareContent(title: string, text: string, url?: string): Promise<boolean> {
  try {
    if (typeof navigator !== 'undefined' && typeof navigator.share === 'function') {
      await navigator.share({ title, text, url });
      return true;
    }
  } catch {
    return false;
  }
  return false;
}
