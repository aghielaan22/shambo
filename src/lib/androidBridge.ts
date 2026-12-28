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
  notifGranted?: boolean;
  bridgeVersion?: number;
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

export interface NativeIconPack {
  packageName: string;
  label: string;
}

interface ShamboAndroidNativeBridge {
  isAvailable?: () => boolean;
  getBridgeVersion?: () => number;
  isDefaultLauncher?: () => boolean;
  requestDefaultLauncher?: () => string;
  openHomeSettings?: () => void;
  hasMicPermission?: () => boolean;
  requestMicPermission?: () => void;
  hasNotificationPermission?: () => boolean;
  requestNotificationPermission?: () => void;
  openNotificationSettings?: () => void;
  openNetworkSettings?: () => void;
  isLockServiceEnabled?: () => boolean;
  openAccessibilitySettings?: () => void;
  lockScreen?: () => string;
  shareText?: (title: string, text: string, url: string) => boolean;
  consumePendingSharedText?: () => string;
  openExternalUrl?: (url: string) => boolean;
  getDeviceInfoJson?: () => string;
  getInstalledAppsJson?: () => string;
  getAppIcon?: (packageName: string) => string;
  getIconPacksJson?: () => string;
  getAppIconFromPack?: (packPackageName: string, appPackageName: string) => string;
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

export function getNativeBridgeVersion(): number {
  const bridge = getNativeBridge();
  if (!bridge) return 0;
  try {
    if (typeof bridge.getBridgeVersion === 'function') return Number(bridge.getBridgeVersion()) || 1;
    if (typeof bridge.getDeviceInfoJson === 'function') return 1;
    return 1;
  } catch {
    return 0;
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

export function hasNativeNotificationPermission(): boolean | null {
  const bridge = getNativeBridge();
  if (!bridge || typeof bridge.hasNotificationPermission !== 'function') return null;
  try {
    return Boolean(bridge.hasNotificationPermission());
  } catch {
    return null;
  }
}

export function requestNativeNotificationPermission(): boolean {
  const bridge = getNativeBridge();
  if (!bridge || typeof bridge.requestNotificationPermission !== 'function') return false;
  try {
    bridge.requestNotificationPermission();
    return true;
  } catch {
    return false;
  }
}

export function openNativeNotificationSettings(): boolean {
  const bridge = getNativeBridge();
  if (!bridge || typeof bridge.openNotificationSettings !== 'function') return false;
  try {
    bridge.openNotificationSettings();
    return true;
  } catch {
    return false;
  }
}

export function openNativeNetworkSettings(): boolean {
  const bridge = getNativeBridge();
  if (!bridge || typeof bridge.openNetworkSettings !== 'function') return false;
  try {
    bridge.openNetworkSettings();
    return true;
  } catch {
    return false;
  }
}

export function isNativeLockServiceEnabled(): boolean | null {
  const bridge = getNativeBridge();
  if (!bridge || typeof bridge.isLockServiceEnabled !== 'function') return null;
  try {
    return Boolean(bridge.isLockServiceEnabled());
  } catch {
    return null;
  }
}

export function openNativeAccessibilitySettings(): boolean {
  const bridge = getNativeBridge();
  if (!bridge || typeof bridge.openAccessibilitySettings !== 'function') return false;
  try {
    bridge.openAccessibilitySettings();
    return true;
  } catch {
    return false;
  }
}

export function lockNativeScreen(): 'locked' | 'needs_permission' | 'unsupported' | 'unavailable' {
  const bridge = getNativeBridge();
  if (!bridge || typeof bridge.lockScreen !== 'function') return 'unavailable';
  try {
    const res = bridge.lockScreen();
    if (res === 'locked' || res === 'needs_permission' || res === 'unsupported') return res;
    return 'needs_permission';
  } catch {
    return 'unavailable';
  }
}

export function consumePendingSharedText(): string {
  const bridge = getNativeBridge();
  if (!bridge || typeof bridge.consumePendingSharedText !== 'function') return '';
  try {
    return bridge.consumePendingSharedText() || '';
  } catch {
    return '';
  }
}

export function openExternalUrl(url: string): boolean {
  const bridge = getNativeBridge();
  if (bridge && typeof bridge.openExternalUrl === 'function') {
    try {
      return Boolean(bridge.openExternalUrl(url));
    } catch {
      // fall through
    }
  }
  try {
    const a = document.createElement('a');
    a.href = url;
    a.target = '_blank';
    a.rel = 'noopener noreferrer';
    a.click();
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

export function getNativeIconPacks(): NativeIconPack[] {
  const bridge = getNativeBridge();
  if (!bridge || typeof bridge.getIconPacksJson !== 'function') return [];
  try {
    const raw = bridge.getIconPacksJson();
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? (parsed as NativeIconPack[]) : [];
  } catch {
    return [];
  }
}

const nativeIconCache = new Map<string, string>();

export function getNativeAppIcon(packageName: string, iconPack = ''): string {
  if (!packageName) return '';
  const cacheKey = `${iconPack}::${packageName}`;
  const cached = nativeIconCache.get(cacheKey);
  if (cached !== undefined) return cached;
  const bridge = getNativeBridge();
  if (!bridge) return '';
  try {
    if (iconPack && typeof bridge.getAppIconFromPack === 'function') {
      const packed = bridge.getAppIconFromPack(iconPack, packageName);
      if (packed) {
        if (nativeIconCache.size > 300) nativeIconCache.clear();
        nativeIconCache.set(cacheKey, packed);
        return packed;
      }
    }
    if (typeof bridge.getAppIcon === 'function') {
      const icon = bridge.getAppIcon(packageName) || '';
      if (nativeIconCache.size > 300) nativeIconCache.clear();
      nativeIconCache.set(cacheKey, icon);
      return icon;
    }
  } catch {
    return '';
  }
  return '';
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

  const hasNativeHomeBridge = isNativeLauncherBridgeAvailable();
  const bridgeVer = getNativeBridgeVersion();
  const isHomeDefault = hasNativeHomeBridge && isDefaultHomeLauncher();
  const micPerm = hasNativeMicPermission();
  const nativeNotif = hasNativeNotificationPermission();
  const browserNotifPerm =
    typeof Notification !== 'undefined' ? Notification.permission : 'unsupported';

  const notifStatus: BridgeCapability['status'] =
    nativeNotif === true || browserNotifPerm === 'granted'
      ? 'ready'
      : nativeNotif === false || browserNotifPerm === 'default'
      ? 'permission'
      : hasNativeHomeBridge
      ? 'permission'
      : 'unavailable';

  const notifDetail =
    nativeNotif === true
      ? 'Android notifications enabled for digests & timers.'
      : nativeNotif === false
      ? 'Tap Enable alerts in Notification Inbox or Android Settings.'
      : browserNotifPerm === 'granted'
      ? 'Notifications allowed for digests & timers.'
      : browserNotifPerm === 'default'
      ? 'Tap Enable alerts in Notification Inbox to allow alerts.'
      : hasNativeHomeBridge
      ? 'Update MainActivity.java (v2) to enable native notification prompts.'
      : 'Notifications require HTTPS or installed Android app.';

  const hasNativeShare = Boolean(getNativeBridge()?.shareText);
  const hasWebShare = typeof nav.share === 'function';
  const shareStatus: BridgeCapability['status'] =
    hasNativeShare || hasWebShare ? 'ready' : 'permission';
  const shareDetail = hasNativeShare
    ? 'Native Android share menu & ACTION_SEND target active.'
    : hasWebShare
    ? 'Can share captures & links natively.'
    : 'Share fallback copies text/links to clipboard. Install APK for native Share Target.';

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
      label: 'Installed Apps & Icon Packs',
      status: hasNativeHomeBridge ? 'ready' : 'native_only',
      detail:
        hasNativeHomeBridge && bridgeVer >= 2
          ? 'Scanning real phone apps, original icons & icon packs (e.g. Cuscon).'
          : hasNativeHomeBridge
          ? 'Update MainActivity.java (v2) for original icons & icon packs.'
          : 'Requires Android APK with QUERY_ALL_PACKAGES.',
    },
    {
      id: 'mic',
      label: 'Microphone / Voice Permission',
      status:
        micPerm === true
          ? 'ready'
          : micPerm === false
          ? 'permission'
          : 'SpeechRecognition' in w || 'webkitSpeechRecognition' in w
          ? 'ready'
          : 'unavailable',
      detail:
        micPerm === true
          ? 'RECORD_AUDIO granted on device.'
          : micPerm === false
          ? 'Tap Mic to grant microphone access in Android.'
          : 'Browser speech dictation checked at runtime.',
    },
    {
      id: 'standalone',
      label: 'Installed PWA / Home Screen',
      status: isStandalone || hasNativeHomeBridge ? 'ready' : 'permission',
      detail:
        isStandalone || hasNativeHomeBridge
          ? 'Running in standalone launcher window.'
          : 'Install via app menu for full-screen mode.',
    },
    {
      id: 'sw',
      label: 'Offline Service Worker',
      status: 'serviceWorker' in nav ? 'ready' : 'unavailable',
      detail:
        'serviceWorker' in nav
          ? 'Shell caching enabled via Workbox.'
          : 'Service Worker unsupported in this browser.',
    },
    {
      id: 'share',
      label: 'Web Share & Share Target',
      status: shareStatus,
      detail: shareDetail,
    },
    {
      id: 'notif',
      label: 'System Notifications',
      status: notifStatus,
      detail: notifDetail,
    },
    {
      id: 'crypto',
      label: 'AES-256-GCM Vault Crypto',
      status: typeof crypto !== 'undefined' && 'subtle' in crypto ? 'ready' : 'unavailable',
      detail:
        typeof crypto !== 'undefined' && 'subtle' in crypto
          ? 'Hardware-accelerated Web Crypto ready.'
          : 'Requires HTTPS or localhost.',
    },
    {
      id: 'haptics',
      label: 'Haptic Vibration',
      status: typeof nav.vibrate === 'function' ? 'ready' : 'unavailable',
      detail:
        typeof nav.vibrate === 'function'
          ? 'Tactile pulse on radial wheel & actions.'
          : 'Unsupported on this device.',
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
  const bridge = getNativeBridge();
  if (bridge && typeof bridge.shareText === 'function') {
    try {
      if (bridge.shareText(title, text, url ?? '')) return true;
    } catch {
      // fall through
    }
  }
  try {
    if (typeof navigator !== 'undefined' && typeof navigator.share === 'function') {
      await navigator.share({ title, text, url });
      return true;
    }
  } catch {
    // fall through to clipboard
  }
  try {
    const combined = [title, text, url].filter(Boolean).join('\n');
    if (combined && typeof navigator !== 'undefined' && navigator.clipboard?.writeText) {
      await navigator.clipboard.writeText(combined);
      return true;
    }
  } catch {
    return false;
  }
  return false;
}
