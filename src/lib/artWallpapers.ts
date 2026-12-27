import { ThemeProfile } from '../types';
import starrySwirlUrl from '../assets/images/art_starry_swirl_1798356429415.jpg';
import crownGraffitiUrl from '../assets/images/art_crown_graffiti_1798356430455.jpg';
import waterLiliesUrl from '../assets/images/art_water_lilies_1798356430524.jpg';
import goldenWheatUrl from '../assets/images/art_golden_wheat_1798356430926.jpg';
import twilightTerraceUrl from '../assets/images/art_twilight_terrace_1798356432591.jpg';
import dawnCypressUrl from '../assets/images/art_dawn_cypress_1798359687461.jpg';
import nocturneIndigoUrl from '../assets/images/art_nocturne_indigo_1798359690001.jpg';
import studioCollageUrl from '../assets/images/art_studio_collage_1798359686218.jpg';

export type ArtTimeSlot = 'morning' | 'afternoon' | 'evening' | 'night';

export interface ArtWallpaper {
  id: string;
  title: string;
  movement: string;
  inspiredBy: string;
  description: string;
  src: string;
  palette: ThemeProfile;
  defaultDim: number;
  cropScale: number;
  swatches: [string, string, string];
  keywords: string[];
  slot: ArtTimeSlot;
}

export const ART_WALLPAPERS: ArtWallpaper[] = [
  {
    id: 'dawn-cypress',
    title: 'Dawn Cypress',
    movement: 'Impressionism',
    inspiredBy: 'Monet & Van Gogh inspired',
    description: 'Morning apricot clouds opening above quiet sage cypresses and hillside stone.',
    src: dawnCypressUrl,
    palette: ThemeProfile.NORD,
    defaultDim: 0.48,
    cropScale: 1.07,
    swatches: ['#88B5D3', '#E8C5A0', '#384D38'],
    keywords: ['dawn', 'morning', 'cypress', 'hills', 'apricot', 'monet', 'van gogh'],
    slot: 'morning',
  },
  {
    id: 'golden-wheat',
    title: 'Ochre Harvest',
    movement: 'Post-Impressionism',
    inspiredBy: 'Van Gogh inspired',
    description: 'Sunlit golden fields swaying beneath sweeping cerulean skies.',
    src: goldenWheatUrl,
    palette: ThemeProfile.GRUVBOX,
    defaultDim: 0.52,
    cropScale: 1.0,
    swatches: ['#C69648', '#7FB3CF', '#4F5A32'],
    keywords: ['wheat', 'harvest', 'ochre', 'golden', 'field', 'sun'],
    slot: 'morning',
  },
  {
    id: 'studio-collage',
    title: 'Studio Study',
    movement: 'Neo-Expressionism',
    inspiredBy: 'Basquiat & Matisse inspired',
    description: 'Bold cobalt, vermilion, and ochre pastel forms balanced on warm raw linen.',
    src: studioCollageUrl,
    palette: ThemeProfile.GRUVBOX,
    defaultDim: 0.46,
    cropScale: 1.42,
    swatches: ['#C2A57E', '#1F5FA6', '#B3452D'],
    keywords: ['studio', 'collage', 'linen', 'basquiat', 'matisse', 'abstract', 'pastel'],
    slot: 'afternoon',
  },
  {
    id: 'crown-graffiti',
    title: 'Crown Study',
    movement: 'Neo-Expressionism',
    inspiredBy: 'Basquiat inspired',
    description: 'Raw chalk, ochre gold, vermilion, and cerulean gestures on matte charcoal.',
    src: crownGraffitiUrl,
    palette: ThemeProfile.GRUVBOX,
    defaultDim: 0.36,
    cropScale: 1.24,
    swatches: ['#1D1E20', '#C99B42', '#B5472E'],
    keywords: ['crown', 'basquiat', 'graffiti', 'street', 'gold', 'charcoal'],
    slot: 'afternoon',
  },
  {
    id: 'water-lilies',
    title: 'Twilight Pond',
    movement: 'Impressionism',
    inspiredBy: 'Monet inspired',
    description: 'Dappled lavender, dusty sage, and quiet dusk water reflections.',
    src: waterLiliesUrl,
    palette: ThemeProfile.NORD,
    defaultDim: 0.42,
    cropScale: 1.0,
    swatches: ['#3A5564', '#9EB6B8', '#C6A6B5'],
    keywords: ['lilies', 'monet', 'pond', 'water', 'dusk', 'lavender'],
    slot: 'evening',
  },
  {
    id: 'twilight-terrace',
    title: 'After the Rain',
    movement: 'Nocturnal Impressionism',
    inspiredBy: 'Van Gogh & Caillebotte inspired',
    description: 'Warm lantern ochre mirrored across rain-washed Prussian cobblestones.',
    src: twilightTerraceUrl,
    palette: ThemeProfile.KANAGAWA,
    defaultDim: 0.34,
    cropScale: 1.0,
    swatches: ['#1B2435', '#E09A43', '#495D75'],
    keywords: ['terrace', 'rain', 'cafe', 'twilight', 'lantern', 'street'],
    slot: 'evening',
  },
  {
    id: 'starry-swirl',
    title: 'Starry Swirl',
    movement: 'Post-Impressionism',
    inspiredBy: 'Van Gogh inspired',
    description: 'Cobalt night eddies and amber impasto brushwork above quiet hills.',
    src: starrySwirlUrl,
    palette: ThemeProfile.TOKYO_NIGHT,
    defaultDim: 0.38,
    cropScale: 1.12,
    swatches: ['#153263', '#E8C55A', '#223E4A'],
    keywords: ['starry', 'vangogh', 'van gogh', 'swirl', 'night', 'blue'],
    slot: 'night',
  },
  {
    id: 'nocturne-indigo',
    title: 'Midnight Bridge',
    movement: 'Tonalist Nocturne',
    inspiredBy: 'Whistler & Monet inspired',
    description: 'Velvety Prussian indigo river mist cradling quiet amber bridge lights.',
    src: nocturneIndigoUrl,
    palette: ThemeProfile.TOKYO_NIGHT,
    defaultDim: 0.28,
    cropScale: 1.0,
    swatches: ['#141E2E', '#3A4B63', '#C98A42'],
    keywords: ['nocturne', 'whistler', 'bridge', 'river', 'mist', 'indigo', 'midnight'],
    slot: 'night',
  },
];

export function findArtWallpaper(id?: string): ArtWallpaper {
  return ART_WALLPAPERS.find((w) => w.id === id) ?? ART_WALLPAPERS[0];
}

export function findArtWallpaperByKeyword(query: string): ArtWallpaper | null {
  const q = query.trim().toLowerCase();
  if (!q) return null;
  return (
    ART_WALLPAPERS.find(
      (w) =>
        w.id === q ||
        w.title.toLowerCase().includes(q) ||
        w.movement.toLowerCase().includes(q) ||
        w.inspiredBy.toLowerCase().includes(q) ||
        w.slot === q ||
        w.keywords.some((k) => k.includes(q) || q.includes(k))
    ) ?? null
  );
}

export function nextArtWallpaper(currentId?: string): ArtWallpaper {
  const idx = ART_WALLPAPERS.findIndex((w) => w.id === currentId);
  return ART_WALLPAPERS[(idx + 1 + ART_WALLPAPERS.length) % ART_WALLPAPERS.length];
}

export function artTimeSlot(date = new Date()): ArtTimeSlot {
  const h = date.getHours();
  if (h >= 6 && h < 12) return 'morning';
  if (h >= 12 && h < 17) return 'afternoon';
  if (h >= 17 && h < 21) return 'evening';
  return 'night';
}

export function artWallpaperForTime(date = new Date()): ArtWallpaper {
  const slot = artTimeSlot(date);
  const candidates = ART_WALLPAPERS.filter((w) => w.slot === slot);
  if (candidates.length === 0) return ART_WALLPAPERS[0];
  // Alternate gently between the two plates in each slot by day of year
  const start = new Date(date.getFullYear(), 0, 0);
  const dayOfYear = Math.floor((date.getTime() - start.getTime()) / 86_400_000);
  return candidates[dayOfYear % candidates.length];
}
