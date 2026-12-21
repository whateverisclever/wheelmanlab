import React, { useEffect, useRef, useState } from 'react';
import {
  AlertTriangle,
  Bookmark,
  BookOpen,
  Check,
  Copy,
  Download,
  Plus,
  QrCode,
  Trash2,
  Upload,
} from 'lucide-react';
import {
  BODY_STYLE_META,
  BodyStyle,
  CAR_CLASSES_ORDERED,
  CAR_CLASS_PI_RANGE,
  CarClass,
  CarProfile,
  DISCIPLINE_META,
  Discipline,
  Drivetrain,
  GarageCarEntry,
  ImportMode,
  LanguageCode,
  Powertrain,
  TRACK_LENGTH_META,
  TireCompound,
  TrackLength,
  UnitSystem,
  UpgradeTiers,
} from '../types/tuning';
import { getDict } from '../i18n/translations';
import { computeTuneBounds, inferBodyStyle } from '../engine/bounds';
import {
  AERO_TIERS,
  ARB_TIERS,
  BRAKE_TIERS,
  DIFF_TIERS,
  SUSPENSION_TIERS,
  TRANSMISSION_TIERS,
  deriveAdjustablePartsFromTiers,
  describeDiffUnlock,
  describeTransmissionUnlock,
  inferUpgradeTiers,
} from '../engine/upgradeTiers';
import {
  formatQuantity,
  fromDisplayValue,
  getUnitLabel,
  toDisplayValue,
} from '../engine/units';
import {
  MAX_IMPORT_JSON_BYTES,
  exportGarageJson,
  parseImportedGarageJson,
} from '../storage/garageStorage';
import { ImportModeModal } from './ImportModeModal';
import { ActionTooltip } from './ActionTooltip';
import { NumericInput } from './NumericInput';

interface Props {
  cars: GarageCarEntry[];
  activeCar: GarageCarEntry;
  units: UnitSystem;
  language: LanguageCode;
  onSelectCar: (id: string) => void;
  onUpdateProfile: (profile: CarProfile) => void;
  onCreateCar: () => void;
  onDuplicateCar: (id: string) => void;
  onDeleteCar: (id: string) => void;
  onImportGarage: (cars: GarageCarEntry[], mode: ImportMode) => void;
  onOpenImportTuneCode: () => void;
  onOpenCatalog: () => void;
  onSaveAsTemplate: (entry: GarageCarEntry) => void;
  onMarkAutofillReviewed: () => void;
}

const DRIVETRAINS: Drivetrain[] = ['RWD', 'FWD', 'AWD'];
const POWERTRAINS: Powertrain[] = ['ICE', 'EV'];
const TRACK_LENGTHS: TrackLength[] = ['short', 'balanced', 'long'];
const BODY_STYLES: BodyStyle[] = ['coupe', 'hatchback', 'supercar', 'truck'];
const TIRE_COMPOUNDS: TireCompound[] = [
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

export const GarageView: React.FC<Props> = ({
  cars,
  activeCar,
  units,
  language,
  onSelectCar,
  onUpdateProfile,
  onCreateCar,
  onDuplicateCar,
  onDeleteCar,
  onImportGarage,
  onOpenImportTuneCode,
  onOpenCatalog,
  onSaveAsTemplate,
  onMarkAutofillReviewed,
}) => {
  const dict = getDict(language);
  const { profile } = activeCar;
  const computedBounds = computeTuneBounds(profile);
  const activeTiers = inferUpgradeTiers(profile);
  const activeTrackLength: TrackLength = profile.trackLength ?? 'balanced';
  const activeBodyStyle: BodyStyle = inferBodyStyle(profile);

  const [importStatus, setImportStatus] = useState<{ type: 'ok' | 'err'; msg: string } | null>(null);
  const [pendingImportCars, setPendingImportCars] = useState<GarageCarEntry[] | null>(null);
  const [editedManualFields, setEditedManualFields] = useState<Set<string>>(() => new Set());
  const [templateSavedFlash, setTemplateSavedFlash] = useState(false);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    setEditedManualFields(new Set());
  }, [profile.id, activeCar.autofillNeedsReview]);

  const needsManualHighlight = (fieldKey: string) =>
    Boolean(activeCar.autofillNeedsReview) && !editedManualFields.has(fieldKey);

  const markManualEdited = (fieldKey: string) => {
    if (!activeCar.autofillNeedsReview) return;
    setEditedManualFields((prev) => {
      if (prev.has(fieldKey)) return prev;
      const next = new Set(prev);
      next.add(fieldKey);
      return next;
    });
  };

  const manualInputBorder = (fieldKey: string) =>
    needsManualHighlight(fieldKey)
      ? 'border-amber-500/65 bg-amber-500/[0.05]'
      : 'border-[#273244] bg-[#0E131B]';

  const patchProfile = (partial: Partial<CarProfile>, manualKey?: string) => {
    if (manualKey) markManualEdited(manualKey);
    onUpdateProfile({ ...profile, ...partial });
  };

  const patchUpgradeTier = <K extends keyof UpgradeTiers>(key: K, val: UpgradeTiers[K]) => {
    markManualEdited('adjustableParts');
    const nextTiers: UpgradeTiers = { ...activeTiers, [key]: val };
    const nextParts = deriveAdjustablePartsFromTiers(nextTiers);
    onUpdateProfile({
      ...profile,
      suspensionType: nextTiers.suspension,
      upgradeTiers: nextTiers,
      adjustableParts: nextParts,
    });
  };

  const handleExport = () => {
    const json = exportGarageJson(cars);
    const blob = new Blob([json], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `wheelman-lab-garage-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleImportFile = async (file: File | undefined) => {
    if (!file) return;
    if (file.size > MAX_IMPORT_JSON_BYTES) {
      setImportStatus({
        type: 'err',
        msg: 'File exceeds the 2 MB maximum safe import size.',
      });
      return;
    }
    try {
      const text = await file.text();
      const res = parseImportedGarageJson(text);
      if (!res.ok) {
        setImportStatus({ type: 'err', msg: res.error });
        return;
      }
      setPendingImportCars(res.cars);
    } catch {
      setImportStatus({
        type: 'err',
        msg: 'Could not read the selected garage backup file.',
      });
    }
  };

  const handleConfirmImportMode = (mode: ImportMode) => {
    if (!pendingImportCars) return;
    onImportGarage(pendingImportCars, mode);
    setImportStatus({
      type: 'ok',
      msg:
        mode === 'merge'
          ? `Merged ${pendingImportCars.length} vehicle${pendingImportCars.length === 1 ? '' : 's'} into your garage.`
          : `Replaced garage with ${pendingImportCars.length} vehicle${pendingImportCars.length === 1 ? '' : 's'}.`,
    });
    setPendingImportCars(null);
  };

  const suspUnlocked =
    activeTiers.suspension === 'Race' ||
    activeTiers.suspension === 'Rally' ||
    activeTiers.suspension === 'Drift' ||
    activeTiers.suspension === 'Offroad';

  return (
    <div className="max-w-6xl mx-auto p-4 lg:p-6 flex flex-col gap-5">
      {pendingImportCars && (
        <ImportModeModal
          pendingCars={pendingImportCars}
          language={language}
          onConfirm={handleConfirmImportMode}
          onCancel={() => setPendingImportCars(null)}
        />
      )}

      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="font-display text-xl font-bold text-slate-100">
            {dict.garageTitle}
          </h1>
          <p className="text-[13px] text-slate-300 mt-0.5">{dict.garageSubtitle}</p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <ActionTooltip text={dict.tipBrowseCatalog}>
            <button
              type="button"
              onClick={onOpenCatalog}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-md bg-cyan-500 hover:bg-cyan-400 text-[#0A0D12] text-xs font-bold transition-colors whitespace-nowrap"
            >
              <BookOpen className="w-3.5 h-3.5" aria-hidden="true" />
              <span>{dict.browseCatalogBtn}</span>
            </button>
          </ActionTooltip>

          <ActionTooltip text={dict.tipNewCar}>
            <button
              type="button"
              onClick={onCreateCar}
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-md border border-cyan-500/45 bg-cyan-500/10 text-cyan-200 hover:bg-cyan-500/20 text-xs font-semibold transition-colors whitespace-nowrap"
            >
              <Plus className="w-3.5 h-3.5" aria-hidden="true" />
              <span>{dict.newCustomCar}</span>
            </button>
          </ActionTooltip>

          <ActionTooltip text={dict.tipImportCode}>
            <button
              type="button"
              onClick={onOpenImportTuneCode}
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-md border border-cyan-500/40 bg-cyan-500/10 text-cyan-300 hover:bg-cyan-500/20 text-xs font-semibold transition-colors whitespace-nowrap"
            >
              <QrCode className="w-3.5 h-3.5" aria-hidden="true" />
              <span>{dict.importTuneCode}</span>
            </button>
          </ActionTooltip>

          <ActionTooltip text={dict.tipExportGarage}>
            <button
              type="button"
              onClick={handleExport}
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-md border border-[#273244] bg-[#121721] text-slate-200 hover:border-cyan-500/50 text-xs font-medium transition-colors whitespace-nowrap"
            >
              <Download className="w-3.5 h-3.5" aria-hidden="true" />
              <span>{dict.exportGarageJson}</span>
            </button>
          </ActionTooltip>

          <ActionTooltip text={dict.tipImportGarage}>
            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-md border border-[#273244] bg-[#121721] text-slate-200 hover:border-cyan-500/50 text-xs font-medium transition-colors whitespace-nowrap"
            >
              <Upload className="w-3.5 h-3.5" aria-hidden="true" />
              <span>{dict.importJson}</span>
            </button>
          </ActionTooltip>
          <input
            ref={fileInputRef}
            type="file"
            accept="application/json,.json"
            className="hidden"
            aria-label="Import Garage JSON File"
            onChange={(e) => {
              handleImportFile(e.target.files?.[0]);
              e.target.value = '';
            }}
          />
        </div>
      </div>

      {importStatus && (
        <div
          className={`rounded-md border px-3.5 py-2.5 text-[13px] ${
            importStatus.type === 'ok'
              ? 'border-emerald-500/40 bg-emerald-500/10 text-emerald-200'
              : 'border-red-500/40 bg-red-500/10 text-red-200'
          }`}
        >
          {importStatus.msg}
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
        {/* Left: Saved Garage Roster */}
        <section className="lg:col-span-4 bg-[#121721] border border-[#1F2937] rounded-lg overflow-hidden">
          <div className="px-4 py-3 border-b border-[#1F2937] flex items-center justify-between">
            <h2 className="text-[13px] font-semibold text-slate-100">
              {dict.savedVehicles} ({cars.length})
            </h2>
          </div>

          <div className="divide-y divide-[#1A2230] max-h-[720px] overflow-y-auto">
            {cars.map((entry) => {
              const p = entry.profile;
              const selected = p.id === profile.id;
              return (
                <div
                  key={p.id}
                  className={`p-3.5 transition-colors ${
                    selected ? 'bg-cyan-500/[0.09]' : 'hover:bg-[#161D2B]'
                  }`}
                >
                  <div className="flex items-start justify-between gap-2">
                    <button
                      type="button"
                      onClick={() => onSelectCar(p.id)}
                      className="text-left flex-1 min-w-0 focus-visible:outline-none focus-visible:text-cyan-300"
                    >
                      <div className="text-[13px] font-semibold text-slate-100 truncate flex items-center gap-1.5">
                        {entry.autofillNeedsReview && (
                          <span
                            className="w-2 h-2 rounded-full bg-amber-400 shrink-0"
                            title={dict.garageAutofillBannerTitle}
                          />
                        )}
                        <span className="truncate">
                          [{p.carClass}] {p.name}
                        </span>
                      </div>
                      <div className="text-xs text-slate-300 mt-0.5 font-mono-tabular">
                        {DISCIPLINE_META[p.discipline].shortLabel} · {p.drivetrain} ·{' '}
                        {formatQuantity(p.weightLbs, 'weight', units)} · {p.gearCount}-Spd {p.powertrain}
                      </div>
                    </button>

                    <div className="flex items-center gap-1 shrink-0">
                      <ActionTooltip text="Duplicate this vehicle profile and tune into a separate copy.">
                        <button
                          type="button"
                          onClick={() => onDuplicateCar(p.id)}
                          aria-label={`Duplicate ${p.name}`}
                          className="p-1.5 rounded text-slate-400 hover:text-cyan-300 hover:bg-[#1E2635] transition-colors"
                        >
                          <Copy className="w-3.5 h-3.5" aria-hidden="true" />
                        </button>
                      </ActionTooltip>
                      {cars.length > 1 && (
                        <ActionTooltip text="Delete this vehicle from your local garage.">
                          <button
                            type="button"
                            onClick={() => onDeleteCar(p.id)}
                            aria-label={`Delete ${p.name}`}
                            className="p-1.5 rounded text-slate-400 hover:text-red-400 hover:bg-[#1E2635] transition-colors"
                          >
                            <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                          </button>
                        </ActionTooltip>
                      )}
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </section>

        {/* Right: Active Vehicle Specification Editor */}
        <section className="lg:col-span-8 bg-[#121721] border border-[#1F2937] rounded-lg p-5 flex flex-col gap-5">
          <div className="border-b border-[#1F2937] pb-3 flex flex-wrap items-start justify-between gap-3">
            <div>
              <h2 className="font-display text-base font-bold text-slate-100">
                Active Build Specifications
              </h2>
              <p className="text-[13px] text-slate-300 mt-0.5">
                Enter your upgraded stats directly from Forza Horizon 6’s Garage or Upgrade screen.
              </p>
            </div>
            <ActionTooltip text={dict.tipSaveTemplate}>
              <button
                type="button"
                onClick={() => {
                  onSaveAsTemplate(activeCar);
                  setTemplateSavedFlash(true);
                  setTimeout(() => setTemplateSavedFlash(false), 1800);
                }}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md border border-[#273244] bg-[#0E131B] hover:border-cyan-500/50 text-slate-200 text-xs font-semibold transition-colors whitespace-nowrap shrink-0"
              >
                {templateSavedFlash ? (
                  <>
                    <Check className="w-3.5 h-3.5 text-emerald-400" aria-hidden="true" />
                    <span className="text-emerald-300">{dict.templateSavedLabel}</span>
                  </>
                ) : (
                  <>
                    <Bookmark className="w-3.5 h-3.5 text-cyan-400" aria-hidden="true" />
                    <span>{dict.saveAsTemplateBtn}</span>
                  </>
                )}
              </button>
            </ActionTooltip>
          </div>

          {activeCar.autofillNeedsReview && (
            <div
              role="status"
              className="rounded-md border border-amber-500/45 bg-amber-500/[0.08] px-4 py-3 flex flex-wrap items-center justify-between gap-3"
            >
              <div className="flex items-start gap-2.5 min-w-0 flex-1">
                <AlertTriangle
                  className="w-4 h-4 text-amber-400 shrink-0 mt-0.5"
                  aria-hidden="true"
                />
                <div className="text-xs leading-relaxed">
                  <div className="font-semibold text-amber-200">
                    {dict.garageAutofillBannerTitle}
                  </div>
                  <div className="text-amber-100/90 mt-0.5">
                    {dict.garageAutofillBannerBody}
                  </div>
                </div>
              </div>
              <ActionTooltip text="Clears the manual review highlight once you finish checking specs.">
                <button
                  type="button"
                  onClick={onMarkAutofillReviewed}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md border border-amber-400/50 bg-amber-500/20 hover:bg-amber-500/30 text-amber-100 text-xs font-semibold transition-colors whitespace-nowrap shrink-0"
                >
                  <Check className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>{dict.garageMarkVerifiedBtn}</span>
                </button>
              </ActionTooltip>
            </div>
          )}

          {/* Identity + Class + Discipline + Chassis Body Style + Track Length */}
          <div className="grid grid-cols-1 sm:grid-cols-12 gap-3.5 items-end">
            <div className="sm:col-span-4">
              <label htmlFor="car-name-input" className="block text-[13px] text-slate-300 mb-1">
                Vehicle Name
                {needsManualHighlight('name') && (
                  <span className="ml-1.5 text-[11px] font-mono-tabular font-semibold text-amber-300">
                    · {dict.manualFieldTag}
                  </span>
                )}
              </label>
              <input
                id="car-name-input"
                type="text"
                maxLength={80}
                value={profile.name}
                onChange={(e) =>
                  patchProfile(
                    { name: e.target.value.replace(/[\u0000-\u001F\u007F]/g, '').slice(0, 80) },
                    'name'
                  )
                }
                className={`w-full px-3 py-2 rounded-md border text-[13px] text-slate-100 focus:outline-none focus:border-cyan-500 ${manualInputBorder('name')}`}
              />
            </div>

            <div className="sm:col-span-3">
              <label htmlFor="car-class-select" className="block text-[13px] text-slate-300 mb-1">
                FH6 Class
              </label>
              <select
                id="car-class-select"
                value={profile.carClass}
                onChange={(e) => patchProfile({ carClass: e.target.value as CarClass })}
                className="w-full px-2.5 py-2 rounded-md bg-[#0E131B] border border-[#273244] text-[13px] font-mono-tabular text-slate-100 focus:outline-none focus:border-cyan-500"
              >
                {CAR_CLASSES_ORDERED.map((c) => (
                  <option key={c} value={c}>
                    {c} ({CAR_CLASS_PI_RANGE[c]})
                  </option>
                ))}
              </select>
            </div>

            <div className="sm:col-span-3">
              <label htmlFor="car-discipline-select" className="block text-[13px] text-slate-300 mb-1">
                Target Discipline
              </label>
              <select
                id="car-discipline-select"
                value={profile.discipline}
                onChange={(e) => patchProfile({ discipline: e.target.value as Discipline })}
                className="w-full px-2.5 py-2 rounded-md bg-[#0E131B] border border-[#273244] text-[13px] text-slate-100 focus:outline-none focus:border-cyan-500"
              >
                {(Object.keys(DISCIPLINE_META) as Discipline[]).map((key) => (
                  <option key={key} value={key}>
                    {DISCIPLINE_META[key].label}
                  </option>
                ))}
              </select>
            </div>

            <div className="sm:col-span-2">
              <label htmlFor="car-body-style" className="block text-[13px] text-slate-300 mb-1">
                {dict.bodyStyleLabel}
              </label>
              <select
                id="car-body-style"
                value={activeBodyStyle}
                onChange={(e) => patchProfile({ bodyStyle: e.target.value as BodyStyle })}
                className="w-full px-2 py-2 rounded-md bg-[#0E131B] border border-[#273244] text-[13px] text-slate-100 focus:outline-none focus:border-cyan-500"
              >
                {BODY_STYLES.map((bs) => (
                  <option key={bs} value={bs}>
                    {BODY_STYLE_META[bs].shortLabel}
                  </option>
                ))}
              </select>
            </div>

            {/* Track Length Selector */}
            <div className="sm:col-span-12">
              <div className="flex flex-wrap items-center justify-between gap-2 mb-1.5">
                <span className="text-[13px] text-slate-300 font-medium">
                  {dict.trackLengthLabel}
                </span>
                <span className="text-xs text-slate-400">
                  {TRACK_LENGTH_META[activeTrackLength].description}
                </span>
              </div>
              <div
                role="group"
                aria-label={dict.trackLengthLabel}
                className="grid grid-cols-3 gap-2"
              >
                {TRACK_LENGTHS.map((len) => {
                  const active = activeTrackLength === len;
                  return (
                    <button
                      key={len}
                      type="button"
                      aria-pressed={active}
                      onClick={() => patchProfile({ trackLength: len })}
                      className={`px-3 py-2 rounded-md border text-xs font-semibold transition-colors whitespace-nowrap ${
                        active
                          ? 'border-cyan-500/60 bg-cyan-500/15 text-cyan-200'
                          : 'border-[#273244] bg-[#0E131B] text-slate-300 hover:border-slate-600 hover:text-slate-100'
                      }`}
                    >
                      {TRACK_LENGTH_META[len].label}
                    </button>
                  );
                })}
              </div>
            </div>
          </div>

          {/* Core Physics Inputs Grid */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3.5 items-start">
            <div>
              <label
                htmlFor="car-weight"
                className="flex items-baseline justify-between gap-1 text-[13px] text-slate-300 mb-1 min-w-0"
              >
                <span className="truncate">Weight ({getUnitLabel('weight', units)})</span>
                {needsManualHighlight('weightLbs') && (
                  <span className="text-[11px] font-mono-tabular font-semibold text-amber-300 shrink-0">
                    · {dict.manualFieldTag}
                  </span>
                )}
              </label>
              <NumericInput
                id="car-weight"
                value={Math.round(toDisplayValue(profile.weightLbs, 'weight', units))}
                min={Math.round(toDisplayValue(250, 'weight', units))}
                max={Math.round(toDisplayValue(18000, 'weight', units))}
                decimals={0}
                onCommit={(val) =>
                  patchProfile(
                    { weightLbs: Math.round(fromDisplayValue(val, 'weight', units)) },
                    'weightLbs'
                  )
                }
                className={`w-full px-2.5 py-2 rounded-md border text-[13px] font-mono-tabular text-slate-100 focus:outline-none focus:border-cyan-500 ${manualInputBorder('weightLbs')}`}
              />
            </div>

            <div>
              <label
                htmlFor="car-front-weight"
                className="flex items-baseline justify-between gap-1 text-[13px] text-slate-300 mb-1 min-w-0"
              >
                <span className="truncate">Front Wt % (R{100 - profile.frontWeightPct}%)</span>
                {needsManualHighlight('frontWeightPct') && (
                  <span className="text-[11px] font-mono-tabular font-semibold text-amber-300 shrink-0">
                    · {dict.manualFieldTag}
                  </span>
                )}
              </label>
              <NumericInput
                id="car-front-weight"
                value={profile.frontWeightPct}
                min={30}
                max={70}
                decimals={0}
                onCommit={(val) => patchProfile({ frontWeightPct: Math.round(val) }, 'frontWeightPct')}
                className={`w-full px-2.5 py-2 rounded-md border text-[13px] font-mono-tabular text-slate-100 focus:outline-none focus:border-cyan-500 ${manualInputBorder('frontWeightPct')}`}
              />
            </div>

            <div>
              <label htmlFor="car-hp" className="block text-[13px] text-slate-300 mb-1">
                Power ({getUnitLabel('power', units)})
              </label>
              <NumericInput
                id="car-hp"
                value={Math.round(toDisplayValue(profile.horsepower, 'power', units))}
                min={3}
                max={3500}
                decimals={0}
                onCommit={(val) =>
                  patchProfile({
                    horsepower: Math.round(fromDisplayValue(val, 'power', units)),
                  })
                }
                className="w-full px-2.5 py-2 rounded-md bg-[#0E131B] border border-[#273244] text-[13px] font-mono-tabular text-slate-100 focus:outline-none focus:border-cyan-500"
              />
            </div>

            <div>
              <label htmlFor="car-torque" className="block text-[13px] text-slate-300 mb-1">
                Torque ({getUnitLabel('torque', units)})
              </label>
              <NumericInput
                id="car-torque"
                value={Math.round(toDisplayValue(profile.torqueLbFt, 'torque', units))}
                min={4}
                max={3500}
                decimals={0}
                onCommit={(val) =>
                  patchProfile({
                    torqueLbFt: Math.round(fromDisplayValue(val, 'torque', units)),
                  })
                }
                className="w-full px-2.5 py-2 rounded-md bg-[#0E131B] border border-[#273244] text-[13px] font-mono-tabular text-slate-100 focus:outline-none focus:border-cyan-500"
              />
            </div>

            <div>
              <label htmlFor="car-redline" className="block text-[13px] text-slate-300 mb-1">
                Redline RPM
              </label>
              <NumericInput
                id="car-redline"
                value={profile.redlineRpm}
                min={2000}
                max={25000}
                decimals={0}
                onCommit={(val) => patchProfile({ redlineRpm: Math.round(val) })}
                className="w-full px-2.5 py-2 rounded-md bg-[#0E131B] border border-[#273244] text-[13px] font-mono-tabular text-slate-100 focus:outline-none focus:border-cyan-500"
              />
            </div>

            <div>
              <label htmlFor="car-peak-rpm" className="block text-[13px] text-slate-300 mb-1">
                Peak Power RPM
              </label>
              <NumericInput
                id="car-peak-rpm"
                value={profile.peakPowerRpm}
                min={1500}
                max={25000}
                decimals={0}
                onCommit={(val) => patchProfile({ peakPowerRpm: Math.round(val) })}
                className="w-full px-2.5 py-2 rounded-md bg-[#0E131B] border border-[#273244] text-[13px] font-mono-tabular text-slate-100 focus:outline-none focus:border-cyan-500"
              />
            </div>

            <div>
              <label htmlFor="car-drivetrain" className="block text-[13px] text-slate-300 mb-1">
                Drivetrain
              </label>
              <select
                id="car-drivetrain"
                value={profile.drivetrain}
                onChange={(e) => patchProfile({ drivetrain: e.target.value as Drivetrain })}
                className="w-full px-2.5 py-2 rounded-md bg-[#0E131B] border border-[#273244] text-[13px] text-slate-100 focus:outline-none focus:border-cyan-500"
              >
                {DRIVETRAINS.map((d) => (
                  <option key={d} value={d}>
                    {d}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label htmlFor="car-powertrain" className="block text-[13px] text-slate-300 mb-1">
                Powertrain
              </label>
              <select
                id="car-powertrain"
                value={profile.powertrain}
                onChange={(e) => patchProfile({ powertrain: e.target.value as Powertrain })}
                className="w-full px-2.5 py-2 rounded-md bg-[#0E131B] border border-[#273244] text-[13px] text-slate-100 focus:outline-none focus:border-cyan-500"
              >
                {POWERTRAINS.map((pt) => (
                  <option key={pt} value={pt}>
                    {pt}
                  </option>
                ))}
              </select>
            </div>

            <div className="col-span-2 sm:col-span-2">
              <label
                htmlFor="car-gears"
                className="block text-[13px] text-slate-300 mb-1 whitespace-nowrap"
              >
                Transmission Gears
                {needsManualHighlight('gearCount') && (
                  <span className="ml-1.5 text-[11px] font-mono-tabular font-semibold text-amber-300">
                    · {dict.manualFieldTag}
                  </span>
                )}
              </label>
              <select
                id="car-gears"
                value={profile.gearCount}
                onChange={(e) =>
                  patchProfile({ gearCount: Number.parseInt(e.target.value, 10) }, 'gearCount')
                }
                className={`w-full px-2.5 py-2 rounded-md border text-[13px] font-mono-tabular text-slate-100 focus:outline-none focus:border-cyan-500 ${manualInputBorder('gearCount')}`}
              >
                {[1, 2, 3, 4, 5, 6, 7, 8, 9, 10].map((n) => (
                  <option key={n} value={n}>
                    {n}-Speed
                  </option>
                ))}
              </select>
            </div>

            <div className="col-span-2 sm:col-span-2">
              <label
                htmlFor="car-tire-compound"
                className="block text-[13px] text-slate-300 mb-1 whitespace-nowrap"
              >
                Tire Compound
                {needsManualHighlight('tireCompound') && (
                  <span className="ml-1.5 text-[11px] font-mono-tabular font-semibold text-amber-300">
                    · {dict.manualFieldTag}
                  </span>
                )}
              </label>
              <select
                id="car-tire-compound"
                value={profile.tireCompound}
                onChange={(e) =>
                  patchProfile({ tireCompound: e.target.value as TireCompound }, 'tireCompound')
                }
                className={`w-full px-2.5 py-2 rounded-md border text-[13px] text-slate-100 focus:outline-none focus:border-cyan-500 ${manualInputBorder('tireCompound')}`}
              >
                {TIRE_COMPOUNDS.map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </select>
              {(profile.stockTireLabel || profile.frontTireSize || profile.rearTireSize) && (
                <div
                  className="mt-1 text-[11px] font-mono-tabular text-slate-400 truncate"
                  title={[
                    profile.stockTireLabel ? `Stock: ${profile.stockTireLabel}` : null,
                    profile.frontTireSize && profile.rearTireSize
                      ? profile.frontTireSize === profile.rearTireSize
                        ? `${profile.frontTireSize} F/R`
                        : `${profile.frontTireSize} F · ${profile.rearTireSize} R`
                      : profile.frontTireSize ?? profile.rearTireSize ?? null,
                  ]
                    .filter(Boolean)
                    .join(' · ')}
                >
                  Factory:{' '}
                  {[
                    profile.stockTireLabel,
                    profile.frontTireSize && profile.rearTireSize
                      ? profile.frontTireSize === profile.rearTireSize
                        ? `${profile.frontTireSize} F/R`
                        : `${profile.frontTireSize} F · ${profile.rearTireSize} R`
                      : profile.frontTireSize ?? profile.rearTireSize ?? null,
                  ]
                    .filter(Boolean)
                    .join(' · ')}
                </div>
              )}
            </div>
          </div>

          {/* Installed Forza Upgrade Tiers (Granular FH6 Unlock Rules) */}
          <div className="pt-4 border-t border-[#1F2937]">
            <div className="flex flex-wrap items-baseline justify-between gap-2 mb-3">
              <h3 className="text-[13px] font-semibold text-slate-100">
                {dict.upgradeTiersHeading}
                {needsManualHighlight('adjustableParts') && (
                  <span className="ml-1.5 text-[11px] font-mono-tabular font-semibold text-amber-300">
                    · {dict.manualFieldTag}
                  </span>
                )}
              </h3>
              <span className="text-xs text-slate-400">
                {dict.upgradeTiersSub}
              </span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
              {/* Suspension Tier */}
              <div
                className={`rounded-md border p-3 flex flex-col justify-between ${
                  needsManualHighlight('adjustableParts')
                    ? 'border-amber-500/50 bg-amber-500/[0.04]'
                    : 'border-[#1F2937] bg-[#0E131B]'
                }`}
              >
                <label htmlFor="tier-suspension" className="block text-xs font-semibold text-slate-200 mb-1.5">
                  Suspension
                </label>
                <select
                  id="tier-suspension"
                  value={activeTiers.suspension}
                  onChange={(e) =>
                    patchUpgradeTier('suspension', e.target.value as UpgradeTiers['suspension'])
                  }
                  className="w-full px-2.5 py-1.5 rounded bg-[#121721] border border-[#273244] text-[13px] text-slate-100 focus:outline-none focus:border-cyan-500"
                >
                  {SUSPENSION_TIERS.map((t) => (
                    <option key={t} value={t}>
                      {t} Suspension
                    </option>
                  ))}
                </select>
                <div
                  className={`mt-1.5 text-[11px] font-mono-tabular truncate ${
                    suspUnlocked ? 'text-cyan-300' : 'text-slate-400'
                  }`}
                >
                  {suspUnlocked ? 'Align · Springs · Damping' : 'Locked'}
                </div>
                {profile.stockSuspensionLabel && (
                  <div
                    className="mt-1 text-[11px] font-mono-tabular text-slate-400 truncate"
                    title={`Factory: ${profile.stockSuspensionLabel}`}
                  >
                    Factory: {profile.stockSuspensionLabel.replace(/\s+and\s+/i, ' & ')}
                  </div>
                )}
              </div>

              {/* Antiroll Bars Tier */}
              <div
                className={`rounded-md border p-3 flex flex-col justify-between ${
                  needsManualHighlight('adjustableParts')
                    ? 'border-amber-500/50 bg-amber-500/[0.04]'
                    : 'border-[#1F2937] bg-[#0E131B]'
                }`}
              >
                <label htmlFor="tier-arbs" className="block text-xs font-semibold text-slate-200 mb-1.5">
                  Antiroll Bars
                </label>
                <select
                  id="tier-arbs"
                  value={activeTiers.arbs}
                  onChange={(e) =>
                    patchUpgradeTier('arbs', e.target.value as UpgradeTiers['arbs'])
                  }
                  className="w-full px-2.5 py-1.5 rounded bg-[#121721] border border-[#273244] text-[13px] text-slate-100 focus:outline-none focus:border-cyan-500"
                >
                  {ARB_TIERS.map((t) => (
                    <option key={t} value={t}>
                      {t} ARBs
                    </option>
                  ))}
                </select>
                <div
                  className={`mt-1.5 text-[11px] font-mono-tabular truncate ${
                    activeTiers.arbs === 'Race' ? 'text-cyan-300' : 'text-slate-400'
                  }`}
                >
                  {activeTiers.arbs === 'Race' ? 'Front & Rear ARBs' : 'Locked'}
                </div>
              </div>

              {/* Transmission Tier */}
              <div
                className={`rounded-md border p-3 flex flex-col justify-between ${
                  needsManualHighlight('adjustableParts')
                    ? 'border-amber-500/50 bg-amber-500/[0.04]'
                    : 'border-[#1F2937] bg-[#0E131B]'
                }`}
              >
                <label htmlFor="tier-transmission" className="block text-xs font-semibold text-slate-200 mb-1.5">
                  Transmission
                </label>
                <select
                  id="tier-transmission"
                  value={activeTiers.transmission}
                  onChange={(e) =>
                    patchUpgradeTier(
                      'transmission',
                      e.target.value as UpgradeTiers['transmission']
                    )
                  }
                  className="w-full px-2.5 py-1.5 rounded bg-[#121721] border border-[#273244] text-[13px] text-slate-100 focus:outline-none focus:border-cyan-500"
                >
                  {TRANSMISSION_TIERS.map((t) => (
                    <option key={t} value={t}>
                      {t} Transmission
                    </option>
                  ))}
                </select>
                <div
                  className={`mt-1.5 text-[11px] font-mono-tabular truncate ${
                    activeTiers.transmission === 'Race'
                      ? 'text-cyan-300'
                      : activeTiers.transmission === 'Sport'
                      ? 'text-amber-300'
                      : 'text-slate-400'
                  }`}
                >
                  {describeTransmissionUnlock(activeTiers.transmission)}
                </div>
              </div>

              {/* Brakes Tier */}
              <div
                className={`rounded-md border p-3 flex flex-col justify-between ${
                  needsManualHighlight('adjustableParts')
                    ? 'border-amber-500/50 bg-amber-500/[0.04]'
                    : 'border-[#1F2937] bg-[#0E131B]'
                }`}
              >
                <label htmlFor="tier-brakes" className="block text-xs font-semibold text-slate-200 mb-1.5">
                  Brakes
                </label>
                <select
                  id="tier-brakes"
                  value={activeTiers.brakes}
                  onChange={(e) =>
                    patchUpgradeTier('brakes', e.target.value as UpgradeTiers['brakes'])
                  }
                  className="w-full px-2.5 py-1.5 rounded bg-[#121721] border border-[#273244] text-[13px] text-slate-100 focus:outline-none focus:border-cyan-500"
                >
                  {BRAKE_TIERS.map((t) => (
                    <option key={t} value={t}>
                      {t} Brakes
                    </option>
                  ))}
                </select>
                <div
                  className={`mt-1.5 text-[11px] font-mono-tabular truncate ${
                    activeTiers.brakes === 'Race' ? 'text-cyan-300' : 'text-slate-400'
                  }`}
                >
                  {activeTiers.brakes === 'Race' ? 'Balance & Pressure' : 'Locked'}
                </div>
              </div>

              {/* Differential Tier */}
              <div
                className={`rounded-md border p-3 flex flex-col justify-between ${
                  needsManualHighlight('adjustableParts')
                    ? 'border-amber-500/50 bg-amber-500/[0.04]'
                    : 'border-[#1F2937] bg-[#0E131B]'
                }`}
              >
                <label htmlFor="tier-diff" className="block text-xs font-semibold text-slate-200 mb-1.5">
                  Differential
                </label>
                <select
                  id="tier-diff"
                  value={activeTiers.diff}
                  onChange={(e) =>
                    patchUpgradeTier('diff', e.target.value as UpgradeTiers['diff'])
                  }
                  className="w-full px-2.5 py-1.5 rounded bg-[#121721] border border-[#273244] text-[13px] text-slate-100 focus:outline-none focus:border-cyan-500"
                >
                  {DIFF_TIERS.map((t) => (
                    <option key={t} value={t}>
                      {t} Diff
                    </option>
                  ))}
                </select>
                <div
                  className={`mt-1.5 text-[11px] font-mono-tabular truncate ${
                    activeTiers.diff === 'Stock'
                      ? 'text-slate-400'
                      : activeTiers.diff === 'Sport' && profile.drivetrain === 'AWD'
                      ? 'text-amber-300'
                      : 'text-cyan-300'
                  }`}
                >
                  {describeDiffUnlock(activeTiers.diff, profile.drivetrain === 'AWD')}
                </div>
              </div>

              {/* Front & Rear Aero Tiers */}
              <div
                className={`rounded-md border p-3 flex flex-col justify-between ${
                  needsManualHighlight('adjustableParts')
                    ? 'border-amber-500/50 bg-amber-500/[0.04]'
                    : 'border-[#1F2937] bg-[#0E131B]'
                }`}
              >
                <span className="block text-xs font-semibold text-slate-200 mb-1.5">
                  Front &amp; Rear Aero
                </span>
                <div className="grid grid-cols-2 gap-2">
                  <select
                    aria-label="Front Aero Upgrade"
                    value={activeTiers.aeroFront}
                    onChange={(e) =>
                      patchUpgradeTier('aeroFront', e.target.value as UpgradeTiers['aeroFront'])
                    }
                    className="w-full px-2 py-1.5 rounded bg-[#121721] border border-[#273244] text-xs text-slate-100 focus:outline-none focus:border-cyan-500"
                  >
                    {AERO_TIERS.map((t) => (
                      <option key={t} value={t}>
                        F: {t === 'Forza' ? 'Forza Aero' : 'Stock'}
                      </option>
                    ))}
                  </select>
                  <select
                    aria-label="Rear Aero Upgrade"
                    value={activeTiers.aeroRear}
                    onChange={(e) =>
                      patchUpgradeTier('aeroRear', e.target.value as UpgradeTiers['aeroRear'])
                    }
                    className="w-full px-2 py-1.5 rounded bg-[#121721] border border-[#273244] text-xs text-slate-100 focus:outline-none focus:border-cyan-500"
                  >
                    {AERO_TIERS.map((t) => (
                      <option key={t} value={t}>
                        R: {t === 'Forza' ? 'Forza Aero' : 'Stock'}
                      </option>
                    ))}
                  </select>
                </div>
                <div
                  className={`mt-1.5 text-[11px] font-mono-tabular truncate ${
                    activeTiers.aeroFront === 'Forza' || activeTiers.aeroRear === 'Forza'
                      ? 'text-cyan-300'
                      : 'text-slate-400'
                  }`}
                >
                  {activeTiers.aeroFront === 'Forza' && activeTiers.aeroRear === 'Forza'
                    ? 'F + R Adjustable'
                    : activeTiers.aeroFront === 'Forza'
                    ? 'Front Only'
                    : activeTiers.aeroRear === 'Forza'
                    ? 'Rear Only'
                    : 'Locked'}
                </div>
              </div>
            </div>
          </div>

          {/* Always-Visible Exact In-Game Min/Max Slider Bounds — Grouped in Exact FH6 Tab Order */}
          <div className="pt-4 border-t border-[#1F2937] flex flex-col gap-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <h3 className="text-[13px] font-semibold text-slate-100">
                  {dict.customBoundsHeading}
                  {needsManualHighlight('customBounds') && (
                    <span className="ml-1.5 text-[11px] font-mono-tabular font-semibold text-amber-300">
                      · {dict.manualFieldTag}
                    </span>
                  )}
                </h3>
                <p className="text-xs text-slate-400 mt-0.5">
                  {dict.customBoundsSub}
                </p>
              </div>

              <label className="inline-flex items-center gap-2 text-[13px] text-slate-200 cursor-pointer shrink-0">
                <input
                  type="checkbox"
                  checked={profile.customBoundsEnabled}
                  onChange={(e) =>
                    patchProfile(
                      {
                        customBoundsEnabled: e.target.checked,
                        customBounds: profile.customBounds ?? computedBounds,
                      },
                      'customBounds'
                    )
                  }
                  className="rounded border-slate-600 bg-[#121721] text-cyan-500 focus:ring-cyan-500"
                />
                <span>{dict.enableExactBounds}</span>
              </label>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-12 gap-3.5">
              {/* Group 1: FH6 Tab 5 — Springs & Ride Height */}
              <div className="lg:col-span-8 rounded-md border border-[#1F2937] bg-[#0E131B] p-3.5 flex flex-col gap-3">
                <div className="text-xs font-semibold text-cyan-300 border-b border-[#1F2937] pb-1.5">
                  FH6 Tab 5 · Springs &amp; Ride Height
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
                  {/* Front Springs */}
                  <div>
                    <div className="text-slate-300 mb-1">
                      Front Springs ({getUnitLabel('spring', units)})
                    </div>
                    <div className="flex items-center gap-2">
                      <NumericInput
                        disabled={!profile.customBoundsEnabled}
                        ariaLabel="Front Spring Min"
                        value={Math.round(toDisplayValue(computedBounds.springFront.min, 'spring', units))}
                        min={10}
                        max={4000}
                        decimals={0}
                        onCommit={(val) => {
                          const v = fromDisplayValue(val, 'spring', units);
                          patchProfile(
                            {
                              customBounds: {
                                ...computedBounds,
                                springFront: { ...computedBounds.springFront, min: Math.round(v) },
                              },
                            },
                            'customBounds'
                          );
                        }}
                        className="w-full px-2.5 py-1.5 rounded bg-[#121721] border border-[#273244] text-[13px] font-mono-tabular text-slate-100 disabled:opacity-50 focus:outline-none focus:border-cyan-500"
                      />
                      <span className="text-slate-400">–</span>
                      <NumericInput
                        disabled={!profile.customBoundsEnabled}
                        ariaLabel="Front Spring Max"
                        value={Math.round(toDisplayValue(computedBounds.springFront.max, 'spring', units))}
                        min={20}
                        max={5000}
                        decimals={0}
                        onCommit={(val) => {
                          const v = fromDisplayValue(val, 'spring', units);
                          patchProfile(
                            {
                              customBounds: {
                                ...computedBounds,
                                springFront: { ...computedBounds.springFront, max: Math.round(v) },
                              },
                            },
                            'customBounds'
                          );
                        }}
                        className="w-full px-2.5 py-1.5 rounded bg-[#121721] border border-[#273244] text-[13px] font-mono-tabular text-slate-100 disabled:opacity-50 focus:outline-none focus:border-cyan-500"
                      />
                    </div>
                  </div>

                  {/* Rear Springs */}
                  <div>
                    <div className="text-slate-300 mb-1">
                      Rear Springs ({getUnitLabel('spring', units)})
                    </div>
                    <div className="flex items-center gap-2">
                      <NumericInput
                        disabled={!profile.customBoundsEnabled}
                        ariaLabel="Rear Spring Min"
                        value={Math.round(toDisplayValue(computedBounds.springRear.min, 'spring', units))}
                        min={10}
                        max={4000}
                        decimals={0}
                        onCommit={(val) => {
                          const v = fromDisplayValue(val, 'spring', units);
                          patchProfile(
                            {
                              customBounds: {
                                ...computedBounds,
                                springRear: { ...computedBounds.springRear, min: Math.round(v) },
                              },
                            },
                            'customBounds'
                          );
                        }}
                        className="w-full px-2.5 py-1.5 rounded bg-[#121721] border border-[#273244] text-[13px] font-mono-tabular text-slate-100 disabled:opacity-50 focus:outline-none focus:border-cyan-500"
                      />
                      <span className="text-slate-400">–</span>
                      <NumericInput
                        disabled={!profile.customBoundsEnabled}
                        ariaLabel="Rear Spring Max"
                        value={Math.round(toDisplayValue(computedBounds.springRear.max, 'spring', units))}
                        min={20}
                        max={5000}
                        decimals={0}
                        onCommit={(val) => {
                          const v = fromDisplayValue(val, 'spring', units);
                          patchProfile(
                            {
                              customBounds: {
                                ...computedBounds,
                                springRear: { ...computedBounds.springRear, max: Math.round(v) },
                              },
                            },
                            'customBounds'
                          );
                        }}
                        className="w-full px-2.5 py-1.5 rounded bg-[#121721] border border-[#273244] text-[13px] font-mono-tabular text-slate-100 disabled:opacity-50 focus:outline-none focus:border-cyan-500"
                      />
                    </div>
                  </div>

                  {/* Front Ride Height */}
                  <div>
                    <div className="text-slate-300 mb-1">
                      Front Ride Height ({getUnitLabel('rideHeight', units)})
                    </div>
                    <div className="flex items-center gap-2">
                      <NumericInput
                        disabled={!profile.customBoundsEnabled}
                        ariaLabel="Front Ride Height Min"
                        value={Number(toDisplayValue(computedBounds.rideHeightFront.min, 'rideHeight', units).toFixed(1))}
                        min={1}
                        max={50}
                        decimals={1}
                        onCommit={(val) => {
                          const v = fromDisplayValue(val, 'rideHeight', units);
                          patchProfile(
                            {
                              customBounds: {
                                ...computedBounds,
                                rideHeightFront: { ...computedBounds.rideHeightFront, min: v },
                              },
                            },
                            'customBounds'
                          );
                        }}
                        className="w-full px-2.5 py-1.5 rounded bg-[#121721] border border-[#273244] text-[13px] font-mono-tabular text-slate-100 disabled:opacity-50 focus:outline-none focus:border-cyan-500"
                      />
                      <span className="text-slate-400">–</span>
                      <NumericInput
                        disabled={!profile.customBoundsEnabled}
                        ariaLabel="Front Ride Height Max"
                        value={Number(toDisplayValue(computedBounds.rideHeightFront.max, 'rideHeight', units).toFixed(1))}
                        min={1}
                        max={60}
                        decimals={1}
                        onCommit={(val) => {
                          const v = fromDisplayValue(val, 'rideHeight', units);
                          patchProfile(
                            {
                              customBounds: {
                                ...computedBounds,
                                rideHeightFront: { ...computedBounds.rideHeightFront, max: v },
                              },
                            },
                            'customBounds'
                          );
                        }}
                        className="w-full px-2.5 py-1.5 rounded bg-[#121721] border border-[#273244] text-[13px] font-mono-tabular text-slate-100 disabled:opacity-50 focus:outline-none focus:border-cyan-500"
                      />
                    </div>
                  </div>

                  {/* Rear Ride Height */}
                  <div>
                    <div className="text-slate-300 mb-1">
                      Rear Ride Height ({getUnitLabel('rideHeight', units)})
                    </div>
                    <div className="flex items-center gap-2">
                      <NumericInput
                        disabled={!profile.customBoundsEnabled}
                        ariaLabel="Rear Ride Height Min"
                        value={Number(toDisplayValue(computedBounds.rideHeightRear.min, 'rideHeight', units).toFixed(1))}
                        min={1}
                        max={50}
                        decimals={1}
                        onCommit={(val) => {
                          const v = fromDisplayValue(val, 'rideHeight', units);
                          patchProfile(
                            {
                              customBounds: {
                                ...computedBounds,
                                rideHeightRear: { ...computedBounds.rideHeightRear, min: v },
                              },
                            },
                            'customBounds'
                          );
                        }}
                        className="w-full px-2.5 py-1.5 rounded bg-[#121721] border border-[#273244] text-[13px] font-mono-tabular text-slate-100 disabled:opacity-50 focus:outline-none focus:border-cyan-500"
                      />
                      <span className="text-slate-400">–</span>
                      <NumericInput
                        disabled={!profile.customBoundsEnabled}
                        ariaLabel="Rear Ride Height Max"
                        value={Number(toDisplayValue(computedBounds.rideHeightRear.max, 'rideHeight', units).toFixed(1))}
                        min={1}
                        max={60}
                        decimals={1}
                        onCommit={(val) => {
                          const v = fromDisplayValue(val, 'rideHeight', units);
                          patchProfile(
                            {
                              customBounds: {
                                ...computedBounds,
                                rideHeightRear: { ...computedBounds.rideHeightRear, max: v },
                              },
                            },
                            'customBounds'
                          );
                        }}
                        className="w-full px-2.5 py-1.5 rounded bg-[#121721] border border-[#273244] text-[13px] font-mono-tabular text-slate-100 disabled:opacity-50 focus:outline-none focus:border-cyan-500"
                      />
                    </div>
                  </div>
                </div>
              </div>

              {/* Group 2: FH6 Tab 7 — Aero Downforce */}
              <div className="lg:col-span-4 rounded-md border border-[#1F2937] bg-[#0E131B] p-3.5 flex flex-col gap-3">
                <div className="text-xs font-semibold text-cyan-300 border-b border-[#1F2937] pb-1.5">
                  FH6 Tab 7 · Aero Downforce
                </div>
                <div className="flex flex-col gap-3 text-xs">
                  {/* Front Aero */}
                  <div>
                    <div className="text-slate-300 mb-1">
                      Front Downforce ({getUnitLabel('aero', units)})
                    </div>
                    <div className="flex items-center gap-2">
                      <NumericInput
                        disabled={!profile.customBoundsEnabled}
                        ariaLabel="Front Aero Min"
                        value={Math.round(toDisplayValue(computedBounds.aeroFront.min, 'aero', units))}
                        min={0}
                        max={2000}
                        decimals={0}
                        onCommit={(val) => {
                          const v = fromDisplayValue(val, 'aero', units);
                          patchProfile(
                            {
                              customBounds: {
                                ...computedBounds,
                                aeroFront: { ...computedBounds.aeroFront, min: Math.round(v) },
                              },
                            },
                            'customBounds'
                          );
                        }}
                        className="w-full px-2.5 py-1.5 rounded bg-[#121721] border border-[#273244] text-[13px] font-mono-tabular text-slate-100 disabled:opacity-50 focus:outline-none focus:border-cyan-500"
                      />
                      <span className="text-slate-400">–</span>
                      <NumericInput
                        disabled={!profile.customBoundsEnabled}
                        ariaLabel="Front Aero Max"
                        value={Math.round(toDisplayValue(computedBounds.aeroFront.max, 'aero', units))}
                        min={10}
                        max={2500}
                        decimals={0}
                        onCommit={(val) => {
                          const v = fromDisplayValue(val, 'aero', units);
                          patchProfile(
                            {
                              customBounds: {
                                ...computedBounds,
                                aeroFront: { ...computedBounds.aeroFront, max: Math.round(v) },
                              },
                            },
                            'customBounds'
                          );
                        }}
                        className="w-full px-2.5 py-1.5 rounded bg-[#121721] border border-[#273244] text-[13px] font-mono-tabular text-slate-100 disabled:opacity-50 focus:outline-none focus:border-cyan-500"
                      />
                    </div>
                  </div>

                  {/* Rear Aero */}
                  <div>
                    <div className="text-slate-300 mb-1">
                      Rear Downforce ({getUnitLabel('aero', units)})
                    </div>
                    <div className="flex items-center gap-2">
                      <NumericInput
                        disabled={!profile.customBoundsEnabled}
                        ariaLabel="Rear Aero Min"
                        value={Math.round(toDisplayValue(computedBounds.aeroRear.min, 'aero', units))}
                        min={0}
                        max={2500}
                        decimals={0}
                        onCommit={(val) => {
                          const v = fromDisplayValue(val, 'aero', units);
                          patchProfile(
                            {
                              customBounds: {
                                ...computedBounds,
                                aeroRear: { ...computedBounds.aeroRear, min: Math.round(v) },
                              },
                            },
                            'customBounds'
                          );
                        }}
                        className="w-full px-2.5 py-1.5 rounded bg-[#121721] border border-[#273244] text-[13px] font-mono-tabular text-slate-100 disabled:opacity-50 focus:outline-none focus:border-cyan-500"
                      />
                      <span className="text-slate-400">–</span>
                      <NumericInput
                        disabled={!profile.customBoundsEnabled}
                        ariaLabel="Rear Aero Max"
                        value={Math.round(toDisplayValue(computedBounds.aeroRear.max, 'aero', units))}
                        min={10}
                        max={3000}
                        decimals={0}
                        onCommit={(val) => {
                          const v = fromDisplayValue(val, 'aero', units);
                          patchProfile(
                            {
                              customBounds: {
                                ...computedBounds,
                                aeroRear: { ...computedBounds.aeroRear, max: Math.round(v) },
                              },
                            },
                            'customBounds'
                          );
                        }}
                        className="w-full px-2.5 py-1.5 rounded bg-[#121721] border border-[#273244] text-[13px] font-mono-tabular text-slate-100 disabled:opacity-50 focus:outline-none focus:border-cyan-500"
                      />
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </section>
      </div>
    </div>
  );
};
