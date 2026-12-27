// Port of PetModels.kt and PetEngine.kt

export enum PetMood {
  HAPPY = 'HAPPY',
  OKAY = 'OKAY',
  SAD = 'SAD',
  ASLEEP = 'ASLEEP',
}

export const PET_MOOD_LABEL: Record<PetMood, string> = {
  [PetMood.HAPPY]: 'Happy',
  [PetMood.OKAY]: 'Okay',
  [PetMood.SAD]: 'Sad',
  [PetMood.ASLEEP]: 'Asleep',
};

export enum PetGesture {
  PAT = 'PAT',
  SCRATCH = 'SCRATCH',
  TICKLE = 'TICKLE',
  CUDDLE = 'CUDDLE',
  JUMP = 'JUMP',
  HIGH_FIVE = 'HIGH_FIVE',
}

export const PET_GESTURES: { id: PetGesture; label: string }[] = [
  { id: PetGesture.PAT, label: 'Pat' },
  { id: PetGesture.SCRATCH, label: 'Scratch' },
  { id: PetGesture.TICKLE, label: 'Tickle' },
  { id: PetGesture.CUDDLE, label: 'Cuddle' },
  { id: PetGesture.JUMP, label: 'Jump' },
  { id: PetGesture.HIGH_FIVE, label: 'High five' },
];

export enum ItemRarity {
  COMMON = 'COMMON',
  RARE = 'RARE',
  EPIC = 'EPIC',
  LEGENDARY = 'LEGENDARY',
}

export const RARITY_COLOR: Record<ItemRarity, string> = {
  [ItemRarity.COMMON]: '#B0BEC5',
  [ItemRarity.RARE]: '#64B5F6',
  [ItemRarity.EPIC]: '#BA68C8',
  [ItemRarity.LEGENDARY]: '#FFCA45',
};

export enum PixelSpecies {
  CAT = 'CAT',
  BLOB = 'BLOB',
  DRAGON = 'DRAGON',
  GHOST = 'GHOST',
  ROBOT = 'ROBOT',
  DOG = 'DOG',
  TIGER = 'TIGER',
  PANDA = 'PANDA',
  BUNNY = 'BUNNY',
  FOX = 'FOX',
  PENGUIN = 'PENGUIN',
}

export const SPECIES_META: Record<PixelSpecies, { label: string; favorite: PetGesture }> = {
  [PixelSpecies.CAT]: { label: 'Cat', favorite: PetGesture.SCRATCH },
  [PixelSpecies.BLOB]: { label: 'Blob', favorite: PetGesture.TICKLE },
  [PixelSpecies.DRAGON]: { label: 'Dragon', favorite: PetGesture.HIGH_FIVE },
  [PixelSpecies.GHOST]: { label: 'Ghost', favorite: PetGesture.CUDDLE },
  [PixelSpecies.ROBOT]: { label: 'Robot', favorite: PetGesture.HIGH_FIVE },
  [PixelSpecies.DOG]: { label: 'Dog', favorite: PetGesture.PAT },
  [PixelSpecies.TIGER]: { label: 'Tiger', favorite: PetGesture.SCRATCH },
  [PixelSpecies.PANDA]: { label: 'Panda', favorite: PetGesture.CUDDLE },
  [PixelSpecies.BUNNY]: { label: 'Bunny', favorite: PetGesture.JUMP },
  [PixelSpecies.FOX]: { label: 'Fox', favorite: PetGesture.HIGH_FIVE },
  [PixelSpecies.PENGUIN]: { label: 'Penguin', favorite: PetGesture.TICKLE },
};

export enum PetColorOption {
  NATURAL = 'NATURAL',
  THEME = 'THEME',
  MINT = 'MINT',
  PINK = 'PINK',
  BLUE = 'BLUE',
  AMBER = 'AMBER',
}

export const PET_COLOR_META: Record<PetColorOption, { label: string; hex: string | null }> = {
  [PetColorOption.NATURAL]: { label: 'Natural', hex: null },
  [PetColorOption.THEME]: { label: 'Theme', hex: null },
  [PetColorOption.MINT]: { label: 'Mint', hex: '#7BF5B5' },
  [PetColorOption.PINK]: { label: 'Pink', hex: '#FF8FB8' },
  [PetColorOption.BLUE]: { label: 'Blue', hex: '#7CC8FF' },
  [PetColorOption.AMBER]: { label: 'Amber', hex: '#FFCA62' },
};

export enum PetAccessory {
  NONE = 'NONE',
  BOW = 'BOW',
  FLOWER = 'FLOWER',
  GLASSES = 'GLASSES',
  CAP = 'CAP',
  SCARF = 'SCARF',
  PARTY_HAT = 'PARTY_HAT',
  SUNGLASSES = 'SUNGLASSES',
  HEADPHONES = 'HEADPHONES',
  WIZARD_HAT = 'WIZARD_HAT',
  CROWN = 'CROWN',
}

export interface ShopItemMeta {
  label: string;
  priceCoins: number;
  rarity: ItemRarity;
  streakRequirement?: number;
  focusRequirement?: number;
}

export const ACCESSORY_META: Record<PetAccessory, ShopItemMeta> = {
  [PetAccessory.NONE]: { label: 'None', priceCoins: 0, rarity: ItemRarity.COMMON },
  [PetAccessory.BOW]: { label: 'Bow', priceCoins: 15, rarity: ItemRarity.COMMON },
  [PetAccessory.FLOWER]: { label: 'Flower', priceCoins: 20, rarity: ItemRarity.COMMON },
  [PetAccessory.GLASSES]: { label: 'Glasses', priceCoins: 25, rarity: ItemRarity.COMMON },
  [PetAccessory.CAP]: { label: 'Cap', priceCoins: 35, rarity: ItemRarity.RARE },
  [PetAccessory.SCARF]: { label: 'Scarf', priceCoins: 45, rarity: ItemRarity.RARE },
  [PetAccessory.PARTY_HAT]: { label: 'Party Hat', priceCoins: 55, rarity: ItemRarity.RARE },
  [PetAccessory.SUNGLASSES]: { label: 'Sunglasses', priceCoins: 65, rarity: ItemRarity.EPIC },
  [PetAccessory.HEADPHONES]: { label: 'Headphones', priceCoins: 85, rarity: ItemRarity.EPIC },
  [PetAccessory.WIZARD_HAT]: { label: 'Wizard Hat', priceCoins: 0, rarity: ItemRarity.EPIC, focusRequirement: 3 },
  [PetAccessory.CROWN]: { label: 'Crown', priceCoins: 0, rarity: ItemRarity.LEGENDARY, streakRequirement: 7 },
};

export enum PetScene {
  NONE = 'NONE',
  STARS = 'STARS',
  MEADOW = 'MEADOW',
  ROOM = 'ROOM',
  RAINY_WINDOW = 'RAINY_WINDOW',
  BEACH = 'BEACH',
  SAKURA = 'SAKURA',
  NIGHT_CITY = 'NIGHT_CITY',
  SPACE = 'SPACE',
  SNOW = 'SNOW',
}

export const SCENE_META: Record<PetScene, ShopItemMeta & { gradient: string }> = {
  [PetScene.NONE]: { label: 'None', priceCoins: 0, rarity: ItemRarity.COMMON, gradient: 'transparent' },
  [PetScene.STARS]: {
    label: 'Stars',
    priceCoins: 20,
    rarity: ItemRarity.COMMON,
    gradient: 'radial-gradient(circle at 20% 20%, rgba(255,255,255,0.22) 1px, transparent 2px), radial-gradient(circle at 75% 35%, rgba(255,255,255,0.2) 1.5px, transparent 2.5px), linear-gradient(180deg, #0d1528, #192442)',
  },
  [PetScene.MEADOW]: {
    label: 'Meadow',
    priceCoins: 30,
    rarity: ItemRarity.COMMON,
    gradient: 'linear-gradient(180deg, #275d6d 0%, #3d8361 62%, #1d4d32 100%)',
  },
  [PetScene.ROOM]: {
    label: 'Room',
    priceCoins: 40,
    rarity: ItemRarity.RARE,
    gradient: 'linear-gradient(180deg, #3c2f2f 0%, #59443d 65%, #2b211f 100%)',
  },
  [PetScene.RAINY_WINDOW]: {
    label: 'Rainy Window',
    priceCoins: 60,
    rarity: ItemRarity.RARE,
    gradient: 'linear-gradient(180deg, #1b2838 0%, #2d4459 55%, #16202a 100%)',
  },
  [PetScene.BEACH]: {
    label: 'Beach',
    priceCoins: 75,
    rarity: ItemRarity.EPIC,
    gradient: 'linear-gradient(180deg, #1d5b79 0%, #468b97 52%, #c9a66b 78%, #9b7a46 100%)',
  },
  [PetScene.SAKURA]: {
    label: 'Sakura',
    priceCoins: 95,
    rarity: ItemRarity.EPIC,
    gradient: 'linear-gradient(180deg, #4b2840 0%, #8f4f6b 58%, #3c2033 100%)',
  },
  [PetScene.NIGHT_CITY]: {
    label: 'Night City',
    priceCoins: 120,
    rarity: ItemRarity.LEGENDARY,
    gradient: 'linear-gradient(180deg, #0b0e1e 0%, #1e2347 58%, #362149 100%)',
  },
  [PetScene.SPACE]: {
    label: 'Space',
    priceCoins: 0,
    rarity: ItemRarity.LEGENDARY,
    focusRequirement: 5,
    gradient: 'radial-gradient(circle at 80% 25%, rgba(164,120,255,0.45), transparent 45%), linear-gradient(180deg, #050511, #120c2d)',
  },
  [PetScene.SNOW]: {
    label: 'Snow',
    priceCoins: 0,
    rarity: ItemRarity.LEGENDARY,
    streakRequirement: 14,
    gradient: 'linear-gradient(180deg, #273c56 0%, #4b6b88 64%, #d5e3ef 100%)',
  },
};

export enum DailyQuestId {
  COMPLETE_FOCUS = 'COMPLETE_FOCUS',
  STAY_UNDER_GOAL = 'STAY_UNDER_GOAL',
  SCREEN_OFF_30 = 'SCREEN_OFF_30',
}

export const DAILY_QUEST_META: Record<DailyQuestId, { title: string; rewardCoins: number }> = {
  [DailyQuestId.COMPLETE_FOCUS]: { title: 'Finish 1 focus session', rewardCoins: 10 },
  [DailyQuestId.STAY_UNDER_GOAL]: { title: 'Stay within unlock goal', rewardCoins: 8 },
  [DailyQuestId.SCREEN_OFF_30]: { title: 'Keep screen off 30 min', rewardCoins: 6 },
};

export interface DailyPetRecord {
  dayKey: string;
  unlocks: number;
  goal: number;
  health: number;
}

export interface PetSettings {
  petName: string;
  dailyUnlockGoal: number;
  sleepStartHour: number;
  sleepEndHour: number;
  pixelSpecies: PixelSpecies;
  petColor: PetColorOption;
  petAccessory: PetAccessory;
  petScene: PetScene;
}

export interface PetState {
  health: number;
  unlocksToday: number;
  screenOffGainToday: number;
  mood: PetMood;
  dayKey: string;
  history: DailyPetRecord[];
  bestStreak: number;
  crownUnlocked: boolean;
  coins: number;
  ownedAccessories: PetAccessory[];
  ownedScenes: PetScene[];
  focusStartMs: number | null;
  focusEndMs: number | null;
  focusDurationMin: number;
  lastFocusOutcome: string;
  totalFocusSessions: number;
  focusCompletedToday: boolean;
  screenOffMsToday: number;
  claimedQuestsToday: DailyQuestId[];
}

export const DEFAULT_PET_SETTINGS: PetSettings = {
  petName: 'Mochi',
  dailyUnlockGoal: 40,
  sleepStartHour: 23,
  sleepEndHour: 7,
  pixelSpecies: PixelSpecies.CAT,
  petColor: PetColorOption.THEME,
  petAccessory: PetAccessory.NONE,
  petScene: PetScene.NONE,
};

export function createInitialPetState(todayKey: string): PetState {
  return {
    health: 80,
    unlocksToday: 0,
    screenOffGainToday: 0,
    mood: PetMood.HAPPY,
    dayKey: todayKey,
    history: [{ dayKey: todayKey, unlocks: 0, goal: 40, health: 80 }],
    bestStreak: 0,
    crownUnlocked: false,
    coins: 25,
    ownedAccessories: [PetAccessory.NONE],
    ownedScenes: [PetScene.NONE],
    focusStartMs: null,
    focusEndMs: null,
    focusDurationMin: 0,
    lastFocusOutcome: '',
    totalFocusSessions: 0,
    focusCompletedToday: false,
    screenOffMsToday: 0,
    claimedQuestsToday: [],
  };
}

export function isSleepHour(hour: number, startHour: number, endHour: number): boolean {
  const h = Math.max(0, Math.min(23, hour));
  const start = Math.max(0, Math.min(23, startHour));
  const end = Math.max(0, Math.min(23, endHour));
  if (start === end) return false;
  return start < end ? h >= start && h < end : h >= start || h < end;
}

export function moodFor(health: number, isAsleep: boolean): PetMood {
  if (isAsleep) return PetMood.ASLEEP;
  if (health >= 70) return PetMood.HAPPY;
  if (health >= 40) return PetMood.OKAY;
  return PetMood.SAD;
}

export function coinsForFocusMinutes(minutes: number): number {
  return Math.floor(Math.max(0, minutes) / 5);
}

export function isAccessoryOwned(state: PetState, acc: PetAccessory): boolean {
  if (acc === PetAccessory.NONE) return true;
  const meta = ACCESSORY_META[acc];
  if (acc === PetAccessory.CROWN) return state.crownUnlocked || state.bestStreak >= (meta.streakRequirement ?? 7);
  if (meta.streakRequirement) return state.bestStreak >= meta.streakRequirement;
  if (meta.focusRequirement) return state.totalFocusSessions >= meta.focusRequirement;
  return state.ownedAccessories.includes(acc);
}

export function isSceneOwned(state: PetState, scene: PetScene): boolean {
  if (scene === PetScene.NONE) return true;
  const meta = SCENE_META[scene];
  if (meta.streakRequirement) return state.bestStreak >= meta.streakRequirement;
  if (meta.focusRequirement) return state.totalFocusSessions >= meta.focusRequirement;
  return state.ownedScenes.includes(scene);
}

export function currentStreak(history: DailyPetRecord[]): number {
  const sorted = [...history].sort((a, b) => b.dayKey.localeCompare(a.dayKey));
  let count = 0;
  for (const r of sorted) {
    if (r.unlocks <= r.goal) count++;
    else break;
  }
  return count;
}

export function bestStreak(history: DailyPetRecord[], prevBest = 0): number {
  const sorted = [...history].sort((a, b) => a.dayKey.localeCompare(b.dayKey));
  let best = Math.max(0, prevBest);
  let run = 0;
  for (const r of sorted) {
    if (r.unlocks <= r.goal) {
      run++;
      if (run > best) best = run;
    } else {
      run = 0;
    }
  }
  return best;
}

export function isQuestComplete(state: PetState, settings: PetSettings, quest: DailyQuestId): boolean {
  switch (quest) {
    case DailyQuestId.COMPLETE_FOCUS:
      return state.focusCompletedToday;
    case DailyQuestId.STAY_UNDER_GOAL:
      return !!state.dayKey && state.unlocksToday <= settings.dailyUnlockGoal;
    case DailyQuestId.SCREEN_OFF_30:
      return state.screenOffMsToday >= 30 * 60_000;
  }
}

export function paddedSevenDayRecords(history: DailyPetRecord[], todayKey: string): (DailyPetRecord | null)[] {
  const map = new Map(history.map((r) => [r.dayKey, r]));
  const [y, m, d] = todayKey.split('-').map(Number);
  const anchor = new Date(y, m - 1, d);
  const out: (DailyPetRecord | null)[] = [];
  for (let i = 6; i >= 0; i--) {
    const dt = new Date(anchor);
    dt.setDate(anchor.getDate() - i);
    const key = `${dt.getFullYear()}-${String(dt.getMonth() + 1).padStart(2, '0')}-${String(dt.getDate()).padStart(2, '0')}`;
    out.push(map.get(key) ?? null);
  }
  return out;
}

export function syncPetDay(state: PetState, settings: PetSettings, nowMs: number, todayKey: string): PetState {
  const nowDate = new Date(nowMs);
  let next = state;
  if (state.dayKey !== todayKey) {
    const history = [...state.history.filter((r) => r.dayKey !== todayKey)];
    history.push({ dayKey: todayKey, unlocks: 0, goal: settings.dailyUnlockGoal, health: state.health });
    next = {
      ...state,
      dayKey: todayKey,
      unlocksToday: 0,
      screenOffGainToday: 0,
      focusCompletedToday: false,
      screenOffMsToday: 0,
      claimedQuestsToday: [],
      history: history.slice(-30),
    };
  }
  if (next.focusStartMs !== null && next.focusEndMs !== null && nowMs >= next.focusEndMs) {
    const reward = coinsForFocusMinutes(next.focusDurationMin);
    next = {
      ...next,
      coins: next.coins + reward,
      totalFocusSessions: next.totalFocusSessions + 1,
      focusCompletedToday: true,
      focusStartMs: null,
      focusEndMs: null,
      focusDurationMin: 0,
      lastFocusOutcome: `Completed focus session (+${reward} coins)`,
    };
  }
  const napping = next.focusStartMs !== null && next.focusEndMs !== null && nowMs < next.focusEndMs;
  const asleep = isSleepHour(nowDate.getHours(), settings.sleepStartHour, settings.sleepEndHour) || napping;
  const updatedHistory = [
    ...next.history.filter((r) => r.dayKey !== todayKey),
    { dayKey: todayKey, unlocks: next.unlocksToday, goal: settings.dailyUnlockGoal, health: next.health },
  ].slice(-30);
  const bStreak = bestStreak(updatedHistory, next.bestStreak);
  return {
    ...next,
    history: updatedHistory,
    bestStreak: bStreak,
    crownUnlocked: next.crownUnlocked || bStreak >= 7,
    mood: moodFor(next.health, asleep),
  };
}
