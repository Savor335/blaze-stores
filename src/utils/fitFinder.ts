import { ApparelSize, FitPreference, ShoeSize } from '../types/store';

export const APPAREL_SIZES: ApparelSize[] = ['XS', 'S', 'M', 'L', 'XL', 'XXL'];
export const SHOE_SIZES: ShoeSize[] = [
  'EU 37',
  'EU 38',
  'EU 39',
  'EU 40',
  'EU 41',
  'EU 42',
  'EU 43',
  'EU 44',
  'EU 45',
  'EU 46',
];

export interface ApparelFitInput {
  heightCm: number;
  weightKg: number;
  fitPreference: FitPreference;
}

export interface ApparelFitResult {
  size: ApparelSize;
  chestRangeCm: string;
  advice: string;
}

export function calculateApparelFit(input: ApparelFitInput): ApparelFitResult {
  const height = Math.min(220, Math.max(140, Number(input.heightCm) || 175));
  const weight = Math.min(180, Math.max(40, Number(input.weightKg) || 70));

  // Composite frame score factoring mass and stature
  const frameScore = weight * 0.82 + (height - 150) * 0.48;

  let index = 2; // M default
  if (frameScore < 58) {
    index = 0; // XS
  } else if (frameScore < 68) {
    index = 1; // S
  } else if (frameScore < 79) {
    index = 2; // M
  } else if (frameScore < 91) {
    index = 3; // L
  } else if (frameScore < 104) {
    index = 4; // XL
  } else {
    index = 5; // XXL
  }

  if (input.fitPreference === 'Slim' && index > 0 && frameScore < 100) {
    // Only size down when not near upper boundary of current bracket
    if (frameScore % 11 < 4) {
      index = Math.max(0, index - 1);
    }
  } else if (input.fitPreference === 'Relaxed' && index < APPAREL_SIZES.length - 1) {
    index = Math.min(APPAREL_SIZES.length - 1, index + 1);
  }

  const size = APPAREL_SIZES[index];
  const chestMap: Record<ApparelSize, string> = {
    XS: '84–89 cm',
    S: '90–95 cm',
    M: '96–101 cm',
    L: '102–107 cm',
    XL: '108–115 cm',
    XXL: '116–124 cm',
  };

  const adviceMap: Record<FitPreference, string> = {
    Slim: `Tailored close-to-body silhouette in ${size} based on ${height} cm / ${weight} kg.`,
    Regular: `Balanced everyday drape in ${size} with room across shoulders.`,
    Relaxed: `Architectural oversized drape in ${size} for effortless layering.`,
  };

  return {
    size,
    chestRangeCm: chestMap[size],
    advice: adviceMap[input.fitPreference],
  };
}

export interface ShoeFitInput {
  footLengthCm: number;
  fitPreference: FitPreference;
}

export interface ShoeFitResult {
  size: ShoeSize;
  ukEquivalent: string;
  advice: string;
}

export function calculateShoeFit(input: ShoeFitInput): ShoeFitResult {
  const length = Math.min(31.5, Math.max(22.5, Number(input.footLengthCm) || 26.5));

  const thresholds: { maxCm: number; eu: ShoeSize; uk: string }[] = [
    { maxCm: 23.6, eu: 'EU 37', uk: 'UK 4' },
    { maxCm: 24.3, eu: 'EU 38', uk: 'UK 5' },
    { maxCm: 25.0, eu: 'EU 39', uk: 'UK 6' },
    { maxCm: 25.7, eu: 'EU 40', uk: 'UK 6.5' },
    { maxCm: 26.4, eu: 'EU 41', uk: 'UK 7.5' },
    { maxCm: 27.1, eu: 'EU 42', uk: 'UK 8' },
    { maxCm: 27.8, eu: 'EU 43', uk: 'UK 9' },
    { maxCm: 28.5, eu: 'EU 44', uk: 'UK 9.5' },
    { maxCm: 29.3, eu: 'EU 45', uk: 'UK 10.5' },
    { maxCm: 32.0, eu: 'EU 46', uk: 'UK 11.5' },
  ];

  let idx = thresholds.findIndex((t) => length <= t.maxCm);
  if (idx === -1) idx = thresholds.length - 1;

  if (input.fitPreference === 'Relaxed' && idx < thresholds.length - 1) {
    idx += 1;
  }

  const chosen = thresholds[idx];
  const advice =
    input.fitPreference === 'Relaxed'
      ? `Sized up to ${chosen.eu} (${chosen.uk}) for extra toe-box room with athletic socks.`
      : `True-to-last match in ${chosen.eu} (${chosen.uk}) for a ${length.toFixed(1)} cm foot length.`;

  return {
    size: chosen.eu,
    ukEquivalent: chosen.uk,
    advice,
  };
}
