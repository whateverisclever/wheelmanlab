import {
  BridgeSettings,
  CarProfile,
  CatalogCarEntry,
  DynoPoint,
  GarageCarEntry,
  InputDevice,
  LanguageCode,
  SavedDrivingSession,
  SavedDynoRun,
  SessionSummaryPoint,
  TelemetryCalibrationMap,
  TuneChangeRecord,
  TuneSettings,
  UnitSystem,
  ViewMode,
} from '../types/tuning';
import { createStarterGarage } from '../data/presets';
import { normalizeTuneForProfile } from '../engine/bounds';
import { safeJsonParse, sanitizeCarProfile, sanitizeIdentifier } from '../engine/tuneShareCode';
import {
  MAX_IMPORTED_CATALOG_CARS,
  MAX_PERSONAL_TEMPLATES,
  sanitizeCatalogList,
  sanitizeTelemetryCalibrationMap,
} from '../engine/catalogEngine';
import {
  DEFAULT_BRIDGE_WS_PORT,
  DEFAULT_FH6_UDP_PORT,
  validateLoopbackPort,
} from '../engine/telemetryBridge';
import { MAX_SAVED_SESSION_POINTS } from '../engine/telemetryAnalyzer';

const STORAGE_KEY = 'wheelman_lab_v1_state';
export const MAX_IMPORT_JSON_BYTES = 2 * 1024 * 1024; // 2 MB cap
export const MAX_IMPORT_CARS = 200;
export const MAX_SAVED_DYNO_RUNS = 5;
export const MAX_SAVED_SESSIONS = 5;
export const MAX_CHANGE_LOG = 10;
const MAX_SAVED_DYNO_CURVE_POINTS = 80;

const VALID_LANGUAGES: readonly LanguageCode[] = ['en', 'zh-CN', 'ja', 'es', 'de', 'fr'];

export interface PersistedAppState {
  version: 1;
  cars: GarageCarEntry[];
  activeCarId: string;
  units: UnitSystem;
  viewMode: ViewMode;
  language: LanguageCode;
  inputDevice: InputDevice;
  bridgeSettings: BridgeSettings;
  personalTemplates: CatalogCarEntry[];
  importedCatalogCars: CatalogCarEntry[];
  telemetryCalibrations: TelemetryCalibrationMap;
  showBlueprintCallouts: boolean;
}

function clampNum(val: unknown, min: number, max: number, fallback: number): number {
  const n = typeof val === 'number' ? val : Number(val);
  if (!Number.isFinite(n)) return fallback;
  return Math.max(min, Math.min(max, n));
}

function sanitizeStorageText(raw: unknown, fallback: string, maxLen: number): string {
  if (typeof raw !== 'string') return fallback;
  const cleaned = raw.replace(/[\u0000-\u001F\u007F]/g, '').trim().slice(0, maxLen);
  return cleaned.length > 0 ? cleaned : fallback;
}

export function sanitizeDynoHistory(raw: unknown): SavedDynoRun[] {
  if (!Array.isArray(raw)) return [];
  const cleaned: SavedDynoRun[] = [];
  for (let i = 0; i < raw.length && cleaned.length < MAX_SAVED_DYNO_RUNS; i++) {
    const item = raw[i] as Record<string, unknown> | null;
    if (!item || typeof item !== 'object') continue;
    const rawCurve = Array.isArray(item.curve) ? item.curve : [];
    const curve: DynoPoint[] = [];
    for (let j = 0; j < rawCurve.length && curve.length < MAX_SAVED_DYNO_CURVE_POINTS; j++) {
      const pt = rawCurve[j] as Record<string, unknown> | null;
      if (!pt || typeof pt !== 'object') continue;
      curve.push({
        rpm: Math.round(clampNum(pt.rpm, 0, 25000, 0)),
        hp: Math.round(clampNum(pt.hp, 0, 5000, 0)),
        torqueLbFt: Math.round(clampNum(pt.torqueLbFt, 0, 5000, 0)),
      });
    }
    const id = sanitizeIdentifier(item.id, `dyno-${Date.now()}-${i}`, 64);
    const label = sanitizeStorageText(item.label, `Dyno Run ${i + 1}`, 60);
    cleaned.push({
      id,
      label,
      savedAt: clampNum(item.savedAt, 0, 9e15, Date.now()),
      peakHp: Math.round(clampNum(item.peakHp, 0, 5000, 0)),
      peakTorqueLbFt: Math.round(clampNum(item.peakTorqueLbFt, 0, 5000, 0)),
      peakPowerRpm: Math.round(clampNum(item.peakPowerRpm, 0, 25000, 0)),
      redlineRpm: Math.round(clampNum(item.redlineRpm, 0, 25000, 0)),
      gearCount: Math.round(clampNum(item.gearCount, 1, 10, 6)),
      inefficiencyCount: Math.round(clampNum(item.inefficiencyCount, 0, 500, 0)),
      curve,
    });
  }
  return cleaned;
}

export function sanitizeSavedSessions(
  raw: unknown,
  profile: CarProfile,
  fallbackTune: TuneSettings
): SavedDrivingSession[] {
  if (!Array.isArray(raw)) return [];
  const cleaned: SavedDrivingSession[] = [];
  for (let i = 0; i < raw.length && cleaned.length < MAX_SAVED_SESSIONS; i++) {
    const item = raw[i] as Record<string, unknown> | null;
    if (!item || typeof item !== 'object') continue;
    const rawPts = Array.isArray(item.points) ? item.points : [];
    const points: SessionSummaryPoint[] = [];
    for (let j = 0; j < rawPts.length && points.length < MAX_SAVED_SESSION_POINTS; j++) {
      const pt = rawPts[j] as Record<string, unknown> | null;
      if (!pt || typeof pt !== 'object') continue;
      points.push({
        elapsedSec: Number(clampNum(pt.elapsedSec, 0, 86400, 0).toFixed(1)),
        speedMph: Number(clampNum(pt.speedMph, 0, 400, 0).toFixed(1)),
        frontSlip: Number(clampNum(pt.frontSlip, 0, 10, 0).toFixed(2)),
        rearSlip: Number(clampNum(pt.rearSlip, 0, 10, 0).toFixed(2)),
        maxSuspTravel: Number(clampNum(pt.maxSuspTravel, 0, 1, 0).toFixed(2)),
        avgTireTempF: Math.round(clampNum(pt.avgTireTempF, 0, 600, 0)),
      });
    }

    const rawCounts = (item.inefficiencyCounts && typeof item.inefficiencyCounts === 'object'
      ? item.inefficiencyCounts
      : {}) as Record<string, unknown>;
    const inefficiencyCounts = {
      understeer: Math.round(clampNum(rawCounts.understeer, 0, 500, 0)),
      wheelspin: Math.round(clampNum(rawCounts.wheelspin, 0, 500, 0)),
      brake_lockup: Math.round(clampNum(rawCounts.brake_lockup, 0, 500, 0)),
      bottoming_out: Math.round(clampNum(rawCounts.bottoming_out, 0, 500, 0)),
      shift_timing: Math.round(clampNum(rawCounts.shift_timing, 0, 500, 0)),
    };
    const totalInefficiencies =
      inefficiencyCounts.understeer +
      inefficiencyCounts.wheelspin +
      inefficiencyCounts.brake_lockup +
      inefficiencyCounts.bottoming_out +
      inefficiencyCounts.shift_timing;

    const rawSnap = item.tuneSnapshot as TuneSettings | undefined;
    const tuneSnapshot =
      rawSnap && typeof rawSnap === 'object' && Array.isArray(rawSnap.gears)
        ? normalizeTuneForProfile(rawSnap, profile)
        : normalizeTuneForProfile(fallbackTune, profile);

    cleaned.push({
      id: sanitizeIdentifier(item.id, `sess-${Date.now()}-${i}`, 64),
      label: sanitizeStorageText(item.label, `Session ${i + 1}`, 64),
      savedAt: clampNum(item.savedAt, 0, 9e15, Date.now()),
      durationSec: Number(clampNum(item.durationSec, 0, 86400, 0).toFixed(1)),
      sampleCount: Math.round(clampNum(item.sampleCount, 0, 100000, points.length)),
      peakSpeedMph: Math.round(clampNum(item.peakSpeedMph, 0, 400, 0)),
      avgTireTempF: Math.round(clampNum(item.avgTireTempF, 0, 600, 0)),
      inefficiencyCounts,
      totalInefficiencies,
      points,
      tuneSnapshot,
    });
  }
  return cleaned;
}

export function sanitizeChangeLog(
  raw: unknown,
  profile: CarProfile
): TuneChangeRecord[] {
  if (!Array.isArray(raw)) return [];
  const cleaned: TuneChangeRecord[] = [];
  for (let i = 0; i < raw.length && cleaned.length < MAX_CHANGE_LOG; i++) {
    const item = raw[i] as Record<string, unknown> | null;
    if (!item || typeof item !== 'object') continue;
    const prev = item.previousTune as TuneSettings | undefined;
    const next = item.appliedTune as TuneSettings | undefined;
    if (!prev || !next || !Array.isArray(prev.gears) || !Array.isArray(next.gears)) continue;
    cleaned.push({
      id: sanitizeIdentifier(item.id, `chg-${Date.now()}-${i}`, 64),
      timestamp: clampNum(item.timestamp, 0, 9e15, Date.now()),
      source: item.source === 'troubleshooter' ? 'troubleshooter' : 'baseline',
      summary: sanitizeStorageText(item.summary, 'Applied tune update', 140),
      previousTune: normalizeTuneForProfile(prev, profile),
      appliedTune: normalizeTuneForProfile(next, profile),
      changedCount: Math.round(clampNum(item.changedCount, 0, 50, 0)),
    });
  }
  return cleaned;
}

export function getDefaultBridgeSettings(): BridgeSettings {
  return { udpPort: DEFAULT_FH6_UDP_PORT, wsPort: DEFAULT_BRIDGE_WS_PORT };
}

/**
 * Migrates the legacy v1.1 default port pair (5300/5301) out of Forza's reserved
 * 5200–5300 range while preserving any custom ports a user intentionally configured.
 */
export function normalizeBridgeSettings(
  rawBridge: Partial<BridgeSettings> | undefined
): BridgeSettings {
  const rawUdp = validateLoopbackPort(Number(rawBridge?.udpPort));
  const rawWs = validateLoopbackPort(Number(rawBridge?.wsPort));
  if (rawUdp === 5300 && (rawWs === 5301 || rawWs === null)) {
    return getDefaultBridgeSettings();
  }
  return {
    udpPort: rawUdp ?? DEFAULT_FH6_UDP_PORT,
    wsPort: rawWs ?? DEFAULT_BRIDGE_WS_PORT,
  };
}

export function createDefaultAppState(): PersistedAppState {
  const starter = createStarterGarage();
  return {
    version: 1,
    cars: starter,
    activeCarId: starter[0].profile.id,
    units: 'imperial',
    viewMode: 'simple',
    language: 'en',
    inputDevice: 'controller',
    bridgeSettings: getDefaultBridgeSettings(),
    personalTemplates: [],
    importedCatalogCars: [],
    telemetryCalibrations: {},
    showBlueprintCallouts: true,
  };
}

export function loadAppState(): PersistedAppState {
  const fallback = createDefaultAppState();

  if (typeof window === 'undefined' || !window.localStorage) {
    return fallback;
  }

  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw || raw.length > MAX_IMPORT_JSON_BYTES) return fallback;
    const parsed = safeJsonParse(raw) as Partial<PersistedAppState>;
    if (!parsed || !Array.isArray(parsed.cars) || parsed.cars.length === 0) {
      return fallback;
    }

    const sanitizedCars: GarageCarEntry[] = [];
    const now = Date.now();
    for (let i = 0; i < parsed.cars.length && sanitizedCars.length < MAX_IMPORT_CARS; i++) {
      const c = parsed.cars[i];
      if (!c || typeof c !== 'object' || !c.profile || !c.currentTune || !c.stockTune) continue;
      const rawId = sanitizeIdentifier(c.profile.id, `saved-${now}-${i}`, 64);
      const cleanProfile = sanitizeCarProfile(c.profile, rawId);
      if (!cleanProfile) continue;
      const normalizedCurrent = normalizeTuneForProfile(c.currentTune, cleanProfile);
      sanitizedCars.push({
        profile: cleanProfile,
        stockTune: normalizeTuneForProfile(c.stockTune, cleanProfile),
        currentTune: normalizedCurrent,
        checkpointTune: normalizeTuneForProfile(
          c.checkpointTune ?? c.stockTune,
          cleanProfile
        ),
        updatedAt:
          typeof c.updatedAt === 'number' && Number.isFinite(c.updatedAt)
            ? c.updatedAt
            : now,
        autofillNeedsReview: c.autofillNeedsReview === true,
        dynoHistory: sanitizeDynoHistory(c.dynoHistory),
        savedSessions: sanitizeSavedSessions(c.savedSessions, cleanProfile, normalizedCurrent),
        changeLog: sanitizeChangeLog(c.changeLog, cleanProfile),
      });
    }

    if (sanitizedCars.length === 0) return fallback;

    const activeExists = sanitizedCars.some(
      (c) => c.profile.id === parsed.activeCarId
    );

    const rawLang = parsed.language as LanguageCode;
    const language: LanguageCode = VALID_LANGUAGES.includes(rawLang) ? rawLang : 'en';
    const inputDevice: InputDevice = parsed.inputDevice === 'wheel' ? 'wheel' : 'controller';

    const bridgeSettings = normalizeBridgeSettings(parsed.bridgeSettings);

    return {
      version: 1,
      cars: sanitizedCars,
      activeCarId: activeExists
        ? (parsed.activeCarId as string)
        : sanitizedCars[0].profile.id,
      units: parsed.units === 'metric' ? 'metric' : 'imperial',
      viewMode:
        parsed.viewMode === 'pro' || parsed.viewMode === 'rating'
          ? parsed.viewMode
          : 'simple',
      language,
      inputDevice,
      bridgeSettings,
      personalTemplates: sanitizeCatalogList(
        parsed.personalTemplates,
        'template',
        MAX_PERSONAL_TEMPLATES
      ),
      importedCatalogCars: sanitizeCatalogList(
        parsed.importedCatalogCars,
        'pack',
        MAX_IMPORTED_CATALOG_CARS
      ),
      telemetryCalibrations: sanitizeTelemetryCalibrationMap(parsed.telemetryCalibrations),
      showBlueprintCallouts: parsed.showBlueprintCallouts !== false,
    };
  } catch {
    return fallback;
  }
}

export function saveAppState(state: PersistedAppState): void {
  if (typeof window === 'undefined' || !window.localStorage) return;
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  } catch {
    // Ignore storage quota errors cleanly
  }
}

export function exportGarageJson(cars: GarageCarEntry[]): string {
  return JSON.stringify(
    {
      app: 'WheelMan Lab',
      schemaVersion: 1,
      exportedAt: new Date().toISOString(),
      cars,
    },
    null,
    2
  );
}

/**
 * Hardened JSON garage parser:
 * - Enforces 2 MB size cap and max 200 vehicles
 * - Strips prototype-pollution keys (__proto__, constructor, prototype)
 * - Strictly sanitizes & clamps every car profile and tune value
 */
export function parseImportedGarageJson(
  rawJson: string
): { ok: true; cars: GarageCarEntry[] } | { ok: false; error: string } {
  if (typeof rawJson !== 'string' || rawJson.length === 0) {
    return { ok: false, error: 'Selected file is empty.' };
  }
  if (rawJson.length > MAX_IMPORT_JSON_BYTES) {
    return { ok: false, error: 'File exceeds the 2 MB maximum safe import size.' };
  }

  try {
    const data = safeJsonParse(rawJson) as Record<string, unknown> | unknown[];
    const list = Array.isArray(data)
      ? data
      : data && typeof data === 'object' && Array.isArray((data as Record<string, unknown>).cars)
      ? ((data as Record<string, unknown>).cars as unknown[])
      : null;

    if (!list || list.length === 0) {
      return {
        ok: false,
        error: 'JSON does not contain any valid WheelMan Lab car entries.',
      };
    }

    if (list.length > MAX_IMPORT_CARS) {
      return {
        ok: false,
        error: `Backup contains more than ${MAX_IMPORT_CARS} vehicles. Split into smaller backups.`,
      };
    }

    const validated: GarageCarEntry[] = [];
    const now = Date.now();

    for (let i = 0; i < list.length; i++) {
      const item = list[i] as Record<string, unknown> | null;
      if (!item || typeof item !== 'object' || !item.profile || !item.currentTune || !item.stockTune) {
        return {
          ok: false,
          error: 'One or more car entries are missing required profile or tune fields.',
        };
      }

      const rawProf = item.profile as Record<string, unknown>;
      const rawId = sanitizeIdentifier(rawProf.id, `imp-${now}-${i}`, 64);

      const cleanProfile = sanitizeCarProfile(rawProf, rawId);
      if (!cleanProfile) {
        return {
          ok: false,
          error: 'One or more car entries contain invalid vehicle specifications.',
        };
      }

      const rawCurrent = item.currentTune as GarageCarEntry['currentTune'];
      const rawStock = item.stockTune as GarageCarEntry['stockTune'];
      const rawCheckpoint = (item.checkpointTune ?? rawStock) as GarageCarEntry['checkpointTune'];

      if (
        !Array.isArray(rawCurrent?.gears) ||
        !Array.isArray(rawStock?.gears)
      ) {
        return {
          ok: false,
          error: 'One or more car entries are missing valid gearing arrays.',
        };
      }

      const normCurrent = normalizeTuneForProfile(rawCurrent, cleanProfile);
      validated.push({
        profile: cleanProfile,
        stockTune: normalizeTuneForProfile(rawStock, cleanProfile),
        currentTune: normCurrent,
        checkpointTune: normalizeTuneForProfile(rawCheckpoint, cleanProfile),
        updatedAt:
          typeof item.updatedAt === 'number' && Number.isFinite(item.updatedAt)
            ? item.updatedAt
            : now,
        autofillNeedsReview: item.autofillNeedsReview === true,
        dynoHistory: sanitizeDynoHistory(item.dynoHistory),
        savedSessions: sanitizeSavedSessions(item.savedSessions, cleanProfile, normCurrent),
        changeLog: sanitizeChangeLog(item.changeLog, cleanProfile),
      });
    }

    return { ok: true, cars: validated };
  } catch {
    return {
      ok: false,
      error: 'Invalid JSON syntax. Please select a valid WheelMan Lab backup file.',
    };
  }
}

/**
 * Safely merges imported vehicles into an existing garage, guaranteeing fresh unique IDs
 * so existing saved cars are never overwritten.
 */
export function mergeImportedCars(
  existingCars: GarageCarEntry[],
  importedCars: GarageCarEntry[]
): GarageCarEntry[] {
  const usedIds = new Set(existingCars.map((c) => c.profile.id));
  const now = Date.now();

  const deduplicated: GarageCarEntry[] = importedCars.map((entry, idx) => {
    let nextId = entry.profile.id;
    while (usedIds.has(nextId)) {
      nextId = `imp-${now}-${idx}-${Math.random().toString(36).slice(2, 6)}`;
    }
    usedIds.add(nextId);
    return {
      ...entry,
      profile: {
        ...entry.profile,
        id: nextId,
      },
      updatedAt: now,
    };
  });

  return [...deduplicated, ...existingCars].slice(0, MAX_IMPORT_CARS);
}
