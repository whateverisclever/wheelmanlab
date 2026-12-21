import {
  BodyStyle,
  CarClass,
  CarProfile,
  CatalogCarEntry,
  CatalogSource,
  Discipline,
  Drivetrain,
  FactorySpecTier,
  GarageCarEntry,
  Powertrain,
  RangeBound,
  SuspensionType,
  TelemetryCalibrationMap,
  TelemetryCalibrationRecord,
  TireCompound,
  TuneBounds,
  UpgradeTiers,
} from '../types/tuning';
import { clamp, createStockTune, inferBodyStyle, roundTo } from './bounds';
import { sanitizeBlueprintId } from './blueprintRegistry';
import {
  isDangerousObjectKey,
  safeJsonParse,
  sanitizeCarName,
  sanitizeIdentifier,
} from './tuneShareCode';
import {
  AERO_TIERS,
  ARB_TIERS,
  BRAKE_TIERS,
  DIFF_TIERS,
  SUSPENSION_TIERS,
  TRANSMISSION_TIERS,
  deriveAdjustablePartsFromTiers,
  inferUpgradeTiers,
} from './upgradeTiers';

export const MAX_CATALOG_PACK_BYTES = 2 * 1024 * 1024; // 2 MB cap
export const MAX_IMPORTED_CATALOG_CARS = 1000;
export const MAX_PERSONAL_TEMPLATES = 50;
export const MAX_TELEMETRY_CALIBRATIONS = 1000;

const VALID_CLASSES: readonly CarClass[] = ['D', 'C', 'B', 'A', 'S1', 'S2', 'R', 'X'];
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
const VALID_FACTORY_SPECS: readonly FactorySpecTier[] = [
  'stock',
  'forza_edition',
  'drift',
  'rally',
  'offroad',
  'track_race',
];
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

function sanitizeShortText(raw: unknown, fallback: string, maxLen: number): string {
  if (typeof raw !== 'string') return fallback;
  const cleaned = raw.replace(/[\u0000-\u001F\u007F]/g, '').trim().slice(0, maxLen);
  return cleaned.length > 0 ? cleaned : fallback;
}

function sanitizePair(
  rawPair: unknown,
  absMin: number,
  absMax: number,
  minSpan: number,
  decimals: number
): RangeBound | undefined {
  if (!rawPair || typeof rawPair !== 'object') return undefined;
  const rec = rawPair as Record<string, unknown>;
  const rawMin = Number(rec.min);
  const rawMax = Number(rec.max);
  if (!Number.isFinite(rawMin) || !Number.isFinite(rawMax)) return undefined;
  const minVal = roundTo(clamp(rawMin, absMin, absMax - minSpan), decimals);
  const maxVal = roundTo(clamp(rawMax, minVal + minSpan, absMax), decimals);
  return { min: minVal, max: maxVal };
}

function sanitizeOptionalBounds(raw: unknown): Partial<TuneBounds> | undefined {
  if (!raw || typeof raw !== 'object') return undefined;
  const rb = raw as Record<string, unknown>;
  const next: Partial<TuneBounds> = {};
  const sf = sanitizePair(rb.springFront, 30, 4000, 10, 0);
  const sr = sanitizePair(rb.springRear, 30, 4000, 10, 0);
  const rhf = sanitizePair(rb.rideHeightFront, 1, 25, 0.2, 1);
  const rhr = sanitizePair(rb.rideHeightRear, 1, 25, 0.2, 1);
  const af = sanitizePair(rb.aeroFront, 0, 2500, 5, 0);
  const ar = sanitizePair(rb.aeroRear, 0, 2500, 5, 0);
  if (sf) next.springFront = sf;
  if (sr) next.springRear = sr;
  if (rhf) next.rideHeightFront = rhf;
  if (rhr) next.rideHeightRear = rhr;
  if (af) next.aeroFront = af;
  if (ar) next.aeroRear = ar;
  return Object.keys(next).length > 0 ? next : undefined;
}

function sanitizeOptionalTiers(raw: unknown, fallbackSusp: SuspensionType): UpgradeTiers | undefined {
  if (!raw || typeof raw !== 'object') return undefined;
  const rt = raw as Record<string, unknown>;
  return {
    suspension: SUSPENSION_TIERS.includes(rt.suspension as SuspensionType)
      ? (rt.suspension as SuspensionType)
      : fallbackSusp,
    arbs: ARB_TIERS.includes(rt.arbs as UpgradeTiers['arbs'])
      ? (rt.arbs as UpgradeTiers['arbs'])
      : 'Stock',
    transmission: TRANSMISSION_TIERS.includes(rt.transmission as UpgradeTiers['transmission'])
      ? (rt.transmission as UpgradeTiers['transmission'])
      : 'Stock',
    brakes: BRAKE_TIERS.includes(rt.brakes as UpgradeTiers['brakes'])
      ? (rt.brakes as UpgradeTiers['brakes'])
      : 'Stock',
    diff: DIFF_TIERS.includes(rt.diff as UpgradeTiers['diff'])
      ? (rt.diff as UpgradeTiers['diff'])
      : 'Stock',
    aeroFront: AERO_TIERS.includes(rt.aeroFront as UpgradeTiers['aeroFront'])
      ? (rt.aeroFront as UpgradeTiers['aeroFront'])
      : 'Stock',
    aeroRear: AERO_TIERS.includes(rt.aeroRear as UpgradeTiers['aeroRear'])
      ? (rt.aeroRear as UpgradeTiers['aeroRear'])
      : 'Stock',
  };
}

/**
 * Strictly validates and clamps a raw catalog entry from localStorage or an imported JSON pack.
 */
export function sanitizeCatalogEntry(
  raw: unknown,
  forcedSource: CatalogSource,
  fallbackId: string
): CatalogCarEntry | null {
  if (!raw || typeof raw !== 'object') return null;
  const obj = raw as Record<string, unknown>;

  const make = sanitizeShortText(obj.make, '', 48);
  const model = sanitizeShortText(obj.model, '', 80);
  if (!make || !model) return null;

  const weightLbs = Number(obj.weightLbs);
  if (!Number.isFinite(weightLbs) || weightLbs < 250 || weightLbs > 18000) return null;

  const yearRaw = Number(obj.year);
  const year = Number.isFinite(yearRaw) ? Math.round(clamp(yearRaw, 1900, 2600)) : 2024;
  const bodyStyle: BodyStyle = VALID_BODY_STYLES.includes(obj.bodyStyle as BodyStyle)
    ? (obj.bodyStyle as BodyStyle)
    : 'coupe';
  const carClass: CarClass = VALID_CLASSES.includes(obj.carClass as CarClass)
    ? (obj.carClass as CarClass)
    : 'A';
  const rawStockPi = Number(obj.stockPi);
  const stockPi =
    Number.isFinite(rawStockPi) && rawStockPi >= 100 && rawStockPi <= 999
      ? Math.round(rawStockPi)
      : undefined;
  const carType =
    typeof obj.carType === 'string' && obj.carType.trim().length > 0
      ? sanitizeShortText(obj.carType, '', 60)
      : undefined;
  const factorySpec: FactorySpecTier = VALID_FACTORY_SPECS.includes(
    obj.factorySpec as FactorySpecTier
  )
    ? (obj.factorySpec as FactorySpecTier)
    : 'stock';
  const defaultDiscipline: Discipline = VALID_DISCIPLINES.includes(
    obj.defaultDiscipline as Discipline
  )
    ? (obj.defaultDiscipline as Discipline)
    : 'road';
  const drivetrain: Drivetrain = VALID_DRIVETRAINS.includes(obj.drivetrain as Drivetrain)
    ? (obj.drivetrain as Drivetrain)
    : 'RWD';
  const powertrain: Powertrain = VALID_POWERTRAINS.includes(obj.powertrain as Powertrain)
    ? (obj.powertrain as Powertrain)
    : 'ICE';
  const tireCompound: TireCompound = VALID_TIRES.includes(obj.tireCompound as TireCompound)
    ? (obj.tireCompound as TireCompound)
    : 'Sport';
  const suspensionType: SuspensionType = VALID_SUSPENSIONS.includes(
    obj.suspensionType as SuspensionType
  )
    ? (obj.suspensionType as SuspensionType)
    : 'Stock';

  const redlineRaw = Number(obj.redlineRpm);
  const safeRedline = Math.round(
    clamp(Number.isFinite(redlineRaw) ? redlineRaw : 7500, 2000, 25000)
  );
  const peakRaw = Number(obj.peakPowerRpm);
  const safePeak = Math.round(
    clamp(
      Number.isFinite(peakRaw) ? peakRaw : Math.round(safeRedline * 0.88),
      1500,
      safeRedline
    )
  );
  const frontWtRaw = Number(obj.frontWeightPct);
  const hpRaw = Number(obj.horsepower);
  const tqRaw = Number(obj.torqueLbFt);
  const gearsRaw = Number(obj.gearCount);

  const customBounds = sanitizeOptionalBounds(obj.customBounds);
  const upgradeTiers = sanitizeOptionalTiers(obj.upgradeTiers, suspensionType);
  const notes =
    typeof obj.notes === 'string' && obj.notes.trim().length > 0
      ? sanitizeShortText(obj.notes, '', 140)
      : undefined;
  const stockTireLabel =
    typeof obj.stockTireLabel === 'string' && obj.stockTireLabel.trim().length > 0
      ? sanitizeShortText(obj.stockTireLabel, '', 48)
      : undefined;
  const frontTireSize =
    typeof obj.frontTireSize === 'string' && obj.frontTireSize.trim().length > 0
      ? sanitizeShortText(obj.frontTireSize, '', 24)
      : undefined;
  const rearTireSize =
    typeof obj.rearTireSize === 'string' && obj.rearTireSize.trim().length > 0
      ? sanitizeShortText(obj.rearTireSize, '', 24)
      : undefined;
  const stockSuspensionLabel =
    typeof obj.stockSuspensionLabel === 'string' && obj.stockSuspensionLabel.trim().length > 0
      ? sanitizeShortText(obj.stockSuspensionLabel, '', 48)
      : undefined;

  const blueprintId = sanitizeBlueprintId(obj.blueprintId);

  return {
    id: sanitizeIdentifier(obj.id, fallbackId, 72),
    year,
    make,
    model,
    bodyStyle,
    blueprintId,
    carClass,
    stockPi,
    carType,
    factorySpec,
    hasFactoryAero: obj.hasFactoryAero === true,
    rpmGearsDerived: obj.rpmGearsDerived === true,
    defaultDiscipline,
    weightLbs: Math.round(clamp(weightLbs, 250, 18000)),
    frontWeightPct: Math.round(clamp(Number.isFinite(frontWtRaw) ? frontWtRaw : 52, 30, 70)),
    drivetrain,
    powertrain,
    horsepower: Math.round(clamp(Number.isFinite(hpRaw) ? hpRaw : 350, 3, 3500)),
    torqueLbFt: Math.round(clamp(Number.isFinite(tqRaw) ? tqRaw : 300, 4, 3500)),
    redlineRpm: safeRedline,
    peakPowerRpm: safePeak,
    gearCount: Math.round(clamp(Number.isFinite(gearsRaw) ? gearsRaw : 6, 1, 10)),
    tireCompound,
    stockTireLabel,
    frontTireSize,
    rearTireSize,
    suspensionType,
    stockSuspensionLabel,
    source: forcedSource,
    notes,
    upgradeTiers,
    customBoundsEnabled: obj.customBoundsEnabled === true && Boolean(customBounds),
    customBounds,
  };
}

export function sanitizeCatalogList(
  raw: unknown,
  forcedSource: CatalogSource,
  maxItems: number
): CatalogCarEntry[] {
  if (!Array.isArray(raw)) return [];
  const cleaned: CatalogCarEntry[] = [];
  const seen = new Set<string>();
  const now = Date.now();
  for (let i = 0; i < raw.length && cleaned.length < maxItems; i++) {
    const entry = sanitizeCatalogEntry(raw[i], forcedSource, `${forcedSource}-${now}-${i}`);
    if (!entry) continue;
    let id = entry.id;
    while (seen.has(id)) {
      id = `${entry.id.slice(0, 56)}-${i}`;
    }
    seen.add(id);
    cleaned.push({ ...entry, id });
  }
  return cleaned;
}

/**
 * Hardened parser for offline WheelMan Lab Catalog Packs (.json).
 * Enforces 2 MB size cap, 1,000-car limit, prototype-pollution stripping, and strict clamping.
 */
export function parseCatalogPackJson(
  rawJson: string
): { ok: true; cars: CatalogCarEntry[] } | { ok: false; error: string } {
  if (typeof rawJson !== 'string' || rawJson.length === 0) {
    return { ok: false, error: 'Selected catalog file is empty.' };
  }
  if (rawJson.length > MAX_CATALOG_PACK_BYTES) {
    return { ok: false, error: 'Catalog pack exceeds the 2 MB maximum safe size.' };
  }

  try {
    const data = safeJsonParse(rawJson) as Record<string, unknown> | unknown[];
    const list = Array.isArray(data)
      ? data
      : data && typeof data === 'object' && Array.isArray((data as Record<string, unknown>).cars)
      ? ((data as Record<string, unknown>).cars as unknown[])
      : null;

    if (!list || list.length === 0) {
      return { ok: false, error: 'JSON does not contain any valid catalog car entries.' };
    }
    if (list.length > MAX_IMPORTED_CATALOG_CARS) {
      return {
        ok: false,
        error: `Catalog pack exceeds the ${MAX_IMPORTED_CATALOG_CARS}-car safety limit.`,
      };
    }

    const valid = sanitizeCatalogList(list, 'pack', MAX_IMPORTED_CATALOG_CARS);
    if (valid.length === 0) {
      return {
        ok: false,
        error: 'No valid car entries were found. Each car needs year, make, model, and weightLbs.',
      };
    }

    return { ok: true, cars: valid };
  } catch {
    return { ok: false, error: 'Invalid JSON syntax. Select a valid WheelMan Lab catalog pack.' };
  }
}

export function exportCatalogPackJson(
  entries: CatalogCarEntry[],
  packName = 'WheelMan Lab Custom Catalog Pack'
): string {
  return JSON.stringify(
    {
      app: 'WheelMan Lab Catalog Pack',
      schemaVersion: 1,
      packName,
      exportedAt: new Date().toISOString(),
      cars: entries.map(({ source: _omit, ...rest }) => rest),
    },
    null,
    2
  );
}

/**
 * Strictly validates a single telemetry calibration record (Redline RPM, Peak Power RPM, Gear Count).
 */
export function sanitizeTelemetryCalibrationRecord(
  raw: unknown
): TelemetryCalibrationRecord | null {
  if (!raw || typeof raw !== 'object') return null;
  const obj = raw as Record<string, unknown>;
  const rawRedline = Number(obj.redlineRpm);
  const rawGears = Number(obj.gearCount);
  if (!Number.isFinite(rawRedline) || !Number.isFinite(rawGears)) return null;

  const redlineRpm = Math.round(clamp(rawRedline, 2000, 25000));
  const rawPeak = Number(obj.peakPowerRpm);
  const peakPowerRpm = Math.round(
    clamp(Number.isFinite(rawPeak) ? rawPeak : Math.round(redlineRpm * 0.88), 1500, redlineRpm)
  );
  const gearCount = Math.round(clamp(rawGears, 1, 10));
  const rawUpdated = Number(obj.updatedAt);

  return {
    redlineRpm,
    peakPowerRpm,
    gearCount,
    updatedAt: Number.isFinite(rawUpdated) && rawUpdated > 0 ? rawUpdated : Date.now(),
  };
}

/**
 * Validates and caps the persistent localStorage telemetry calibration map.
 */
export function sanitizeTelemetryCalibrationMap(raw: unknown): TelemetryCalibrationMap {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return {};
  const entries = Object.entries(raw as Record<string, unknown>);
  const cleaned: TelemetryCalibrationMap = {};
  let count = 0;
  for (const [key, value] of entries) {
    if (count >= MAX_TELEMETRY_CALIBRATIONS) break;
    const safeKey = sanitizeShortText(key, '', 80);
    if (!safeKey || isDangerousObjectKey(safeKey)) continue;
    const rec = sanitizeTelemetryCalibrationRecord(value);
    if (!rec) continue;
    cleaned[safeKey] = rec;
    count++;
  }
  return cleaned;
}

/**
 * Safely reads a calibration record using an own-property check so prototype
 * keys (like "toString" or "constructor") can never match Object.prototype.
 */
export function getTelemetryCalibration(
  calibrations: TelemetryCalibrationMap | undefined | null,
  key: string | undefined | null
): TelemetryCalibrationRecord | null {
  if (!calibrations || typeof calibrations !== 'object' || !key || isDangerousObjectKey(key)) {
    return null;
  }
  if (!Object.prototype.hasOwnProperty.call(calibrations, key)) {
    return null;
  }
  return calibrations[key] ?? null;
}

/**
 * Returns the stable calibration storage key for a garage car profile.
 */
export function getTelemetryCalibrationKey(profile: Pick<CarProfile, 'id' | 'catalogId'>): string {
  const catKey =
    profile.catalogId && profile.catalogId.trim().length > 0
      ? sanitizeIdentifier(profile.catalogId, '', 80)
      : '';
  if (catKey) return catKey;
  return sanitizeIdentifier(profile.id, 'custom-car', 80);
}

/**
 * Overlays a saved telemetry calibration record onto a catalog entry when available.
 */
export function applyTelemetryCalibrationToEntry(
  entry: CatalogCarEntry,
  calibrations: TelemetryCalibrationMap
): CatalogCarEntry & { isTelemetryCalibrated: boolean } {
  const cal = getTelemetryCalibration(calibrations, entry.id);
  if (!cal) {
    return { ...entry, isTelemetryCalibrated: false };
  }
  return {
    ...entry,
    redlineRpm: cal.redlineRpm,
    peakPowerRpm: cal.peakPowerRpm,
    gearCount: cal.gearCount,
    rpmGearsDerived: false,
    isTelemetryCalibrated: true,
  };
}

/**
 * Derives authentic FH6 default Installed Upgrade Tiers for a catalog vehicle.
 * Standard production cars default to Stock across every slot.
 * Only factory-prepped competition machines (Forza Edition, Formula Drift, Race, Rally Monsters,
 * Unlimited Offroad/Buggies) receive pre-installed adjustable competition tiers.
 */
export function deriveCatalogDefaultUpgradeTiers(entry: CatalogCarEntry): UpgradeTiers {
  if (entry.upgradeTiers) {
    return { ...entry.upgradeTiers };
  }

  const spec: FactorySpecTier = entry.factorySpec ?? 'stock';
  const aeroTier = entry.hasFactoryAero ? 'Forza' : 'Stock';

  switch (spec) {
    case 'drift':
      return {
        suspension: 'Drift',
        arbs: 'Race',
        transmission: 'Race',
        brakes: 'Race',
        diff: 'Drift',
        aeroFront: aeroTier,
        aeroRear: aeroTier,
      };
    case 'rally':
      return {
        suspension: 'Rally',
        arbs: 'Race',
        transmission: 'Race',
        brakes: 'Race',
        diff: 'Rally',
        aeroFront: aeroTier,
        aeroRear: aeroTier,
      };
    case 'offroad':
      return {
        suspension: 'Offroad',
        arbs: 'Race',
        transmission: 'Race',
        brakes: 'Race',
        diff: 'Offroad',
        aeroFront: 'Stock',
        aeroRear: 'Stock',
      };
    case 'track_race':
      return {
        suspension: 'Race',
        arbs: 'Race',
        transmission: 'Race',
        brakes: 'Race',
        diff: 'Race',
        aeroFront: aeroTier,
        aeroRear: aeroTier,
      };
    case 'forza_edition': {
      const susp: SuspensionType =
        entry.defaultDiscipline === 'drift'
          ? 'Drift'
          : entry.defaultDiscipline === 'dirt_rally'
          ? 'Rally'
          : entry.defaultDiscipline === 'cross_country'
          ? 'Offroad'
          : 'Race';
      const diff: UpgradeTiers['diff'] =
        entry.defaultDiscipline === 'drift'
          ? 'Drift'
          : entry.defaultDiscipline === 'dirt_rally'
          ? 'Rally'
          : entry.defaultDiscipline === 'cross_country'
          ? 'Offroad'
          : 'Race';
      return {
        suspension: susp,
        arbs: 'Race',
        transmission: 'Race',
        brakes: 'Race',
        diff,
        aeroFront: aeroTier,
        aeroRear: aeroTier,
      };
    }
    case 'stock':
    default:
      return {
        suspension: 'Stock',
        arbs: 'Stock',
        transmission: 'Stock',
        brakes: 'Stock',
        diff: 'Stock',
        aeroFront: 'Stock',
        aeroRear: 'Stock',
      };
  }
}

/**
 * Converts a verified catalog car or personal template into a ready-to-tune GarageCarEntry.
 */
export function catalogEntryToGarageCar(
  entry: CatalogCarEntry,
  calibrationOverride?: TelemetryCalibrationRecord | null
): GarageCarEntry {
  const upgradeTiers = deriveCatalogDefaultUpgradeTiers(entry);
  const adjustableParts = deriveAdjustablePartsFromTiers(upgradeTiers);
  const fullName =
    entry.source === 'template'
      ? sanitizeCarName(`${entry.make} ${entry.model}`.trim())
      : sanitizeCarName(`${entry.year} ${entry.make} ${entry.model}`);

  const redlineRpm = calibrationOverride?.redlineRpm ?? entry.redlineRpm;
  const peakPowerRpm = Math.min(
    redlineRpm,
    calibrationOverride?.peakPowerRpm ?? entry.peakPowerRpm
  );
  const gearCount = calibrationOverride?.gearCount ?? entry.gearCount;

  const profile: CarProfile = {
    id: `cat-${entry.id.slice(0, 28)}-${Date.now().toString(36)}`,
    catalogId: entry.source === 'verified' ? entry.id : undefined,
    name: fullName,
    carClass: entry.carClass,
    stockPi: entry.stockPi,
    carType: entry.carType,
    discipline: entry.defaultDiscipline,
    trackLength: 'balanced',
    bodyStyle: entry.bodyStyle,
    blueprintId: sanitizeBlueprintId(entry.blueprintId),
    weightLbs: entry.weightLbs,
    frontWeightPct: entry.frontWeightPct,
    drivetrain: entry.drivetrain,
    powertrain: entry.powertrain,
    horsepower: entry.horsepower,
    torqueLbFt: entry.torqueLbFt,
    redlineRpm,
    peakPowerRpm,
    gearCount,
    tireCompound: entry.tireCompound,
    stockTireLabel: entry.stockTireLabel,
    frontTireSize: entry.frontTireSize,
    rearTireSize: entry.rearTireSize,
    suspensionType: upgradeTiers.suspension,
    stockSuspensionLabel: entry.stockSuspensionLabel,
    adjustableParts,
    upgradeTiers,
    customBoundsEnabled: Boolean(entry.customBoundsEnabled && entry.customBounds),
    customBounds: entry.customBounds ? { ...entry.customBounds } : undefined,
  };

  const stockTune = createStockTune(profile);
  return {
    profile,
    stockTune,
    currentTune: { ...stockTune, gears: [...stockTune.gears] },
    checkpointTune: { ...stockTune, gears: [...stockTune.gears] },
    updatedAt: Date.now(),
  };
}

/**
 * Saves an active Garage vehicle (including its upgraded stats, upgrade tiers, and calibrated bounds)
 * as a reusable Personal Template in the Catalog Browser.
 */
export function garageCarToPersonalTemplate(entry: GarageCarEntry): CatalogCarEntry {
  const p = entry.profile;
  const trimmed = p.name.trim();
  const yearMatch = trimmed.match(/^((?:19|20|25)\d{2})\s+(.+)$/);
  const year = yearMatch ? Number.parseInt(yearMatch[1], 10) : 2024;
  const rest = yearMatch ? yearMatch[2].trim() : trimmed;
  const parts = rest.split(/\s+/);
  const make = parts.length > 1 ? parts[0] : 'Custom';
  const model = parts.length > 1 ? parts.slice(1).join(' ') : rest || 'Saved Build';

  return {
    id: `tpl-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`,
    year,
    make: sanitizeShortText(make, 'Custom', 48),
    model: sanitizeShortText(model, 'Saved Build', 80),
    bodyStyle: inferBodyStyle(p),
    blueprintId: sanitizeBlueprintId(p.blueprintId),
    carClass: p.carClass,
    stockPi: p.stockPi,
    carType: p.carType,
    defaultDiscipline: p.discipline,
    weightLbs: p.weightLbs,
    frontWeightPct: p.frontWeightPct,
    drivetrain: p.drivetrain,
    powertrain: p.powertrain,
    horsepower: p.horsepower,
    torqueLbFt: p.torqueLbFt,
    redlineRpm: p.redlineRpm,
    peakPowerRpm: p.peakPowerRpm,
    gearCount: p.gearCount,
    tireCompound: p.tireCompound,
    stockTireLabel: p.stockTireLabel,
    frontTireSize: p.frontTireSize,
    rearTireSize: p.rearTireSize,
    suspensionType: p.suspensionType,
    stockSuspensionLabel: p.stockSuspensionLabel,
    source: 'template',
    notes: p.customBoundsEnabled ? 'Includes calibrated FH6 slider bounds' : 'Saved from Garage',
    upgradeTiers: inferUpgradeTiers(p),
    customBoundsEnabled: p.customBoundsEnabled,
    customBounds: p.customBounds ? { ...p.customBounds } : undefined,
  };
}

export interface CatalogFilterOptions {
  query: string;
  source: 'all' | CatalogSource;
  carClass: 'all' | CarClass;
  drivetrain: 'all' | Drivetrain;
  bodyStyle: 'all' | BodyStyle;
  carType?: 'all' | string;
}

export function filterCatalogEntries(
  entries: readonly CatalogCarEntry[],
  filters: CatalogFilterOptions
): CatalogCarEntry[] {
  const q = filters.query.trim().toLowerCase();
  const typeFilter = filters.carType && filters.carType !== 'all' ? filters.carType : null;
  return entries.filter((c) => {
    if (filters.source !== 'all' && c.source !== filters.source) return false;
    if (filters.carClass !== 'all' && c.carClass !== filters.carClass) return false;
    if (filters.drivetrain !== 'all' && c.drivetrain !== filters.drivetrain) return false;
    if (filters.bodyStyle !== 'all' && c.bodyStyle !== filters.bodyStyle) return false;
    if (typeFilter && c.carType !== typeFilter) return false;
    if (!q) return true;
    const hay = `${c.year} ${c.make} ${c.model} ${c.carClass} ${c.stockPi ?? ''} ${c.carType ?? ''} ${c.drivetrain} ${c.powertrain} ${c.stockTireLabel ?? ''} ${c.stockSuspensionLabel ?? ''} ${c.notes ?? ''}`.toLowerCase();
    return hay.includes(q);
  });
}
