import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Bookmark,
  BookOpen,
  Check,
  Download,
  Gauge,
  Plus,
  RotateCcw,
  Search,
  ShieldCheck,
  Trash2,
  Upload,
  X,
} from 'lucide-react';
import {
  BODY_STYLE_META,
  BodyStyle,
  CAR_CLASSES_ORDERED,
  CAR_CLASS_PI_RANGE,
  CarClass,
  CatalogCarEntry,
  CatalogSource,
  DISCIPLINE_META,
  Drivetrain,
  LanguageCode,
  TelemetryCalibrationMap,
  UnitSystem,
} from '../types/tuning';
import { VERIFIED_FH6_CAR_CATALOG, VERIFIED_FH6_CAR_TYPES } from '../data/fh6CarCatalog';
import {
  MAX_CATALOG_PACK_BYTES,
  applyTelemetryCalibrationToEntry,
  deriveCatalogDefaultUpgradeTiers,
  exportCatalogPackJson,
  filterCatalogEntries,
  getTelemetryCalibration,
  parseCatalogPackJson,
} from '../engine/catalogEngine';
import { formatQuantity } from '../engine/units';
import { getDict } from '../i18n/translations';

interface Props {
  units: UnitSystem;
  language: LanguageCode;
  personalTemplates: CatalogCarEntry[];
  importedCatalogCars: CatalogCarEntry[];
  telemetryCalibrations: TelemetryCalibrationMap;
  onAddCarFromCatalog: (entry: CatalogCarEntry) => void;
  onDeletePersonalTemplate: (id: string) => void;
  onResetTelemetryCalibration?: (catalogId: string) => void;
  onImportCatalogPack: (cars: CatalogCarEntry[]) => void;
  onClearImportedPack: () => void;
  onClose: () => void;
}

const DRIVETRAINS: readonly Drivetrain[] = ['FWD', 'RWD', 'AWD'];
const BODY_STYLES: readonly BodyStyle[] = ['coupe', 'hatchback', 'supercar', 'truck'];
const INITIAL_VISIBLE_COUNT = 120;

function formatTireSizePair(front?: string, rear?: string): string | null {
  if (!front && !rear) return null;
  if (front && rear && front === rear) return `${front} F/R`;
  if (front && rear) return `${front} F · ${rear} R`;
  return front ? `${front} F` : `${rear} R`;
}

function formatFactorySuspension(label?: string): string | null {
  if (!label) return null;
  return label.replace(/\s+and\s+/i, ' & ');
}

export const CarCatalogModal: React.FC<Props> = ({
  units,
  language,
  personalTemplates,
  importedCatalogCars,
  telemetryCalibrations,
  onAddCarFromCatalog,
  onDeletePersonalTemplate,
  onResetTelemetryCalibration,
  onImportCatalogPack,
  onClearImportedPack,
  onClose,
}) => {
  const dict = getDict(language);
  const [query, setQuery] = useState('');
  const [sourceFilter, setSourceFilter] = useState<'all' | CatalogSource>('all');
  const [classFilter, setClassFilter] = useState<'all' | CarClass>('all');
  const [driveFilter, setDriveFilter] = useState<'all' | Drivetrain>('all');
  const [bodyFilter, setBodyFilter] = useState<'all' | BodyStyle>('all');
  const [carTypeFilter, setCarTypeFilter] = useState<'all' | string>('all');
  const [visibleLimit, setVisibleLimit] = useState(INITIAL_VISIBLE_COUNT);
  const [selectedId, setSelectedId] = useState<string>(VERIFIED_FH6_CAR_CATALOG[0]?.id ?? '');
  const [packStatus, setPackStatus] = useState<{ type: 'ok' | 'err'; msg: string } | null>(null);
  const [addedFlashId, setAddedFlashId] = useState<string | null>(null);
  const packInputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [onClose]);

  // Reset incremental page window whenever filters change
  useEffect(() => {
    setVisibleLimit(INITIAL_VISIBLE_COUNT);
  }, [query, sourceFilter, classFilter, driveFilter, bodyFilter, carTypeFilter]);

  const calibratedVerified = useMemo(
    () =>
      VERIFIED_FH6_CAR_CATALOG.map((car) =>
        applyTelemetryCalibrationToEntry(car, telemetryCalibrations)
      ),
    [telemetryCalibrations]
  );

  const allEntries = useMemo(
    () => [
      ...personalTemplates.map((c) => ({ ...c, isTelemetryCalibrated: false })),
      ...importedCatalogCars.map((c) => ({ ...c, isTelemetryCalibrated: false })),
      ...calibratedVerified,
    ],
    [personalTemplates, importedCatalogCars, calibratedVerified]
  );

  const filtered = useMemo(
    () =>
      filterCatalogEntries(allEntries, {
        query,
        source: sourceFilter,
        carClass: classFilter,
        drivetrain: driveFilter,
        bodyStyle: bodyFilter,
        carType: carTypeFilter,
      }),
    [allEntries, query, sourceFilter, classFilter, driveFilter, bodyFilter, carTypeFilter]
  );

  const visibleEntries = useMemo(
    () => filtered.slice(0, visibleLimit),
    [filtered, visibleLimit]
  );

  const selectedEntry = useMemo(() => {
    const match = filtered.find((c) => c.id === selectedId) ?? filtered[0] ?? null;
    if (!match) return null;
    return applyTelemetryCalibrationToEntry(match, telemetryCalibrations);
  }, [filtered, selectedId, telemetryCalibrations]);

  const selectedDefaultTiers = useMemo(
    () => (selectedEntry ? deriveCatalogDefaultUpgradeTiers(selectedEntry) : null),
    [selectedEntry]
  );

  const isSelectedAllStock = useMemo(() => {
    if (!selectedDefaultTiers) return true;
    return (
      selectedDefaultTiers.suspension === 'Stock' &&
      selectedDefaultTiers.arbs === 'Stock' &&
      selectedDefaultTiers.transmission === 'Stock' &&
      selectedDefaultTiers.brakes === 'Stock' &&
      selectedDefaultTiers.diff === 'Stock' &&
      selectedDefaultTiers.aeroFront === 'Stock' &&
      selectedDefaultTiers.aeroRear === 'Stock'
    );
  }, [selectedDefaultTiers]);

  const handleImportPackFile = async (file: File | undefined) => {
    if (!file) return;
    if (file.size > MAX_CATALOG_PACK_BYTES) {
      setPackStatus({ type: 'err', msg: 'Catalog pack exceeds the 2 MB maximum safe size.' });
      return;
    }
    try {
      const text = await file.text();
      const res = parseCatalogPackJson(text);
      if (!res.ok) {
        setPackStatus({ type: 'err', msg: res.error });
        return;
      }
      onImportCatalogPack(res.cars);
      setSourceFilter('pack');
      setSelectedId(res.cars[0].id);
      setPackStatus({
        type: 'ok',
        msg: `Imported ${res.cars.length} validated vehicle${res.cars.length === 1 ? '' : 's'} into your offline catalog.`,
      });
    } catch {
      setPackStatus({ type: 'err', msg: 'Could not read the selected catalog pack file.' });
    }
  };

  const handleExportTemplates = () => {
    if (personalTemplates.length === 0) return;
    const json = exportCatalogPackJson(personalTemplates, 'WheelMan Lab Personal Templates');
    const blob = new Blob([json], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `wheelman-lab-templates-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleAdd = (entry: CatalogCarEntry) => {
    onAddCarFromCatalog(entry);
    setAddedFlashId(entry.id);
    setTimeout(() => {
      onClose();
    }, 260);
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={dict.catalogModalTitle}
      className="fixed inset-0 z-50 bg-black/80 flex items-center justify-center p-3 lg:p-5"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="w-full max-w-5xl max-h-[90vh] bg-[#0E131B] border border-[#243042] rounded-lg flex flex-col overflow-hidden">
        {/* Header */}
        <div className="px-5 py-4 bg-[#121721] border-b border-[#1F2937] flex items-start justify-between gap-3">
          <div>
            <div className="flex items-center gap-2">
              <BookOpen className="w-4 h-4 text-cyan-400 shrink-0" aria-hidden="true" />
              <h2 className="font-display text-base font-bold text-slate-100">
                {dict.catalogModalTitle}
              </h2>
            </div>
            <p className="text-xs text-slate-300 mt-0.5">{dict.catalogModalSubtitle}</p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label={dict.close}
            className="p-1.5 rounded-md text-slate-400 hover:text-slate-100 hover:bg-[#1A2230]"
          >
            <X className="w-4 h-4" aria-hidden="true" />
          </button>
        </div>

        {/* Search & Interactive Filter Bar */}
        <div className="px-5 py-3.5 border-b border-[#1F2937] bg-[#101620] flex flex-col gap-2.5">
          <div className="flex flex-wrap items-center gap-2.5">
            <div className="relative flex-1 min-w-[220px]">
              <Search
                className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none"
                aria-hidden="true"
              />
              <input
                type="search"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder={dict.catalogSearchPlaceholder}
                aria-label={dict.catalogSearchPlaceholder}
                className="w-full pl-9 pr-3 py-2 rounded-md bg-[#0A0E14] border border-[#273244] text-[13px] text-slate-100 placeholder:text-slate-400 focus:outline-none focus:border-cyan-500"
              />
            </div>

            {/* Source Segmented Filter */}
            <div
              role="group"
              aria-label="Catalog Source"
              className="flex items-center rounded-md border border-[#273244] bg-[#0A0E14] p-0.5 text-xs"
            >
              {(
                [
                  { id: 'all', label: `All (${allEntries.length})` },
                  { id: 'verified', label: `FH6 (${VERIFIED_FH6_CAR_CATALOG.length})` },
                  { id: 'template', label: `${dict.catalogMyTemplates} (${personalTemplates.length})` },
                  { id: 'pack', label: `${dict.catalogImportedPacks} (${importedCatalogCars.length})` },
                ] as const
              ).map((tab) => (
                <button
                  key={tab.id}
                  type="button"
                  aria-pressed={sourceFilter === tab.id}
                  onClick={() => setSourceFilter(tab.id)}
                  className={`px-2.5 py-1.5 rounded font-semibold transition-colors whitespace-nowrap ${
                    sourceFilter === tab.id
                      ? 'bg-cyan-500/20 text-cyan-200'
                      : 'text-slate-300 hover:text-slate-100'
                  }`}
                >
                  {tab.label}
                </button>
              ))}
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2 text-xs">
            {/* Class Filter */}
            <div className="flex items-center gap-1 flex-wrap">
              <span className="text-slate-400 mr-0.5">Class:</span>
              <button
                type="button"
                aria-pressed={classFilter === 'all'}
                onClick={() => setClassFilter('all')}
                className={`px-2 py-1 rounded border font-mono-tabular transition-colors ${
                  classFilter === 'all'
                    ? 'border-cyan-500/60 bg-cyan-500/15 text-cyan-200 font-semibold'
                    : 'border-[#273244] bg-[#0A0E14] text-slate-300 hover:text-slate-100'
                }`}
              >
                All
              </button>
              {CAR_CLASSES_ORDERED.map((cls) => (
                <button
                  key={cls}
                  type="button"
                  aria-pressed={classFilter === cls}
                  onClick={() => setClassFilter(cls)}
                  className={`px-2 py-1 rounded border font-mono-tabular transition-colors ${
                    classFilter === cls
                      ? 'border-cyan-500/60 bg-cyan-500/15 text-cyan-200 font-semibold'
                      : 'border-[#273244] bg-[#0A0E14] text-slate-300 hover:text-slate-100'
                  }`}
                >
                  {cls}
                </button>
              ))}
            </div>

            <span className="text-slate-600 hidden sm:inline">|</span>

            {/* Drivetrain Filter */}
            <div className="flex items-center gap-1">
              <span className="text-slate-400 mr-0.5">Drive:</span>
              <button
                type="button"
                aria-pressed={driveFilter === 'all'}
                onClick={() => setDriveFilter('all')}
                className={`px-2 py-1 rounded border transition-colors ${
                  driveFilter === 'all'
                    ? 'border-cyan-500/60 bg-cyan-500/15 text-cyan-200 font-semibold'
                    : 'border-[#273244] bg-[#0A0E14] text-slate-300 hover:text-slate-100'
                }`}
              >
                All
              </button>
              {DRIVETRAINS.map((dt) => (
                <button
                  key={dt}
                  type="button"
                  aria-pressed={driveFilter === dt}
                  onClick={() => setDriveFilter(dt)}
                  className={`px-2 py-1 rounded border font-mono-tabular transition-colors ${
                    driveFilter === dt
                      ? 'border-cyan-500/60 bg-cyan-500/15 text-cyan-200 font-semibold'
                      : 'border-[#273244] bg-[#0A0E14] text-slate-300 hover:text-slate-100'
                  }`}
                >
                  {dt}
                </button>
              ))}
            </div>

            <span className="text-slate-600 hidden sm:inline">|</span>

            {/* Body Style Filter */}
            <div className="flex items-center gap-1">
              <span className="text-slate-400 mr-0.5">Body:</span>
              <button
                type="button"
                aria-pressed={bodyFilter === 'all'}
                onClick={() => setBodyFilter('all')}
                className={`px-2 py-1 rounded border transition-colors ${
                  bodyFilter === 'all'
                    ? 'border-cyan-500/60 bg-cyan-500/15 text-cyan-200 font-semibold'
                    : 'border-[#273244] bg-[#0A0E14] text-slate-300 hover:text-slate-100'
                }`}
              >
                All
              </button>
              {BODY_STYLES.map((bs) => (
                <button
                  key={bs}
                  type="button"
                  aria-pressed={bodyFilter === bs}
                  onClick={() => setBodyFilter(bs)}
                  className={`px-2 py-1 rounded border transition-colors ${
                    bodyFilter === bs
                      ? 'border-cyan-500/60 bg-cyan-500/15 text-cyan-200 font-semibold'
                      : 'border-[#273244] bg-[#0A0E14] text-slate-300 hover:text-slate-100'
                  }`}
                >
                  {BODY_STYLE_META[bs].shortLabel}
                </button>
              ))}
            </div>

            <span className="text-slate-600 hidden sm:inline">|</span>

            {/* FH6 Car Type Filter */}
            <div className="flex items-center gap-1.5">
              <label htmlFor="catalog-car-type" className="text-slate-400">
                Type:
              </label>
              <select
                id="catalog-car-type"
                aria-label="Filter by FH6 Car Type"
                value={carTypeFilter}
                onChange={(e) => setCarTypeFilter(e.target.value)}
                className="px-2 py-1 rounded border border-[#273244] bg-[#0A0E14] text-slate-200 text-xs focus:outline-none focus:border-cyan-500 max-w-[185px]"
              >
                <option value="all">All Types ({VERIFIED_FH6_CAR_TYPES.length})</option>
                {VERIFIED_FH6_CAR_TYPES.map((ct) => (
                  <option key={ct} value={ct}>
                    {ct}
                  </option>
                ))}
              </select>
            </div>
          </div>

          {packStatus && (
            <div
              className={`rounded-md border px-3 py-2 text-xs ${
                packStatus.type === 'ok'
                  ? 'border-emerald-500/40 bg-emerald-500/10 text-emerald-200'
                  : 'border-rose-500/40 bg-rose-500/10 text-rose-200'
              }`}
            >
              {packStatus.msg}
            </div>
          )}
        </div>

        {/* Body: Roster + Inspector */}
        <div className="flex-1 min-h-0 grid grid-cols-1 lg:grid-cols-12 overflow-hidden">
          {/* Left: Vehicle List */}
          <div className="lg:col-span-7 border-b lg:border-b-0 lg:border-r border-[#1F2937] overflow-y-auto divide-y divide-[#1A2230]">
            {filtered.length === 0 ? (
              <div className="p-8 text-center text-xs text-slate-400">
                {sourceFilter === 'template'
                  ? 'No personal templates saved yet. Click "Save as Template" in Garage to reuse your calibrated builds here.'
                  : sourceFilter === 'pack'
                  ? 'No offline catalog packs imported yet. Use "Import Catalog Pack (.json)" below to load community car lists.'
                  : 'No vehicles match the active search or filters.'}
              </div>
            ) : (
              <>
                {visibleEntries.map((car) => {
                  const isSelected = selectedEntry?.id === car.id;
                  const isCal = Boolean(getTelemetryCalibration(telemetryCalibrations, car.id));
                  return (
                    <div
                      key={car.id}
                      className={`px-4 py-2.5 flex items-center justify-between gap-2 transition-colors ${
                        isSelected ? 'bg-cyan-500/[0.11]' : 'hover:bg-[#141B27]'
                      }`}
                    >
                      <button
                        type="button"
                        onClick={() => setSelectedId(car.id)}
                        className="flex-1 min-w-0 text-left focus-visible:outline-none focus-visible:text-cyan-300"
                      >
                        <div className="text-[13px] font-semibold text-slate-100 truncate">
                          {car.source === 'template'
                            ? `${car.make} ${car.model}`
                            : `${car.year} ${car.make} ${car.model}`}
                        </div>
                        <div className="text-xs text-slate-300 font-mono-tabular mt-0.5 truncate">
                          {car.carClass}
                          {car.stockPi ? ` ${car.stockPi}` : ''} · {car.drivetrain} ·{' '}
                          {formatQuantity(car.horsepower, 'power', units)} ·{' '}
                          {formatQuantity(car.weightLbs, 'weight', units)}
                          {car.carType ? ` · ${car.carType}` : ` · ${BODY_STYLE_META[car.bodyStyle].shortLabel}`}
                          {isCal && <span className="text-emerald-300"> · Calibrated</span>}
                          {!isCal && car.rpmGearsDerived && (
                            <span className="text-amber-300"> · Est. RPM/Gears</span>
                          )}
                          {car.source === 'template' && ' · Template'}
                          {car.source === 'pack' && ' · Pack'}
                        </div>
                      </button>

                      {car.source === 'template' && (
                        <button
                          type="button"
                          onClick={() => onDeletePersonalTemplate(car.id)}
                          aria-label={`Delete template ${car.make} ${car.model}`}
                          className="p-1.5 rounded text-slate-400 hover:text-rose-400 hover:bg-[#1E2635] shrink-0"
                        >
                          <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                        </button>
                      )}
                    </div>
                  );
                })}
                {filtered.length > visibleLimit && (
                  <div className="p-3 text-center bg-[#0C1018]">
                    <button
                      type="button"
                      onClick={() => setVisibleLimit((n) => n + 150)}
                      className="px-4 py-1.5 rounded-md border border-[#273244] bg-[#121721] hover:border-cyan-500/50 text-xs font-semibold text-cyan-200 transition-colors"
                    >
                      Show more vehicles ({filtered.length - visibleLimit} remaining)
                    </button>
                  </div>
                )}
              </>
            )}
          </div>

          {/* Right: Selected Vehicle Specification Sheet */}
          <div className="lg:col-span-5 bg-[#0C1018] flex flex-col min-h-0 overflow-hidden">
            {selectedEntry ? (
              <>
                <div className="flex-1 min-h-0 overflow-y-auto p-5 flex flex-col gap-3">
                  <div>
                    <div className="text-xs font-mono-tabular text-cyan-300">
                      {selectedEntry.source === 'verified'
                        ? selectedEntry.isTelemetryCalibrated
                          ? 'Verified FH6 Spec · Telemetry Calibrated'
                          : selectedEntry.rpmGearsDerived
                          ? 'FH6 Spec · Est. RPM/Gears'
                          : 'Full FH6 Verified Spec'
                        : selectedEntry.source === 'template'
                        ? 'Saved Personal Template'
                        : 'Imported Offline Pack'}
                      {' · '}Class {selectedEntry.carClass}{' '}
                      {selectedEntry.stockPi
                        ? `· Stock PI ${selectedEntry.stockPi}`
                        : `(PI ${CAR_CLASS_PI_RANGE[selectedEntry.carClass]})`}
                    </div>
                    <h3 className="font-display text-lg font-bold text-slate-100 mt-1">
                      {selectedEntry.source === 'template'
                        ? `${selectedEntry.make} ${selectedEntry.model}`
                        : `${selectedEntry.year} ${selectedEntry.make} ${selectedEntry.model}`}
                    </h3>
                    <div className="text-xs text-slate-300 mt-0.5">
                      {selectedEntry.carType ? `${selectedEntry.carType} · ` : ''}
                      {BODY_STYLE_META[selectedEntry.bodyStyle].shortLabel} ·{' '}
                      {DISCIPLINE_META[selectedEntry.defaultDiscipline].label}
                    </div>
                  </div>

                  {/* Verified Specs Table */}
                  <div className="grid grid-cols-2 gap-x-4 gap-y-2.5 border-y border-[#1F2937] py-3 text-xs">
                    <div>
                      <div className="text-slate-400">Weight</div>
                      <div className="font-mono-tabular text-slate-100 font-semibold mt-0.5">
                        {formatQuantity(selectedEntry.weightLbs, 'weight', units)}
                      </div>
                    </div>
                    <div>
                      <div className="text-slate-400">Weight Distribution</div>
                      <div className="font-mono-tabular text-slate-100 font-semibold mt-0.5">
                        {selectedEntry.frontWeightPct}% F / {100 - selectedEntry.frontWeightPct}% R
                      </div>
                    </div>
                    <div>
                      <div className="text-slate-400">Power</div>
                      <div className="font-mono-tabular text-cyan-300 font-semibold mt-0.5">
                        {formatQuantity(selectedEntry.horsepower, 'power', units)}
                      </div>
                    </div>
                    <div>
                      <div className="text-slate-400">Torque</div>
                      <div className="font-mono-tabular text-amber-300 font-semibold mt-0.5">
                        {formatQuantity(selectedEntry.torqueLbFt, 'torque', units)}
                      </div>
                    </div>
                    <div>
                      <div className="text-slate-400">Drivetrain &amp; Powertrain</div>
                      <div className="font-mono-tabular text-slate-100 font-semibold mt-0.5">
                        {selectedEntry.drivetrain} · {selectedEntry.powertrain}
                      </div>
                    </div>
                    <div>
                      <div className="text-slate-400">Transmission</div>
                      <div className="font-mono-tabular text-slate-100 font-semibold mt-0.5">
                        {selectedEntry.gearCount}-Speed
                        {selectedEntry.rpmGearsDerived && !selectedEntry.isTelemetryCalibrated && (
                          <span className="text-amber-300 font-normal"> (Est.)</span>
                        )}
                      </div>
                    </div>
                    <div>
                      <div className="text-slate-400">Redline / Peak Power</div>
                      <div className="font-mono-tabular text-slate-100 font-semibold mt-0.5">
                        {selectedEntry.redlineRpm} / {selectedEntry.peakPowerRpm} RPM
                      </div>
                    </div>
                    <div>
                      <div className="text-slate-400">Default Upgrade Tiers</div>
                      <div className="font-mono-tabular text-slate-100 font-semibold mt-0.5">
                        {isSelectedAllStock
                          ? 'Stock (All Slots)'
                          : selectedEntry.factorySpec === 'forza_edition'
                          ? 'Forza Edition / Upgraded'
                          : selectedEntry.factorySpec === 'drift'
                          ? 'Factory Drift Spec'
                          : selectedEntry.factorySpec === 'rally'
                          ? 'Factory Rally Spec'
                          : selectedEntry.factorySpec === 'offroad'
                          ? 'Factory Offroad Spec'
                          : 'Factory Race Spec'}
                      </div>
                    </div>
                    <div>
                      <div className="text-slate-400">Stock Tire &amp; Sizes</div>
                      <div className="font-mono-tabular text-slate-100 font-semibold mt-0.5">
                        {selectedEntry.stockTireLabel ?? `${selectedEntry.tireCompound} (Est.)`}
                      </div>
                      {formatTireSizePair(selectedEntry.frontTireSize, selectedEntry.rearTireSize) && (
                        <div className="font-mono-tabular text-[11px] text-slate-400 mt-0.5">
                          {formatTireSizePair(selectedEntry.frontTireSize, selectedEntry.rearTireSize)}
                        </div>
                      )}
                    </div>
                    <div>
                      <div className="text-slate-400">Factory Suspension</div>
                      <div className="font-mono-tabular text-slate-100 font-semibold mt-0.5">
                        {formatFactorySuspension(selectedEntry.stockSuspensionLabel) ?? 'Unconfirmed'}
                      </div>
                    </div>
                  </div>

                  {/* RPM & Gear Calibration Provenance */}
                  {selectedEntry.isTelemetryCalibrated ? (
                    <div className="flex items-center justify-between gap-2 text-xs text-emerald-300">
                      <div className="flex items-center gap-1.5">
                        <Gauge className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                        <span>RPM &amp; gears calibrated via Live Telemetry</span>
                      </div>
                      {onResetTelemetryCalibration && (
                        <button
                          type="button"
                          onClick={() => onResetTelemetryCalibration(selectedEntry.id)}
                          className="inline-flex items-center gap-1 text-[11px] text-slate-400 hover:text-slate-200 underline-offset-2 hover:underline shrink-0"
                        >
                          <RotateCcw className="w-3 h-3" aria-hidden="true" />
                          <span>Reset</span>
                        </button>
                      )}
                    </div>
                  ) : selectedEntry.rpmGearsDerived ? (
                    <div className="text-[11px] text-amber-300/90 leading-relaxed">
                      Redline RPM &amp; gear count use smart engine-derived estimates for this vehicle and can be permanently calibrated from a single pull in Live Dyno.
                    </div>
                  ) : selectedEntry.source === 'verified' ? (
                    <div className="text-[11px] text-cyan-300/90 leading-relaxed">
                      Redline RPM, peak power RPM, gear count, stock tire sizes, and factory suspension are verified FH6 specifications.
                    </div>
                  ) : null}

                  {selectedEntry.notes && (
                    <div className="text-xs text-emerald-300 flex items-center gap-1.5">
                      <Bookmark className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                      <span>{selectedEntry.notes}</span>
                    </div>
                  )}

                  <div className="rounded-md border border-[#1F2937] bg-[#121721] p-2.5 text-xs text-slate-300 leading-relaxed flex items-start gap-2">
                    <ShieldCheck className="w-4 h-4 text-cyan-400 shrink-0 mt-0.5" aria-hidden="true" />
                    <span>{dict.catalogAccuracyNote}</span>
                  </div>
                </div>

                <div className="p-4 pt-3 border-t border-[#1F2937] bg-[#0C1018] shrink-0">
                  <button
                    type="button"
                    onClick={() => handleAdd(selectedEntry)}
                    className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-md bg-cyan-500 hover:bg-cyan-400 text-[#0A0D12] text-[13px] font-bold transition-colors"
                  >
                    {addedFlashId === selectedEntry.id ? (
                      <>
                        <Check className="w-4 h-4" aria-hidden="true" />
                        <span>Added to Garage</span>
                      </>
                    ) : (
                      <>
                        <Plus className="w-4 h-4" aria-hidden="true" />
                        <span>{dict.catalogAddToGarage}</span>
                      </>
                    )}
                  </button>
                </div>
              </>
            ) : (
              <div className="p-5 text-xs text-slate-400">Select a vehicle to inspect its verified specs.</div>
            )}
          </div>
        </div>

        {/* Footer: Offline Pack Import & Template Export */}
        <div className="px-5 py-3 bg-[#121721] border-t border-[#1F2937] flex flex-wrap items-center justify-between gap-2 text-xs">
          <div className="text-slate-400 font-mono-tabular">
            Showing {filtered.length} of {allEntries.length} offline vehicles
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => packInputRef.current?.click()}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md border border-[#273244] bg-[#0E131B] text-slate-200 hover:border-cyan-500/50 font-medium transition-colors whitespace-nowrap"
            >
              <Upload className="w-3.5 h-3.5" aria-hidden="true" />
              <span>{dict.catalogImportPackBtn}</span>
            </button>

            {personalTemplates.length > 0 && (
              <button
                type="button"
                onClick={handleExportTemplates}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md border border-[#273244] bg-[#0E131B] text-slate-200 hover:border-cyan-500/50 font-medium transition-colors whitespace-nowrap"
              >
                <Download className="w-3.5 h-3.5" aria-hidden="true" />
                <span>{dict.catalogExportTemplatesBtn}</span>
              </button>
            )}

            {importedCatalogCars.length > 0 && (
              <button
                type="button"
                onClick={() => {
                  onClearImportedPack();
                  setPackStatus({ type: 'ok', msg: 'Cleared imported offline catalog pack.' });
                }}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md border border-rose-500/35 bg-rose-500/10 text-rose-200 hover:bg-rose-500/20 font-medium transition-colors whitespace-nowrap"
              >
                <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Clear Pack</span>
              </button>
            )}
          </div>
          <input
            ref={packInputRef}
            type="file"
            accept="application/json,.json"
            className="hidden"
            aria-label="Import Offline Catalog Pack JSON"
            onChange={(e) => {
              handleImportPackFile(e.target.files?.[0]);
              e.target.value = '';
            }}
          />
        </div>
      </div>
    </div>
  );
};
