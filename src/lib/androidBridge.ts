// Capability detection & native Android bridge (ShamboAndroid) helpers

export interface BridgeCapability {
  id: string;
  label: string;
  status: 'ready' | 'permission' | 'native_only' | 'unavailable';
  detail: string;
}

export interface NativeDeviceInfo {
  manufacturer?: string;
  brand?: string;
  model?: string;
  device?: string;
  androidVersion?: string;
  sdkInt?: number;
  securityPatch?: string;
  cores?: number;
  abi?: string;
  uptimeMs?: number;
  networkType?: string;
  isDefaultLauncher?: boolean;
  micGranted?: boolean;
  screenWidth?: number;
  screenHeight?: number;
  densityDpi?: number;
  refreshRate?: number;
  maxRefreshRate?: number;
  ramTotalBytes?: number;
  ramAvailBytes?: number;
  ramLow?: boolean;
  storageTotalBytes?: number;
  storageAvailBytes?: number;
  batteryPct?: number;
  batteryCharging?: boolean;
  batteryTempC?: number;
  batteryPlugged?: string;
  batteryHealth?: string;
}

export interface NativeInstalledApp {
  label: string;
  packageName: string;
  component: string;
}

interface ShamboAndroidNativeBridge {
  isAvailable?: () => boolean;
  isDefaultLauncher?: () => boolean;
  requestDefaultLauncher?: () => string;
  openHomeSettings?: () => void;
  hasMicPermission?: () => boolean;
  requestMicPermission?: () => void;
  getDeviceInfoJson?: () => string;
  getInstalledAppsJson?: () => string;
  launchApp?: (packageName: string) => boolean;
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

export function hasNativeMicPermission(): boolean | null {
  const bridge = getNativeBridge();
  if (!bridge || typeof bridge.hasMicPermission !== 'function') return null;
  try {
    return Boolean(bridge.hasMicPermission());
  } catch {
    return null;
  }
}

export function requestNativeMicPermission(): boolean {
  const bridge = getNativeBridge();
  if (!bridge || typeof bridge.requestMicPermission !== 'function') return false;
  try {
    bridge.requestMicPermission();
    return true;
  } catch {
    return false;
  }
}

export function getNativeDeviceInfo(): NativeDeviceInfo | null {
  const bridge = getNativeBridge();
  if (!bridge || typeof bridge.getDeviceInfoJson !== 'function') return null;
  try {
    const raw = bridge.getDeviceInfoJson();
    if (!raw) return null;
    return JSON.parse(raw) as NativeDeviceInfo;
  } catch {
    return null;
  }
}

export function getNativeInstalledApps(): NativeInstalledApp[] | null {
  const bridge = getNativeBridge();
  if (!bridge || typeof bridge.getInstalledAppsJson !== 'function') return null;
  try {
    const raw = bridge.getInstalledAppsJson();
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? (parsed as NativeInstalledApp[]) : null;
  } catch {
    return null;
  }
}

export function launchNativeApp(packageName: string): boolean {
  const bridge = getNativeBridge();
  if (!bridge || typeof bridge.launchApp !== 'function') return false;
  try {
    return Boolean(bridge.launchApp(packageName));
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
  const micPerm = hasNativeMicPermission();

  return [
    {
      id: 'android_home',
      label: 'Default Home Role & Launcher',
      status: isHomeDefault ? 'ready' : hasNativeHomeBridge ? 'permission' : 'native_only',
      detail: isHomeDefault
        ? 'SHAMBO is active as your default Android home app.'
        : hasNativeHomeBridge
        ? 'Tap Set as default home in Settings or Omarchy Menu.'
        : 'Apply android-overrides/ files after npx cap add android.',
    },
    {
      id: 'apps_scan',
      label: 'Installed Apps Scanner',
      status: hasNativeHomeBridge ? 'ready' : 'native_only',
      detail: hasNativeHomeBridge
        ? 'Scanning real phone apps via PackageManager.'
        : 'Requires Android APK with QUERY_ALL_PACKAGES.',
    },
    {
      id: 'mic',
      label: 'Microphone / Voice Permission',
      status: micPerm === true ? 'ready' : micPerm === false ? 'permission' : 'SpeechRecognition' in w || 'webkitSpeechRecognition' in w ? 'ready' : 'unavailable',
      detail: micPerm === true
        ? 'RECORD_AUDIO granted on device.'
        : micPerm === false
        ? 'Tap Mic to grant microphone access in Android.'
        : 'Browser speech dictation checked at runtime.',
    },
    {
      id: 'standalone',
      label: 'Installed PWA / Home Screen',
      status: isStandalone || hasNativeHomeBridge ? 'ready' : 'permission',
      detail: isStandalone || hasNativeHomeBridge ? 'Running in standalone launcher window.' : 'Install via app menu for full-screen mode.',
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
          ? 'Notifications allowed for digests & timers.'
          : notifPerm === 'default'
          ? 'Tap Enable in Notification Inbox to allow alerts.'
          : 'Blocked or unsupported.',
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
      detail: typeof nav.vibrate === 'function' ? 'Tactile pulse on radial wheel & actions.' : 'Unsupported on this device.',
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
