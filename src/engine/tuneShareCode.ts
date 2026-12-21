import {
  AdjustableParts,
  BodyStyle,
  CarClass,
  CarProfile,
  Discipline,
  Drivetrain,
  GarageCarEntry,
  Powertrain,
  RangeBound,
  SuspensionType,
  TireCompound,
  TrackLength,
  TuneBounds,
  TuneSettings,
  UpgradeTiers,
} from '../types/tuning';
import { clamp, createStockTune, normalizeTuneForProfile, roundTo } from './bounds';
import { sanitizeBlueprintId } from './blueprintRegistry';
import {
  AERO_TIERS,
  ARB_TIERS,
  BRAKE_TIERS,
  DIFF_TIERS,
  SUSPENSION_TIERS,
  TRANSMISSION_TIERS,
  deriveAdjustablePartsFromTiers,
} from './upgradeTiers';

export const SHARE_CODE_PREFIX = 'WML1-';
const MAX_CODE_LENGTH = 8192;
const BASE64URL_RE = /^[A-Za-z0-9_-]+$/;

// Keep 'X' at index 6 and append 'R' at index 7 so existing v1.0-v1.3 WML1- codes decode identically.
const VALID_CLASSES: readonly CarClass[] = ['D', 'C', 'B', 'A', 'S1', 'S2', 'X', 'R'];
const VALID_BODY_STYLES: readonly BodyStyle[] = ['coupe', 'hatchback', 'supercar', 'truck'];
const VALID_DISCIPLINES: readonly Discipline[] = [
  'road',
  'street_touge',
  'high_speed',
  'dirt_rally',
  'cross_country',
  'drift',
  'drag',
];
const VALID_DRIVETRAINS: readonly Drivetrain[] = ['RWD', 'FWD', 'AWD'];
const VALID_POWERTRAINS: readonly Powertrain[] = ['ICE', 'EV'];
const VALID_TIRES: readonly TireCompound[] = [
  'Stock',
  'Street',
  'Sport',
  'Semi-Slick',
  'Slick',
  'Rally',
  'Offroad',
  'Drift',
  'Drag',
  'Snow',
];
const VALID_SUSPENSIONS: readonly SuspensionType[] = [
  'Stock',
  'Street',
  'Sport',
  'Race',
  'Rally',
  'Drift',
  'Offroad',
];

const DANGEROUS_KEYS = new Set([
  '__proto__',
  'constructor',
  'prototype',
  'toString',
  'valueOf',
  'hasOwnProperty',
  'isPrototypeOf',
  'propertyIsEnumerable',
  'toLocaleString',
]);

export function isDangerousObjectKey(key: string): boolean {
  return DANGEROUS_KEYS.has(key);
}

export function sanitizeIdentifier(raw: unknown, fallback: string, maxLen = 72): string {
  if (typeof raw !== 'string') return fallback;
  const cleaned = raw.replace(/[\u0000-\u001F\u007F]/g, '').trim().slice(0, maxLen);
  if (!cleaned || DANGEROUS_KEYS.has(cleaned)) return fallback;
  return cleaned;
}

export function safeJsonParse(raw: string): unknown {
  return JSON.parse(raw, (key, value) => {
    if (key === '__proto__' || key === 'constructor' || key === 'prototype') return undefined;
    return value;
  });
}

export function sanitizeCarName(raw: unknown, fallback = 'Imported FH6 Build'): string {
  if (typeof raw !== 'string') return fallback;
  // Strip control characters and clamp length
  const cleaned = raw
    .replace(/[\u0000-\u001F\u007F]/g, '')
    .trim()
    .slice(0, 80);
  return cleaned.length > 0 ? cleaned : fallback;
}

export function sanitizeCarProfile(raw: unknown, freshId: string): CarProfile | null {
  if (!raw || typeof raw !== 'object') return null;
  const obj = raw as Record<string, unknown>;

  const carClass = VALID_CLASSES.includes(obj.carClass as CarClass)
    ? (obj.carClass as CarClass)
    : 'A';
  const discipline = VALID_DISCIPLINES.includes(obj.discipline as Discipline)
    ? (obj.discipline as Discipline)
    : 'road';
  const drivetrain = VALID_DRIVETRAINS.includes(obj.drivetrain as Drivetrain)
    ? (obj.drivetrain as Drivetrain)
    : 'RWD';
  const powertrain = VALID_POWERTRAINS.includes(obj.powertrain as Powertrain)
    ? (obj.powertrain as Powertrain)
    : 'ICE';
  const tireCompound = VALID_TIRES.includes(obj.tireCompound as TireCompound)
    ? (obj.tireCompound as TireCompound)
    : 'Sport';
  const suspensionType = VALID_SUSPENSIONS.includes(obj.suspensionType as SuspensionType)
    ? (obj.suspensionType as SuspensionType)
    : 'Race';

  const weightLbs = Number(obj.weightLbs);
  const frontWeightPct = Number(obj.frontWeightPct);
  const horsepower = Number(obj.horsepower);
  const torqueLbFt = Number(obj.torqueLbFt);
  const redlineRpm = Number(obj.redlineRpm);
  const peakPowerRpm = Number(obj.peakPowerRpm);
  const gearCount = Number(obj.gearCount);

  if (!Number.isFinite(weightLbs) || weightLbs < 250 || weightLbs > 18000) {
    return null;
  }

  const rawParts = (obj.adjustableParts && typeof obj.adjustableParts === 'object'
    ? obj.adjustableParts
    : {}) as Record<string, unknown>;

  let adjustableParts: AdjustableParts = {
    suspension: typeof rawParts.suspension === 'boolean' ? rawParts.suspension : true,
    arbs: typeof rawParts.arbs === 'boolean' ? rawParts.arbs : true,
    gearing: typeof rawParts.gearing === 'boolean' ? rawParts.gearing : true,
    aeroFront: typeof rawParts.aeroFront === 'boolean' ? rawParts.aeroFront : true,
    aeroRear: typeof rawParts.aeroRear === 'boolean' ? rawParts.aeroRear : true,
    brakes: typeof rawParts.brakes === 'boolean' ? rawParts.brakes : true,
    diff: typeof rawParts.diff === 'boolean' ? rawParts.diff : true,
  };

  let upgradeTiers: UpgradeTiers | undefined;
  if (obj.upgradeTiers && typeof obj.upgradeTiers === 'object') {
    const rt = obj.upgradeTiers as Record<string, unknown>;
    upgradeTiers = {
      suspension: SUSPENSION_TIERS.includes(rt.suspension as SuspensionType)
        ? (rt.suspension as SuspensionType)
        : suspensionType,
      arbs: ARB_TIERS.includes(rt.arbs as UpgradeTiers['arbs'])
        ? (rt.arbs as UpgradeTiers['arbs'])
        : adjustableParts.arbs
        ? 'Race'
        : 'Stock',
      transmission: TRANSMISSION_TIERS.includes(rt.transmission as UpgradeTiers['transmission'])
        ? (rt.transmission as UpgradeTiers['transmission'])
        : adjustableParts.gearing
        ? 'Race'
        : 'Stock',
      brakes: BRAKE_TIERS.includes(rt.brakes as UpgradeTiers['brakes'])
        ? (rt.brakes as UpgradeTiers['brakes'])
        : adjustableParts.brakes
        ? 'Race'
        : 'Stock',
      diff: DIFF_TIERS.includes(rt.diff as UpgradeTiers['diff'])
        ? (rt.diff as UpgradeTiers['diff'])
        : adjustableParts.diff
        ? 'Race'
        : 'Stock',
      aeroFront: AERO_TIERS.includes(rt.aeroFront as UpgradeTiers['aeroFront'])
        ? (rt.aeroFront as UpgradeTiers['aeroFront'])
        : adjustableParts.aeroFront
        ? 'Forza'
        : 'Stock',
      aeroRear: AERO_TIERS.includes(rt.aeroRear as UpgradeTiers['aeroRear'])
        ? (rt.aeroRear as UpgradeTiers['aeroRear'])
        : adjustableParts.aeroRear
        ? 'Forza'
        : 'Stock',
    };
    adjustableParts = deriveAdjustablePartsFromTiers(upgradeTiers);
  }

  const rawTrack = obj.trackLength;
  const trackLength: TrackLength =
    rawTrack === 'short' || rawTrack === 'long' ? rawTrack : 'balanced';

  const safeRedline = Math.round(clamp(Number.isFinite(redlineRpm) ? redlineRpm : 7500, 2000, 25000));
  const safePeak = Math.round(
    clamp(Number.isFinite(peakPowerRpm) ? peakPowerRpm : Math.round(safeRedline * 0.88), 1500, safeRedline)
  );

  const sanitizePair = (
    rawPair: unknown,
    absMin: number,
    absMax: number,
    minSpan: number,
    decimals: number
  ): RangeBound | undefined => {
    if (!rawPair || typeof rawPair !== 'object') return undefined;
    const rec = rawPair as Record<string, unknown>;
    const rawMin = Number(rec.min);
    const rawMax = Number(rec.max);
    if (!Number.isFinite(rawMin) || !Number.isFinite(rawMax)) return undefined;
    const minVal = roundTo(clamp(rawMin, absMin, absMax - minSpan), decimals);
    const maxVal = roundTo(clamp(rawMax, minVal + minSpan, absMax), decimals);
    return { min: minVal, max: maxVal };
  };

  let customBounds: Partial<TuneBounds> | undefined;
  if (obj.customBounds && typeof obj.customBounds === 'object') {
    const rb = obj.customBounds as Record<string, unknown>;
    const nextBounds: Partial<TuneBounds> = {};
    const sf = sanitizePair(rb.springFront, 30, 4000, 10, 0);
    const sr = sanitizePair(rb.springRear, 30, 4000, 10, 0);
    const rhf = sanitizePair(rb.rideHeightFront, 1, 25, 0.2, 1);
    const rhr = sanitizePair(rb.rideHeightRear, 1, 25, 0.2, 1);
    const af = sanitizePair(rb.aeroFront, 0, 2500, 5, 0);
    const ar = sanitizePair(rb.aeroRear, 0, 2500, 5, 0);
    if (sf) nextBounds.springFront = sf;
    if (sr) nextBounds.springRear = sr;
    if (rhf) nextBounds.rideHeightFront = rhf;
    if (rhr) nextBounds.rideHeightRear = rhr;
    if (af) nextBounds.aeroFront = af;
    if (ar) nextBounds.aeroRear = ar;
    if (Object.keys(nextBounds).length > 0) {
      customBounds = nextBounds;
    }
  }

  const bodyStyle = VALID_BODY_STYLES.includes(obj.bodyStyle as BodyStyle)
    ? (obj.bodyStyle as BodyStyle)
    : undefined;
  const blueprintId = sanitizeBlueprintId(obj.blueprintId);

  const rawCatalogId =
    typeof obj.catalogId === 'string' && obj.catalogId.trim().length > 0
      ? obj.catalogId.replace(/[\u0000-\u001F\u007F]/g, '').trim().slice(0, 80)
      : undefined;
  const catalogId =
    rawCatalogId && !isDangerousObjectKey(rawCatalogId) ? rawCatalogId : undefined;
  const rawStockPi = Number(obj.stockPi);
  const stockPi =
    Number.isFinite(rawStockPi) && rawStockPi >= 100 && rawStockPi <= 999
      ? Math.round(rawStockPi)
      : undefined;
  const carType =
    typeof obj.carType === 'string' && obj.carType.trim().length > 0
      ? obj.carType.replace(/[\u0000-\u001F\u007F]/g, '').trim().slice(0, 60)
      : undefined;
  const stockTireLabel =
    typeof obj.stockTireLabel === 'string' && obj.stockTireLabel.trim().length > 0
      ? obj.stockTireLabel.replace(/[\u0000-\u001F\u007F]/g, '').trim().slice(0, 48)
      : undefined;
  const frontTireSize =
    typeof obj.frontTireSize === 'string' && obj.frontTireSize.trim().length > 0
      ? obj.frontTireSize.replace(/[\u0000-\u001F\u007F]/g, '').trim().slice(0, 24)
      : undefined;
  const rearTireSize =
    typeof obj.rearTireSize === 'string' && obj.rearTireSize.trim().length > 0
      ? obj.rearTireSize.replace(/[\u0000-\u001F\u007F]/g, '').trim().slice(0, 24)
      : undefined;
  const stockSuspensionLabel =
    typeof obj.stockSuspensionLabel === 'string' && obj.stockSuspensionLabel.trim().length > 0
      ? obj.stockSuspensionLabel.replace(/[\u0000-\u001F\u007F]/g, '').trim().slice(0, 48)
      : undefined;

  return {
    id: sanitizeIdentifier(freshId, `car-${Date.now()}`, 72),
    catalogId,
    name: sanitizeCarName(obj.name),
    carClass,
    stockPi,
    carType,
    discipline,
    trackLength,
    bodyStyle,
    blueprintId,
    weightLbs: Math.round(clamp(weightLbs, 250, 18000)),
    frontWeightPct: Math.round(clamp(Number.isFinite(frontWeightPct) ? frontWeightPct : 52, 30, 70)),
    drivetrain,
    powertrain,
    horsepower: Math.round(clamp(Number.isFinite(horsepower) ? horsepower : 400, 3, 3500)),
    torqueLbFt: Math.round(clamp(Number.isFinite(torqueLbFt) ? torqueLbFt : 350, 4, 3500)),
    redlineRpm: safeRedline,
    peakPowerRpm: safePeak,
    gearCount: Math.round(clamp(Number.isFinite(gearCount) ? gearCount : 6, 1, 10)),
    tireCompound,
    stockTireLabel,
    frontTireSize,
    rearTireSize,
    suspensionType: upgradeTiers ? upgradeTiers.suspension : suspensionType,
    stockSuspensionLabel,
    adjustableParts,
    upgradeTiers,
    customBoundsEnabled: obj.customBoundsEnabled === true && Boolean(customBounds),
    customBounds,
  };
}

function encodeUtf8ToBase64Url(str: string): string {
  const bytes = new TextEncoder().encode(str);
  let binary = '';
  for (let i = 0; i < bytes.length; i++) {
    binary += String.fromCharCode(bytes[i]);
  }
  const b64 =
    typeof btoa === 'function'
      ? btoa(binary)
      : Buffer.from(bytes).toString('base64');
  return b64.replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}

function decodeBase64UrlToUtf8(b64url: string): string {
  const padded = b64url.replace(/-/g, '+').replace(/_/g, '/') + '='.repeat((4 - (b64url.length % 4)) % 4);
  if (typeof atob === 'function') {
    const binary = atob(padded);
    const bytes = new Uint8Array(binary.length);
    for (let i = 0; i < binary.length; i++) {
      bytes[i] = binary.charCodeAt(i);
    }
    return new TextDecoder().decode(bytes);
  }
  return Buffer.from(padded, 'base64').toString('utf8');
}

/**
 * Compact bitmask for adjustableParts (7 bits) to keep WML1 codes super short.
 */
function packPartsMask(p: AdjustableParts): number {
  return (
    (p.suspension ? 1 : 0) |
    (p.arbs ? 2 : 0) |
    (p.gearing ? 4 : 0) |
    (p.aeroFront ? 8 : 0) |
    (p.aeroRear ? 16 : 0) |
    (p.brakes ? 32 : 0) |
    (p.diff ? 64 : 0)
  );
}

function unpackPartsMask(mask: number): AdjustableParts {
  const m = Number.isInteger(mask) ? mask : 127;
  return {
    suspension: (m & 1) !== 0,
    arbs: (m & 2) !== 0,
    gearing: (m & 4) !== 0,
    aeroFront: (m & 8) !== 0,
    aeroRear: (m & 16) !== 0,
    brakes: (m & 32) !== 0,
    diff: (m & 64) !== 0,
  };
}

/**
 * Encodes an active car profile + current tune into a self-contained WML1- share code.
 * Zero server, zero database, completely offline & URL-safe.
 */
export function encodeTuneShareCode(profile: CarProfile, tune: TuneSettings): string {
  const compactPayload = {
    v: 1,
    n: sanitizeCarName(profile.name),
    p: [
      VALID_CLASSES.indexOf(profile.carClass),
      VALID_DISCIPLINES.indexOf(profile.discipline),
      Math.round(profile.weightLbs),
      Math.round(profile.frontWeightPct),
      VALID_DRIVETRAINS.indexOf(profile.drivetrain),
      VALID_POWERTRAINS.indexOf(profile.powertrain),
      Math.round(profile.horsepower),
      Math.round(profile.torqueLbFt),
      Math.round(profile.redlineRpm),
      Math.round(profile.peakPowerRpm),
      Math.round(profile.gearCount),
      VALID_TIRES.indexOf(profile.tireCompound),
      VALID_SUSPENSIONS.indexOf(profile.suspensionType),
      packPartsMask(profile.adjustableParts),
    ],
    t: [
      roundTo(tune.tirePressureFront, 1),
      roundTo(tune.tirePressureRear, 1),
      roundTo(tune.finalDrive, 2),
      roundTo(tune.camberFront, 1),
      roundTo(tune.camberRear, 1),
      roundTo(tune.toeFront, 1),
      roundTo(tune.toeRear, 1),
      roundTo(tune.casterFront, 1),
      roundTo(tune.arbFront, 1),
      roundTo(tune.arbRear, 1),
      Math.round(tune.springFront),
      Math.round(tune.springRear),
      roundTo(tune.rideHeightFront, 1),
      roundTo(tune.rideHeightRear, 1),
      roundTo(tune.reboundFront, 1),
      roundTo(tune.reboundRear, 1),
      roundTo(tune.bumpFront, 1),
      roundTo(tune.bumpRear, 1),
      Math.round(tune.aeroFront),
      Math.round(tune.aeroRear),
      Math.round(tune.brakeBalance),
      Math.round(tune.brakePressure),
      Math.round(tune.diffFrontAccel),
      Math.round(tune.diffFrontDecel),
      Math.round(tune.diffRearAccel),
      Math.round(tune.diffRearDecel),
      Math.round(tune.diffCenterBalance),
    ],
    g: tune.gears.slice(0, profile.gearCount).map((g) => roundTo(g, 2)),
  };

  return SHARE_CODE_PREFIX + encodeUtf8ToBase64Url(JSON.stringify(compactPayload));
}

/**
 * Extracts a WML1- code from either a raw pasted code or a full share URL (?tune=WML1-...).
 */
export function extractShareCodeFromInput(input: string): string | null {
  const trimmed = input.trim();
  if (!trimmed || trimmed.length > MAX_CODE_LENGTH) return null;

  if (trimmed.startsWith(SHARE_CODE_PREFIX)) {
    return trimmed;
  }

  try {
    const url = new URL(trimmed);
    const param = url.searchParams.get('tune');
    if (param && param.startsWith(SHARE_CODE_PREFIX)) {
      return param.trim();
    }
  } catch {
    // Not a full URL; check inline match
    const match = trimmed.match(/WML1-[A-Za-z0-9_-]+/);
    if (match) return match[0];
  }

  return null;
}

export function decodeTuneShareCode(
  rawInput: string
): { ok: true; entry: GarageCarEntry } | { ok: false; error: string } {
  const code = extractShareCodeFromInput(rawInput);
  if (!code) {
    return {
      ok: false,
      error: 'Invalid tune code format. Expected a code starting with WML1-.',
    };
  }
  if (code.length > MAX_CODE_LENGTH) {
    return { ok: false, error: 'Tune code exceeds maximum safe length.' };
  }

  const encodedBody = code.slice(SHARE_CODE_PREFIX.length);
  if (!encodedBody || !BASE64URL_RE.test(encodedBody)) {
    return { ok: false, error: 'Tune code contains invalid characters.' };
  }

  try {
    const jsonText = decodeBase64UrlToUtf8(encodedBody);
    const parsed = safeJsonParse(jsonText) as Record<string, unknown>;
    if (!parsed || typeof parsed !== 'object' || parsed.v !== 1) {
      return { ok: false, error: 'Unsupported or malformed WheelMan Lab tune code.' };
    }

    const p = parsed.p;
    const t = parsed.t;
    const g = parsed.g;

    if (
      !Array.isArray(p) ||
      p.length < 14 ||
      p.length > 20 ||
      !Array.isArray(t) ||
      t.length < 27 ||
      t.length > 40 ||
      !Array.isArray(g) ||
      g.length > 12
    ) {
      return { ok: false, error: 'Tune code is missing required vehicle or slider fields.' };
    }

    if (!t.every((v) => typeof v === 'number' && Number.isFinite(v))) {
      return { ok: false, error: 'Tune code contains invalid numeric values.' };
    }
    if (!g.every((v) => typeof v === 'number' && Number.isFinite(v))) {
      return { ok: false, error: 'Tune code contains invalid gear ratios.' };
    }

    const freshId = `shared-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
    const profile = sanitizeCarProfile(
      {
        name: parsed.n,
        carClass: VALID_CLASSES[Number(p[0])],
        discipline: VALID_DISCIPLINES[Number(p[1])],
        weightLbs: p[2],
        frontWeightPct: p[3],
        drivetrain: VALID_DRIVETRAINS[Number(p[4])],
        powertrain: VALID_POWERTRAINS[Number(p[5])],
        horsepower: p[6],
        torqueLbFt: p[7],
        redlineRpm: p[8],
        peakPowerRpm: p[9],
        gearCount: p[10],
        tireCompound: VALID_TIRES[Number(p[11])],
        suspensionType: VALID_SUSPENSIONS[Number(p[12])],
        adjustableParts: unpackPartsMask(Number(p[13])),
      },
      freshId
    );

    if (!profile) {
      return { ok: false, error: 'Vehicle specifications inside the tune code are out of bounds.' };
    }

    const rawTune: TuneSettings = {
      tirePressureFront: t[0],
      tirePressureRear: t[1],
      finalDrive: t[2],
      gears: g.slice(0, 10),
      camberFront: t[3],
      camberRear: t[4],
      toeFront: t[5],
      toeRear: t[6],
      casterFront: t[7],
      arbFront: t[8],
      arbRear: t[9],
      springFront: t[10],
      springRear: t[11],
      rideHeightFront: t[12],
      rideHeightRear: t[13],
      reboundFront: t[14],
      reboundRear: t[15],
      bumpFront: t[16],
      bumpRear: t[17],
      aeroFront: t[18],
      aeroRear: t[19],
      brakeBalance: t[20],
      brakePressure: t[21],
      diffFrontAccel: t[22],
      diffFrontDecel: t[23],
      diffRearAccel: t[24],
      diffRearDecel: t[25],
      diffCenterBalance: t[26],
    };

    const stockTune = createStockTune(profile);
    const currentTune = normalizeTuneForProfile(rawTune, profile);

    return {
      ok: true,
      entry: {
        profile,
        stockTune,
        currentTune,
        checkpointTune: { ...currentTune, gears: [...currentTune.gears] },
        updatedAt: Date.now(),
      },
    };
  } catch {
    return { ok: false, error: 'Could not decode tune code. Make sure the entire code was copied.' };
  }
}

export function buildTuneShareUrl(origin: string, code: string): string {
  const fallback = 'https://wheelmanlab.com';
  let safeOrigin = fallback;
  try {
    const parsed = new URL(origin);
    if (
      (parsed.protocol === 'https:' || parsed.protocol === 'http:') &&
      parsed.origin !== 'null'
    ) {
      safeOrigin = parsed.origin;
    }
  } catch {
    safeOrigin = fallback;
  }
  return `${safeOrigin}/?tune=${encodeURIComponent(code)}`;
}
