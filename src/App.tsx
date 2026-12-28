import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  createUserWithEmailAndPassword,
  getRedirectResult,
  onAuthStateChanged,
  sendEmailVerification,
  signInWithEmailAndPassword,
  signInWithPopup,
  signInWithRedirect,
  signOut,
  type User,
} from 'firebase/auth';
import {
  ArrowLeft,
  ChevronLeft,
  ChevronRight,
  CircleDot,
  Copy,
  Folder,
  Mic,
  Pin,
  Plus,
  Search,
  Star,
  Terminal,
  Trash2,
  X,
} from 'lucide-react';
import {
  AppFolder,
  AutomationRule,
  BackdropStyle,
  ConsoleEntry,
  CustomOwlWidgetSpec,
  DeviceSyncFlags,
  DockStyle,
  FeaturePage,
  FolderEntry,
  GestureAction,
  HomeFace,
  HomeSection,
  HomeWidget,
  IconTintMode,
  ItemKind,
  LauncherApp,
  LauncherOverlay,
  LauncherPanel,
  Recipe,
  SavedItem,
  WidgetPlacement,
} from './types';
import {
  consumePendingSharedText,
  getNativeAppIcon,
  getNativeInstalledApps,
  hasNativeMicPermission,
  isNativeLauncherBridgeAvailable,
  launchNativeApp,
  lockNativeScreen,
  openNativeAccessibilitySettings,
  requestNativeMicPermission,
  triggerHaptic,
} from './lib/androidBridge';
import { DEFAULT_APPS, EXTERNAL_PREVIEW_APPS } from './lib/appsCatalog';
import {
  ART_WALLPAPERS,
  artWallpaperForTime,
  findArtWallpaperByKeyword,
  nextArtWallpaper,
} from './lib/artWallpapers';
import { findActiveAutomation, isHourInWindow } from './lib/automations';
import {
  applyRemoteSlices,
  buildSlicePayload,
  pullAllSlices,
  pushSelectedSlices,
  pushSyncSlice,
  subscribeToCloudSlices,
  SYNC_SLICE_IDS,
  SyncSliceId,
  upsertPrivateProfile,
} from './lib/cloudSync';
import { auth, githubProvider, googleProvider } from './lib/firebase';
import { executeCommand, featurePageFromRequest } from './lib/commands';
import {
  decryptPayload,
  downloadEncryptedFile,
  encryptPayload,
  isEncryptedEnvelope,
} from './lib/encryptedBackup';
import { allExercises, exportWorkoutsCsv, workoutsThisWeekCount } from './lib/gymData';
import { todayIsoDate } from './lib/money';
import { APP_VERSION_CODE, APP_VERSION_NAME } from './lib/version';
import { syncPetDay } from './lib/pet';
import {
  createDefaultState,
  exportBackupJson,
  loadStoredState,
  sanitizeState,
  saveStoredState,
  ShamboBackup,
} from './lib/storage';
import {
  DEFAULT_LABEL_STYLE,
  glassCss,
  HOME_FACE_META,
  hoverSurface,
  nextThemeProfile,
  presetSettings,
  resolveFontFamily,
  resolvePalette,
} from './lib/theme';
import { BackdropCanvas } from './components/BackdropCanvas';
import { DailyBriefCard } from './components/DailyBriefCard';
import { HomeClock } from './components/HomeClock';
import { InstantSearchHome } from './components/InstantSearchHome';
import { AppIcon } from './components/AppIcon';
import { TerminalButton, TerminalCard } from './components/TerminalCard';
import { CommandPaletteModal } from './components/CommandPaletteModal';
import { ConsoleModal } from './components/ConsoleModal';
import { AppearanceStudio } from './components/AppearanceStudio';
import { ControlDeck } from './components/ControlDeck';
import { AppsPanel } from './components/AppsPanel';
import { SystemPanel, useSystemReadings } from './components/SystemPanel';
import { FeaturesPanel } from './components/FeaturesPanel';
import { FolderModal } from './components/FolderModal';
import { LabelMusicCard } from './components/LabelMusicCard';
import { PixelPetCanvas } from './components/PixelPetCanvas';
import {
  BauhausFaceView,
  MangaFaceView,
  OwlWidgetCard,
  TerminalFaceView,
} from './components/HomeFaces';
import { WidgetStoreScreen } from './components/WidgetStoreScreen';
import { FilesScreen } from './components/FilesScreen';
import { OmarchyMenuModal, OmarchyWaybar } from './components/OmarchyBar';
import { OmaracleOrb } from './components/OmaracleOrb';
import { NotificationInbox } from './components/NotificationInbox';
import { OfflineIndicator } from './components/PWAInstallButton';
import { RadialThumbWheel } from './components/RadialThumbWheel';
import { ScrollToTopFab } from './components/ScrollToTopFab';
import { BillSplitScreen, CalculatorScreen, MoneyScreen, ToolsScreen } from './components/features/MoneyScreens';
import { BigBrotherLumenScreen } from './components/features/BigBrotherLumenScreen';
import {
  BriefScreen,
  FindScreen,
  GuideScreen,
  ItemDetailScreen,
  RecipeScreen,
  SettingsScreen,
  WorkspaceScreen,
} from './components/features/WorkspaceScreens';
import { UnlockPetScreen } from './components/features/UnlockPetScreen';
import { GymManeScreen } from './components/features/GymManeScreen';

const HOME_COMMANDS: { label: string; cmd: string }[] = [
  { label: 'GymMane', cmd: 'gym' },
  { label: 'Lumen', cmd: 'lumen' },
  { label: 'Widget Store', cmd: 'widgets' },
  { label: 'Files', cmd: 'files' },
  { label: 'Big Brother', cmd: 'big brother' },
  { label: 'Workspaces', cmd: 'workspace' },
  { label: 'Briefing', cmd: 'brief' },
  { label: 'Money', cmd: 'money' },
  { label: 'Split bill', cmd: 'split' },
  { label: 'Apps', cmd: 'apps' },
  { label: 'Next theme', cmd: 'theme next' },
  { label: 'Guide', cmd: 'guide' },
];

export function App() {
  const [store, setStore] = useState<ShamboBackup>(() => {
    const loaded = loadStoredState();
    return {
      ...loaded,
      petState: syncPetDay(loaded.petState, loaded.petSettings, Date.now(), todayIsoDate()),
    };
  });

  const [panel, setPanel] = useState<LauncherPanel>(LauncherPanel.HOME);
  const [featurePage, setFeaturePage] = useState<FeaturePage | null>(null);
  const [overlay, setOverlay] = useState<LauncherOverlay | null>(null);
  const [editingHome, setEditingHome] = useState(false);
  const [pickerOpen, setPickerOpen] = useState(false);
  const [appQuery, setAppQuery] = useState('');
  const [notice, setNotice] = useState<string | null>(null);
  const [appOptions, setAppOptions] = useState<LauncherApp | null>(null);
  const [folderModal, setFolderModal] = useState<{ folderId?: string | null; pending?: FolderEntry | null } | null>(null);
  const [consoleEntries, setConsoleEntries] = useState<ConsoleEntry[]>([]);
  const [commandHistory, setCommandHistory] = useState<string[]>([]);
  const [nowTick, setNowTick] = useState(() => Date.now());
  const [removedPin, setRemovedPin] = useState<SavedItem | null>(null);
  const [stackIdx, setStackIdx] = useState(0);
  const [activeHomePage, setActiveHomePage] = useState(0);
  const [promptDraft, setPromptDraft] = useState('');
  const [listeningVoice, setListeningVoice] = useState(false);
  const voiceRecogRef = useRef<{ abort: () => void; stop: () => void; onresult: unknown; onerror: unknown; onend: unknown } | null>(null);
  const voiceManualStopRef = useRef(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const [omaracleOpen, setOmaracleOpen] = useState(false);
  const [wheelOpen, setWheelOpen] = useState(false);
  const touchStartRef = useRef<{ x: number; y: number } | null>(null);
  const lastHomeTapRef = useRef<{ t: number; x: number; y: number } | null>(null);
  const lastAutoRuleRef = useRef<string | null>(null);
  const [phoneApps, setPhoneApps] = useState<LauncherApp[]>(() => EXTERNAL_PREVIEW_APPS);
  const [usingNativeApps, setUsingNativeApps] = useState(false);
  const noticeTimerRef = useRef<number | null>(null);
  const removedPinTimerRef = useRef<number | null>(null);
  const [appUsage, setAppUsage] = useState<Record<string, number>>(() => {
    try {
      const raw = localStorage.getItem('shambo.appUsage.v1');
      return raw ? (JSON.parse(raw) as Record<string, number>) : {};
    } catch {
      return {};
    }
  });

  // Firebase Cloud Sync state
  const [authReady, setAuthReady] = useState(false);
  const [cloudUser, setCloudUser] = useState<User | null>(null);
  const [cloudSyncing, setCloudSyncing] = useState(false);
  const [cloudLastSyncedAt, setCloudLastSyncedAt] = useState<number | null>(null);
  const [cloudError, setCloudError] = useState<string | null>(null);
  const [cloudPrefs, setCloudPrefs] = useState<{ autoSync: boolean; flags: DeviceSyncFlags }>(() => {
    const fallback: DeviceSyncFlags = {
      theme: true,
      widgets: true,
      workspaces: true,
      gym: true,
      lumenMeta: true,
      automations: true,
    };
    try {
      const raw = localStorage.getItem('shambo.cloudPrefs.v1');
      if (raw) {
        const parsed = JSON.parse(raw) as { autoSync?: boolean; flags?: Partial<DeviceSyncFlags> };
        return {
          autoSync: parsed.autoSync ?? true,
          flags: { ...fallback, ...(parsed.flags ?? {}) },
        };
      }
    } catch {
      // ignore storage errors
    }
    return { autoSync: true, flags: fallback };
  });
  const lastPushedSliceHashRef = useRef<Partial<Record<SyncSliceId, string>>>({});
  const applyingRemoteRef = useRef(false);

  const readings = useSystemReadings();
  const palette = useMemo(() => resolvePalette(store.appearance), [store.appearance]);
  const homeFace = store.appearance.homeFace ?? HomeFace.GRID;
  const pageCount = Math.max(1, Math.min(5, store.appearance.pageCount ?? 3));

  const flashNotice = useCallback((msg: string) => {
    setNotice(msg);
    if (noticeTimerRef.current !== null) window.clearTimeout(noticeTimerRef.current);
    noticeTimerRef.current = window.setTimeout(() => {
      setNotice((curr) => (curr === msg ? null : curr));
      noticeTimerRef.current = null;
    }, 3200);
  }, []);

  useEffect(() => {
    return () => {
      if (noticeTimerRef.current !== null) window.clearTimeout(noticeTimerRef.current);
      if (removedPinTimerRef.current !== null) window.clearTimeout(removedPinTimerRef.current);
    };
  }, []);

  const refreshPhoneApps = useCallback((silent = false) => {
    const scanned = getNativeInstalledApps();
    if (scanned && scanned.length > 0) {
      const accents = ['#7AA2F7', '#BB9AF7', '#7DCFFF', '#9ECE6A', '#E0AF68', '#F7768E', '#2AC3DE'];
      const mapped: LauncherApp[] = scanned.map((a, idx) => ({
        label: a.label,
        packageName: a.packageName,
        component: a.component,
        category: 'Phone App',
        iconKey: 'smartphone',
        accent: accents[idx % accents.length],
        description: a.packageName,
        shortcuts: [],
      }));
      setPhoneApps(mapped);
      setUsingNativeApps(true);
      if (!silent) flashNotice(`Scanned ${mapped.length} installed phone apps.`);
      return;
    }
    setPhoneApps(EXTERNAL_PREVIEW_APPS);
    setUsingNativeApps(false);
    if (!silent) flashNotice('Showing preview external apps (install APK for full phone app scan).');
  }, [flashNotice]);

  useEffect(() => {
    refreshPhoneApps(true);
    const onVisibility = () => {
      if (document.hidden) return;
      refreshPhoneApps(true);
      setStore((curr) => {
        const synced = syncPetDay(curr.petState, curr.petSettings, Date.now(), todayIsoDate());
        return synced === curr.petState ? curr : { ...curr, petState: synced };
      });
    };
    window.addEventListener('focus', onVisibility);
    document.addEventListener('visibilitychange', onVisibility);
    return () => {
      window.removeEventListener('focus', onVisibility);
      document.removeEventListener('visibilitychange', onVisibility);
    };
  }, [refreshPhoneApps]);

  // Clamp activeHomePage when pageCount shrinks
  useEffect(() => {
    if (activeHomePage >= pageCount) setActiveHomePage(Math.max(0, pageCount - 1));
  }, [activeHomePage, pageCount]);

  // Persist cloud preferences locally
  useEffect(() => {
    try {
      localStorage.setItem('shambo.cloudPrefs.v1', JSON.stringify(cloudPrefs));
    } catch {
      // ignore
    }
  }, [cloudPrefs]);

  // Persist to localStorage safely
  useEffect(() => {
    const ok = saveStoredState(store);
    if (!ok) {
      flashNotice('Storage is nearly full — Lumen photos stay safe in IndexedDB.');
    }
  }, [flashNotice, store]);

  // Firebase Auth readiness gate + web redirect completion
  useEffect(() => {
    void getRedirectResult(auth).catch(() => {
      // Ignore redirect errors when no redirect flow was active
    });
    const unsub = onAuthStateChanged(auth, (u) => {
      setCloudUser(u);
      setAuthReady(true);
      setCloudError(null);
    });
    return unsub;
  }, []);

  useEffect(() => {
    if (!authReady || !cloudUser || !cloudUser.emailVerified) return;
    let cancelled = false;
    void (async () => {
      try {
        setCloudSyncing(true);
        await upsertPrivateProfile(cloudUser, store.deviceId);
        const { slices, count } = await pullAllSlices(cloudUser, cloudPrefs.flags);
        if (cancelled) return;
        if (count > 0) {
          applyingRemoteRef.current = true;
          setStore((curr) => {
            const merged = applyRemoteSlices(curr, slices);
            for (const id of SYNC_SLICE_IDS) {
              if (slices[id]) {
                lastPushedSliceHashRef.current[id] = JSON.stringify(buildSlicePayload(id, merged));
              }
            }
            return merged;
          });
          setCloudLastSyncedAt(Date.now());
          window.setTimeout(() => {
            applyingRemoteRef.current = false;
          }, 150);
        }
      } catch (err) {
        if (!cancelled) {
          const msg = err instanceof Error ? err.message : '';
          if (msg === 'offline' || msg.includes('offline')) {
            setCloudError('Cloud offline — your changes stay saved locally.');
          } else if (msg.includes('permission')) {
            setCloudError('Check account verification for Cloud Sync.');
          } else {
            setCloudError('Could not sync with cloud right now.');
          }
        }
      } finally {
        if (!cancelled) setCloudSyncing(false);
      }
    })();

    const unsubSnap = subscribeToCloudSlices(
      cloudUser,
      store.deviceId,
      (remoteSlices) => {
        if (cancelled) return;
        const allowed: Partial<Record<SyncSliceId, Record<string, unknown>>> = {};
        let any = false;
        for (const id of SYNC_SLICE_IDS) {
          if (cloudPrefs.flags[id] && remoteSlices[id]) {
            allowed[id] = remoteSlices[id];
            any = true;
          }
        }
        if (!any) return;
        applyingRemoteRef.current = true;
        setStore((curr) => {
          const merged = applyRemoteSlices(curr, allowed);
          for (const id of SYNC_SLICE_IDS) {
            if (allowed[id]) {
              lastPushedSliceHashRef.current[id] = JSON.stringify(buildSlicePayload(id, merged));
            }
          }
          return merged;
        });
        setCloudLastSyncedAt(Date.now());
        window.setTimeout(() => {
          applyingRemoteRef.current = false;
        }, 150);
      },
      () => {
        if (!cancelled) setCloudError('Live sync listener paused — tap Pull to refresh.');
      }
    );

    return () => {
      cancelled = true;
      unsubSnap();
    };
    // Only re-attach when auth session or UID changes
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [authReady, cloudUser?.uid]);

  // Debounced selective auto-push (skips unchanged slices and remote echoes)
  useEffect(() => {
    if (!authReady || !cloudUser || !cloudUser.emailVerified || !cloudPrefs.autoSync || applyingRemoteRef.current) return;
    const handle = window.setTimeout(() => {
      if (applyingRemoteRef.current) return;
      const changed: { id: SyncSliceId; payload: Record<string, unknown>; hash: string }[] = [];
      for (const id of SYNC_SLICE_IDS) {
        if (!cloudPrefs.flags[id]) continue;
        const payload = buildSlicePayload(id, store);
        const hash = JSON.stringify(payload);
        if (lastPushedSliceHashRef.current[id] !== hash) {
          changed.push({ id, payload, hash });
        }
      }
      if (changed.length === 0) return;
      setCloudSyncing(true);
      void Promise.all(
        changed.map(async (item) => {
          await pushSyncSlice(cloudUser, store.deviceId, item.id, item.payload);
          lastPushedSliceHashRef.current[item.id] = item.hash;
        })
      )
        .then(() => {
          setCloudLastSyncedAt(Date.now());
          setCloudError(null);
        })
        .catch(() => {
          setCloudError('Auto-sync paused — check connection or tap Push now.');
        })
        .finally(() => setCloudSyncing(false));
    }, 2500);
    return () => window.clearTimeout(handle);
  }, [authReady, cloudPrefs.autoSync, cloudPrefs.flags, cloudUser, store]);

  const handleCloudSignIn = useCallback(async () => {
    setCloudError(null);
    try {
      await signInWithPopup(auth, googleProvider);
      flashNotice('Signed in with Google — syncing SHAMBO.');
    } catch (err) {
      const msg = err instanceof Error ? err.message : '';
      if (msg.includes('popup-closed')) {
        setCloudError(null);
        return;
      }
      if (isNativeLauncherBridgeAvailable()) {
        setCloudError('Android WebView blocks Google sign-in popups (“requested action is invalid”). Use Email & Password above to sync inside the APK.');
        return;
      }
      if (msg.includes('popup-blocked')) {
        try {
          await signInWithRedirect(auth, googleProvider);
          return;
        } catch {
          setCloudError('Popup was blocked — allow popups or use Email & Password sign-in.');
          return;
        }
      }
      setCloudError('Google sign-in failed — try GitHub or Email & Password sign-in.');
    }
  }, [flashNotice]);

  const handleCloudGithubSignIn = useCallback(async () => {
    setCloudError(null);
    try {
      await signInWithPopup(auth, githubProvider);
      flashNotice('Signed in with GitHub — syncing SHAMBO.');
    } catch (err) {
      const msg = err instanceof Error ? err.message : '';
      if (msg.includes('popup-closed')) {
        setCloudError(null);
        return;
      }
      if (isNativeLauncherBridgeAvailable()) {
        setCloudError('Android WebView blocks GitHub sign-in popups. Use Email & Password above to sync inside the APK, or sign in via Chrome.');
        return;
      }
      if (msg.includes('operation-not-allowed')) {
        setCloudError('Enable GitHub in Firebase Console → Authentication → Sign-in method.');
        return;
      }
      if (msg.includes('account-exists-with-different-credential')) {
        setCloudError('That email is already linked to another sign-in method (try Google or Email & Password).');
        return;
      }
      if (msg.includes('popup-blocked')) {
        try {
          await signInWithRedirect(auth, githubProvider);
          return;
        } catch {
          setCloudError('Popup was blocked — allow popups or use Email & Password sign-in.');
          return;
        }
      }
      setCloudError('GitHub sign-in failed — ensure GitHub is enabled in Firebase Console.');
    }
  }, [flashNotice]);

  const handleCloudEmailSignIn = useCallback(
    async (email: string, password: string) => {
      setCloudError(null);
      try {
        const cred = await signInWithEmailAndPassword(auth, email, password);
        if (!cred.user.emailVerified) {
          flashNotice('Signed in — please click your email verification link to unlock sync.');
        } else {
          flashNotice('Signed in — syncing SHAMBO.');
        }
      } catch (err) {
        const code = (err as { code?: string })?.code ?? '';
        if (code.includes('invalid-credential') || code.includes('wrong-password') || code.includes('user-not-found')) {
          setCloudError('Wrong email or password — or tap Create account first.');
        } else if (code.includes('too-many-requests')) {
          setCloudError('Too many attempts — wait a moment and try again.');
        } else if (code.includes('operation-not-allowed')) {
          setCloudError('Enable Email/Password in Firebase Console → Authentication → Sign-in method.');
        } else {
          setCloudError('Could not sign in — check your email, password, and connection.');
        }
      }
    },
    [flashNotice]
  );

  const handleCloudEmailSignUp = useCallback(
    async (email: string, password: string) => {
      setCloudError(null);
      try {
        const cred = await createUserWithEmailAndPassword(auth, email, password);
        await sendEmailVerification(cred.user);
        flashNotice('Account created! Check your email inbox to verify before syncing.');
      } catch (err) {
        const code = (err as { code?: string })?.code ?? '';
        if (code.includes('email-already-in-use')) {
          setCloudError('That email already has an account — switch to Sign in.');
        } else if (code.includes('weak-password')) {
          setCloudError('Choose a stronger password (at least 6 characters).');
        } else if (code.includes('operation-not-allowed')) {
          setCloudError('Enable Email/Password in Firebase Console → Authentication → Sign-in method.');
        } else {
          setCloudError('Could not create account — check your email and internet connection.');
        }
      }
    },
    [flashNotice]
  );

  const handleResendVerification = useCallback(async () => {
    if (!cloudUser) return;
    try {
      await sendEmailVerification(cloudUser);
      flashNotice(`Verification link re-sent to ${cloudUser.email}.`);
    } catch {
      setCloudError('Could not send verification email right now — try again shortly.');
    }
  }, [cloudUser, flashNotice]);

  const handleCloudSignOut = useCallback(async () => {
    await signOut(auth);
    lastPushedSliceHashRef.current = {};
    setCloudLastSyncedAt(null);
    flashNotice('Signed out of Cloud Sync (local data stays intact).');
  }, [flashNotice]);

  const handleCloudPushNow = useCallback(async () => {
    if (!cloudUser) return;
    setCloudError(null);
    setCloudSyncing(true);
    try {
      await upsertPrivateProfile(cloudUser, store.deviceId);
      const pushed = await pushSelectedSlices(cloudUser, store.deviceId, store, cloudPrefs.flags);
      for (const id of pushed) {
        lastPushedSliceHashRef.current[id] = JSON.stringify(buildSlicePayload(id, store));
      }
      setCloudLastSyncedAt(Date.now());
      flashNotice(`Pushed ${pushed.length} sync module${pushed.length === 1 ? '' : 's'} to Firebase.`);
    } catch {
      setCloudError('Push failed — please retry when online.');
    } finally {
      setCloudSyncing(false);
    }
  }, [cloudPrefs.flags, cloudUser, flashNotice, store]);

  const handleCloudPullNow = useCallback(async () => {
    if (!cloudUser) return;
    setCloudError(null);
    setCloudSyncing(true);
    try {
      const { slices, count } = await pullAllSlices(cloudUser, cloudPrefs.flags);
      if (count === 0) {
        flashNotice('No cloud snapshots yet — tap Push now to upload this device.');
        return;
      }
      applyingRemoteRef.current = true;
      setStore((curr) => {
        const merged = applyRemoteSlices(curr, slices);
        for (const id of SYNC_SLICE_IDS) {
          if (slices[id]) {
            lastPushedSliceHashRef.current[id] = JSON.stringify(buildSlicePayload(id, merged));
          }
        }
        return merged;
      });
      setCloudLastSyncedAt(Date.now());
      window.setTimeout(() => {
        applyingRemoteRef.current = false;
      }, 150);
      flashNotice(`Pulled ${count} module${count === 1 ? '' : 's'} from Firebase.`);
    } catch {
      setCloudError('Pull failed — please retry when online.');
    } finally {
      setCloudSyncing(false);
    }
  }, [cloudPrefs.flags, cloudUser, flashNotice]);

  // Sync CSS theme variables, accessibility sizing, icon tint, and PWA theme-color meta
  useEffect(() => {
    const root = document.documentElement;
    root.style.setProperty('--shambo-bg', palette.background);
    root.style.setProperty('--shambo-panel', palette.panel);
    root.style.setProperty('--shambo-primary', palette.primary);
    root.style.setProperty('--shambo-secondary', palette.secondary);
    root.style.setProperty('--shambo-text', palette.text);
    root.style.setProperty('--shambo-muted', palette.muted);
    root.style.setProperty('--shambo-line', palette.line);
    root.style.setProperty('--shambo-hover', hoverSurface(palette));
    root.style.setProperty('--shambo-icon-scale', String(store.appearance.iconScale ?? 1));
    root.style.setProperty('--shambo-button-scale', String(store.appearance.buttonScale ?? 1));
    root.style.fontSize = `${Math.round(16 * (0.82 + (store.appearance.textScale ?? 0.42) * 0.56))}px`;
    root.style.letterSpacing = `${(((store.appearance.tracking ?? 0.3) - 0.3) * 0.08).toFixed(3)}em`;
    root.classList.toggle('shambo-high-contrast', Boolean(store.appearance.highContrast));
    root.classList.toggle('shambo-bold-labels', Boolean(store.appearance.boldLabels));
    root.dataset.iconTint = store.appearance.iconTint ?? IconTintMode.ORIGINAL;
    root.style.fontFamily = resolveFontFamily(store.appearance.font);
    const metaTheme = document.querySelector('meta[name="theme-color"]');
    if (metaTheme) metaTheme.setAttribute('content', palette.background);
  }, [
    palette,
    store.appearance.boldLabels,
    store.appearance.buttonScale,
    store.appearance.font,
    store.appearance.highContrast,
    store.appearance.iconScale,
    store.appearance.iconTint,
    store.appearance.textScale,
    store.appearance.tracking,
  ]);

  // Timer tick for Today card (paused automatically when app is hidden to save battery & RAM)
  useEffect(() => {
    if (!store.workspaces.timerEndsAt) return;
    const id = window.setInterval(() => {
      if (!document.hidden) setNowTick(Date.now());
    }, 1000);
    return () => window.clearInterval(id);
  }, [store.workspaces.timerEndsAt]);

  // Global Omalauncher keyboard shortcuts (ignoring inputs/textareas/selects)
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      const isEditable =
        target &&
        (target.tagName === 'INPUT' ||
          target.tagName === 'TEXTAREA' ||
          target.tagName === 'SELECT' ||
          target.isContentEditable);

      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setOverlay((curr) => (curr === LauncherOverlay.PALETTE ? null : LauncherOverlay.PALETTE));
        return;
      }
      if (isEditable) return;

      if (e.altKey) {
        const k = e.key.toLowerCase();
        if (k === 'd') { e.preventDefault(); setOverlay(LauncherOverlay.PALETTE); }
        else if (k === 't') { e.preventDefault(); setOverlay(LauncherOverlay.CONSOLE); }
        else if (k === 'g') { e.preventDefault(); setOverlay(null); setFeaturePage({ type: 'gym' }); }
        else if (k === 'l') { e.preventDefault(); setOverlay(null); setFeaturePage({ type: 'lumen' }); }
        else if (k === 's') { e.preventDefault(); setOverlay(LauncherOverlay.APPEARANCE); }
        else if (k === 'o') { e.preventDefault(); setOmaracleOpen((v) => !v); }
        else if (k === 'i') { e.preventDefault(); setOverlay(null); setFeaturePage({ type: 'inbox' }); }
        else if (k === 'w') { e.preventDefault(); setWheelOpen((v) => !v); }
        else if (k === 'e') {
          e.preventDefault();
          setStore((s) => {
            const nextVal = !s.appearance.eInkMode;
            flashNotice(nextVal ? 'E-Ink mode enabled.' : 'E-Ink mode disabled.');
            return { ...s, appearance: { ...s.appearance, eInkMode: nextVal } };
          });
        }
        else if (k === 'r') {
          e.preventDefault();
          const next = nextArtWallpaper(store.appearance.artWallpaperId);
          setStore((s) => ({
            ...s,
            appearance: {
              ...s.appearance,
              artAutoRotate: false,
              backdrop: BackdropStyle.ART,
              artWallpaperId: next.id,
              backdropDim: next.defaultDim,
              palette: next.palette,
              customPalette: null,
              accent: '',
            },
          }));
          flashNotice(`Wallpaper: ${next.title} (${next.inspiredBy})`);
        }
        else if (k === ' ') { e.preventDefault(); setMenuOpen((v) => !v); }
        return;
      }

      if (e.key === 'Escape' && (appOptions || wheelOpen || menuOpen || omaracleOpen || overlay || featurePage)) {
        if (appOptions) setAppOptions(null);
        else if (wheelOpen) setWheelOpen(false);
        else if (omaracleOpen) setOmaracleOpen(false);
        else if (menuOpen) setMenuOpen(false);
        else if (overlay) setOverlay(null);
        else setFeaturePage(null);
        return;
      }

      if (!overlay && !featurePage && panel === LauncherPanel.HOME && /^[1-9]$/.test(e.key)) {
        const idx = parseInt(e.key, 10) - 1;
        if (idx < pageCount) {
          setActiveHomePage(idx);
        }
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [appOptions, featurePage, flashNotice, menuOpen, omaracleOpen, overlay, pageCount, panel, store.appearance.artWallpaperId, wheelOpen]);

  const appendConsole = useCallback((input: string, output: string, isError = false) => {
    setConsoleEntries((prev) => [
      ...prev,
      { id: `ce-${Date.now()}-${Math.random()}`, input, output, isError, timestamp: Date.now() },
    ]);
  }, []);

  const applyRecipe = useCallback(
    (recipe: Recipe) => {
      setStore((s) => {
        const ws = { ...s.workspaces };
        if (recipe.workspaceId) {
          ws.activeId = recipe.workspaceId;
          if (recipe.next) {
            ws.spaces = ws.spaces.map((sp) => (sp.id === recipe.workspaceId ? { ...sp, next: recipe.next } : sp));
          }
        }
        if (recipe.minutes > 0) {
          ws.timerEndsAt = Date.now() + recipe.minutes * 60_000;
        }
        return { ...s, workspaces: ws };
      });
      setFeaturePage({ type: 'brief' });
      flashNotice(`Ran recipe “${recipe.name}”.`);
    },
    [flashNotice]
  );

  const runAutomationRule = useCallback(
    (rule: AutomationRule, silent = false) => {
      setStore((s) => ({
        ...s,
        appearance: {
          ...presetSettings(rule.preset),
          pageCount: s.appearance.pageCount,
          showBrand: s.appearance.showBrand,
        },
        workspaces: rule.focusMinutes
          ? { ...s.workspaces, timerEndsAt: Date.now() + rule.focusMinutes * 60_000 }
          : s.workspaces,
      }));
      if (!silent) {
        flashNotice(
          `Applied “${rule.name}”${rule.focusMinutes ? ` · ${rule.focusMinutes}m focus started` : ''}.`
        );
      }
    },
    [flashNotice]
  );

  // Fire enabled time-window automation only when the active rule transitions
  useEffect(() => {
    const check = () => {
      if (document.hidden) return;
      const match = findActiveAutomation(store.automations, new Date());
      const nextId = match?.id ?? null;
      if (nextId && nextId !== lastAutoRuleRef.current) {
        lastAutoRuleRef.current = nextId;
        runAutomationRule(match!, false);
      } else if (!nextId) {
        lastAutoRuleRef.current = null;
      }
    };
    check();
    const id = window.setInterval(check, 60_000);
    return () => window.clearInterval(id);
  }, [runAutomationRule, store.automations]);

  // Gently rotate fine-art wallpaper across morning, afternoon, evening, and night when enabled
  useEffect(() => {
    if (!store.appearance.artAutoRotate) return;
    const syncArt = () => {
      if (document.hidden) return;
      const target = artWallpaperForTime(new Date());
      setStore((s) => {
        if (!s.appearance.artAutoRotate) return s;
        if (s.appearance.backdrop === BackdropStyle.ART && s.appearance.artWallpaperId === target.id) return s;
        return {
          ...s,
          appearance: {
            ...s.appearance,
            backdrop: BackdropStyle.ART,
            artWallpaperId: target.id,
            backdropDim: target.defaultDim,
            palette: target.palette,
            customPalette: null,
            accent: '',
          },
        };
      });
    };
    syncArt();
    const id = window.setInterval(syncArt, 5 * 60_000);
    return () => window.clearInterval(id);
  }, [store.appearance.artAutoRotate]);

  // Apply E-Ink / scheduled bedtime grayscale filter cleanly on <html>
  useEffect(() => {
    const syncEink = () => {
      const sched = store.appearance.grayscaleSchedule;
      const inWindow = Boolean(
        sched?.enabled && isHourInWindow(new Date().getHours(), sched.startHour, sched.endHour)
      );
      const active = Boolean(store.appearance.eInkMode || inWindow);
      const root = document.documentElement;
      root.classList.remove('shambo-eink-mono', 'shambo-eink-paper');
      if (active) {
        root.classList.add(
          store.appearance.grayscaleTone === 'paper' ? 'shambo-eink-paper' : 'shambo-eink-mono'
        );
      }
    };
    syncEink();
    const id = window.setInterval(syncEink, 60_000);
    return () => window.clearInterval(id);
  }, [
    store.appearance.eInkMode,
    store.appearance.grayscaleSchedule,
    store.appearance.grayscaleTone,
  ]);

  const runCommand = useCallback(
    (raw: string, fromConsole = false) => {
      const trimmed = raw.trim();
      if (!trimmed) return;
      if (trimmed.toLowerCase() === 'shambo' || trimmed.toLowerCase().startsWith('shambo ')) {
        const rest = trimmed.slice(6).trim();
        const [sub = 'help', ...args] = rest.split(/\s+/);
        const key = sub.toLowerCase();
        let output = '';
        if (key === 'battery') {
          output = JSON.stringify({ level: readings.batteryText, detail: readings.batteryDetail }, null, 2);
        } else if (key === 'devices') {
          output = JSON.stringify(
            {
              deviceId: store.deviceId,
              devices: store.devices.map((d) => ({
                id: d.id,
                name: d.name,
                platform: d.platform,
                connected: d.connected,
                flags: d.flags,
              })),
            },
            null,
            2
          );
        } else if (key === 'auto') {
          const active = findActiveAutomation(store.automations, new Date());
          output = JSON.stringify(
            {
              activeId: active?.id ?? null,
              rules: store.automations.map((r) => ({
                id: r.id,
                name: r.name,
                enabled: r.enabled,
                window: `${String(r.startHour).padStart(2, '0')}:00-${String(r.endHour).padStart(2, '0')}:00`,
                preset: r.preset,
              })),
            },
            null,
            2
          );
        } else if (key === 'notify') {
          const title = args[0] || 'SHAMBO';
          const body = args.slice(1).join(' ') || 'Notification sent from CLI.';
          const item = {
            id: `ntf-${Date.now()}`,
            source: 'SHAMBO CLI',
            title,
            body,
            priority: 'normal' as const,
            createdAt: Date.now(),
            read: false,
            pinned: false,
          };
          setStore((s) => ({ ...s, notifications: [item, ...s.notifications] }));
          output = JSON.stringify({ ok: true, id: item.id, title, body }, null, 2);
          flashNotice(`Queued notification: ${title}`);
        } else if (key === 'essay') {
          output = JSON.stringify(
            store.essays.map((e) => ({ id: e.id, topic: e.topic ?? 'note', title: e.title, source: e.source, readMinutes: e.readMinutes, favorite: Boolean(e.favorite) })),
            null,
            2
          );
        } else if (key === 'art') {
          output = JSON.stringify(
            ART_WALLPAPERS.map((w) => ({ id: w.id, title: w.title, movement: w.movement, inspiredBy: w.inspiredBy, palette: w.palette })),
            null,
            2
          );
        } else if (key === 'sync') {
          output = JSON.stringify(
            {
              signedIn: Boolean(cloudUser),
              email: cloudUser?.email ?? null,
              autoSync: cloudPrefs.autoSync,
              lastSyncedAt: cloudLastSyncedAt,
              deviceId: store.deviceId,
              flags: cloudPrefs.flags,
            },
            null,
            2
          );
        } else if (key === 'version') {
          output = JSON.stringify(
            {
              name: 'SHAMBO',
              version: APP_VERSION_NAME,
              versionCode: APP_VERSION_CODE,
              theme: store.appearance.palette,
              face: homeFace,
              pages: pageCount,
              deviceId: store.deviceId,
            },
            null,
            2
          );
        } else {
          output = JSON.stringify(
            {
              cli: 'shambo <subcommand>',
              subcommands: ['battery', 'devices', 'auto', 'art', 'sync', 'notify <title> [body]', 'essay', 'version'],
              quickCapture: ['note <text>', 'todo <text>', 'idea <text>'],
            },
            null,
            2
          );
        }
        setCommandHistory((h) => [...h.slice(-49), trimmed]);
        appendConsole(trimmed, output, false);
        if (!fromConsole) setOverlay(LauncherOverlay.CONSOLE);
        return;
      }
      if (trimmed.toLowerCase() === 'art' || trimmed.toLowerCase().startsWith('art ')) {
        const arg = trimmed.slice(3).trim().toLowerCase();
        const chosen =
          !arg || arg === 'next'
            ? nextArtWallpaper(store.appearance.artWallpaperId)
            : findArtWallpaperByKeyword(arg);
        if (!chosen) {
          appendConsole(trimmed, `Art wallpapers: ${ART_WALLPAPERS.map((w) => w.id).join(', ')}`, true);
          if (!fromConsole) setOverlay(LauncherOverlay.CONSOLE);
          return;
        }
        setStore((s) => ({
          ...s,
          appearance: {
            ...s.appearance,
            artAutoRotate: false,
            backdrop: BackdropStyle.ART,
            artWallpaperId: chosen.id,
            backdropDim: chosen.defaultDim,
            palette: chosen.palette,
            customPalette: null,
            accent: '',
          },
        }));
        flashNotice(`Art wallpaper: ${chosen.title} (${chosen.inspiredBy})`);
        if (fromConsole) appendConsole(trimmed, `Switched art wallpaper to ${chosen.title}.`);
        return;
      }
      const quickMatch = trimmed.match(/^(note|todo|idea)\s+(.+)$/i);
      if (quickMatch) {
        const prefix = quickMatch[1].toLowerCase();
        const text = quickMatch[2].trim();
        const isTodo = prefix === 'todo';
        const wsId = store.workspaces.activeId ?? store.workspaces.spaces[0]?.id ?? '';
        const item: SavedItem = {
          id: `note-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
          kind: isTodo ? ItemKind.ACTION : ItemKind.NOTE,
          title: text.slice(0, 72),
          body: text,
          category: isTodo ? 'To-do' : prefix === 'idea' ? 'Idea' : 'Quick note',
          workspaceId: wsId,
          suggestion: 'Captured via quick stream',
          dueOn: isTodo ? todayIsoDate() : '',
          createdAt: Date.now(),
          tags: [prefix, 'tui-stream'],
          suggestedTags: [],
          sourceItemId: '',
        };
        setStore((s) => ({
          ...s,
          workspaces: {
            ...s.workspaces,
            items: [item, ...s.workspaces.items],
          },
        }));
        setCommandHistory((h) => [...h.slice(-49), trimmed]);
        const wsName = store.workspaces.spaces.find((w) => w.id === wsId)?.name ?? 'Workspace';
        flashNotice(`Saved ${item.category.toLowerCase()} to ${wsName}.`);
        if (fromConsole) appendConsole(trimmed, `Saved ${item.category}: "${item.title}" → ${wsName}`);
        return;
      }
      if (trimmed.toLowerCase() === 'eink' || trimmed.toLowerCase().startsWith('eink ')) {
        const arg = trimmed.slice(4).trim().toLowerCase();
        setStore((s) => {
          const nextVal =
            arg === 'on' ? true : arg === 'off' ? false : !s.appearance.eInkMode;
          flashNotice(nextVal ? 'E-Ink mode enabled.' : 'E-Ink mode disabled.');
          if (fromConsole) appendConsole(trimmed, `E-Ink mode ${nextVal ? 'ON' : 'OFF'}.`);
          return { ...s, appearance: { ...s.appearance, eInkMode: nextVal } };
        });
        return;
      }
      if (['omaracle', 'orb', 'voice'].includes(trimmed.toLowerCase())) {
        setOverlay(null);
        setOmaracleOpen(true);
        return;
      }
      if (trimmed.toLowerCase() === 'wheel') {
        setOverlay(null);
        setWheelOpen(true);
        return;
      }
      setCommandHistory((h) => [...h.slice(-49), trimmed]);

      const res = executeCommand(trimmed, DEFAULT_APPS, store.appearance.palette, commandHistory);
      switch (res.type) {
        case 'clear':
          setConsoleEntries([]);
          return;
        case 'message':
          appendConsole(trimmed, res.text, res.isError);
          if (!fromConsole) setOverlay(LauncherOverlay.CONSOLE);
          return;
        case 'battery':
          appendConsole(trimmed, `Battery: ${readings.batteryText} (${readings.batteryDetail})`);
          if (!fromConsole) setOverlay(LauncherOverlay.CONSOLE);
          return;
        case 'navigate':
          setFeaturePage(null);
          setOverlay(null);
          setPanel(res.panel);
          if (fromConsole) appendConsole(trimmed, `Opened ${res.panel.toLowerCase()}.`);
          return;
        case 'search':
          setFeaturePage(null);
          setOverlay(null);
          setPanel(LauncherPanel.APPS);
          setAppQuery(res.query);
          if (fromConsole) appendConsole(trimmed, `Searching apps for “${res.query}”.`);
          return;
        case 'theme':
          setStore((s) => ({
            ...s,
            appearance: { ...s.appearance, palette: res.profile, customPalette: null },
          }));
          flashNotice(`Switched theme to ${res.profile.toLowerCase().replace(/_/g, ' ')}.`);
          if (fromConsole) appendConsole(trimmed, `Theme changed to ${res.profile}.`);
          return;
        case 'face':
          setStore((s) => ({ ...s, appearance: { ...s.appearance, homeFace: res.face } }));
          setFeaturePage(null);
          setPanel(LauncherPanel.HOME);
          flashNotice(`Home face set to ${HOME_FACE_META[res.face].label}.`);
          if (fromConsole) appendConsole(trimmed, `Face switched to ${res.face}.`);
          return;
        case 'page':
          setFeaturePage(null);
          setPanel(LauncherPanel.HOME);
          setActiveHomePage(Math.max(0, Math.min(pageCount - 1, res.page)));
          return;
        case 'appearance':
          setOverlay(LauncherOverlay.APPEARANCE);
          return;
        case 'deck':
          setOverlay(LauncherOverlay.DECK);
          return;
        case 'launch':
          setOverlay(null);
          if (res.app.command) {
            runCommand(res.app.command, false);
          } else {
            flashNotice(`Launched ${res.app.label}.`);
          }
          if (fromConsole) appendConsole(trimmed, `Launched ${res.app.label}.`);
          return;
        case 'feature': {
          if (res.request.kind === 'focus') {
            const ends = Date.now() + res.request.minutes * 60_000;
            setStore((s) => ({ ...s, workspaces: { ...s.workspaces, timerEndsAt: ends } }));
            flashNotice(`Started ${res.request.minutes}-minute focus timer.`);
          }
          if (res.request.kind === 'recipes' && res.request.run) {
            const targetName = res.request.name.toLowerCase();
            const rec = store.workspaces.recipes.find((r) => r.name.toLowerCase().includes(targetName));
            if (rec) {
              applyRecipe(rec);
              return;
            }
          }
          setOverlay(null);
          setFeaturePage(featurePageFromRequest(res.request));
          if (fromConsole) appendConsole(trimmed, `Opened ${res.request.kind.replace('_', ' ')}.`);
          return;
        }
      }
    },
    [
      appendConsole,
      applyRecipe,
      cloudLastSyncedAt,
      cloudPrefs.autoSync,
      cloudPrefs.flags,
      cloudUser,
      commandHistory,
      flashNotice,
      homeFace,
      pageCount,
      readings.batteryDetail,
      readings.batteryText,
      store.appearance.artWallpaperId,
      store.appearance.palette,
      store.automations,
      store.deviceId,
      store.devices,
      store.essays,
      store.workspaces.activeId,
      store.workspaces.recipes,
      store.workspaces.spaces,
    ]
  );

  const launchApp = useCallback(
    (app: LauncherApp) => {
      const key = (app.packageName || app.component || app.label).toLowerCase();
      setAppUsage((prev) => {
        const next = { ...prev, [key]: (prev[key] ?? 0) + 1 };
        try {
          localStorage.setItem('shambo.appUsage.v1', JSON.stringify(next));
        } catch {
          // ignore
        }
        return next;
      });
      if (app.command) {
        runCommand(app.command, false);
        return;
      }
      if (app.packageName && launchNativeApp(app.packageName)) return;
      flashNotice(`Opened ${app.label}.`);
    },
    [flashNotice, runCommand]
  );

  const handleOpenAppOptions = useCallback((app: LauncherApp) => {
    setAppOptions(app);
  }, []);

  const handleOpenFolders = useCallback(() => {
    setFolderModal({});
  }, []);

  const handleRefreshApps = useCallback(() => {
    refreshPhoneApps(false);
  }, [refreshPhoneApps]);

  const runGestureAction = useCallback(
    (action: GestureAction) => {
      switch (action) {
        case GestureAction.NONE:
          return;
        case GestureAction.LOCK_SCREEN: {
          triggerHaptic(14);
          const result = lockNativeScreen();
          if (result === 'needs_permission') {
            flashNotice('Turn on “SHAMBO Screen Lock” in Accessibility settings to enable double-tap screen off.');
            openNativeAccessibilitySettings();
          } else if (result === 'unsupported') {
            flashNotice('Double-tap screen lock requires Android 9 or newer.');
          } else if (result === 'unavailable') {
            flashNotice('Update Android APK (ShamboLockService) to turn off screen on double-tap.');
          }
          return;
        }
        case GestureAction.SEARCH:
          setOverlay(LauncherOverlay.PALETTE);
          return;
        case GestureAction.APPS:
          setFeaturePage(null);
          setPanel(LauncherPanel.APPS);
          return;
        case GestureAction.DECK:
          setOverlay(LauncherOverlay.DECK);
          return;
        case GestureAction.CONSOLE:
          setOverlay(LauncherOverlay.CONSOLE);
          return;
        case GestureAction.NOTIFICATIONS:
          setFeaturePage({ type: 'inbox' });
          return;
      }
    },
    [flashNotice]
  );

  const startVoicePrompt = () => {
    // Toggle off cleanly if already listening
    if (voiceRecogRef.current) {
      voiceManualStopRef.current = true;
      const active = voiceRecogRef.current;
      voiceRecogRef.current = null;
      active.onresult = null;
      active.onerror = null;
      active.onend = null;
      try {
        active.abort();
      } catch {
        // Ignore abort errors
      }
      setListeningVoice(false);
      return;
    }

    const micGranted = hasNativeMicPermission();
    if (micGranted === false) {
      requestNativeMicPermission();
      flashNotice('Allow microphone access in the Android popup, then tap Mic again.');
      return;
    }
    const win = window as unknown as {
      SpeechRecognition?: new () => {
        lang: string;
        onresult: ((ev: { results: ArrayLike<ArrayLike<{ transcript: string }>> }) => void) | null;
        onerror: ((ev?: { error?: string }) => void) | null;
        onend: (() => void) | null;
        start: () => void;
        stop: () => void;
        abort: () => void;
      };
      webkitSpeechRecognition?: new () => {
        lang: string;
        onresult: ((ev: { results: ArrayLike<ArrayLike<{ transcript: string }>> }) => void) | null;
        onerror: ((ev?: { error?: string }) => void) | null;
        onend: (() => void) | null;
        start: () => void;
        stop: () => void;
        abort: () => void;
      };
    };
    const SR = win.SpeechRecognition ?? win.webkitSpeechRecognition;
    if (!SR) {
      flashNotice('Voice dictation unavailable in this WebView — tap to type.');
      return;
    }
    try {
      voiceManualStopRef.current = false;
      const recog = new SR();
      recog.lang = 'en-US';
      voiceRecogRef.current = recog;
      setListeningVoice(true);
      recog.onresult = (ev) => {
        const transcript = ev.results?.[0]?.[0]?.transcript ?? '';
        if (transcript) {
          setPromptDraft(transcript);
          flashNotice(`Heard: “${transcript}”`);
        }
      };
      recog.onerror = (ev) => {
        const wasManual = voiceManualStopRef.current;
        voiceRecogRef.current = null;
        recog.onresult = null;
        recog.onerror = null;
        recog.onend = null;
        setListeningVoice(false);
        const code = ev?.error ?? '';
        if (code === 'aborted' && wasManual) return;
        if (code === 'not-allowed' || code === 'service-not-allowed') {
          requestNativeMicPermission();
          flashNotice('Mic blocked — allow Microphone in Settings → Apps → SHAMBO → Permissions.');
        } else if (code === 'no-speech') {
          flashNotice('No speech detected — tap Mic and speak clearly.');
        } else if (code === 'network') {
          flashNotice('Speech recognition needs internet access.');
        } else if (code !== 'aborted') {
          flashNotice(`Could not capture voice${code ? ` (${code})` : ''}.`);
        }
      };
      recog.onend = () => {
        voiceRecogRef.current = null;
        recog.onresult = null;
        recog.onerror = null;
        recog.onend = null;
        setListeningVoice(false);
      };
      recog.start();
    } catch {
      voiceRecogRef.current = null;
      setListeningVoice(false);
      flashNotice('Microphone unavailable — check Android Mic permission.');
    }
  };

  const pinAction = (title: string, command: string) => {
    const exists = store.workspaces.items.some(
      (i) => i.kind === ItemKind.ACTION && i.body.toLowerCase() === command.toLowerCase()
    );
    if (exists) {
      flashNotice(`“${title}” is already pinned.`);
      return;
    }
    const item: SavedItem = {
      id: `pin-${Date.now()}`,
      kind: ItemKind.ACTION,
      title,
      body: command,
      category: 'Action',
      workspaceId: '',
      suggestion: '',
      dueOn: '',
      createdAt: Date.now(),
      tags: [],
      suggestedTags: [],
      sourceItemId: '',
    };
    setStore((s) => ({ ...s, workspaces: { ...s.workspaces, items: [item, ...s.workspaces.items] } }));
    flashNotice(`Pinned “${title}” to Home.`);
  };

  const unpinItem = (item: SavedItem) => {
    setRemovedPin(item);
    if (removedPinTimerRef.current !== null) window.clearTimeout(removedPinTimerRef.current);
    removedPinTimerRef.current = window.setTimeout(() => {
      setRemovedPin(null);
      removedPinTimerRef.current = null;
    }, 6000);
    setStore((s) => ({
      ...s,
      workspaces: { ...s.workspaces, items: s.workspaces.items.filter((i) => i.id !== item.id) },
    }));
  };

  const restorePin = () => {
    if (!removedPin) return;
    if (removedPinTimerRef.current !== null) {
      window.clearTimeout(removedPinTimerRef.current);
      removedPinTimerRef.current = null;
    }
    const item = removedPin;
    setRemovedPin(null);
    setStore((s) => ({ ...s, workspaces: { ...s.workspaces, items: [item, ...s.workspaces.items] } }));
  };

  const toggleDockFavorite = (app: LauncherApp) => {
    setStore((s) => {
      const exists = s.dockFavorites.includes(app.component);
      const next = exists
        ? s.dockFavorites.filter((c) => c !== app.component)
        : [...s.dockFavorites.slice(0, 5), app.component];
      return { ...s, dockFavorites: next };
    });
    flashNotice(
      store.dockFavorites.includes(app.component)
        ? `Removed ${app.label} from dock.`
        : `Added ${app.label} to dock.`
    );
  };

  const addHomeWidget = (kind: 'label' | 'pet', target: WidgetPlacement = 'Home', page = activeHomePage) => {
    const id = `w-${kind}-${Date.now()}`;
    const widget: HomeWidget =
      kind === 'label'
        ? { id, kind: 'label', label: 'LAbel', style: { ...DEFAULT_LABEL_STYLE }, page }
        : { id, kind: 'pet', label: 'Unlock Pet', page };
    setStore((s) => ({
      ...s,
      widgets: {
        widgets: [...s.widgets.widgets, widget],
        placements: { ...s.widgets.placements, [id]: target },
      },
    }));
    setPickerOpen(false);
    flashNotice(
      target === 'Deck'
        ? `Added ${widget.label} card to Control Deck.`
        : `Added ${widget.label} card to Home page ${page + 1}.`
    );
  };

  const moveWidgetPlacement = (widgetId: string, target: WidgetPlacement) => {
    setStore((s) => ({
      ...s,
      widgets: {
        ...s.widgets,
        placements: { ...s.widgets.placements, [widgetId]: target },
      },
    }));
    flashNotice(`Moved widget to ${target}.`);
  };

  const removeWidget = (widgetId: string) => {
    setStore((s) => {
      const nextPlacements = { ...s.widgets.placements };
      delete nextPlacements[widgetId];
      return {
        ...s,
        widgets: {
          widgets: s.widgets.widgets.filter((w) => w.id !== widgetId),
          placements: nextPlacements,
        },
      };
    });
  };

  const installOwlWidget = (spec: CustomOwlWidgetSpec, target: 'Home' | 'Deck' = 'Home', page = activeHomePage) => {
    const id = `w-owl-${spec.id}-${Date.now()}`;
    const widget: HomeWidget = { id, kind: 'owl', label: spec.name, owlSpec: spec, page };
    setStore((s) => ({
      ...s,
      widgets: {
        widgets: [...s.widgets.widgets, widget],
        placements: { ...s.widgets.placements, [id]: target },
      },
    }));
  };

  const handleExportEncrypted = async (passphrase: string) => {
    const envelope = await encryptPayload({ ...store, exportedAt: new Date().toISOString() }, passphrase);
    downloadEncryptedFile(envelope, todayIsoDate());
    flashNotice(`Encrypted vault exported (checksum ${envelope.checksum}).`);
  };

  const handleImportBackup = (file: File, passphrase?: string) => {
    const reader = new FileReader();
    reader.onload = async () => {
      try {
        const parsed = JSON.parse(String(reader.result));
        if (isEncryptedEnvelope(parsed)) {
          if (!passphrase || passphrase.trim().length < 4) {
            flashNotice('Enter your vault passphrase above before importing a .shambo.enc file.');
            return;
          }
          const decrypted = await decryptPayload<ShamboBackup>(parsed, passphrase);
          setStore(sanitizeState(decrypted));
          flashNotice('Encrypted vault unlocked and restored.');
          return;
        }
        if (!parsed || typeof parsed !== 'object' || !parsed.appearance || !parsed.workspaces) {
          throw new Error('Invalid format');
        }
        setStore(sanitizeState(parsed));
        flashNotice('Backup validated and restored.');
      } catch (err) {
        flashNotice(err instanceof Error ? err.message : 'Could not restore backup file.');
      }
    };
    reader.readAsText(file);
  };

  // Handle PWA shortcut (?cmd=...) & Android Web Share Target (?text=...&title=...&url=...) on boot
  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const cmd = params.get('cmd');
    const sharedText = [params.get('title'), params.get('text'), params.get('url')].filter(Boolean).join('\n');
    if (cmd) {
      runCommand(cmd, false);
      window.history.replaceState({}, '', window.location.pathname);
    } else if (sharedText) {
      const item: SavedItem = {
        id: `share-${Date.now()}`,
        kind: ItemKind.NOTE,
        title: params.get('title') || 'Shared Capture',
        body: sharedText,
        category: 'Share',
        workspaceId: store.workspaces.activeId,
        suggestion: '',
        dueOn: '',
        createdAt: Date.now(),
        tags: ['shared'],
        suggestedTags: [],
        sourceItemId: '',
      };
      setStore((s) => ({ ...s, workspaces: { ...s.workspaces, items: [item, ...s.workspaces.items] } }));
      setFeaturePage({ type: 'item', id: item.id });
      flashNotice('Saved shared content into your active workspace.');
      window.history.replaceState({}, '', window.location.pathname);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Receive native Android ACTION_SEND shared text when opened or resumed via Share menu
  useEffect(() => {
    const pullNativeShare = () => {
      const incoming = consumePendingSharedText();
      if (!incoming) return;
      const item: SavedItem = {
        id: `share-${Date.now()}`,
        kind: ItemKind.NOTE,
        title: incoming.split('\n')[0].slice(0, 72) || 'Shared Capture',
        body: incoming,
        category: 'Share',
        workspaceId: store.workspaces.activeId,
        suggestion: '',
        dueOn: '',
        createdAt: Date.now(),
        tags: ['shared'],
        suggestedTags: [],
        sourceItemId: '',
      };
      setStore((s) => ({ ...s, workspaces: { ...s.workspaces, items: [item, ...s.workspaces.items] } }));
      setFeaturePage({ type: 'item', id: item.id });
      flashNotice('Saved shared text from Android into your active workspace.');
    };
    pullNativeShare();
    window.addEventListener('focus', pullNativeShare);
    return () => window.removeEventListener('focus', pullNativeShare);
  }, [flashNotice, store.workspaces.activeId]);

  const favorites = useMemo(
    () =>
      store.dockFavorites
        .map((comp) => DEFAULT_APPS.find((a) => a.component === comp))
        .filter((a): a is LauncherApp => Boolean(a)),
    [store.dockFavorites]
  );

  const activeWorkspace = store.workspaces.spaces.find((s) => s.id === store.workspaces.activeId) ?? null;
  const homePins = store.workspaces.items.filter(
    (it) => it.kind === ItemKind.ACTION && (!it.workspaceId || it.workspaceId === activeWorkspace?.id)
  );
  const dueReminders = store.workspaces.items.filter(
    (it) => it.dueOn && it.dueOn <= todayIsoDate() && (!it.workspaceId || it.workspaceId === activeWorkspace?.id)
  );
  const homeWidgets = store.widgets.widgets.filter((w) => {
    const isHome = store.widgets.placements[w.id] === 'Home' || !store.widgets.placements[w.id];
    if (!isHome) return false;
    const p = w.page ?? 0;
    return editingHome || p === activeHomePage;
  });

  const tryEvalMath = (raw: string): string | null => {
    const clean = raw.trim().replace(/×/g, '*').replace(/÷/g, '/');
    if (!clean || !/^[0-9+\-*/().\s%]+$/.test(clean) || !/[+\-*/%]/.test(clean)) return null;
    try {
      const val = Function(`"use strict"; return (${clean});`)() as unknown;
      if (typeof val === 'number' && Number.isFinite(val)) {
        return Number.isInteger(val) ? String(val) : String(Number(val.toFixed(6)));
      }
    } catch {
      return null;
    }
    return null;
  };

  const quickCommandsList = useMemo(
    () => [
      { label: 'Scan apps for widgets', cmd: 'widgets', hint: 'Widgets Store' },
      { label: 'GymMane workouts', cmd: 'gym', hint: 'Fitness' },
      { label: 'Lumen gallery', cmd: 'lumen', hint: 'Photos' },
      { label: 'Unlock Pet', cmd: 'pet', hint: 'Companion' },
      { label: 'Files explorer', cmd: 'files', hint: 'Storage' },
      { label: 'Money ledger', cmd: 'money', hint: 'Finance' },
      { label: 'Appearance studio', cmd: 'appearance', hint: 'Glass & theme' },
      { label: 'System monitor', cmd: 'system', hint: 'Device info' },
      { label: 'Control Deck', cmd: 'deck', hint: 'Quick toggles' },
      { label: 'Settings & sync', cmd: 'settings', hint: 'Backup & auth' },
      { label: 'User Guide', cmd: 'guide', hint: 'Help' },
    ],
    []
  );

  const searchSuggestions = useMemo(() => {
    const q = promptDraft.trim().toLowerCase();
    if (!q) return { apps: [] as LauncherApp[], commands: [] as typeof quickCommandsList, math: null as string | null };
    const seen = new Set<string>();
    const mergedApps: LauncherApp[] = [];
    for (const app of [...phoneApps, ...DEFAULT_APPS]) {
      const k = (app.packageName || app.component || app.label).toLowerCase();
      if (seen.has(k)) continue;
      seen.add(k);
      if (
        app.label.toLowerCase().includes(q) ||
        (app.packageName ?? '').toLowerCase().includes(q) ||
        app.category.toLowerCase().includes(q)
      ) {
        mergedApps.push(app);
      }
    }
    mergedApps.sort((a, b) => {
      const aStarts = a.label.toLowerCase().startsWith(q) ? 1 : 0;
      const bStarts = b.label.toLowerCase().startsWith(q) ? 1 : 0;
      if (aStarts !== bStarts) return bStarts - aStarts;
      const ak = (a.packageName || a.component || a.label).toLowerCase();
      const bk = (b.packageName || b.component || b.label).toLowerCase();
      return (appUsage[bk] ?? 0) - (appUsage[ak] ?? 0);
    });
    const matchedCmds = quickCommandsList.filter(
      (c) => c.label.toLowerCase().includes(q) || c.cmd.toLowerCase().includes(q) || c.hint.toLowerCase().includes(q)
    );
    return {
      apps: mergedApps.slice(0, 4),
      commands: matchedCmds.slice(0, 3),
      math: tryEvalMath(promptDraft),
    };
  }, [appUsage, phoneApps, promptDraft, quickCommandsList]);

  const submitPrompt = (e: React.FormEvent) => {
    e.preventDefault();
    const q = promptDraft.trim();
    if (!q) {
      setOverlay(LauncherOverlay.PALETTE);
      return;
    }
    const lower = q.toLowerCase();
    // Smart natural-language routing
    if (searchSuggestions.math) {
      navigator.clipboard?.writeText(searchSuggestions.math).catch(() => {});
      flashNotice(`= ${searchSuggestions.math} (copied)`);
      setPromptDraft('');
      return;
    }
    if (lower.includes('scan widget') || lower.includes('widgets scan') || (lower.includes('widget') && lower.includes('label'))) {
      setFeaturePage({ type: 'widgets_store' });
      flashNotice('Tap “Scan phone apps” to create widgets for your apps & LAbel.');
    } else if (lower.startsWith('remember ') || lower.startsWith('note ') || lower.startsWith('buy ') || lower.startsWith('remind me ')) {
      const title = q.replace(/^(remember|note|buy|remind me)\s+/i, '').trim();
      if (title) {
        const isTask = lower.startsWith('buy ') || lower.startsWith('remind me ');
        const item: SavedItem = {
          id: `smart-${Date.now()}`,
          kind: ItemKind.NOTE,
          title: title.slice(0, 72),
          body: q,
          category: isTask ? 'Task' : 'Note',
          workspaceId: store.workspaces.activeId,
          suggestion: '',
          dueOn: lower.startsWith('remind me ') ? todayIsoDate() : '',
          createdAt: Date.now(),
          tags: isTask ? ['quick-capture', 'task'] : ['quick-capture'],
          suggestedTags: [],
          sourceItemId: '',
        };
        setStore((s) => ({ ...s, workspaces: { ...s.workspaces, items: [item, ...s.workspaces.items] } }));
        flashNotice(`Saved ${item.category.toLowerCase()}: “${item.title}”.`);
      }
    } else if (lower.startsWith('open ') && searchSuggestions.apps.length > 0) {
      launchApp(searchSuggestions.apps[0]);
    } else if (lower.startsWith('find ') || lower.startsWith('photo ')) {
      setFeaturePage({ type: 'lumen', tab: 'search' });
    } else if (lower.includes('workout') || lower.includes('train') || lower.includes('gym')) {
      runCommand('gym', false);
    } else if (lower.includes('photo') || lower.includes('gallery') || lower.includes('lumen')) {
      runCommand('lumen', false);
    } else if (searchSuggestions.apps.length === 1 && !searchSuggestions.commands.length) {
      launchApp(searchSuggestions.apps[0]);
    } else {
      runCommand(q, false);
    }
    setPromptDraft('');
  };

  const dockEl = (
    <div
      className={`relative z-30 mx-auto flex w-full min-w-0 flex-col gap-2 ${
        store.appearance.dock === DockStyle.FULL
          ? 'max-w-none'
          : store.appearance.dock === DockStyle.COMPACT
          ? 'max-w-sm'
          : 'max-w-4xl'
      }`}
    >
      <form
        onSubmit={submitPrompt}
        style={{
          ...glassCss(palette, store.appearance, { minimumOpacity: 0.78 }),
          padding: '6px 8px',
        }}
        className="flex items-center gap-2"
      >
        <span className="pl-2 font-mono text-base font-bold" style={{ color: palette.primary }}>
          ›
        </span>
        <input
          value={promptDraft}
          onChange={(e) => setPromptDraft(e.target.value)}
          placeholder={
            store.appearance.dock === DockStyle.COMPACT
              ? 'Search apps...'
              : 'Search apps, math (12*8), note ..., gym, scan widgets...'
          }
          className="min-h-[40px] min-w-0 flex-1 bg-transparent font-mono text-xs outline-none placeholder:opacity-60 sm:text-sm"
          style={{ color: palette.text }}
        />
        {promptDraft && (
          <button
            type="button"
            onClick={() => setPromptDraft('')}
            aria-label="Clear search"
            className="inline-flex h-8 w-8 shrink-0 cursor-pointer items-center justify-center rounded-md opacity-70 hover:opacity-100"
            style={{ color: palette.text }}
          >
            <X size={14} />
          </button>
        )}
        <button
          type="button"
          onClick={startVoicePrompt}
          aria-label="Voice prompt"
          title="Voice dictation"
          className="inline-flex h-9 w-9 shrink-0 cursor-pointer items-center justify-center border transition-colors oma-hover"
          style={{
            borderColor: listeningVoice ? palette.primary : palette.line,
            color: listeningVoice ? palette.primary : palette.muted,
          }}
        >
          <Mic size={15} />
        </button>
        <button
          type="button"
          onClick={() => setOverlay(LauncherOverlay.PALETTE)}
          aria-label="Command Palette"
          title="Command Palette (Ctrl+K)"
          className="hidden h-9 cursor-pointer items-center border px-2.5 font-mono text-[11px] oma-hover sm:inline-flex"
          style={{ borderColor: palette.line, color: palette.muted }}
        >
          Ctrl+K
        </button>
        <TerminalButton
          palette={palette}
          className="min-h-[36px]"
          style={{ color: palette.primary }}
          onClick={() => setOverlay(LauncherOverlay.CONSOLE)}
        >
          <Terminal size={14} />
          <span className="hidden sm:inline">Console</span>
        </TerminalButton>
      </form>

      {promptDraft.trim().length > 0 &&
        (searchSuggestions.math || searchSuggestions.apps.length > 0 || searchSuggestions.commands.length > 0) && (
          <div
            style={glassCss(palette, store.appearance, { minimumOpacity: 0.9 })}
            className="flex flex-col gap-2 rounded-xl border p-2.5 shadow-lg"
          >
            {searchSuggestions.math && (
              <button
                type="button"
                onClick={() => {
                  navigator.clipboard?.writeText(searchSuggestions.math!).catch(() => {});
                  flashNotice(`Copied ${searchSuggestions.math}`);
                  setPromptDraft('');
                }}
                className="flex cursor-pointer items-center justify-between rounded-lg border px-3 py-2 text-left font-mono text-xs"
                style={{ borderColor: palette.primary, backgroundColor: `${palette.primary}18`, color: palette.text }}
              >
                <span style={{ color: palette.primary }}>= {searchSuggestions.math}</span>
                <span className="text-[10px]" style={{ color: palette.muted }}>Tap to copy</span>
              </button>
            )}
            {searchSuggestions.apps.length > 0 && (
              <div className="flex flex-col gap-1">
                <div className="px-1 font-mono text-[10px] uppercase tracking-wider" style={{ color: palette.muted }}>
                  Apps
                </div>
                <div className="grid grid-cols-1 gap-1.5 sm:grid-cols-2">
                  {searchSuggestions.apps.map((app) => (
                    <button
                      key={app.packageName || app.component || app.label}
                      type="button"
                      onClick={() => {
                        launchApp(app);
                        setPromptDraft('');
                      }}
                      className="flex min-w-0 cursor-pointer items-center gap-2.5 rounded-lg border px-2.5 py-2 text-left transition-colors oma-hover"
                      style={{ borderColor: palette.line, backgroundColor: `${palette.background}80` }}
                    >
                      <AppIcon
                        iconKey={app.iconKey}
                        accent={app.accent}
                        palette={palette}
                        tintMode={store.appearance.iconTint}
                        iconUrl={
                          store.appearance.iconTint === IconTintMode.ORIGINAL && app.packageName
                            ? getNativeAppIcon(app.packageName, store.appearance.iconPack) || undefined
                            : undefined
                        }
                        size={18}
                        alt={app.label}
                      />
                      <div className="min-w-0 flex-1">
                        <div className="truncate text-xs font-semibold" style={{ color: palette.text }}>
                          {app.label}
                        </div>
                        <div className="truncate text-[10px]" style={{ color: palette.muted }}>
                          {app.category}
                        </div>
                      </div>
                    </button>
                  ))}
                </div>
              </div>
            )}
            {searchSuggestions.commands.length > 0 && (
              <div className="flex flex-wrap gap-1.5 border-t pt-2" style={{ borderColor: palette.line }}>
                {searchSuggestions.commands.map((c) => (
                  <button
                    key={c.cmd}
                    type="button"
                    onClick={() => {
                      runCommand(c.cmd, false);
                      setPromptDraft('');
                    }}
                    className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg border px-2.5 py-1.5 font-mono text-[11px] oma-hover"
                    style={{ borderColor: palette.line, backgroundColor: `${palette.background}70`, color: palette.text }}
                  >
                    <span style={{ color: palette.primary }}>›</span>
                    <span>{c.label}</span>
                  </button>
                ))}
              </div>
            )}
          </div>
        )}
    </div>
  );

  // Full-screen overlays
  if (overlay === LauncherOverlay.APPEARANCE) {
    return (
      <div className="relative min-h-dvh w-full max-w-full overflow-x-hidden">
        <BackdropCanvas appearance={store.appearance} palette={palette} />
        <AppearanceStudio
          appearance={store.appearance}
          palette={palette}
          onChange={(appearance) => setStore((s) => ({ ...s, appearance }))}
          onClose={() => setOverlay(null)}
        />
      </div>
    );
  }

  if (overlay === LauncherOverlay.DECK) {
    return (
      <div className="relative min-h-dvh w-full max-w-full overflow-x-hidden">
        <BackdropCanvas appearance={store.appearance} palette={palette} />
        <ControlDeck
          appearance={store.appearance}
          palette={palette}
          workspaces={store.workspaces}
          widgets={store.widgets}
          gym={store.gym}
          lumen={store.lumen}
          money={store.money}
          essays={store.essays}
          unlocksToday={store.petState.unlocksToday}
          unlockGoal={store.petSettings.dailyUnlockGoal}
          batteryText={readings.batteryText}
          networkText={readings.networkText}
          onClose={() => setOverlay(null)}
          onCommand={(cmd) => runCommand(cmd, false)}
          onActivateWorkspace={(id) =>
            setStore((s) => ({ ...s, workspaces: { ...s.workspaces, activeId: id } }))
          }
          onMoveWidget={(wid, target) => moveWidgetPlacement(wid, target)}
          onRemoveWidget={(wid) => removeWidget(wid)}
        />
      </div>
    );
  }

  const featureTitle = (() => {
    if (!featurePage) return '';
    switch (featurePage.type) {
      case 'big_brother': return 'Big Brother × Lumen';
      case 'workspaces': return 'Workspaces';
      case 'recipes': return 'Recipes';
      case 'brief': return 'Briefing and focus';
      case 'inbox': return 'Notification Inbox';
      case 'find': return 'Saved items';
      case 'guide': return 'Guide';
      case 'money': return 'Money';
      case 'tools': return 'Tools';
      case 'settings': return 'Launcher settings';
      case 'split': return 'Split bill';
      case 'calc': return 'Calculator';
      case 'pet': return 'Unlock Pet';
      case 'gym': return 'GymMane';
      case 'lumen': return 'Big Brother × Lumen';
      case 'widgets_store': return '.owl Widget Store';
      case 'files': return 'Files';
      case 'item': return 'Item';
    }
  })();

  const renderHomeSection = (section: HomeSection) => {
    switch (section) {
      case HomeSection.CLOCK:
        return <HomeClock key={section} appearance={store.appearance} palette={palette} />;

      case HomeSection.FOLDERS:
        return (
          <TerminalCard
            key={section}
            title="Folders"
            appearance={store.appearance}
            palette={palette}
            action={
              editingHome && (
                <button
                  type="button"
                  onClick={() => setFolderModal({})}
                  className="cursor-pointer text-xs font-semibold"
                  style={{ color: palette.secondary }}
                >
                  Manage folders
                </button>
              )
            }
          >
            <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-3">
              {store.folders.map((folder: AppFolder) => (
                <button
                  key={folder.id}
                  type="button"
                  onClick={() => setFolderModal({ folderId: folder.id })}
                  style={{
                    borderColor: palette.line,
                    backgroundColor: `${palette.background}66`,
                    color: palette.text,
                  }}
                  className="flex min-h-[54px] cursor-pointer items-center gap-3 rounded-xl border px-3.5 text-left transition-colors hover:border-[var(--shambo-primary)]"
                >
                  <Folder size={17} style={{ color: palette.primary }} className="shrink-0" />
                  <div className="min-w-0">
                    <div className="truncate text-sm font-semibold">{folder.name}</div>
                    <div className="text-[11px]" style={{ color: palette.muted }}>
                      {folder.entries.length} {folder.entries.length === 1 ? 'item' : 'items'}
                    </div>
                  </div>
                </button>
              ))}
            </div>
          </TerminalCard>
        );

      case HomeSection.READINGS:
        return (
          <TerminalCard key={section} title="System readings" appearance={store.appearance} palette={palette}>
            <div className="grid grid-cols-2 gap-3 text-xs sm:grid-cols-3">
              <div>
                <div style={{ color: palette.muted }}>Battery</div>
                <div className="mt-0.5 font-semibold tabular-nums" style={{ color: palette.text }}>
                  {readings.batteryText}
                </div>
              </div>
              <div>
                <div style={{ color: palette.muted }}>Network</div>
                <div className="mt-0.5 font-semibold" style={{ color: palette.text }}>
                  {readings.networkText}
                </div>
              </div>
              <div>
                <div style={{ color: palette.muted }}>Storage</div>
                <div className="mt-0.5 font-semibold tabular-nums" style={{ color: palette.text }}>
                  {readings.storageText}
                </div>
              </div>
            </div>
          </TerminalCard>
        );

      case HomeSection.RESUME: {
        return (
          <DailyBriefCard
            key={section}
            appearance={store.appearance}
            palette={palette}
            gym={store.gym}
            money={store.money}
            essays={store.essays}
            automations={store.automations}
            activeWorkspace={activeWorkspace ?? null}
            dueReminders={dueReminders}
            timerEndsAt={store.workspaces.timerEndsAt}
            nowTick={nowTick}
            onOpenGym={() => setFeaturePage({ type: 'gym' })}
            onOpenMoney={() => setFeaturePage({ type: 'money' })}
            onOpenWorkspace={() => setFeaturePage({ type: 'workspaces', query: '' })}
            onOpenBrief={() => setFeaturePage({ type: 'brief' })}
            onOpenItem={(id) => setFeaturePage({ type: 'item', id })}
            onToggleEssayFavorite={(essayId) =>
              setStore((s) => ({
                ...s,
                essays: s.essays.map((e) => (e.id === essayId ? { ...e, favorite: !e.favorite } : e)),
              }))
            }
            onStartFocus={(minutes) => {
              const ends = Date.now() + minutes * 60_000;
              setStore((s) => ({ ...s, workspaces: { ...s.workspaces, timerEndsAt: ends } }));
              flashNotice(`Started ${minutes}-minute focus sprint.`);
            }}
          />
        );
      }

      case HomeSection.PINS:
        if (homePins.length === 0 && !removedPin) return null;
        return (
          <TerminalCard key={section} title="Pinned actions" appearance={store.appearance} palette={palette}>
            <div className="grid gap-2 sm:grid-cols-2">
              {homePins.slice(0, 6).map((item) => (
                <div key={item.id} className="flex items-center gap-1.5">
                  <TerminalButton palette={palette} className="flex-1 justify-start" onClick={() => runCommand(item.body)}>
                    <Pin size={13} style={{ color: palette.primary }} />
                    <span className="truncate">{item.title}</span>
                  </TerminalButton>
                  <button
                    type="button"
                    onClick={() => unpinItem(item)}
                    aria-label={`Unpin ${item.title}`}
                    className="inline-flex h-10 w-9 shrink-0 cursor-pointer items-center justify-center rounded-lg text-xs oma-hover"
                    style={{ color: palette.muted }}
                  >
                    <X size={14} />
                  </button>
                </div>
              ))}
            </div>
            {removedPin && (
              <div className="flex items-center justify-between text-xs pt-1" style={{ color: palette.secondary }}>
                <span>Unpinned {removedPin.title}</span>
                <button type="button" onClick={restorePin} className="cursor-pointer font-semibold underline">
                  Undo
                </button>
              </div>
            )}
          </TerminalCard>
        );

      case HomeSection.WIDGETS: {
        if (homeWidgets.length === 0 && !editingHome) return null;
        return (
          <TerminalCard
            key={section}
            title={`Widgets · ${homeWidgets.length}`}
            appearance={store.appearance}
            palette={palette}
            action={
              <button
                type="button"
                onClick={() => setFeaturePage({ type: 'widgets_store' })}
                className="cursor-pointer font-mono text-[11px] font-semibold oma-hover"
                style={{ color: palette.primary }}
              >
                + Add
              </button>
            }
          >
            {homeWidgets.length === 0 ? (
              <div className="text-xs" style={{ color: palette.muted }}>
                No widgets on this page yet. Tap <strong>+ Add</strong> to place Outlook, Gemini, Maps, or .owl widgets on Home or Control Deck.
              </div>
            ) : (
              <div className="grid gap-3 md:grid-cols-2">
                {homeWidgets.map((w) => (
                  <div key={w.id} className="flex min-w-0 flex-col gap-2">
                    {w.kind === 'owl' ? (
                      <OwlWidgetCard
                        spec={w.owlSpec}
                        appearance={store.appearance}
                        palette={palette}
                        gym={store.gym}
                        lumen={store.lumen}
                        workspaces={store.workspaces}
                        money={store.money}
                        batteryText={readings.batteryText}
                        networkText={readings.networkText}
                        essays={store.essays}
                        unlocksToday={store.petState.unlocksToday}
                        unlockGoal={store.petSettings.dailyUnlockGoal}
                        onCommand={(cmd) => runCommand(cmd, false)}
                        onToggleEssayFavorite={(essayId) =>
                          setStore((s) => ({
                            ...s,
                            essays: s.essays.map((e) => (e.id === essayId ? { ...e, favorite: !e.favorite } : e)),
                          }))
                        }
                        onLogWater={(delta) =>
                          setStore((s) => {
                            const today = todayIsoDate();
                            const nextCount = Math.max(0, (s.gym.waterCupsByDate[today] ?? 0) + delta);
                            return {
                              ...s,
                              gym: {
                                ...s.gym,
                                waterCupsByDate: { ...s.gym.waterCupsByDate, [today]: nextCount },
                              },
                            };
                          })
                        }
                      />
                    ) : w.kind === 'label' ? (
                      <LabelMusicCard
                        appearance={store.appearance}
                        palette={palette}
                        styleConfig={w.style}
                        editing={editingHome}
                        onUpdateStyle={(style) =>
                          setStore((s) => ({
                            ...s,
                            widgets: {
                              ...s.widgets,
                              widgets: s.widgets.widgets.map((item) =>
                                item.id === w.id && item.kind === 'label' ? { ...item, style } : item
                              ),
                            },
                          }))
                        }
                      />
                    ) : w.kind === 'pet' ? (
                      <div
                        style={{ borderColor: palette.line, backgroundColor: `${palette.background}66` }}
                        className="flex items-center justify-between gap-4 border p-3.5"
                      >
                        <div className="flex items-center gap-3.5">
                          <PixelPetCanvas
                            species={store.petSettings.pixelSpecies}
                            mood={store.petState.mood}
                            colorOption={store.petSettings.petColor}
                            accessory={store.petSettings.petAccessory}
                            scene={store.petSettings.petScene}
                            palette={palette}
                            size={64}
                            onClick={() => setFeaturePage({ type: 'pet' })}
                          />
                          <div>
                            <div className="text-sm font-semibold" style={{ color: palette.primary }}>
                              {store.petSettings.petName}
                            </div>
                            <div className="text-xs tabular-nums" style={{ color: palette.muted }}>
                              HP {store.petState.health}/100 · {store.petState.unlocksToday}/{store.petSettings.dailyUnlockGoal} unlocks
                            </div>
                          </div>
                        </div>
                        <TerminalButton palette={palette} onClick={() => setFeaturePage({ type: 'pet' })}>
                          Open
                        </TerminalButton>
                      </div>
                    ) : (
                      <div
                        style={{ borderColor: palette.line, backgroundColor: `${palette.background}66` }}
                        className="flex items-center justify-between gap-3 border p-4"
                      >
                        <div>
                          <div className="text-sm font-semibold" style={{ color: palette.primary }}>
                            {w.label}
                          </div>
                          <div className="text-xs" style={{ color: palette.muted }}>
                            Pinned Home card
                          </div>
                        </div>
                        <TerminalButton palette={palette} onClick={() => setFeaturePage({ type: 'files' })}>
                          Open
                        </TerminalButton>
                      </div>
                    )}
                    {editingHome && (
                      <div className="flex flex-wrap items-center gap-2">
                        <select
                          value={w.page ?? 0}
                          onChange={(e) => {
                            const nextPage = Number(e.target.value);
                            setStore((s) => ({
                              ...s,
                              widgets: {
                                ...s.widgets,
                                widgets: s.widgets.widgets.map((item) =>
                                  item.id === w.id ? { ...item, page: nextPage } : item
                                ),
                              },
                            }));
                          }}
                          className="border px-2 py-1.5 font-mono text-xs"
                          style={{ borderColor: palette.line, backgroundColor: palette.background, color: palette.text }}
                        >
                          {Array.from({ length: pageCount }).map((_, idx) => (
                            <option key={idx} value={idx}>Page {idx + 1}</option>
                          ))}
                        </select>
                        <TerminalButton palette={palette} onClick={() => moveWidgetPlacement(w.id, 'Deck')}>
                          Move to Deck
                        </TerminalButton>
                        <TerminalButton palette={palette} variant="danger" onClick={() => removeWidget(w.id)}>
                          <Trash2 size={13} />
                          Remove
                        </TerminalButton>
                      </div>
                    )}
                  </div>
                ))}
              </div>
            )}
          </TerminalCard>
        );
      }

      case HomeSection.COMMANDS:
        return (
          <TerminalCard key={section} title="Quick commands" appearance={store.appearance} palette={palette}>
            <div className="grid grid-cols-2 gap-2 sm:grid-cols-3 md:grid-cols-4">
              {HOME_COMMANDS.map((c) => (
                <TerminalButton
                  key={c.cmd}
                  palette={palette}
                  className="min-h-[44px] w-full"
                  onClick={() => runCommand(c.cmd)}
                >
                  {c.label}
                </TerminalButton>
              ))}
            </div>
          </TerminalCard>
        );
    }
  };

  return (
    <div className="relative flex min-h-dvh w-full max-w-full flex-col overflow-x-hidden">
      <BackdropCanvas appearance={store.appearance} palette={palette} />

      {/* Minimal Omarchy Waybar: Menu | Clock (desktop) | Cloud · Bell · Deck · Mic · Theme */}
      <OmarchyWaybar
        palette={palette}
        activeTheme={store.appearance.palette}
        isCustomPalette={Boolean(store.appearance.customPalette)}
        showBrand={store.appearance.showBrand}
        unreadCount={store.notifications.filter((n) => !n.read && !(n.snoozedUntil && n.snoozedUntil > Date.now())).length}
        cloudConnected={Boolean(cloudUser)}
        onOpenMenu={() => setMenuOpen(true)}
        onOpenAppearance={() => setOverlay(LauncherOverlay.APPEARANCE)}
        onOpenDeck={() => setOverlay(LauncherOverlay.DECK)}
        onOpenOmaracle={() => setOmaracleOpen(true)}
        onOpenInbox={() => {
          setOverlay(null);
          setFeaturePage({ type: 'inbox' });
        }}
        onOpenSync={() => {
          setOverlay(null);
          setFeaturePage({ type: 'settings' });
        }}
      />

      <div className="relative z-10 mx-auto flex w-full max-w-4xl min-w-0 flex-1 flex-col gap-3.5 px-3 py-3 pb-10 sm:px-6">
        {/* Sleek single-row panel switcher (brand, workspaces 1–5, Deck, and Appearance live in Waybar above) */}
        {!featurePage && (
          <nav
            aria-label="Launcher panels"
            style={{
              ...glassCss(palette, store.appearance, { elevationMultiplier: 0.35 }),
            }}
            className="grid grid-cols-4 gap-1 p-1"
          >
            {[
              { id: LauncherPanel.HOME, label: 'Home' },
              { id: LauncherPanel.APPS, label: 'Apps' },
              { id: LauncherPanel.FEATURES, label: 'Features' },
              { id: LauncherPanel.SYSTEM, label: 'System' },
            ].map((t) => {
              const active = panel === t.id;
              return (
                <button
                  key={t.id}
                  type="button"
                  onClick={() => {
                    setEditingHome(false);
                    setPanel(t.id);
                  }}
                  style={{
                    backgroundColor: active ? `${palette.primary}22` : 'transparent',
                    color: active ? palette.primary : palette.text,
                  }}
                  className="min-h-[40px] cursor-pointer whitespace-nowrap rounded-lg text-xs font-semibold transition-colors oma-hover"
                >
                  {t.label}
                </button>
              );
            })}
          </nav>
        )}

        {/* Search bar moved directly above Home clock (no duplicate dock row) */}

        {/* Notice banner */}
        {notice && (
          <div
            style={{
              borderColor: `${palette.primary}55`,
              backgroundColor: `${palette.panel}E6`,
              color: palette.secondary,
            }}
            className="flex items-center justify-between rounded-xl border px-4 py-2 text-xs font-medium backdrop-blur-md"
          >
            <span>{notice}</span>
            <button
              type="button"
              onClick={() => setNotice(null)}
              aria-label="Dismiss notice"
              className="cursor-pointer opacity-70 hover:opacity-100"
            >
              <X size={14} />
            </button>
          </div>
        )}

        {/* Feature Sub-screen OR Main Panel (with touch swipe navigation on Home) */}
        <main
          className="flex flex-1 flex-col gap-4"
          onTouchStart={(e) => {
            if (featurePage || panel !== LauncherPanel.HOME) return;
            const t = e.touches[0];
            touchStartRef.current = { x: t.clientX, y: t.clientY };
          }}
          onTouchEnd={(e) => {
            if (featurePage || panel !== LauncherPanel.HOME || !touchStartRef.current) return;
            const t = e.changedTouches[0];
            const dx = t.clientX - touchStartRef.current.x;
            const dy = t.clientY - touchStartRef.current.y;
            touchStartRef.current = null;
            if (Math.abs(dx) > 70 && Math.abs(dx) > Math.abs(dy) * 1.4) {
              lastHomeTapRef.current = null;
              triggerHaptic(8);
              if (dx < 0 && activeHomePage < pageCount - 1) setActiveHomePage((p) => p + 1);
              else if (dx > 0 && activeHomePage > 0) setActiveHomePage((p) => p - 1);
              return;
            }
            // Detect clean double-tap on non-interactive Home background
            if (Math.abs(dx) < 16 && Math.abs(dy) < 16) {
              const target = e.target as HTMLElement | null;
              if (target?.closest('button, a, input, textarea, select, [role="button"], label')) {
                lastHomeTapRef.current = null;
                return;
              }
              const now = Date.now();
              const prev = lastHomeTapRef.current;
              if (prev && now - prev.t < 320 && Math.abs(t.clientX - prev.x) < 28 && Math.abs(t.clientY - prev.y) < 28) {
                lastHomeTapRef.current = null;
                runGestureAction(store.gestures.doubleTapHome);
              } else {
                lastHomeTapRef.current = { t: now, x: t.clientX, y: t.clientY };
              }
            } else {
              lastHomeTapRef.current = null;
            }
          }}
          onDoubleClick={(e) => {
            if (featurePage || panel !== LauncherPanel.HOME) return;
            const target = e.target as HTMLElement | null;
            if (target?.closest('button, a, input, textarea, select, [role="button"], label')) return;
            runGestureAction(store.gestures.doubleTapHome);
          }}
        >
          {featurePage ? (
            <>
              <div
                style={glassCss(palette, store.appearance, { minimumOpacity: 0.65 })}
                className="flex items-center justify-between gap-3 px-4 py-2.5"
              >
                <div className="flex items-center gap-2 min-w-0">
                  <button
                    type="button"
                    onClick={() => {
                      if (featurePage.type === 'item' && featurePage.back) setFeaturePage(featurePage.back);
                      else setFeaturePage(null);
                    }}
                    aria-label="Back"
                    className="inline-flex h-9 w-9 shrink-0 cursor-pointer items-center justify-center rounded-lg oma-hover"
                    style={{ color: palette.primary }}
                  >
                    <ArrowLeft size={17} />
                  </button>
                  <h1 className="truncate text-base font-bold" style={{ color: palette.text }}>
                    {featureTitle}
                  </h1>
                </div>
                <TerminalButton palette={palette} variant="ghost" onClick={() => setFeaturePage(null)}>
                  Home
                </TerminalButton>
              </div>

              {featurePage.type === 'big_brother' && (
                <BigBrotherLumenScreen
                  key={`bb-${featurePage.section}`}
                  appearance={store.appearance}
                  palette={palette}
                  initialTab={featurePage.section === 'scan' ? 'scan' : featurePage.section === 'library' ? 'library' : 'capture'}
                  initialQuery={featurePage.query}
                  lumen={store.lumen}
                  items={store.workspaces.items}
                  activeWorkspaceId={store.workspaces.activeId}
                  onUpdateLumen={(lumen) => setStore((s) => ({ ...s, lumen }))}
                  onSaveItem={(item) =>
                    setStore((s) => ({
                      ...s,
                      workspaces: { ...s.workspaces, items: [item, ...s.workspaces.items] },
                    }))
                  }
                  onOpenItem={(id) => setFeaturePage({ type: 'item', id, back: featurePage })}
                  onLogReceipt={(item) => setFeaturePage({ type: 'money', receiptId: item.id })}
                  onNotice={flashNotice}
                />
              )}
              {featurePage.type === 'money' && (
                <MoneyScreen
                  appearance={store.appearance}
                  palette={palette}
                  ledger={store.money}
                  initialMonth={featurePage.month}
                  receipt={
                    featurePage.receiptId
                      ? store.workspaces.items.find((i) => i.id === featurePage.receiptId) ?? null
                      : null
                  }
                  onUpdateLedger={(money) => setStore((s) => ({ ...s, money }))}
                  onOpenSplit={() => setFeaturePage({ type: 'split' })}
                  onBackFromReceipt={() => setFeaturePage({ type: 'money' })}
                />
              )}
              {featurePage.type === 'split' && (
                <BillSplitScreen appearance={store.appearance} palette={palette} />
              )}
              {featurePage.type === 'calc' && (
                <CalculatorScreen appearance={store.appearance} palette={palette} />
              )}
              {featurePage.type === 'tools' && (
                <ToolsScreen
                  appearance={store.appearance}
                  palette={palette}
                  onCommand={(cmd) => runCommand(cmd, false)}
                />
              )}
              {featurePage.type === 'workspaces' && (
                <WorkspaceScreen
                  appearance={store.appearance}
                  palette={palette}
                  data={store.workspaces}
                  initialQuery={featurePage.query}
                  onUpdate={(workspaces) => setStore((s) => ({ ...s, workspaces }))}
                  onOpenItem={(id) => setFeaturePage({ type: 'item', id, back: featurePage })}
                  onNotice={flashNotice}
                />
              )}
              {featurePage.type === 'recipes' && (
                <RecipeScreen
                  appearance={store.appearance}
                  palette={palette}
                  data={store.workspaces}
                  onUpdate={(workspaces) => setStore((s) => ({ ...s, workspaces }))}
                  onRunRecipe={applyRecipe}
                />
              )}
              {featurePage.type === 'brief' && (
                <BriefScreen
                  appearance={store.appearance}
                  palette={palette}
                  data={store.workspaces}
                  onStartTimer={(min) => {
                    setStore((s) => ({
                      ...s,
                      workspaces: { ...s.workspaces, timerEndsAt: Date.now() + min * 60_000 },
                    }));
                    flashNotice(`Started ${min}-minute focus timer.`);
                  }}
                  onClearTimer={() =>
                    setStore((s) => ({ ...s, workspaces: { ...s.workspaces, timerEndsAt: 0 } }))
                  }
                  onOpenItem={(id) => setFeaturePage({ type: 'item', id, back: featurePage })}
                  onOpenWorkspaces={() => setFeaturePage({ type: 'workspaces', query: '' })}
                />
              )}
              {featurePage.type === 'find' && (
                <FindScreen
                  appearance={store.appearance}
                  palette={palette}
                  initialQuery={featurePage.query}
                  items={store.workspaces.items}
                  onOpenItem={(id) => setFeaturePage({ type: 'item', id, back: featurePage })}
                />
              )}
              {featurePage.type === 'item' && (() => {
                const found = store.workspaces.items.find((i) => i.id === featurePage.id);
                if (!found) {
                  return (
                    <TerminalCard title="Not found" appearance={store.appearance} palette={palette}>
                      <div className="text-sm" style={{ color: palette.muted }}>
                        This item was deleted or is no longer available.
                      </div>
                    </TerminalCard>
                  );
                }
                return (
                  <ItemDetailScreen
                    appearance={store.appearance}
                    palette={palette}
                    item={found}
                    spaces={store.workspaces.spaces}
                    onMoveWorkspace={(itemId, wsId) =>
                      setStore((s) => ({
                        ...s,
                        workspaces: {
                          ...s.workspaces,
                          items: s.workspaces.items.map((it) =>
                            it.id === itemId ? { ...it, workspaceId: wsId } : it
                          ),
                        },
                      }))
                    }
                    onDelete={(itemId) => {
                      setStore((s) => ({
                        ...s,
                        workspaces: {
                          ...s.workspaces,
                          items: s.workspaces.items.filter((it) => it.id !== itemId),
                        },
                      }));
                      setFeaturePage(featurePage.back ?? null);
                    }}
                    onLogReceipt={(item) => setFeaturePage({ type: 'money', receiptId: item.id })}
                    onCommand={(cmd) => runCommand(cmd, false)}
                  />
                );
              })()}
              {featurePage.type === 'guide' && (
                <GuideScreen
                  appearance={store.appearance}
                  palette={palette}
                  onCommand={(cmd) => runCommand(cmd, false)}
                />
              )}
              {featurePage.type === 'inbox' && (
                <NotificationInbox
                  appearance={store.appearance}
                  palette={palette}
                  notifications={store.notifications}
                  onUpdate={(notifications) => setStore((s) => ({ ...s, notifications }))}
                  onCommand={(cmd) => runCommand(cmd, false)}
                  onNotice={flashNotice}
                />
              )}
              {featurePage.type === 'settings' && (
                <SettingsScreen
                  appearance={store.appearance}
                  palette={palette}
                  gestures={store.gestures}
                  radialSlots={store.radialSlots}
                  automations={store.automations}
                  deviceId={store.deviceId}
                  devices={store.devices}
                  cloudSync={{
                    authReady,
                    user: cloudUser,
                    autoSync: cloudPrefs.autoSync,
                    syncing: cloudSyncing,
                    lastSyncedAt: cloudLastSyncedAt,
                    error: cloudError,
                    flags: cloudPrefs.flags,
                    onSignIn: () => { void handleCloudSignIn(); },
                    onGitHubSignIn: () => { void handleCloudGithubSignIn(); },
                    onEmailSignIn: (email, password) => { void handleCloudEmailSignIn(email, password); },
                    onEmailSignUp: (email, password) => { void handleCloudEmailSignUp(email, password); },
                    onResendVerification: () => { void handleResendVerification(); },
                    onSignOut: () => { void handleCloudSignOut(); },
                    onToggleAutoSync: (autoSync) => setCloudPrefs((p) => ({ ...p, autoSync })),
                    onToggleFlag: (key) =>
                      setCloudPrefs((p) => ({ ...p, flags: { ...p.flags, [key]: !p.flags[key] } })),
                    onPushNow: () => { void handleCloudPushNow(); },
                    onPullNow: () => { void handleCloudPullNow(); },
                  }}
                  onUpdateGestures={(gestures) => setStore((s) => ({ ...s, gestures }))}
                  onUpdateRadialSlots={(radialSlots) => setStore((s) => ({ ...s, radialSlots }))}
                  onUpdateAutomations={(automations) => setStore((s) => ({ ...s, automations }))}
                  onRunAutomation={(rule) => runAutomationRule(rule, false)}
                  onUpdateDevices={(devices) => setStore((s) => ({ ...s, devices }))}
                  onExportBackup={() => {
                    exportBackupJson(store);
                    flashNotice('Exported SHAMBO backup JSON.');
                  }}
                  onExportEncrypted={handleExportEncrypted}
                  onImportBackup={handleImportBackup}
                  onResetAll={() => {
                    const fresh = createDefaultState();
                    setStore(fresh);
                    flashNotice('Launcher data reset to defaults.');
                  }}
                  onCommand={(cmd) => runCommand(cmd, false)}
                  onNotice={flashNotice}
                />
              )}
              {featurePage.type === 'pet' && (
                <UnlockPetScreen
                  appearance={store.appearance}
                  palette={palette}
                  settings={store.petSettings}
                  state={store.petState}
                  onUpdateSettings={(petSettings) => setStore((s) => ({ ...s, petSettings }))}
                  onUpdateState={(petState) => setStore((s) => ({ ...s, petState }))}
                  onAddWidget={(target) => addHomeWidget('pet', target)}
                  onNotice={flashNotice}
                />
              )}
              {featurePage.type === 'gym' && (
                <GymManeScreen
                  appearance={store.appearance}
                  palette={palette}
                  data={store.gym}
                  initialTab={featurePage.tab}
                  onUpdate={(gym) => setStore((s) => ({ ...s, gym }))}
                  onNotice={flashNotice}
                />
              )}
              {featurePage.type === 'lumen' && (
                <BigBrotherLumenScreen
                  key={`lum-${featurePage.tab ?? 'photos'}`}
                  appearance={store.appearance}
                  palette={palette}
                  initialTab={featurePage.tab ?? 'photos'}
                  lumen={store.lumen}
                  items={store.workspaces.items}
                  activeWorkspaceId={store.workspaces.activeId}
                  onUpdateLumen={(lumen) => setStore((s) => ({ ...s, lumen }))}
                  onSaveItem={(item) =>
                    setStore((s) => ({
                      ...s,
                      workspaces: { ...s.workspaces, items: [item, ...s.workspaces.items] },
                    }))
                  }
                  onOpenItem={(id) => setFeaturePage({ type: 'item', id, back: featurePage })}
                  onLogReceipt={(item) => setFeaturePage({ type: 'money', receiptId: item.id })}
                  onNotice={flashNotice}
                />
              )}
              {featurePage.type === 'widgets_store' && (
                <WidgetStoreScreen
                  appearance={store.appearance}
                  palette={palette}
                  widgets={store.widgets}
                  pageCount={pageCount}
                  phoneApps={phoneApps}
                  onRefreshPhoneApps={() => refreshPhoneApps(false)}
                  onInstall={(spec, target, page) => installOwlWidget(spec, target, page)}
                  onAddBuiltIn={(kind, target, page) => addHomeWidget(kind, target, page)}
                  onMoveWidget={(wid, target) => moveWidgetPlacement(wid, target)}
                  onRemove={removeWidget}
                  onNotice={flashNotice}
                />
              )}
              {featurePage.type === 'files' && (
                <FilesScreen
                  appearance={store.appearance}
                  palette={palette}
                  items={store.workspaces.items}
                  lumen={store.lumen}
                  gym={store.gym}
                  onOpenItem={(id) => setFeaturePage({ type: 'item', id, back: featurePage })}
                  onDeleteItem={(id) =>
                    setStore((s) => ({
                      ...s,
                      workspaces: { ...s.workspaces, items: s.workspaces.items.filter((i) => i.id !== id) },
                    }))
                  }
                  onOpenLumen={() => setFeaturePage({ type: 'lumen' })}
                  onExportBackup={() => {
                    exportBackupJson(store);
                    flashNotice('Exported SHAMBO backup JSON.');
                  }}
                  onExportGymCsv={() => {
                    exportWorkoutsCsv(store.gym.workouts, allExercises(store.gym), store.gym.unit);
                    flashNotice('Exported GymMane CSV.');
                  }}
                  onNotice={flashNotice}
                />
              )}
            </>
          ) : panel === LauncherPanel.HOME ? (
            <>
              {/* Clean Search Bar placed directly at top, above the clock */}
              {homeFace !== HomeFace.SEARCH && dockEl}

              {/* Home Page Numbers (1–5) + Face & Widgets toolbar */}
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-1" role="tablist" aria-label="Home pages">
                  {Array.from({ length: pageCount }).map((_, idx) => {
                    const active = activeHomePage === idx;
                    return (
                      <button
                        key={idx}
                        type="button"
                        role="tab"
                        aria-selected={active}
                        onClick={() => setActiveHomePage(idx)}
                        className="h-7 w-7 cursor-pointer border font-mono text-xs tabular-nums transition-colors oma-hover"
                        style={{
                          borderColor: active ? palette.primary : palette.line,
                          backgroundColor: active ? palette.primary : 'transparent',
                          color: active ? palette.background : palette.muted,
                          fontWeight: active ? 700 : 500,
                        }}
                      >
                        {idx + 1}
                      </button>
                    );
                  })}
                  <button
                    type="button"
                    onClick={() => {
                      const faces = [HomeFace.GRID, HomeFace.SEARCH, HomeFace.TERMINAL, HomeFace.BAUHAUS, HomeFace.MANGA];
                      const next = faces[(faces.indexOf(homeFace) + 1) % faces.length];
                      setStore((s) => ({ ...s, appearance: { ...s.appearance, homeFace: next } }));
                    }}
                    className="ml-1 cursor-pointer border px-2 py-1 font-mono text-[11px] font-semibold oma-hover"
                    style={{ borderColor: palette.line, color: palette.secondary }}
                  >
                    {HOME_FACE_META[homeFace].label}
                  </button>
                </div>

                <div className="flex items-center gap-1.5">
                  {homeFace === HomeFace.GRID && editingHome && (
                    <TerminalButton palette={palette} onClick={() => setPickerOpen(true)}>
                      <Plus size={14} />
                      Add
                    </TerminalButton>
                  )}
                  <button
                    type="button"
                    onClick={() => setFeaturePage({ type: 'widgets_store' })}
                    className="cursor-pointer px-2 py-1 font-mono text-xs font-semibold oma-hover"
                    style={{ color: palette.primary }}
                  >
                    Widgets
                  </button>
                  {homeFace === HomeFace.GRID && (
                    <button
                      type="button"
                      onClick={() => setEditingHome((v) => !v)}
                      className="cursor-pointer px-2 py-1 font-mono text-xs font-semibold oma-hover"
                      style={{ color: editingHome ? palette.primary : palette.secondary }}
                    >
                      {editingHome ? 'Done' : 'Edit'}
                    </button>
                  )}
                </div>
              </div>

              {homeFace === HomeFace.SEARCH ? (
                <InstantSearchHome
                  appearance={store.appearance}
                  palette={palette}
                  apps={(() => {
                    const seen = new Set<string>();
                    return [...phoneApps, ...DEFAULT_APPS].filter((a) => {
                      const k = a.packageName || a.component;
                      if (seen.has(k)) return false;
                      seen.add(k);
                      return true;
                    });
                  })()}
                  workspaces={store.workspaces}
                  lumen={store.lumen}
                  essays={store.essays}
                  gym={store.gym}
                  batteryText={readings.batteryText}
                  networkText={readings.networkText}
                  widgets={homeWidgets}
                  pins={homePins}
                  money={store.money}
                  unlocksToday={store.petState.unlocksToday}
                  unlockGoal={store.petSettings.dailyUnlockGoal}
                  onLaunchApp={launchApp}
                  onCommand={(cmd) => runCommand(cmd, false)}
                  onOpenItem={(id) => setFeaturePage({ type: 'item', id })}
                  onToggleEssayFavorite={(essayId) =>
                    setStore((s) => ({
                      ...s,
                      essays: s.essays.map((e) => (e.id === essayId ? { ...e, favorite: !e.favorite } : e)),
                    }))
                  }
                  onLogWater={(delta) =>
                    setStore((s) => {
                      const today = todayIsoDate();
                      const nextCount = Math.max(0, (s.gym.waterCupsByDate[today] ?? 0) + delta);
                      return {
                        ...s,
                        gym: {
                          ...s.gym,
                          waterCupsByDate: { ...s.gym.waterCupsByDate, [today]: nextCount },
                        },
                      };
                    })
                  }
                  onNotice={flashNotice}
                />
              ) : homeFace === HomeFace.TERMINAL ? (
                <TerminalFaceView
                  appearance={store.appearance}
                  palette={palette}
                  gym={store.gym}
                  lumen={store.lumen}
                  workspaces={store.workspaces}
                  batteryText={readings.batteryText}
                  networkText={readings.networkText}
                  widgets={homeWidgets}
                  folders={store.folders}
                  pins={homePins}
                  money={store.money}
                  essays={store.essays}
                  unlocksToday={store.petState.unlocksToday}
                  unlockGoal={store.petSettings.dailyUnlockGoal}
                  petSettings={store.petSettings}
                  petState={store.petState}
                  onCommand={(cmd) => runCommand(cmd, false)}
                  onOpenFolder={(folderId) => setFolderModal({ folderId })}
                  onOpenPet={() => setFeaturePage({ type: 'pet' })}
                  onOpenWidgets={() => setFeaturePage({ type: 'widgets_store' })}
                  onToggleEssayFavorite={(essayId) =>
                    setStore((s) => ({
                      ...s,
                      essays: s.essays.map((e) => (e.id === essayId ? { ...e, favorite: !e.favorite } : e)),
                    }))
                  }
                  onLogWater={(delta) =>
                    setStore((s) => {
                      const today = todayIsoDate();
                      const nextCount = Math.max(0, (s.gym.waterCupsByDate[today] ?? 0) + delta);
                      return {
                        ...s,
                        gym: {
                          ...s.gym,
                          waterCupsByDate: { ...s.gym.waterCupsByDate, [today]: nextCount },
                        },
                      };
                    })
                  }
                />
              ) : homeFace === HomeFace.BAUHAUS ? (
                <BauhausFaceView
                  appearance={store.appearance}
                  palette={palette}
                  gym={store.gym}
                  lumen={store.lumen}
                  workspaces={store.workspaces}
                  batteryText={readings.batteryText}
                  networkText={readings.networkText}
                  widgets={homeWidgets}
                  folders={store.folders}
                  pins={homePins}
                  money={store.money}
                  essays={store.essays}
                  unlocksToday={store.petState.unlocksToday}
                  unlockGoal={store.petSettings.dailyUnlockGoal}
                  petSettings={store.petSettings}
                  petState={store.petState}
                  onCommand={(cmd) => runCommand(cmd, false)}
                  onOpenFolder={(folderId) => setFolderModal({ folderId })}
                  onOpenPet={() => setFeaturePage({ type: 'pet' })}
                  onOpenWidgets={() => setFeaturePage({ type: 'widgets_store' })}
                  onToggleEssayFavorite={(essayId) =>
                    setStore((s) => ({
                      ...s,
                      essays: s.essays.map((e) => (e.id === essayId ? { ...e, favorite: !e.favorite } : e)),
                    }))
                  }
                  onLogWater={(delta) =>
                    setStore((s) => {
                      const today = todayIsoDate();
                      const nextCount = Math.max(0, (s.gym.waterCupsByDate[today] ?? 0) + delta);
                      return {
                        ...s,
                        gym: {
                          ...s.gym,
                          waterCupsByDate: { ...s.gym.waterCupsByDate, [today]: nextCount },
                        },
                      };
                    })
                  }
                />
              ) : homeFace === HomeFace.MANGA ? (
                <MangaFaceView
                  appearance={store.appearance}
                  palette={palette}
                  gym={store.gym}
                  lumen={store.lumen}
                  workspaces={store.workspaces}
                  batteryText={readings.batteryText}
                  networkText={readings.networkText}
                  widgets={homeWidgets}
                  folders={store.folders}
                  pins={homePins}
                  money={store.money}
                  essays={store.essays}
                  unlocksToday={store.petState.unlocksToday}
                  unlockGoal={store.petSettings.dailyUnlockGoal}
                  petSettings={store.petSettings}
                  petState={store.petState}
                  onCommand={(cmd) => runCommand(cmd, false)}
                  onOpenFolder={(folderId) => setFolderModal({ folderId })}
                  onOpenPet={() => setFeaturePage({ type: 'pet' })}
                  onOpenWidgets={() => setFeaturePage({ type: 'widgets_store' })}
                  onToggleEssayFavorite={(essayId) =>
                    setStore((s) => ({
                      ...s,
                      essays: s.essays.map((e) => (e.id === essayId ? { ...e, favorite: !e.favorite } : e)),
                    }))
                  }
                  onLogWater={(delta) =>
                    setStore((s) => {
                      const today = todayIsoDate();
                      const nextCount = Math.max(0, (s.gym.waterCupsByDate[today] ?? 0) + delta);
                      return {
                        ...s,
                        gym: {
                          ...s.gym,
                          waterCupsByDate: { ...s.gym.waterCupsByDate, [today]: nextCount },
                        },
                      };
                    })
                  }
                />
              ) : (
                store.appearance.order
                  .filter(
                    (sec) =>
                      !store.appearance.hidden.includes(sec) ||
                      (editingHome && (sec === HomeSection.WIDGETS || sec === HomeSection.FOLDERS))
                  )
                  .map((sec) => renderHomeSection(sec))
              )}
            </>
          ) : panel === LauncherPanel.APPS ? (
            <AppsPanel
              appearance={store.appearance}
              palette={palette}
              apps={phoneApps}
              query={appQuery}
              onQueryChange={setAppQuery}
              onRefresh={handleRefreshApps}
              onLaunch={launchApp}
              onAppOptions={handleOpenAppOptions}
              onOpenFolders={handleOpenFolders}
              notice={
                usingNativeApps
                  ? `Showing ${phoneApps.length} installed phone apps.`
                  : 'Preview mode — install APK to scan all phone apps. SHAMBO tools live in Features.'
              }
            />
          ) : panel === LauncherPanel.FEATURES ? (
            <FeaturesPanel
              appearance={store.appearance}
              palette={palette}
              onCommand={(cmd) => runCommand(cmd, false)}
              onSavedItems={() => setFeaturePage({ type: 'find', query: '' })}
              onEditHome={() => {
                setPanel(LauncherPanel.HOME);
                setEditingHome(true);
              }}
            />
          ) : (
            <SystemPanel appearance={store.appearance} palette={palette} readings={readings} />
          )}
        </main>
      </div>

      {/* Overlays & Dialogs */}
      {overlay === LauncherOverlay.PALETTE && (
        <CommandPaletteModal
          appearance={store.appearance}
          palette={palette}
          apps={DEFAULT_APPS}
          onClose={() => setOverlay(null)}
          onExecuteCommand={(cmd) => runCommand(cmd, false)}
          onLaunchApp={launchApp}
          onPinAction={pinAction}
        />
      )}

      {overlay === LauncherOverlay.CONSOLE && (
        <ConsoleModal
          appearance={store.appearance}
          palette={palette}
          apps={DEFAULT_APPS}
          entries={consoleEntries}
          history={commandHistory}
          onClose={() => setOverlay(null)}
          onRun={(cmd) => runCommand(cmd, true)}
          onClear={() => setConsoleEntries([])}
        />
      )}

      {pickerOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4 backdrop-blur-sm"
          onClick={() => setPickerOpen(false)}
        >
          <div
            role="dialog"
            aria-modal="true"
            onClick={(e) => e.stopPropagation()}
            style={glassCss(palette, store.appearance, { minimumOpacity: 0.9 })}
            className="flex w-full max-w-md flex-col gap-3 p-5 shadow-2xl"
          >
            <div className="flex items-center justify-between">
              <h2 className="text-base font-semibold" style={{ color: palette.text }}>
                Add widget card
              </h2>
              <button
                type="button"
                onClick={() => setPickerOpen(false)}
                aria-label="Close"
                className="inline-flex h-8 w-8 cursor-pointer items-center justify-center rounded-lg oma-hover"
              >
                <X size={16} />
              </button>
            </div>
            <TerminalButton palette={palette} onClick={() => addHomeWidget('label')}>
              LAbel music card
            </TerminalButton>
            <TerminalButton palette={palette} onClick={() => addHomeWidget('pet')}>
              Unlock Pet card
            </TerminalButton>
            <TerminalButton
              palette={palette}
              onClick={() => {
                setPickerOpen(false);
                setFeaturePage({ type: 'widgets_store' });
              }}
            >
              Browse .owl Widget Store
            </TerminalButton>
          </div>
        </div>
      )}

      {appOptions && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4 backdrop-blur-sm"
          onClick={() => setAppOptions(null)}
        >
          <div
            role="dialog"
            aria-modal="true"
            onClick={(e) => e.stopPropagation()}
            style={glassCss(palette, store.appearance, { minimumOpacity: 0.9 })}
            className="flex w-full max-w-sm flex-col gap-3 p-5 shadow-2xl"
          >
            <div className="flex items-center justify-between gap-3">
              <div className="flex items-center gap-3 min-w-0">
                <AppIcon iconKey={appOptions.iconKey} accent={appOptions.accent} size={20} />
                <div className="min-w-0">
                  <div className="truncate text-sm font-semibold" style={{ color: palette.text }}>
                    {appOptions.label}
                  </div>
                  <div className="truncate text-xs" style={{ color: palette.muted }}>
                    {appOptions.category}
                  </div>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setAppOptions(null)}
                aria-label="Close"
                className="inline-flex h-8 w-8 cursor-pointer items-center justify-center rounded-lg oma-hover"
              >
                <X size={16} />
              </button>
            </div>
            <TerminalButton
              palette={palette}
              variant="primary"
              onClick={() => {
                const a = appOptions;
                setAppOptions(null);
                launchApp(a);
              }}
            >
              Open
            </TerminalButton>
            <TerminalButton
              palette={palette}
              onClick={() => {
                const a = appOptions;
                setAppOptions(null);
                toggleDockFavorite(a);
              }}
            >
              <Star size={14} />
              {store.dockFavorites.includes(appOptions.component) ? 'Remove from dock' : 'Add to dock'}
            </TerminalButton>
            <TerminalButton
              palette={palette}
              onClick={() => {
                const a = appOptions;
                setAppOptions(null);
                setFolderModal({
                  pending: { type: 'app', key: `app:${a.component}`, component: a.component, label: a.label },
                });
              }}
            >
              <Folder size={14} />
              Add to folder
            </TerminalButton>
            <TerminalButton
              palette={palette}
              onClick={() => {
                const a = appOptions;
                setAppOptions(null);
                pinAction(a.label, `open ${a.component}`);
              }}
            >
              <Pin size={14} />
              Pin to Home
            </TerminalButton>
            <div className="flex flex-col gap-1.5 border-t pt-2.5 text-[11px]" style={{ borderColor: palette.line }}>
              <div className="flex items-center justify-between gap-2">
                <span style={{ color: palette.muted }}>Package</span>
                <span className="truncate font-mono" style={{ color: palette.text }}>
                  {appOptions.packageName}
                </span>
              </div>
              {appOptions.command && (
                <div className="flex items-center justify-between gap-2">
                  <span style={{ color: palette.muted }}>Command</span>
                  <span className="truncate font-mono" style={{ color: palette.primary }}>
                    {appOptions.command}
                  </span>
                </div>
              )}
              <div className="flex gap-2 pt-1">
                <TerminalButton
                  palette={palette}
                  variant="ghost"
                  className="flex-1 justify-center"
                  onClick={() => {
                    navigator.clipboard?.writeText(appOptions.packageName).catch(() => {});
                    flashNotice(`Copied ${appOptions.packageName}`);
                  }}
                >
                  <Copy size={13} />
                  Copy package
                </TerminalButton>
                {appOptions.command && (
                  <TerminalButton
                    palette={palette}
                    variant="ghost"
                    className="flex-1 justify-center"
                    onClick={() => {
                      navigator.clipboard?.writeText(appOptions.command ?? '').catch(() => {});
                      flashNotice(`Copied command “${appOptions.command}”`);
                    }}
                  >
                    <Copy size={13} />
                    Copy cmd
                  </TerminalButton>
                )}
              </div>
            </div>
            {appOptions.shortcuts.length > 0 && (
              <div className="flex flex-col gap-1.5 border-t pt-2.5" style={{ borderColor: palette.line }}>
                <span className="text-[11px] font-medium" style={{ color: palette.muted }}>
                  Shortcuts
                </span>
                {appOptions.shortcuts.map((sc) => (
                  <TerminalButton
                    key={sc.id}
                    palette={palette}
                    variant="ghost"
                    className="justify-start"
                    onClick={() => {
                      setAppOptions(null);
                      runCommand(sc.command, false);
                    }}
                  >
                    <Search size={13} />
                    {sc.label}
                  </TerminalButton>
                ))}
              </div>
            )}
          </div>
        </div>
      )}

      {folderModal && (
        <FolderModal
          appearance={store.appearance}
          palette={palette}
          folders={store.folders}
          apps={DEFAULT_APPS}
          initialFolderId={folderModal.folderId}
          pendingAddEntry={folderModal.pending}
          onClose={() => setFolderModal(null)}
          onUpdateFolders={(folders) => setStore((s) => ({ ...s, folders }))}
          onLaunchEntry={(entry) => {
            if (entry.type === 'app') {
              const app = DEFAULT_APPS.find((a) => a.component === entry.component);
              if (app) launchApp(app);
            } else {
              runCommand(entry.command, false);
            }
          }}
        />
      )}
      {menuOpen && (
        <OmarchyMenuModal
          palette={palette}
          currentFace={homeFace}
          onClose={() => setMenuOpen(false)}
          onCommand={(cmd) => runCommand(cmd, false)}
          onOpenAppearance={() => setOverlay(LauncherOverlay.APPEARANCE)}
          onOpenDeck={() => setOverlay(LauncherOverlay.DECK)}
          onOpenOmaracle={() => setOmaracleOpen(true)}
          onOpenWheel={() => setWheelOpen(true)}
          onCycleFace={() => {
            const faces = [HomeFace.GRID, HomeFace.TERMINAL, HomeFace.BAUHAUS, HomeFace.MANGA];
            const next = faces[(faces.indexOf(homeFace) + 1) % faces.length];
            setStore((s) => ({ ...s, appearance: { ...s.appearance, homeFace: next } }));
            flashNotice(`Home face: ${HOME_FACE_META[next].label}.`);
          }}
          onNextTheme={() => {
            const next = nextThemeProfile(store.appearance.palette);
            setStore((s) => ({
              ...s,
              appearance: { ...s.appearance, palette: next, customPalette: null },
            }));
            flashNotice(`Theme: ${next.toLowerCase().replace(/_/g, ' ')}.`);
          }}
        />
      )}

      {wheelOpen && (
        <RadialThumbWheel
          palette={palette}
          slots={store.radialSlots}
          onClose={() => setWheelOpen(false)}
          onSelect={(slot) => runCommand(slot.command, false)}
        />
      )}

      {omaracleOpen && (
        <OmaracleOrb
          palette={palette}
          batteryText={readings.batteryText}
          networkText={readings.networkText}
          gymWeeklyText={`${workoutsThisWeekCount(store.gym.workouts)}/${store.gym.weeklyGoal}`}
          photoCount={store.lumen.photos.filter((p) => !p.hidden).length}
          onClose={() => setOmaracleOpen(false)}
          onRunCommand={(cmd) => runCommand(cmd, false)}
          onQuickWater={() => {
            const today = todayIsoDate();
            setStore((s) => ({
              ...s,
              gym: {
                ...s.gym,
                waterCupsByDate: {
                  ...s.gym.waterCupsByDate,
                  [today]: (s.gym.waterCupsByDate[today] ?? 0) + 1,
                },
              },
            }));
            flashNotice('Logged +1 cup of water in GymMane.');
          }}
          onQuickFocus={(minutes) => {
            setStore((s) => ({
              ...s,
              workspaces: { ...s.workspaces, timerEndsAt: Date.now() + minutes * 60_000 },
            }));
            flashNotice(`Started ${minutes}-minute focus sprint.`);
          }}
          onSearchPhotos={() => {
            setFeaturePage({ type: 'lumen', tab: 'search' });
          }}
        />
      )}

      {/* Subtle Floating One-Thumb Radial Wheel Trigger (left thumb reach) */}
      {!wheelOpen && !omaracleOpen && !overlay && (
        <button
          type="button"
          onClick={() => {
            triggerHaptic(10);
            setWheelOpen(true);
          }}
          aria-label="Open radial quick wheel"
          title="One-Thumb Radial Wheel (Alt+W)"
          className="fixed bottom-4 left-4 z-40 flex h-11 w-11 cursor-pointer items-center justify-center rounded-full border shadow-lg transition-transform hover:scale-105"
          style={{
            borderColor: palette.line,
            backgroundColor: `${palette.panel}E6`,
            color: palette.secondary,
          }}
        >
          <CircleDot size={18} />
        </button>
      )}

      {/* Subtle Floating Omaracle Trigger Orb (right thumb reach) */}
      {!omaracleOpen && !wheelOpen && !overlay && (
        <button
          type="button"
          onClick={() => setOmaracleOpen(true)}
          aria-label="Open Omaracle voice orb"
          title="Omaracle Voice Orb (Alt+O)"
          className="fixed bottom-4 right-4 z-40 flex h-11 w-11 cursor-pointer items-center justify-center rounded-full border-2 shadow-lg transition-transform hover:scale-105"
          style={{
            borderColor: palette.primary,
            background: `radial-gradient(circle at 35% 30%, ${palette.primary}66, ${palette.panel} 75%)`,
            color: palette.primary,
          }}
        >
          <Mic size={18} />
        </button>
      )}

      <ScrollToTopFab palette={palette} hidden={Boolean(overlay || wheelOpen || omaracleOpen)} />

      <OfflineIndicator palette={palette} />
    </div>
  );
}

export default App;
