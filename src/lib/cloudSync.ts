import type { User } from 'firebase/auth';
import {
  collection,
  doc,
  getDoc,
  getDocs,
  limit,
  onSnapshot,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
} from 'firebase/firestore';
import { DeviceSyncFlags } from '../types';
import { ShamboBackup } from './storage';
import { db, handleFirestoreError, OperationType } from './firebase';

export type SyncSliceId = keyof DeviceSyncFlags;

export function isOfflineError(error: unknown): boolean {
  if (!error) return false;
  const code = typeof error === 'object' && 'code' in error ? String((error as { code?: unknown }).code ?? '') : '';
  const msg = error instanceof Error ? error.message : String(error);
  return (
    code === 'unavailable' ||
    msg.includes('client is offline') ||
    msg.includes('Could not reach Cloud Firestore backend') ||
    msg.includes('code=unavailable')
  );
}

export const SYNC_SLICE_IDS: SyncSliceId[] = [
  'theme',
  'widgets',
  'workspaces',
  'gym',
  'lumenMeta',
  'automations',
];

const SCHEMA_VERSION = 1;

/** Strips undefined keys and data-URL image blobs so Firestore payloads remain compact and valid. */
function cleanForFirestore(value: unknown): unknown {
  if (value === undefined) return null;
  if (value === null || typeof value === 'boolean' || typeof value === 'number') return value;
  if (typeof value === 'string') {
    if (value.startsWith('data:image/')) return '';
    return value;
  }
  if (Array.isArray(value)) {
    return value.map((item) => cleanForFirestore(item));
  }
  if (typeof value === 'object') {
    const out: Record<string, unknown> = {};
    for (const [k, v] of Object.entries(value as Record<string, unknown>)) {
      if (v === undefined) continue;
      if (
        k === 'backdropImage' ||
        k === 'imageDataUrl' ||
        k === 'thumbDataUrl' ||
        k === 'cutoutDataUrl'
      ) {
        continue;
      }
      out[k] = cleanForFirestore(v);
    }
    return out;
  }
  return null;
}

export function buildSlicePayload(sliceId: SyncSliceId, store: ShamboBackup): Record<string, unknown> {
  switch (sliceId) {
    case 'theme':
      return cleanForFirestore({ appearance: store.appearance }) as Record<string, unknown>;
    case 'widgets':
      return cleanForFirestore({
        widgets: store.widgets,
        dockFavorites: store.dockFavorites,
        folders: store.folders,
        gestures: store.gestures,
        radialSlots: store.radialSlots,
      }) as Record<string, unknown>;
    case 'workspaces':
      return cleanForFirestore({
        workspaces: store.workspaces,
        money: store.money,
      }) as Record<string, unknown>;
    case 'gym':
      return cleanForFirestore({
        unit: store.gym.unit,
        weeklyGoal: store.gym.weeklyGoal,
        activePlaceId: store.gym.activePlaceId,
        places: store.gym.places,
        customExercises: store.gym.customExercises,
        routines: store.gym.routines,
        workouts: store.gym.workouts.slice(0, 60),
        measurements: store.gym.measurements.slice(0, 60),
        journal: store.gym.journal.slice(0, 40),
        nutrition: store.gym.nutrition.slice(0, 80),
        waterCupsByDate: store.gym.waterCupsByDate,
        calorieGoal: store.gym.calorieGoal,
        proteinGoal: store.gym.proteinGoal,
        carbsGoal: store.gym.carbsGoal,
        fatGoal: store.gym.fatGoal,
        supplements: store.gym.supplements,
        restTimerSec: store.gym.restTimerSec,
      }) as Record<string, unknown>;
    case 'lumenMeta':
      return cleanForFirestore({
        albums: store.lumen.albums,
        vaultPinHash: store.lumen.vaultPinHash,
        seeded: store.lumen.seeded,
        photos: store.lumen.photos.slice(0, 120).map((p) => ({
          ...p,
          thumbDataUrl: '',
        })),
      }) as Record<string, unknown>;
    case 'automations':
      return cleanForFirestore({
        automations: store.automations,
        essays: store.essays,
      }) as Record<string, unknown>;
  }
}

export function applyRemoteSlices(
  current: ShamboBackup,
  slices: Partial<Record<SyncSliceId, Record<string, unknown>>>
): ShamboBackup {
  const next: ShamboBackup = { ...current };

  if (slices.theme && slices.theme.appearance && typeof slices.theme.appearance === 'object') {
    next.appearance = {
      ...current.appearance,
      ...(slices.theme.appearance as Partial<ShamboBackup['appearance']>),
      // Preserve local uploaded wallpaper if user set one locally
      backdropImage: current.appearance.backdropImage,
    };
  }

  if (slices.widgets) {
    if (slices.widgets.widgets && typeof slices.widgets.widgets === 'object') {
      next.widgets = slices.widgets.widgets as ShamboBackup['widgets'];
    }
    if (Array.isArray(slices.widgets.dockFavorites)) {
      next.dockFavorites = slices.widgets.dockFavorites as string[];
    }
    if (Array.isArray(slices.widgets.folders)) {
      next.folders = slices.widgets.folders as ShamboBackup['folders'];
    }
    if (slices.widgets.gestures && typeof slices.widgets.gestures === 'object') {
      next.gestures = slices.widgets.gestures as ShamboBackup['gestures'];
    }
    if (Array.isArray(slices.widgets.radialSlots) && slices.widgets.radialSlots.length >= 3) {
      next.radialSlots = slices.widgets.radialSlots as ShamboBackup['radialSlots'];
    }
  }

  if (slices.workspaces) {
    if (slices.workspaces.workspaces && typeof slices.workspaces.workspaces === 'object') {
      const remoteWs = slices.workspaces.workspaces as ShamboBackup['workspaces'];
      const localImages = new Map(
        current.workspaces.items.filter((i) => i.imageDataUrl).map((i) => [i.id, i.imageDataUrl])
      );
      next.workspaces = {
        ...current.workspaces,
        ...remoteWs,
        items: Array.isArray(remoteWs.items)
          ? remoteWs.items.map((it) => ({
              ...it,
              imageDataUrl: localImages.get(it.id) ?? it.imageDataUrl,
            }))
          : current.workspaces.items,
      };
    }
    if (slices.workspaces.money && typeof slices.workspaces.money === 'object') {
      next.money = slices.workspaces.money as ShamboBackup['money'];
    }
  }

  if (slices.gym) {
    next.gym = {
      ...current.gym,
      ...(slices.gym as Partial<ShamboBackup['gym']>),
    };
  }

  if (slices.lumenMeta) {
    const localThumbs = new Map(
      current.lumen.photos.map((p) => [p.id, p.thumbDataUrl])
    );
    const remotePhotos = Array.isArray(slices.lumenMeta.photos)
      ? (slices.lumenMeta.photos as ShamboBackup['lumen']['photos'])
      : current.lumen.photos;
    next.lumen = {
      ...current.lumen,
      albums: Array.isArray(slices.lumenMeta.albums)
        ? (slices.lumenMeta.albums as ShamboBackup['lumen']['albums'])
        : current.lumen.albums,
      vaultPinHash:
        typeof slices.lumenMeta.vaultPinHash === 'string' || slices.lumenMeta.vaultPinHash === null
          ? (slices.lumenMeta.vaultPinHash as string | null)
          : current.lumen.vaultPinHash,
      seeded:
        typeof slices.lumenMeta.seeded === 'boolean'
          ? slices.lumenMeta.seeded
          : current.lumen.seeded,
      photos: remotePhotos.map((p) => ({
        ...p,
        thumbDataUrl: localThumbs.get(p.id) ?? p.thumbDataUrl ?? '',
      })),
    };
  }

  if (slices.automations) {
    if (Array.isArray(slices.automations.automations)) {
      next.automations = slices.automations.automations as ShamboBackup['automations'];
    }
    if (Array.isArray(slices.automations.essays) && slices.automations.essays.length > 0) {
      next.essays = slices.automations.essays as ShamboBackup['essays'];
    }
  }

  return next;
}

function safeDeviceId(id: string): string {
  const cleaned = id.replace(/[^a-zA-Z0-9_-]/g, '').slice(0, 64);
  return cleaned || 'web-device';
}

export async function upsertPrivateProfile(user: User, deviceId: string): Promise<void> {
  const path = `users/${user.uid}/private/profile`;
  const ref = doc(db, 'users', user.uid, 'private', 'profile');
  const devId = safeDeviceId(deviceId);
  const displayName = (user.displayName ?? user.email ?? 'SHAMBO User').slice(0, 80);
  const email = (user.email ?? '').slice(0, 254);
  if (!email) return;

  try {
    const snap = await getDoc(ref);
    if (!snap.exists()) {
      await setDoc(ref, {
        ownerId: user.uid,
        email,
        displayName,
        lastDeviceId: devId,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    } else {
      await updateDoc(ref, {
        email,
        displayName,
        lastDeviceId: devId,
        updatedAt: serverTimestamp(),
      });
    }
  } catch (error) {
    if (isOfflineError(error)) {
      throw new Error('offline');
    }
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function pushSyncSlice(
  user: User,
  deviceId: string,
  sliceId: SyncSliceId,
  payload: Record<string, unknown>
): Promise<void> {
  const path = `users/${user.uid}/sync/${sliceId}`;
  const ref = doc(db, 'users', user.uid, 'sync', sliceId);
  const devId = safeDeviceId(deviceId);

  try {
    const snap = await getDoc(ref);
    if (!snap.exists()) {
      await setDoc(ref, {
        ownerId: user.uid,
        sliceId,
        schemaVersion: SCHEMA_VERSION,
        updatedByDevice: devId,
        payload,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    } else {
      await updateDoc(ref, {
        schemaVersion: SCHEMA_VERSION,
        updatedByDevice: devId,
        payload,
        updatedAt: serverTimestamp(),
      });
    }
  } catch (error) {
    if (isOfflineError(error)) {
      throw new Error('offline');
    }
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function pushSelectedSlices(
  user: User,
  deviceId: string,
  store: ShamboBackup,
  flags: DeviceSyncFlags
): Promise<SyncSliceId[]> {
  const active = SYNC_SLICE_IDS.filter((id) => flags[id]);
  if (active.length === 0) return [];
  await Promise.all(
    active.map((sliceId) => pushSyncSlice(user, deviceId, sliceId, buildSlicePayload(sliceId, store)))
  );
  return active;
}

export async function pullAllSlices(
  user: User,
  flags?: DeviceSyncFlags
): Promise<{ slices: Partial<Record<SyncSliceId, Record<string, unknown>>>; count: number }> {
  const path = `users/${user.uid}/sync`;
  try {
    const q = query(
      collection(db, 'users', user.uid, 'sync'),
      where('ownerId', '==', user.uid),
      limit(10)
    );
    const snap = await getDocs(q);
    const slices: Partial<Record<SyncSliceId, Record<string, unknown>>> = {};
    let count = 0;
    snap.forEach((docSnap) => {
      const data = docSnap.data();
      const id = data.sliceId as SyncSliceId;
      if (!SYNC_SLICE_IDS.includes(id)) return;
      if (flags && !flags[id]) return;
      if (data.payload && typeof data.payload === 'object') {
        slices[id] = data.payload as Record<string, unknown>;
        count += 1;
      }
    });
    return { slices, count };
  } catch (error) {
    if (isOfflineError(error)) {
      throw new Error('offline');
    }
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export function subscribeToCloudSlices(
  user: User,
  currentDeviceId: string,
  onRemoteUpdate: (slices: Partial<Record<SyncSliceId, Record<string, unknown>>>) => void,
  onError: (err: unknown) => void
): () => void {
  const path = `users/${user.uid}/sync`;
  const devId = safeDeviceId(currentDeviceId);
  const q = query(
    collection(db, 'users', user.uid, 'sync'),
    where('ownerId', '==', user.uid),
    limit(10)
  );
  return onSnapshot(
    q,
    (snapshot) => {
      const remote: Partial<Record<SyncSliceId, Record<string, unknown>>> = {};
      let hasRemote = false;
      snapshot.docChanges().forEach((change) => {
        if (change.type === 'removed') return;
        const data = change.doc.data();
        if (data.updatedByDevice === devId) return;
        const id = data.sliceId as SyncSliceId;
        if (!SYNC_SLICE_IDS.includes(id)) return;
        if (data.payload && typeof data.payload === 'object') {
          remote[id] = data.payload as Record<string, unknown>;
          hasRemote = true;
        }
      });
      if (hasRemote) onRemoteUpdate(remote);
    },
    (error) => {
      onError(error);
      if (isOfflineError(error)) return;
      try {
        handleFirestoreError(error, OperationType.LIST, path);
      } catch {
        // Logged via handleFirestoreError
      }
    }
  );
}
