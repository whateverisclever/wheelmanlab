import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  BridgeSettings,
  CarProfile,
  CatalogCarEntry,
  ConflictAlert,
  DISCIPLINE_META,
  Discipline,
  GarageCarEntry,
  ImportMode,
  InputDevice,
  LanguageCode,
  SavedDrivingSession,
  SavedDynoRun,
  TelemetryAutofillPatch,
  TelemetryCalibrationRecord,
  TuneChangeRecord,
  TuneSettings,
  TuningCategory,
  UnitSystem,
  ViewMode,
  WorkspaceTab,
} from './types/tuning';
import {
  MAX_CHANGE_LOG,
  MAX_IMPORT_JSON_BYTES,
  MAX_SAVED_DYNO_RUNS,
  MAX_SAVED_SESSIONS,
  createDefaultAppState,
  loadAppState,
  mergeImportedCars,
  parseImportedGarageJson,
  saveAppState,
} from './storage/garageStorage';
import { useLiveTelemetry } from './hooks/useLiveTelemetry';
import { defaultTelemetryAdapter } from './engine/telemetryAdapter';
import { createStockTune, normalizeTuneForProfile } from './engine/bounds';
import { inferUpgradeTiers } from './engine/upgradeTiers';
import { computeTuneDiffs } from './engine/tuneDiff';
import { decodeTuneShareCode, isDangerousObjectKey } from './engine/tuneShareCode';
import {
  MAX_IMPORTED_CATALOG_CARS,
  MAX_PERSONAL_TEMPLATES,
  catalogEntryToGarageCar,
  garageCarToPersonalTemplate,
  getTelemetryCalibration,
  getTelemetryCalibrationKey,
  sanitizeTelemetryCalibrationRecord,
} from './engine/catalogEngine';
import { VERIFIED_FH6_CAR_CATALOG } from './data/fh6CarCatalog';
import { getDict } from './i18n/translations';
import { Header } from './components/Header';
import { TuningStudio } from './components/TuningStudio';
import { BaselineGeneratorView } from './components/BaselineGeneratorView';
import { TroubleshooterView } from './components/TroubleshooterView';
import { BeforeAfterView } from './components/BeforeAfterView';
import { GarageView } from './components/GarageView';
import { LiveTelemetryView } from './components/LiveTelemetryView';
import { SettingsView } from './components/SettingsView';
import { QuickCopySheetModal } from './components/QuickCopySheetModal';
import { ShareTuneModal } from './components/ShareTuneModal';
import { ImportModeModal } from './components/ImportModeModal';
import { CarCatalogModal } from './components/CarCatalogModal';

const CATEGORY_FIELDS: Record<TuningCategory, (keyof TuneSettings)[]> = {
  tires: ['tirePressureFront', 'tirePressureRear'],
  gearing: ['finalDrive', 'gears'],
  alignment: ['camberFront', 'camberRear', 'toeFront', 'toeRear', 'casterFront'],
  arbs: ['arbFront', 'arbRear'],
  springs: ['springFront', 'springRear', 'rideHeightFront', 'rideHeightRear'],
  damping: ['reboundFront', 'reboundRear', 'bumpFront', 'bumpRear'],
  aero: ['aeroFront', 'aeroRear'],
  brake: ['brakeBalance', 'brakePressure'],
  differential: [
    'diffFrontAccel',
    'diffFrontDecel',
    'diffRearAccel',
    'diffRearDecel',
    'diffCenterBalance',
  ],
};

export default function App() {
  const [persisted, setPersisted] = useState(() => loadAppState());
  const [activeWorkspace, setActiveWorkspace] = useState<WorkspaceTab>('studio');
  const [activeCategory, setActiveCategory] = useState<TuningCategory>('tires');
  const [highlightedFields, setHighlightedFields] = useState<string[]>([]);
  const [checkpointFlash, setCheckpointFlash] = useState(false);

  // V1.1–V1.4 UI Modals & Handoff States
  const [showQuickSheet, setShowQuickSheet] = useState(false);
  const [showCatalogModal, setShowCatalogModal] = useState(false);
  const [shareModalTab, setShareModalTab] = useState<'export' | 'import' | null>(null);
  const [preselectedSymptoms, setPreselectedSymptoms] = useState<string[]>([]);
  const [incomingSharedCar, setIncomingSharedCar] = useState<GarageCarEntry | null>(null);
  const [settingsPendingImport, setSettingsPendingImport] = useState<GarageCarEntry[] | null>(null);
  const settingsImportInputRef = useRef<HTMLInputElement | null>(null);

  const dict = getDict(persisted.language);

  // Persistent Live FH6 Telemetry session (survives switching between Live Dyno, Garage, Studio, etc.)
  const telemetrySession = useLiveTelemetry(persisted.bridgeSettings);

  // Sync <html lang> attribute with selected language
  useEffect(() => {
    document.documentElement.lang = persisted.language;
  }, [persisted.language]);

  // Auto-save to localStorage whenever garage state, active car, units, language, or bridge ports change
  useEffect(() => {
    saveAppState(persisted);
  }, [persisted]);

  // Safely inspect ?tune=WML1-... arrival link (never silently overwrites garage)
  useEffect(() => {
    try {
      const params = new URLSearchParams(window.location.search);
      const rawTuneParam = params.get('tune');
      if (!rawTuneParam) return;
      const decoded = decodeTuneShareCode(rawTuneParam);
      if (decoded.ok) {
        setIncomingSharedCar(decoded.entry);
      }
      // Clean URL query parameter without reloading
      const cleanUrl = window.location.pathname + window.location.hash;
      window.history.replaceState({}, '', cleanUrl);
    } catch {
      // Ignore malformed URLs safely
    }
  }, []);

  const activeCar = useMemo(() => {
    return (
      persisted.cars.find((c) => c.profile.id === persisted.activeCarId) ??
      persisted.cars[0]
    );
  }, [persisted.cars, persisted.activeCarId]);

  // Evaluate physics & telemetry through adapter
  const telemetryFrame = useMemo(() => {
    return defaultTelemetryAdapter.evaluate(
      activeCar.profile,
      activeCar.currentTune,
      activeCar.stockTune
    );
  }, [activeCar.profile, activeCar.currentTune, activeCar.stockTune]);

  const updateActiveCar = (updater: (entry: GarageCarEntry) => GarageCarEntry) => {
    setPersisted((prev) => ({
      ...prev,
      cars: prev.cars.map((car) =>
        car.profile.id === activeCar.profile.id ? updater(car) : car
      ),
    }));
  };

  const handleUpdateTune = (updater: (prevTune: TuneSettings) => TuneSettings) => {
    updateActiveCar((entry) => ({
      ...entry,
      currentTune: normalizeTuneForProfile(
        updater(entry.currentTune),
        entry.profile
      ),
      updatedAt: Date.now(),
    }));
  };

  const handleResetCategory = (category: TuningCategory) => {
    const fields = CATEGORY_FIELDS[category];
    updateActiveCar((entry) => {
      const next: TuneSettings = {
        ...entry.currentTune,
        gears: [...entry.currentTune.gears],
      };
      for (const f of fields) {
        if (f === 'gears') {
          next.gears = [...entry.stockTune.gears];
        } else {
          (next as unknown as Record<string, number>)[f] = entry.stockTune[f];
        }
      }
      return { ...entry, currentTune: next, updatedAt: Date.now() };
    });
  };

  const handleSaveCheckpoint = () => {
    updateActiveCar((entry) => ({
      ...entry,
      checkpointTune: {
        ...entry.currentTune,
        gears: [...entry.currentTune.gears],
      },
      updatedAt: Date.now(),
    }));
    setCheckpointFlash(true);
    setTimeout(() => setCheckpointFlash(false), 1800);
  };

  const handleChangeDiscipline = (discipline: Discipline) => {
    updateActiveCar((entry) => ({
      ...entry,
      profile: { ...entry.profile, discipline },
      updatedAt: Date.now(),
    }));
  };

  const handleUpdateProfile = (nextProfile: CarProfile) => {
    updateActiveCar((entry) => {
      const nextStock = normalizeTuneForProfile(entry.stockTune, nextProfile);
      const nextCurrent = normalizeTuneForProfile(entry.currentTune, nextProfile);
      const nextCheckpoint = normalizeTuneForProfile(entry.checkpointTune, nextProfile);
      return {
        ...entry,
        profile: nextProfile,
        stockTune: nextStock,
        currentTune: nextCurrent,
        checkpointTune: nextCheckpoint,
        updatedAt: Date.now(),
      };
    });
  };

  const handleApplyAutofill = (patch: TelemetryAutofillPatch) => {
    updateActiveCar((entry) => {
      const nextProfile: CarProfile = {
        ...entry.profile,
        ...patch,
      };
      return {
        ...entry,
        profile: nextProfile,
        stockTune: normalizeTuneForProfile(entry.stockTune, nextProfile),
        currentTune: normalizeTuneForProfile(entry.currentTune, nextProfile),
        checkpointTune: normalizeTuneForProfile(entry.checkpointTune, nextProfile),
        autofillNeedsReview: true,
        updatedAt: Date.now(),
      };
    });
  };

  const handleMarkAutofillReviewed = () => {
    updateActiveCar((entry) => ({
      ...entry,
      autofillNeedsReview: false,
      updatedAt: Date.now(),
    }));
  };

  const handleSaveTelemetryCalibration = (rawRecord: TelemetryCalibrationRecord) => {
    const clean = sanitizeTelemetryCalibrationRecord(rawRecord);
    if (!clean) return;
    const calKey = getTelemetryCalibrationKey(activeCar.profile);
    setPersisted((prev) => {
      const nextCalibrations = {
        ...(prev.telemetryCalibrations ?? {}),
        [calKey]: clean,
      };
      const nextCars = prev.cars.map((entry) => {
        if (entry.profile.id !== activeCar.profile.id) return entry;
        const nextProfile: CarProfile = {
          ...entry.profile,
          redlineRpm: clean.redlineRpm,
          peakPowerRpm: clean.peakPowerRpm,
          gearCount: clean.gearCount,
        };
        return {
          ...entry,
          profile: nextProfile,
          stockTune: normalizeTuneForProfile(entry.stockTune, nextProfile),
          currentTune: normalizeTuneForProfile(entry.currentTune, nextProfile),
          checkpointTune: normalizeTuneForProfile(entry.checkpointTune, nextProfile),
          updatedAt: Date.now(),
        };
      });
      return {
        ...prev,
        cars: nextCars,
        telemetryCalibrations: nextCalibrations,
      };
    });
  };

  const handleResetTelemetryCalibration = (calKey: string) => {
    if (!calKey || isDangerousObjectKey(calKey)) return;
    setPersisted((prev) => {
      const nextCalibrations = { ...(prev.telemetryCalibrations ?? {}) };
      delete nextCalibrations[calKey];
      const catalogDefault = VERIFIED_FH6_CAR_CATALOG.find((c) => c.id === calKey);
      const nextCars = catalogDefault
        ? prev.cars.map((entry) => {
            if (entry.profile.catalogId !== calKey) return entry;
            const nextProfile: CarProfile = {
              ...entry.profile,
              redlineRpm: catalogDefault.redlineRpm,
              peakPowerRpm: catalogDefault.peakPowerRpm,
              gearCount: catalogDefault.gearCount,
            };
            return {
              ...entry,
              profile: nextProfile,
              stockTune: normalizeTuneForProfile(entry.stockTune, nextProfile),
              currentTune: normalizeTuneForProfile(entry.currentTune, nextProfile),
              checkpointTune: normalizeTuneForProfile(entry.checkpointTune, nextProfile),
              updatedAt: Date.now(),
            };
          })
        : prev.cars;
      return {
        ...prev,
        cars: nextCars,
        telemetryCalibrations: nextCalibrations,
      };
    });
  };

  const handleSaveDynoRun = (run: SavedDynoRun) => {
    updateActiveCar((entry) => ({
      ...entry,
      dynoHistory: [run, ...(entry.dynoHistory ?? [])].slice(0, MAX_SAVED_DYNO_RUNS),
      updatedAt: Date.now(),
    }));
  };

  const handleDeleteDynoRun = (runId: string) => {
    updateActiveCar((entry) => ({
      ...entry,
      dynoHistory: (entry.dynoHistory ?? []).filter((r) => r.id !== runId),
      updatedAt: Date.now(),
    }));
  };

  const handleSaveDrivingSession = (saved: SavedDrivingSession) => {
    updateActiveCar((entry) => ({
      ...entry,
      savedSessions: [saved, ...(entry.savedSessions ?? [])].slice(0, MAX_SAVED_SESSIONS),
      updatedAt: Date.now(),
    }));
  };

  const handleDeleteDrivingSession = (sessionId: string) => {
    updateActiveCar((entry) => ({
      ...entry,
      savedSessions: (entry.savedSessions ?? []).filter((s) => s.id !== sessionId),
      updatedAt: Date.now(),
    }));
  };

  const handleSendToTroubleshooter = (symptomIds: string[]) => {
    setPreselectedSymptoms(symptomIds);
    setActiveWorkspace('troubleshooter');
  };

  const handleClearPreselected = useCallback(() => {
    setPreselectedSymptoms([]);
  }, []);

  const handleJumpToFields = (category: TuningCategory, fields: string[]) => {
    setActiveWorkspace('studio');
    setActiveCategory(category);
    setHighlightedFields(fields);
    setTimeout(() => {
      setHighlightedFields((current) =>
        current === fields ? [] : current
      );
    }, 2600);
  };

  const handleJumpToAlert = (alert: ConflictAlert) => {
    handleJumpToFields(alert.category, alert.targetFields);
  };

  const handleApplyBaseline = (tune: TuneSettings, alsoSavePreBackup: boolean) => {
    updateActiveCar((entry) => {
      const now = Date.now();
      const previousSnapshot: TuneSettings = {
        ...entry.currentTune,
        gears: [...entry.currentTune.gears],
      };
      const normalized = normalizeTuneForProfile(tune, entry.profile);
      const changedCount = computeTuneDiffs(
        previousSnapshot,
        normalized,
        entry.profile,
        persisted.units
      ).length;
      const record: TuneChangeRecord = {
        id: `chg-${now}`,
        timestamp: now,
        source: 'baseline',
        summary: `${DISCIPLINE_META[entry.profile.discipline].label} Baseline`,
        previousTune: previousSnapshot,
        appliedTune: { ...normalized, gears: [...normalized.gears] },
        changedCount,
      };
      return {
        ...entry,
        currentTune: normalized,
        checkpointTune: alsoSavePreBackup ? previousSnapshot : entry.checkpointTune,
        changeLog: [record, ...(entry.changeLog ?? [])].slice(0, MAX_CHANGE_LOG),
        updatedAt: now,
      };
    });
  };

  const handleApplyTroubleshooterFix = (nextTune: TuneSettings, fixLabel?: string) => {
    updateActiveCar((entry) => {
      const now = Date.now();
      const previousSnapshot: TuneSettings = {
        ...entry.currentTune,
        gears: [...entry.currentTune.gears],
      };
      const normalized = normalizeTuneForProfile(nextTune, entry.profile);
      if (!fixLabel) {
        return { ...entry, currentTune: normalized, updatedAt: now };
      }
      const changedCount = computeTuneDiffs(
        previousSnapshot,
        normalized,
        entry.profile,
        persisted.units
      ).length;
      const record: TuneChangeRecord = {
        id: `chg-${now}`,
        timestamp: now,
        source: 'troubleshooter',
        summary: fixLabel,
        previousTune: previousSnapshot,
        appliedTune: { ...normalized, gears: [...normalized.gears] },
        changedCount,
      };
      return {
        ...entry,
        currentTune: normalized,
        checkpointTune: previousSnapshot,
        changeLog: [record, ...(entry.changeLog ?? [])].slice(0, MAX_CHANGE_LOG),
        updatedAt: now,
      };
    });
  };

  const handleUndoLastChange = () => {
    updateActiveCar((entry) => {
      const log = entry.changeLog ?? [];
      if (log.length === 0) return entry;
      const [latest, ...rest] = log;
      const restored = normalizeTuneForProfile(latest.previousTune, entry.profile);
      return {
        ...entry,
        currentTune: restored,
        changeLog: rest,
        updatedAt: Date.now(),
      };
    });
  };

  const handleCreateCar = () => {
    const id = `custom-${Date.now()}`;
    const baseProfile: CarProfile = {
      id,
      name: `Custom Build #${persisted.cars.length + 1}`,
      carClass: 'A',
      bodyStyle: 'coupe',
      discipline: 'road',
      trackLength: 'balanced',
      weightLbs: 3000,
      frontWeightPct: 52,
      drivetrain: 'RWD',
      powertrain: 'ICE',
      horsepower: 480,
      torqueLbFt: 410,
      redlineRpm: 7600,
      peakPowerRpm: 6800,
      gearCount: 6,
      tireCompound: 'Sport',
      suspensionType: 'Race',
      adjustableParts: {
        suspension: true,
        arbs: true,
        gearing: true,
        aeroFront: true,
        aeroRear: true,
        brakes: true,
        diff: true,
      },
      customBoundsEnabled: false,
    };
    const newProfile: CarProfile = {
      ...baseProfile,
      upgradeTiers: inferUpgradeTiers(baseProfile),
    };
    const stock = createStockTune(newProfile);
    const entry: GarageCarEntry = {
      profile: newProfile,
      stockTune: stock,
      currentTune: { ...stock, gears: [...stock.gears] },
      checkpointTune: { ...stock, gears: [...stock.gears] },
      updatedAt: Date.now(),
    };
    setPersisted((prev) => ({
      ...prev,
      cars: [entry, ...prev.cars],
      activeCarId: id,
    }));
  };

  const handleDuplicateCar = (id: string) => {
    const source = persisted.cars.find((c) => c.profile.id === id);
    if (!source) return;
    const copyId = `copy-${Date.now()}`;
    const cloned: GarageCarEntry = {
      profile: {
        ...source.profile,
        id: copyId,
        name: `${source.profile.name} (Copy)`,
        adjustableParts: { ...source.profile.adjustableParts },
        upgradeTiers: source.profile.upgradeTiers
          ? { ...source.profile.upgradeTiers }
          : undefined,
      },
      stockTune: { ...source.stockTune, gears: [...source.stockTune.gears] },
      currentTune: { ...source.currentTune, gears: [...source.currentTune.gears] },
      checkpointTune: {
        ...source.checkpointTune,
        gears: [...source.checkpointTune.gears],
      },
      updatedAt: Date.now(),
    };
    setPersisted((prev) => ({
      ...prev,
      cars: [cloned, ...prev.cars],
      activeCarId: copyId,
    }));
  };

  const handleDeleteCar = (id: string) => {
    if (persisted.cars.length <= 1) return;
    setPersisted((prev) => {
      const remaining = prev.cars.filter((c) => c.profile.id !== id);
      return {
        ...prev,
        cars: remaining,
        activeCarId:
          prev.activeCarId === id ? remaining[0].profile.id : prev.activeCarId,
      };
    });
  };

  const handleImportGarage = (importedCars: GarageCarEntry[], mode: ImportMode) => {
    setPersisted((prev) => {
      if (mode === 'merge') {
        const merged = mergeImportedCars(prev.cars, importedCars);
        return {
          ...prev,
          cars: merged,
          activeCarId: merged[0].profile.id,
        };
      }
      return {
        ...prev,
        cars: importedCars,
        activeCarId: importedCars[0].profile.id,
      };
    });
  };

  const handleImportSharedCar = (entry: GarageCarEntry) => {
    setPersisted((prev) => {
      const merged = mergeImportedCars(prev.cars, [entry]);
      return {
        ...prev,
        cars: merged,
        activeCarId: merged[0].profile.id,
      };
    });
    setIncomingSharedCar(null);
  };

  const handleSettingsJsonFile = async (file: File | undefined) => {
    if (!file || file.size > MAX_IMPORT_JSON_BYTES) return;
    try {
      const text = await file.text();
      const res = parseImportedGarageJson(text);
      if (res.ok) {
        setSettingsPendingImport(res.cars);
      }
    } catch {
      // Ignore unreadable file errors safely
    }
  };

  const handleAddCarFromCatalog = (entry: CatalogCarEntry) => {
    const savedCal = getTelemetryCalibration(persisted.telemetryCalibrations, entry.id);
    const newCar = catalogEntryToGarageCar(entry, savedCal);
    setPersisted((prev) => ({
      ...prev,
      cars: [newCar, ...prev.cars],
      activeCarId: newCar.profile.id,
    }));
    setShowCatalogModal(false);
  };

  const handleSaveAsTemplate = () => {
    const tpl = garageCarToPersonalTemplate(activeCar);
    setPersisted((prev) => ({
      ...prev,
      personalTemplates: [
        tpl,
        ...(prev.personalTemplates ?? []).filter((t) => t.id !== tpl.id),
      ].slice(0, MAX_PERSONAL_TEMPLATES),
    }));
  };

  const handleDeletePersonalTemplate = (id: string) => {
    setPersisted((prev) => ({
      ...prev,
      personalTemplates: (prev.personalTemplates ?? []).filter((t) => t.id !== id),
    }));
  };

  const handleImportCatalogPack = (cars: CatalogCarEntry[]) => {
    setPersisted((prev) => {
      const existing = prev.importedCatalogCars ?? [];
      const byId = new Map<string, CatalogCarEntry>();
      for (const c of existing) byId.set(c.id, c);
      for (const c of cars) byId.set(c.id, c);
      return {
        ...prev,
        importedCatalogCars: Array.from(byId.values()).slice(0, MAX_IMPORTED_CATALOG_CARS),
      };
    });
  };

  const handleClearImportedPack = () => {
    setPersisted((prev) => ({
      ...prev,
      importedCatalogCars: [],
    }));
  };

  const handleResetDefaults = () => {
    const fresh = createDefaultAppState();
    setPersisted((prev) => ({
      ...fresh,
      language: prev.language,
      units: prev.units,
      inputDevice: prev.inputDevice,
      bridgeSettings: prev.bridgeSettings,
      showBlueprintCallouts: prev.showBlueprintCallouts,
      personalTemplates: prev.personalTemplates ?? [],
      importedCatalogCars: prev.importedCatalogCars ?? [],
      telemetryCalibrations: prev.telemetryCalibrations ?? {},
    }));
  };

  const handleRevertSingleField = (
    field: keyof TuneSettings,
    val: number,
    gearIndex?: number
  ) => {
    handleUpdateTune((prev) => {
      if (field === 'gears' && gearIndex !== undefined) {
        const gears = [...prev.gears];
        gears[gearIndex] = val;
        return { ...prev, gears };
      }
      return { ...prev, [field]: val };
    });
  };

  return (
    <div className="min-h-screen bg-[#0A0D12] text-[#F1F5F9] flex flex-col">
      <Header
        cars={persisted.cars}
        activeCar={activeCar}
        activeWorkspace={activeWorkspace}
        units={persisted.units}
        viewMode={persisted.viewMode}
        language={persisted.language}
        checkpointSavedFlash={checkpointFlash}
        onSelectCar={(id) =>
          setPersisted((prev) => ({ ...prev, activeCarId: id }))
        }
        onChangeDiscipline={handleChangeDiscipline}
        onSelectWorkspace={setActiveWorkspace}
        onChangeUnits={(units: UnitSystem) =>
          setPersisted((prev) => ({ ...prev, units }))
        }
        onChangeViewMode={(viewMode: ViewMode) =>
          setPersisted((prev) => ({ ...prev, viewMode }))
        }
        onSaveCheckpoint={handleSaveCheckpoint}
        onOpenQuickSheet={() => setShowQuickSheet(true)}
        onOpenShareModal={(tab) => setShareModalTab(tab)}
      />

      {/* Safe Confirmation Banner when opening a ?tune=WML1-... Share Link */}
      {incomingSharedCar && (
        <div className="bg-cyan-500/12 border-b border-cyan-500/40 px-4 lg:px-6 py-2.5 flex flex-wrap items-center justify-between gap-3 text-xs">
          <div className="text-slate-100">
            <span className="font-semibold text-cyan-300">{dict.sharedTuneBannerTitle}:</span>{' '}
            <span className="font-mono-tabular">
              [{incomingSharedCar.profile.carClass}] {incomingSharedCar.profile.name}
            </span>
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => handleImportSharedCar(incomingSharedCar)}
              className="px-3 py-1.5 rounded-md bg-cyan-500 hover:bg-cyan-400 text-[#0A0D12] font-bold transition-colors"
            >
              {dict.sharedTuneBannerAction}
            </button>
            <button
              type="button"
              onClick={() => setIncomingSharedCar(null)}
              className="px-2.5 py-1.5 rounded-md border border-[#273244] text-slate-300 hover:text-slate-100"
            >
              {dict.dismiss}
            </button>
          </div>
        </div>
      )}

      {/* Hidden File Input for Settings Import */}
      <input
        ref={settingsImportInputRef}
        type="file"
        accept="application/json,.json"
        className="hidden"
        aria-label="Import Garage JSON from Settings"
        onChange={(e) => {
          handleSettingsJsonFile(e.target.files?.[0]);
          e.target.value = '';
        }}
      />

      {/* Global Modals */}
      {showQuickSheet && (
        <QuickCopySheetModal
          profile={activeCar.profile}
          tune={activeCar.currentTune}
          units={persisted.units}
          language={persisted.language}
          onClose={() => setShowQuickSheet(false)}
        />
      )}

      {shareModalTab && (
        <ShareTuneModal
          profile={activeCar.profile}
          tune={activeCar.currentTune}
          units={persisted.units}
          language={persisted.language}
          initialTab={shareModalTab}
          onImportCar={handleImportSharedCar}
          onClose={() => setShareModalTab(null)}
        />
      )}

      {settingsPendingImport && (
        <ImportModeModal
          pendingCars={settingsPendingImport}
          language={persisted.language}
          onConfirm={(mode) => {
            handleImportGarage(settingsPendingImport, mode);
            setSettingsPendingImport(null);
          }}
          onCancel={() => setSettingsPendingImport(null)}
        />
      )}

      {showCatalogModal && (
        <CarCatalogModal
          units={persisted.units}
          language={persisted.language}
          personalTemplates={persisted.personalTemplates ?? []}
          importedCatalogCars={persisted.importedCatalogCars ?? []}
          telemetryCalibrations={persisted.telemetryCalibrations ?? {}}
          onAddCarFromCatalog={handleAddCarFromCatalog}
          onDeletePersonalTemplate={handleDeletePersonalTemplate}
          onResetTelemetryCalibration={handleResetTelemetryCalibration}
          onImportCatalogPack={handleImportCatalogPack}
          onClearImportedPack={handleClearImportedPack}
          onClose={() => setShowCatalogModal(false)}
        />
      )}

      <main className="flex-1">
        {activeWorkspace === 'studio' && (
          <TuningStudio
            profile={activeCar.profile}
            currentTune={activeCar.currentTune}
            stockTune={activeCar.stockTune}
            analysis={telemetryFrame.analysis}
            activeCategory={activeCategory}
            highlightedFields={highlightedFields}
            units={persisted.units}
            viewMode={persisted.viewMode}
            showBlueprintCallouts={persisted.showBlueprintCallouts}
            onToggleBlueprintCallouts={() =>
              setPersisted((prev) => ({
                ...prev,
                showBlueprintCallouts: !prev.showBlueprintCallouts,
              }))
            }
            onSelectCategory={setActiveCategory}
            onUpdateTune={handleUpdateTune}
            onResetCategory={handleResetCategory}
            onJumpToAlert={handleJumpToAlert}
          />
        )}

        {activeWorkspace === 'baseline' && (
          <BaselineGeneratorView
            profile={activeCar.profile}
            currentTune={activeCar.currentTune}
            stockTune={activeCar.stockTune}
            units={persisted.units}
            language={persisted.language}
            inputDevice={persisted.inputDevice}
            latestDynoRun={activeCar.dynoHistory?.[0]}
            changeLog={activeCar.changeLog ?? []}
            onChangeInputDevice={(inputDevice: InputDevice) =>
              setPersisted((prev) => ({ ...prev, inputDevice }))
            }
            onApplyBaseline={handleApplyBaseline}
            onUndoLastChange={handleUndoLastChange}
          />
        )}

        {activeWorkspace === 'troubleshooter' && (
          <TroubleshooterView
            profile={activeCar.profile}
            currentTune={activeCar.currentTune}
            units={persisted.units}
            language={persisted.language}
            preselectedSymptoms={preselectedSymptoms}
            onClearPreselected={handleClearPreselected}
            onApplyFix={handleApplyTroubleshooterFix}
            onOpenInStudio={handleJumpToFields}
          />
        )}

        {activeWorkspace === 'telemetry' && (
          <LiveTelemetryView
            profile={activeCar.profile}
            currentTune={activeCar.currentTune}
            units={persisted.units}
            language={persisted.language}
            bridgeSettings={persisted.bridgeSettings}
            session={telemetrySession}
            dynoHistory={activeCar.dynoHistory ?? []}
            savedSessions={activeCar.savedSessions ?? []}
            autofillNeedsReview={activeCar.autofillNeedsReview}
            savedCalibration={getTelemetryCalibration(
              persisted.telemetryCalibrations,
              getTelemetryCalibrationKey(activeCar.profile)
            )}
            onSaveTelemetryCalibration={handleSaveTelemetryCalibration}
            onResetTelemetryCalibration={() =>
              handleResetTelemetryCalibration(getTelemetryCalibrationKey(activeCar.profile))
            }
            onApplyAutofill={handleApplyAutofill}
            onSaveDynoRun={handleSaveDynoRun}
            onDeleteDynoRun={handleDeleteDynoRun}
            onSaveDrivingSession={handleSaveDrivingSession}
            onDeleteDrivingSession={handleDeleteDrivingSession}
            onGoToGarage={() => setActiveWorkspace('garage')}
            onSendToTroubleshooter={handleSendToTroubleshooter}
          />
        )}

        {activeWorkspace === 'comparison' && (
          <BeforeAfterView
            profile={activeCar.profile}
            currentTune={activeCar.currentTune}
            stockTune={activeCar.stockTune}
            checkpointTune={activeCar.checkpointTune}
            units={persisted.units}
            onUpdateCheckpoint={handleSaveCheckpoint}
            onRevertToAnchor={(anchorTune) =>
              handleUpdateTune(() => ({
                ...anchorTune,
                gears: [...anchorTune.gears],
              }))
            }
            onRevertSingleField={handleRevertSingleField}
          />
        )}

        {activeWorkspace === 'garage' && (
          <GarageView
            cars={persisted.cars}
            activeCar={activeCar}
            units={persisted.units}
            language={persisted.language}
            onSelectCar={(id) =>
              setPersisted((prev) => ({ ...prev, activeCarId: id }))
            }
            onUpdateProfile={handleUpdateProfile}
            onCreateCar={handleCreateCar}
            onDuplicateCar={handleDuplicateCar}
            onDeleteCar={handleDeleteCar}
            onImportGarage={handleImportGarage}
            onOpenImportTuneCode={() => setShareModalTab('import')}
            onOpenCatalog={() => setShowCatalogModal(true)}
            onSaveAsTemplate={handleSaveAsTemplate}
            onMarkAutofillReviewed={handleMarkAutofillReviewed}
          />
        )}

        {activeWorkspace === 'settings' && (
          <SettingsView
            cars={persisted.cars}
            language={persisted.language}
            units={persisted.units}
            inputDevice={persisted.inputDevice}
            bridgeSettings={persisted.bridgeSettings}
            onChangeLanguage={(language: LanguageCode) =>
              setPersisted((prev) => ({ ...prev, language }))
            }
            onChangeUnits={(units: UnitSystem) =>
              setPersisted((prev) => ({ ...prev, units }))
            }
            onChangeInputDevice={(inputDevice: InputDevice) =>
              setPersisted((prev) => ({ ...prev, inputDevice }))
            }
            onChangeBridgeSettings={(bridgeSettings: BridgeSettings) =>
              setPersisted((prev) => ({ ...prev, bridgeSettings }))
            }
            onOpenJsonImport={() => settingsImportInputRef.current?.click()}
            onResetDefaults={handleResetDefaults}
          />
        )}
      </main>
    </div>
  );
}

