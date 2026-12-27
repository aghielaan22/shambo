// Capability detection for PWA / Android WebView / Capacitor bridge readiness

export interface BridgeCapability {
  id: string;
  label: string;
  status: 'ready' | 'permission' | 'native_only' | 'unavailable';
  detail: string;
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
      label: 'Default Home Role & Accessibility',
      status: 'native_only',
      detail: 'Requires wrapping this PWA in Capacitor/Android APK with Intent.CATEGORY_HOME.',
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
