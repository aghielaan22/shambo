// Exact 24x24 layered pixel-art sprite engine ported from PixelPetSprites.kt
import { PetAccessory, PetMood, PixelSpecies } from './pet';

export const GRID_SIZE = 24;

export interface SpeciesPalette {
  body: string;
  dark: string;
  light: string;
  stripe: string;
  blush: string;
}

export interface AccessoryAnchors {
  bowRow: number;
  bowCol: number;
  glassesRow: number;
  glassesCol: number;
  crownRow: number;
  crownCol: number;
}

export function naturalPalette(species: PixelSpecies): SpeciesPalette {
  switch (species) {
    case PixelSpecies.CAT:
      return { body: '#E8A86B', dark: '#B06D3B', light: '#FFE9CF', stripe: '#8C4F27', blush: '#FF98A8' };
    case PixelSpecies.BLOB:
      return { body: '#69DFC4', dark: '#399E89', light: '#D9FFF5', stripe: '#4EC2AA', blush: '#FFA5BA' };
    case PixelSpecies.DRAGON:
      return { body: '#5DC47A', dark: '#2E7D4A', light: '#EAF7BE', stripe: '#FFB74D', blush: '#FF8F9B' };
    case PixelSpecies.GHOST:
      return { body: '#EDEFF7', dark: '#9EA6C4', light: '#FFFFFF', stripe: '#BAC4E6', blush: '#FFA9C3' };
    case PixelSpecies.ROBOT:
      return { body: '#90A4AE', dark: '#455A64', light: '#CFD8DC', stripe: '#4FC3F7', blush: '#FFAB91' };
    case PixelSpecies.DOG:
      return { body: '#D69F63', dark: '#7D5029', light: '#FFE9C8', stripe: '#9B683A', blush: '#FF99A4' };
    case PixelSpecies.TIGER:
      return { body: '#F29438', dark: '#2D221B', light: '#FFE8CE', stripe: '#231914', blush: '#FF8E9E' };
    case PixelSpecies.PANDA:
      return { body: '#F4F5F7', dark: '#252830', light: '#FFFFFF', stripe: '#20232A', blush: '#FFA4B5' };
    case PixelSpecies.BUNNY:
      return { body: '#E2DDD9', dark: '#9C938D', light: '#FFFAF5', stripe: '#F5B6C6', blush: '#FFA8BB' };
    case PixelSpecies.FOX:
      return { body: '#EB7532', dark: '#5A2D1A', light: '#FFF1E0', stripe: '#FFFFFF', blush: '#FF9E9E' };
    case PixelSpecies.PENGUIN:
      return { body: '#2B3544', dark: '#171D26', light: '#F5F8FC', stripe: '#FFA726', blush: '#FF9EAF' };
  }
}

export function accessoryAnchors(species: PixelSpecies): AccessoryAnchors {
  switch (species) {
    case PixelSpecies.BLOB:
    case PixelSpecies.BUNNY:
      return { bowRow: 5, bowCol: 14, glassesRow: 11, glassesCol: 7, crownRow: 3, crownCol: 9 };
    case PixelSpecies.DRAGON:
    case PixelSpecies.ROBOT:
    case PixelSpecies.PENGUIN:
      return { bowRow: 4, bowCol: 14, glassesRow: 9, glassesCol: 7, crownRow: 1, crownCol: 9 };
    case PixelSpecies.GHOST:
      return { bowRow: 4, bowCol: 14, glassesRow: 10, glassesCol: 7, crownRow: 1, crownCol: 9 };
    default:
      return { bowRow: 5, bowCol: 14, glassesRow: 10, glassesCol: 7, crownRow: 2, crownCol: 9 };
  }
}

class GridCanvas {
  grid: string[][];
  constructor() {
    this.grid = Array.from({ length: GRID_SIZE }, () => Array.from({ length: GRID_SIZE }, () => '.'));
  }
  set(r: number, c: number, ch: string) {
    if (r >= 0 && r < GRID_SIZE && c >= 0 && c < GRID_SIZE) {
      this.grid[r][c] = ch;
    }
  }
  hLine(r: number, c1: number, c2: number, ch: string) {
    for (let c = c1; c <= c2; c++) this.set(r, c, ch);
  }
  vLine(r1: number, c: number, r2: number, ch: string) {
    for (let r = r1; r <= r2; r++) this.set(r, c, ch);
  }
  fillRect(r1: number, c1: number, r2: number, c2: number, ch: string) {
    for (let r = r1; r <= r2; r++) {
      for (let c = c1; c <= c2; c++) this.set(r, c, ch);
    }
  }
  fillRoundedRect(r1: number, c1: number, r2: number, c2: number, ch: string) {
    for (let r = r1; r <= r2; r++) {
      for (let c = c1; c <= c2; c++) {
        const isCorner = (r === r1 || r === r2) && (c === c1 || c === c2);
        if (!isCorner) this.set(r, c, ch);
      }
    }
  }
  mergeFrom(other: GridCanvas) {
    for (let r = 0; r < GRID_SIZE; r++) {
      for (let c = 0; c < GRID_SIZE; c++) {
        if (other.grid[r][c] !== '.') this.grid[r][c] = other.grid[r][c];
      }
    }
  }
}

export function buildPetGrid(
  species: PixelSpecies,
  mood: PetMood,
  opts?: { isBlinking?: boolean; happyEyesClosed?: boolean; accessory?: PetAccessory }
): string[][] {
  const tail = new GridCanvas();
  const body = new GridCanvas();
  const paws = new GridCanvas();
  const ears = new GridCanvas();
  const head = new GridCanvas();
  const eyes = new GridCanvas();
  const mouth = new GridCanvas();

  switch (species) {
    case PixelSpecies.CAT:
      ears.fillRect(4, 6, 7, 8, 'D');
      ears.fillRect(5, 7, 6, 7, 'P');
      ears.fillRect(4, 15, 7, 17, 'D');
      ears.fillRect(5, 16, 6, 16, 'P');
      head.fillRoundedRect(6, 5, 13, 18, 'B');
      head.fillRect(10, 8, 12, 15, 'L');
      head.hLine(7, 10, 13, 'S');
      body.fillRoundedRect(13, 7, 19, 16, 'B');
      body.fillRect(14, 9, 18, 14, 'L');
      paws.fillRect(19, 7, 21, 9, 'D');
      paws.fillRect(19, 14, 21, 16, 'D');
      paws.hLine(21, 7, 9, 'L');
      paws.hLine(21, 14, 16, 'L');
      tail.fillRect(15, 17, 18, 19, 'B');
      tail.fillRect(12, 19, 16, 20, 'D');
      tail.set(11, 20, 'S');
      break;
    case PixelSpecies.BLOB:
      ears.set(5, 11, 'D');
      ears.set(5, 12, 'D');
      ears.set(4, 12, 'L');
      head.fillRoundedRect(6, 5, 15, 18, 'B');
      head.fillRect(8, 7, 10, 9, 'W');
      body.fillRoundedRect(13, 4, 20, 19, 'B');
      body.fillRect(16, 6, 19, 17, 'L');
      paws.hLine(21, 7, 9, 'D');
      paws.hLine(21, 14, 16, 'D');
      tail.fillRect(16, 19, 18, 20, 'L');
      break;
    case PixelSpecies.DRAGON:
      ears.fillRect(3, 6, 5, 7, 'S');
      ears.fillRect(3, 16, 5, 17, 'S');
      ears.fillRect(12, 3, 16, 5, 'D');
      ears.fillRect(13, 4, 15, 4, 'S');
      ears.fillRect(12, 18, 16, 20, 'D');
      ears.fillRect(13, 19, 15, 19, 'S');
      head.fillRoundedRect(5, 5, 12, 18, 'B');
      head.fillRect(9, 8, 11, 15, 'L');
      body.fillRoundedRect(12, 7, 19, 16, 'B');
      body.fillRect(13, 9, 18, 14, 'L');
      body.set(14, 11, 'S');
      body.set(16, 11, 'S');
      body.set(18, 11, 'S');
      paws.fillRect(19, 7, 21, 9, 'D');
      paws.fillRect(19, 14, 21, 16, 'D');
      paws.set(21, 7, 'W');
      paws.set(21, 9, 'W');
      paws.set(21, 14, 'W');
      paws.set(21, 16, 'W');
      tail.fillRect(16, 17, 19, 20, 'B');
      tail.set(15, 20, 'S');
      tail.set(14, 21, 'S');
      break;
    case PixelSpecies.GHOST:
      ears.fillRect(4, 10, 5, 13, 'L');
      head.fillRoundedRect(5, 5, 13, 18, 'B');
      head.fillRect(7, 7, 11, 16, 'L');
      body.fillRect(12, 5, 19, 18, 'B');
      paws.fillRect(19, 5, 20, 7, 'B');
      paws.fillRect(19, 10, 21, 13, 'B');
      paws.fillRect(19, 16, 20, 18, 'B');
      paws.hLine(20, 6, 6, 'D');
      paws.hLine(21, 11, 12, 'D');
      tail.set(15, 19, 'L');
      tail.set(16, 20, 'D');
      break;
    case PixelSpecies.ROBOT:
      ears.vLine(3, 11, 5, 'D');
      ears.set(2, 11, 'S');
      ears.fillRect(8, 3, 10, 4, 'D');
      ears.fillRect(8, 19, 10, 20, 'D');
      head.fillRect(5, 5, 12, 18, 'B');
      head.fillRect(7, 6, 11, 17, 'L');
      head.hLine(5, 5, 18, 'D');
      body.fillRect(13, 6, 19, 17, 'B');
      body.fillRect(14, 8, 18, 15, 'D');
      body.fillRect(15, 10, 16, 13, 'S');
      paws.fillRect(20, 6, 21, 9, 'D');
      paws.fillRect(20, 14, 21, 17, 'D');
      tail.hLine(16, 18, 20, 'D');
      tail.fillRect(15, 20, 17, 21, 'S');
      break;
    case PixelSpecies.DOG:
      ears.fillRoundedRect(6, 3, 12, 5, 'D');
      ears.fillRoundedRect(6, 18, 12, 20, 'D');
      head.fillRoundedRect(6, 5, 13, 18, 'B');
      head.fillRoundedRect(10, 8, 13, 15, 'L');
      head.fillRect(10, 11, 10, 12, 'E');
      body.fillRoundedRect(13, 7, 19, 16, 'B');
      body.fillRect(14, 9, 18, 14, 'L');
      paws.fillRect(19, 7, 21, 9, 'L');
      paws.fillRect(19, 14, 21, 16, 'L');
      paws.hLine(21, 7, 9, 'D');
      paws.hLine(21, 14, 16, 'D');
      tail.fillRect(14, 17, 17, 19, 'B');
      tail.fillRect(11, 18, 14, 20, 'D');
      tail.set(10, 20, 'L');
      break;
    case PixelSpecies.TIGER:
      ears.fillRoundedRect(4, 5, 7, 8, 'B');
      ears.set(5, 6, 'D');
      ears.set(5, 7, 'P');
      ears.fillRoundedRect(4, 15, 7, 18, 'B');
      ears.set(5, 17, 'D');
      ears.set(5, 16, 'P');
      head.fillRoundedRect(6, 5, 13, 18, 'B');
      head.fillRect(10, 8, 13, 15, 'L');
      head.vLine(7, 11, 8, 'S');
      head.vLine(7, 12, 8, 'S');
      head.hLine(7, 9, 14, 'S');
      head.hLine(9, 5, 6, 'S');
      head.hLine(11, 5, 6, 'S');
      head.hLine(9, 17, 18, 'S');
      head.hLine(11, 17, 18, 'S');
      body.fillRoundedRect(13, 7, 19, 16, 'B');
      body.fillRect(14, 9, 18, 14, 'L');
      body.hLine(15, 7, 8, 'S');
      body.hLine(17, 7, 8, 'S');
      body.hLine(15, 15, 16, 'S');
      body.hLine(17, 15, 16, 'S');
      paws.fillRect(19, 7, 21, 9, 'L');
      paws.fillRect(19, 14, 21, 16, 'L');
      paws.hLine(21, 7, 9, 'D');
      paws.hLine(21, 14, 16, 'D');
      tail.fillRect(15, 17, 18, 19, 'B');
      tail.fillRect(12, 19, 15, 20, 'S');
      tail.set(11, 20, 'B');
      tail.set(10, 20, 'S');
      break;
    case PixelSpecies.PANDA:
      ears.fillRoundedRect(4, 5, 7, 8, 'D');
      ears.fillRoundedRect(4, 15, 7, 18, 'D');
      head.fillRoundedRect(6, 5, 13, 18, 'B');
      head.fillRect(9, 8, 13, 15, 'L');
      body.fillRoundedRect(13, 7, 19, 16, 'D');
      body.fillRoundedRect(14, 9, 18, 14, 'B');
      paws.fillRect(19, 6, 21, 9, 'D');
      paws.fillRect(19, 14, 21, 17, 'D');
      tail.fillRect(16, 17, 18, 18, 'D');
      break;
    case PixelSpecies.BUNNY:
      ears.fillRect(1, 7, 7, 9, 'B');
      ears.fillRect(2, 8, 6, 8, 'S');
      ears.fillRect(1, 14, 7, 16, 'B');
      ears.fillRect(2, 15, 6, 15, 'S');
      head.fillRoundedRect(7, 6, 14, 17, 'B');
      head.fillRect(11, 9, 13, 14, 'L');
      body.fillRoundedRect(14, 7, 20, 16, 'B');
      body.fillRect(15, 9, 19, 14, 'L');
      paws.fillRect(20, 6, 21, 9, 'L');
      paws.fillRect(20, 14, 21, 17, 'L');
      tail.fillRoundedRect(16, 17, 19, 19, 'L');
      break;
    case PixelSpecies.FOX:
      ears.fillRect(3, 5, 7, 8, 'B');
      ears.hLine(3, 5, 6, 'D');
      ears.fillRect(5, 6, 6, 7, 'L');
      ears.fillRect(3, 15, 7, 18, 'B');
      ears.hLine(3, 17, 18, 'D');
      ears.fillRect(5, 16, 6, 17, 'L');
      head.fillRoundedRect(6, 5, 13, 18, 'B');
      head.fillRect(10, 5, 13, 18, 'L');
      head.fillRect(10, 10, 11, 13, 'B');
      body.fillRoundedRect(13, 7, 19, 16, 'B');
      body.fillRect(14, 9, 18, 14, 'L');
      paws.fillRect(19, 7, 21, 9, 'D');
      paws.fillRect(19, 14, 21, 16, 'D');
      tail.fillRect(14, 17, 19, 20, 'B');
      tail.fillRect(12, 19, 15, 22, 'B');
      tail.fillRect(11, 20, 13, 22, 'S');
      break;
    case PixelSpecies.PENGUIN:
      ears.fillRect(13, 4, 17, 6, 'D');
      ears.fillRect(13, 17, 17, 19, 'D');
      head.fillRoundedRect(5, 6, 12, 17, 'B');
      head.fillRoundedRect(7, 7, 11, 16, 'L');
      head.set(7, 11, 'B');
      head.set(7, 12, 'B');
      body.fillRoundedRect(12, 6, 19, 17, 'B');
      body.fillRoundedRect(12, 8, 18, 15, 'L');
      paws.fillRect(20, 7, 21, 10, 'S');
      paws.fillRect(20, 13, 21, 16, 'S');
      tail.fillRect(17, 18, 19, 19, 'D');
      break;
  }

  const eyeRow =
    species === PixelSpecies.BLOB || species === PixelSpecies.BUNNY
      ? 11
      : species === PixelSpecies.DRAGON || species === PixelSpecies.ROBOT || species === PixelSpecies.PENGUIN
      ? 9
      : 10;
  const leftCol = 8;
  const rightCol = 15;

  if (species === PixelSpecies.PANDA) {
    eyes.fillRect(eyeRow - 1, leftCol - 1, eyeRow + 1, leftCol + 1, 'D');
    eyes.fillRect(eyeRow - 1, rightCol - 1, eyeRow + 1, rightCol + 1, 'D');
  }

  const drawHappyMouth = () => {
    if (species === PixelSpecies.PENGUIN) {
      mouth.fillRect(eyeRow + 1, 11, eyeRow + 2, 12, 'S');
      mouth.set(eyeRow + 2, 10, 'S');
      mouth.set(eyeRow + 2, 13, 'S');
      return;
    }
    mouth.set(eyeRow + 2, 10, 'E');
    mouth.hLine(eyeRow + 3, 11, 12, 'E');
    mouth.set(eyeRow + 2, 13, 'E');
    if ([PixelSpecies.CAT, PixelSpecies.FOX, PixelSpecies.TIGER, PixelSpecies.BUNNY].includes(species)) {
      mouth.set(eyeRow + 1, 11, 'P');
      mouth.set(eyeRow + 1, 12, 'P');
    }
  };

  const drawOkayMouth = () => {
    if (species === PixelSpecies.PENGUIN) {
      mouth.fillRect(eyeRow + 1, 11, eyeRow + 2, 12, 'S');
      return;
    }
    mouth.hLine(eyeRow + 2, 10, 13, 'E');
  };

  const drawSadMouth = () => {
    if (species === PixelSpecies.PENGUIN) {
      mouth.fillRect(eyeRow + 1, 11, eyeRow + 2, 12, 'S');
    } else {
      mouth.hLine(eyeRow + 2, 11, 12, 'E');
    }
    mouth.set(eyeRow + 3, 10, 'E');
    mouth.set(eyeRow + 3, 13, 'E');
  };

  const drawOpenEye = (col: number, sparkle = true) => {
    const ch = species === PixelSpecies.ROBOT ? 'S' : 'E';
    eyes.set(eyeRow, col, ch);
    eyes.set(eyeRow - 1, col, sparkle ? 'W' : ch);
    if (species === PixelSpecies.BUNNY || species === PixelSpecies.PANDA || species === PixelSpecies.DOG) {
      eyes.set(eyeRow, col + 1, ch);
    }
  };

  if (mood === PetMood.ASLEEP) {
    eyes.hLine(eyeRow, leftCol - 1, leftCol + 1, 'E');
    eyes.hLine(eyeRow, rightCol - 1, rightCol + 1, 'E');
    mouth.hLine(eyeRow + 2, 11, 12, 'E');
  } else if (opts?.happyEyesClosed) {
    eyes.set(eyeRow, leftCol - 1, 'E');
    eyes.set(eyeRow - 1, leftCol, 'E');
    eyes.set(eyeRow, leftCol + 1, 'E');
    eyes.set(eyeRow, rightCol - 1, 'E');
    eyes.set(eyeRow - 1, rightCol, 'E');
    eyes.set(eyeRow, rightCol + 1, 'E');
    eyes.set(eyeRow + 1, leftCol - 2, 'P');
    eyes.set(eyeRow + 1, rightCol + 2, 'P');
    drawHappyMouth();
  } else if (opts?.isBlinking) {
    eyes.hLine(eyeRow, leftCol - 1, leftCol + 1, 'E');
    eyes.hLine(eyeRow, rightCol - 1, rightCol + 1, 'E');
    if (mood === PetMood.HAPPY) {
      eyes.set(eyeRow + 1, leftCol - 2, 'P');
      eyes.set(eyeRow + 1, rightCol + 2, 'P');
      drawHappyMouth();
    } else if (mood === PetMood.OKAY) {
      drawOkayMouth();
    } else {
      eyes.set(eyeRow + 1, rightCol + 1, 'T');
      drawSadMouth();
    }
  } else if (mood === PetMood.HAPPY) {
    drawOpenEye(leftCol, true);
    drawOpenEye(rightCol, true);
    eyes.set(eyeRow + 1, leftCol - 2, 'P');
    eyes.set(eyeRow + 1, rightCol + 2, 'P');
    drawHappyMouth();
  } else if (mood === PetMood.OKAY) {
    drawOpenEye(leftCol, false);
    drawOpenEye(rightCol, false);
    drawOkayMouth();
  } else {
    eyes.fillRect(eyeRow, leftCol, eyeRow + 1, leftCol, 'E');
    eyes.fillRect(eyeRow, rightCol, eyeRow + 1, rightCol, 'E');
    eyes.set(eyeRow - 1, leftCol - 1, 'E');
    eyes.set(eyeRow - 1, rightCol + 1, 'E');
    eyes.set(eyeRow + 2, rightCol + 1, 'T');
    drawSadMouth();
  }

  const out = new GridCanvas();
  out.mergeFrom(tail);
  out.mergeFrom(body);
  out.mergeFrom(paws);
  out.mergeFrom(ears);
  out.mergeFrom(head);
  out.mergeFrom(eyes);
  out.mergeFrom(mouth);

  // Accessory overlays
  const anchors = accessoryAnchors(species);
  const acc = opts?.accessory ?? PetAccessory.NONE;
  if (acc === PetAccessory.BOW) {
    out.fillRect(anchors.bowRow, anchors.bowCol, anchors.bowRow + 1, anchors.bowCol + 3, 'A');
    out.set(anchors.bowRow + 1, anchors.bowCol + 1, 'W');
  } else if (acc === PetAccessory.FLOWER) {
    out.fillRect(anchors.bowRow, anchors.bowCol, anchors.bowRow + 1, anchors.bowCol + 1, 'W');
    out.set(anchors.bowRow, anchors.bowCol + 1, 'G');
  } else if (acc === PetAccessory.GLASSES || acc === PetAccessory.SUNGLASSES) {
    const ch = acc === PetAccessory.SUNGLASSES ? 'E' : 'S';
    out.hLine(anchors.glassesRow - 1, anchors.glassesCol, anchors.glassesCol + 3, 'E');
    out.hLine(anchors.glassesRow, anchors.glassesCol, anchors.glassesCol + 3, ch);
    out.set(anchors.glassesRow - 1, anchors.glassesCol + 4, 'E');
    out.hLine(anchors.glassesRow - 1, anchors.glassesCol + 5, anchors.glassesCol + 8, 'E');
    out.hLine(anchors.glassesRow, anchors.glassesCol + 5, anchors.glassesCol + 8, ch);
  } else if (acc === PetAccessory.CROWN) {
    out.set(anchors.crownRow, anchors.crownCol, 'G');
    out.set(anchors.crownRow, anchors.crownCol + 2, 'G');
    out.set(anchors.crownRow, anchors.crownCol + 4, 'G');
    out.hLine(anchors.crownRow + 1, anchors.crownCol, anchors.crownCol + 4, 'G');
    out.hLine(anchors.crownRow + 2, anchors.crownCol, anchors.crownCol + 4, 'G');
    out.set(anchors.crownRow + 1, anchors.crownCol + 2, 'A');
  } else if (acc === PetAccessory.CAP) {
    out.fillRect(anchors.crownRow + 1, anchors.crownCol - 2, anchors.crownRow + 2, anchors.crownCol + 6, 'S');
    out.hLine(anchors.crownRow + 2, anchors.crownCol + 5, anchors.crownCol + 8, 'D');
  } else if (acc === PetAccessory.PARTY_HAT) {
    out.set(anchors.crownRow - 1, anchors.crownCol + 2, 'G');
    out.hLine(anchors.crownRow, anchors.crownCol + 1, anchors.crownCol + 3, 'A');
    out.hLine(anchors.crownRow + 1, anchors.crownCol, anchors.crownCol + 4, 'S');
    out.hLine(anchors.crownRow + 2, anchors.crownCol - 1, anchors.crownCol + 5, 'A');
  } else if (acc === PetAccessory.WIZARD_HAT) {
    out.set(anchors.crownRow - 1, anchors.crownCol + 2, 'G');
    out.hLine(anchors.crownRow, anchors.crownCol + 1, anchors.crownCol + 3, 'V');
    out.hLine(anchors.crownRow + 1, anchors.crownCol, anchors.crownCol + 4, 'V');
    out.hLine(anchors.crownRow + 2, anchors.crownCol - 2, anchors.crownCol + 6, 'V');
    out.set(anchors.crownRow + 1, anchors.crownCol + 2, 'G');
  } else if (acc === PetAccessory.SCARF) {
    out.hLine(13, 6, 17, 'A');
    out.fillRect(14, 14, 17, 16, 'A');
    out.hLine(17, 14, 16, 'W');
  } else if (acc === PetAccessory.HEADPHONES) {
    out.hLine(anchors.crownRow + 2, 5, 18, 'E');
    out.fillRect(eyeRow - 1, 4, eyeRow + 1, 5, 'A');
    out.fillRect(eyeRow - 1, 18, eyeRow + 1, 19, 'A');
  }

  return out.grid;
}
