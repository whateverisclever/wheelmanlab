import React, { useMemo, useState } from 'react';
import {
  Check,
  ClipboardList,
  Compass,
  Gamepad2,
  History,
  ShieldCheck,
  Sliders,
  Sparkles,
  Undo2,
} from 'lucide-react';
import {
  CarProfile,
  DISCIPLINE_META,
  InputDevice,
  LanguageCode,
  SavedDynoRun,
  TRACK_LENGTH_META,
  TuneChangeRecord,
  TuneSettings,
  UnitSystem,
} from '../types/tuning';
import { getDict } from '../i18n/translations';
import { generateBaselineTune } from '../engine/baselineGenerator';
import { analyzeTune } from '../engine/physicsEngine';
import { computeTuneDiffs } from '../engine/tuneDiff';
import { QuantityType, formatQuantity } from '../engine/units';
import { QuickCopySheetModal } from './QuickCopySheetModal';
import { ActionTooltip } from './ActionTooltip';

interface Props {
  profile: CarProfile;
  currentTune: TuneSettings;
  stockTune: TuneSettings;
  units: UnitSystem;
  language: LanguageCode;
  inputDevice: InputDevice;
  latestDynoRun?: SavedDynoRun;
  changeLog: TuneChangeRecord[];
  onChangeInputDevice: (device: InputDevice) => void;
  onApplyBaseline: (tune: TuneSettings, alsoSaveCheckpoint: boolean) => void;
  onUndoLastChange: () => void;
}

interface DiffRow {
  category: string;
  label: string;
  before: string;
  after: string;
  changed: boolean;
}

const SCALAR_FIELDS: {
  key: Exclude<keyof TuneSettings, 'gears'>;
  category: string;
  label: string;
  quantity: QuantityType;
}[] = [
  { key: 'tirePressureFront', category: 'Tires', label: 'Front Pressure', quantity: 'pressure' },
  { key: 'tirePressureRear', category: 'Tires', label: 'Rear Pressure', quantity: 'pressure' },
  { key: 'finalDrive', category: 'Gearing', label: 'Final Drive', quantity: 'ratio' },
  { key: 'camberFront', category: 'Alignment', label: 'Front Camber', quantity: 'angle' },
  { key: 'camberRear', category: 'Alignment', label: 'Rear Camber', quantity: 'angle' },
  { key: 'toeFront', category: 'Alignment', label: 'Front Toe', quantity: 'angle' },
  { key: 'toeRear', category: 'Alignment', label: 'Rear Toe', quantity: 'angle' },
  { key: 'casterFront', category: 'Alignment', label: 'Front Caster', quantity: 'angle' },
  { key: 'arbFront', category: 'ARBs', label: 'Front ARB', quantity: 'stiffness' },
  { key: 'arbRear', category: 'ARBs', label: 'Rear ARB', quantity: 'stiffness' },
  { key: 'springFront', category: 'Springs', label: 'Front Springs', quantity: 'spring' },
  { key: 'springRear', category: 'Springs', label: 'Rear Springs', quantity: 'spring' },
  { key: 'rideHeightFront', category: 'Springs', label: 'Front Ride Height', quantity: 'rideHeight' },
  { key: 'rideHeightRear', category: 'Springs', label: 'Rear Ride Height', quantity: 'rideHeight' },
  { key: 'reboundFront', category: 'Damping', label: 'Front Rebound', quantity: 'stiffness' },
  { key: 'reboundRear', category: 'Damping', label: 'Rear Rebound', quantity: 'stiffness' },
  { key: 'bumpFront', category: 'Damping', label: 'Front Bump', quantity: 'stiffness' },
  { key: 'bumpRear', category: 'Damping', label: 'Rear Bump', quantity: 'stiffness' },
  { key: 'aeroFront', category: 'Aero', label: 'Front Aero', quantity: 'aero' },
  { key: 'aeroRear', category: 'Aero', label: 'Rear Aero', quantity: 'aero' },
  { key: 'brakeBalance', category: 'Brake', label: 'Brake Balance (Front %)', quantity: 'percent' },
  { key: 'brakePressure', category: 'Brake', label: 'Brake Pressure', quantity: 'percent' },
  { key: 'diffFrontAccel', category: 'Differential', label: 'Front Accel', quantity: 'percent' },
  { key: 'diffFrontDecel', category: 'Differential', label: 'Front Decel', quantity: 'percent' },
  { key: 'diffRearAccel', category: 'Differential', label: 'Rear Accel', quantity: 'percent' },
  { key: 'diffRearDecel', category: 'Differential', label: 'Rear Decel', quantity: 'percent' },
  { key: 'diffCenterBalance', category: 'Differential', label: 'Center Balance (Rear %)', quantity: 'percent' },
];

export const BaselineGeneratorView: React.FC<Props> = ({
  profile,
  currentTune,
  stockTune,
  units,
  language,
  inputDevice,
  latestDynoRun,
  changeLog,
  onChangeInputDevice,
  onApplyBaseline,
  onUndoLastChange,
}) => {
  const dict = getDict(language);
  const [saveAsCheckpoint, setSaveAsCheckpoint] = useState(true);
  const [appliedBanner, setAppliedBanner] = useState(false);
  const [undoneBanner, setUndoneBanner] = useState(false);
  const [previewSheetOpen, setPreviewSheetOpen] = useState(false);
  const [expandedChangeId, setExpandedChangeId] = useState<string | null>(null);

  const generated = useMemo(
    () => generateBaselineTune(profile, currentTune, inputDevice, latestDynoRun),
    [profile, currentTune, inputDevice, latestDynoRun]
  );

  const currentAnalysis = useMemo(
    () => analyzeTune(profile, currentTune, stockTune),
    [profile, currentTune, stockTune]
  );

  const generatedAnalysis = useMemo(
    () => analyzeTune(profile, generated.tune, stockTune),
    [profile, generated.tune, stockTune]
  );

  const diffRows: DiffRow[] = useMemo(() => {
    return SCALAR_FIELDS.filter(({ key }) => {
      if ((key === 'diffFrontAccel' || key === 'diffFrontDecel') && profile.drivetrain === 'RWD') {
        return false;
      }
      if ((key === 'diffRearAccel' || key === 'diffRearDecel') && profile.drivetrain === 'FWD') {
        return false;
      }
      if (key === 'diffCenterBalance' && profile.drivetrain !== 'AWD') {
        return false;
      }
      return true;
    }).map(({ key, category, label, quantity }) => {
      const beforeVal = currentTune[key];
      const afterVal = generated.tune[key];
      const changed = Math.abs(afterVal - beforeVal) > 0.01;
      return {
        category,
        label,
        before: formatQuantity(beforeVal, quantity, units),
        after: formatQuantity(afterVal, quantity, units),
        changed,
      };
    });
  }, [currentTune, generated.tune, profile.drivetrain, units]);

  const changedCount = diffRows.filter((r) => r.changed).length;
  const scoreDelta = generatedAnalysis.overallScore - currentAnalysis.overallScore;
  const trackMeta = TRACK_LENGTH_META[profile.trackLength ?? 'balanced'];
  const hasDynoCurve = Boolean(latestDynoRun && latestDynoRun.curve.length >= 3);

  const handleUndoClick = () => {
    if (changeLog.length === 0) return;
    onUndoLastChange();
    setUndoneBanner(true);
    setTimeout(() => setUndoneBanner(false), 2400);
  };

  return (
    <div className="max-w-6xl mx-auto p-4 lg:p-6 flex flex-col gap-5">
      {previewSheetOpen && (
        <QuickCopySheetModal
          profile={profile}
          tune={generated.tune}
          units={units}
          language={language}
          previewMode
          onClose={() => setPreviewSheetOpen(false)}
        />
      )}

      {/* Top Action Banner */}
      <section className="bg-[#121721] border border-[#1F2937] rounded-lg p-5 flex flex-col gap-4">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div className="max-w-2xl">
            <div className="flex flex-wrap items-center gap-2.5">
              <h1 className="font-display text-xl font-bold text-slate-100">
                Baseline Tune Generator
              </h1>
              <span className="text-xs font-mono-tabular px-2 py-0.5 rounded bg-[#0E131B] border border-[#243042] text-slate-300">
                {trackMeta.label} Track
              </span>
              {hasDynoCurve && (
                <span className="inline-flex items-center gap-1 text-xs font-medium text-cyan-300">
                  <Sparkles className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>{dict.dynoGearMatchedBadge}</span>
                </span>
              )}
            </div>
            <p className="text-[13px] text-slate-300 mt-1.5 leading-relaxed">
              Physics v2 setup for{' '}
              <strong className="text-slate-100">{profile.name}</strong> in{' '}
              <strong className="text-cyan-300">{DISCIPLINE_META[profile.discipline].label}</strong>.{' '}
              {generated.summary}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5 shrink-0">
            <label className="inline-flex items-center gap-2 text-xs text-slate-200 cursor-pointer mr-1">
              <input
                type="checkbox"
                checked={saveAsCheckpoint}
                onChange={(e) => setSaveAsCheckpoint(e.target.checked)}
                className="rounded border-slate-500 bg-[#0E131B] text-cyan-500 focus:ring-cyan-500"
              />
              <span>Auto-Backup Pre-Apply</span>
            </label>

            <ActionTooltip text={dict.tipPreviewBaselineSheet}>
              <button
                type="button"
                onClick={() => setPreviewSheetOpen(true)}
                className="inline-flex items-center justify-center gap-1.5 px-3.5 py-2.5 rounded-md border border-[#273244] bg-[#0E131B] text-slate-200 hover:border-cyan-500/50 hover:text-cyan-300 text-xs font-semibold transition-colors whitespace-nowrap"
              >
                <ClipboardList className="w-3.5 h-3.5" aria-hidden="true" />
                <span>{dict.previewFh6Sheet}</span>
              </button>
            </ActionTooltip>

            <ActionTooltip text={dict.tipApplyBaseline}>
              <button
                type="button"
                onClick={() => {
                  onApplyBaseline(generated.tune, saveAsCheckpoint);
                  setAppliedBanner(true);
                  setTimeout(() => setAppliedBanner(false), 2600);
                }}
                className="inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-md bg-cyan-500 hover:bg-cyan-400 text-[#0A0D12] text-xs font-bold transition-colors whitespace-nowrap"
              >
                {appliedBanner ? (
                  <>
                    <Check className="w-4 h-4" aria-hidden="true" />
                    <span>Applied to Studio</span>
                  </>
                ) : (
                  <>
                    <Sliders className="w-4 h-4" aria-hidden="true" />
                    <span>Apply to Tuning Studio</span>
                  </>
                )}
              </button>
            </ActionTooltip>
          </div>
        </div>

        {/* Auto-Backup Notice & 1-Click Undo Bar */}
        <div className="pt-3 border-t border-[#1F2937] flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2 text-xs text-slate-300">
            <ShieldCheck className="w-4 h-4 text-emerald-400 shrink-0" aria-hidden="true" />
            <span>{dict.autoBackupNote}</span>
          </div>

          {changeLog.length > 0 && (
            <button
              type="button"
              onClick={handleUndoClick}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md border text-xs font-semibold transition-colors whitespace-nowrap ${
                undoneBanner
                  ? 'border-emerald-500/50 bg-emerald-500/15 text-emerald-300'
                  : 'border-amber-500/45 bg-amber-500/12 text-amber-200 hover:bg-amber-500/20'
              }`}
            >
              {undoneBanner ? (
                <>
                  <Check className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>Reverted Previous Tune</span>
                </>
              ) : (
                <>
                  <Undo2 className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>
                    {dict.undoLastChangeBtn} ({changeLog[0].summary})
                  </span>
                </>
              )}
            </button>
          )}
        </div>
      </section>

      {/* Score Preview + Driving Style & Adaptation Notes */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        {/* Projected Score Impact */}
        <section className="bg-[#121721] border border-[#1F2937] rounded-lg p-4 flex flex-col justify-between gap-4">
          <div>
            <h2 className="text-xs font-semibold text-slate-200">
              Projected Discipline Suitability
            </h2>
            <div className="mt-3 flex items-baseline gap-3 font-mono-tabular">
              <span className="text-xl text-slate-300">
                {currentAnalysis.overallScore} ({currentAnalysis.grade})
              </span>
              <span className="text-slate-400">→</span>
              <span className="text-3xl font-bold text-emerald-400">
                {generatedAnalysis.overallScore} ({generatedAnalysis.grade})
              </span>
            </div>
            <div className="text-xs text-slate-300 mt-1.5 font-mono-tabular">
              Net shift:{' '}
              <strong className={scoreDelta >= 0 ? 'text-emerald-400' : 'text-amber-400'}>
                {scoreDelta >= 0 ? `+${scoreDelta}` : scoreDelta} pts
              </strong>{' '}
              · {changedCount} slider{changedCount === 1 ? '' : 's'} adjusted
            </div>
          </div>

          <div className="pt-3 border-t border-[#1F2937] text-[13px] text-slate-300 leading-relaxed">
            <strong className="text-slate-100 block mb-1">Projected Handling Feel</strong>
            {generatedAnalysis.plainEnglishSummary}
          </div>
        </section>

        {/* How to Drive This Tune Notes */}
        <section className="lg:col-span-2 bg-[#121721] border border-[#1F2937] rounded-lg p-4">
          <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
            <div className="flex items-center gap-2">
              <Compass className="w-4 h-4 text-cyan-400" aria-hidden="true" />
              <h2 className="text-sm font-semibold text-slate-100">
                How to Drive This Tune
              </h2>
            </div>

            <div
              role="group"
              aria-label={dict.inputDeviceSectionTitle}
              className="inline-flex items-center p-0.5 rounded-md bg-[#0E131B] border border-[#243042]"
            >
              <button
                type="button"
                aria-pressed={inputDevice === 'controller'}
                onClick={() => onChangeInputDevice('controller')}
                className={`inline-flex items-center gap-1.5 px-2.5 py-1 text-xs font-medium rounded transition-colors whitespace-nowrap ${
                  inputDevice === 'controller'
                    ? 'bg-cyan-500/20 text-cyan-300'
                    : 'text-slate-300 hover:text-slate-100'
                }`}
              >
                <Gamepad2 className="w-3.5 h-3.5" aria-hidden="true" />
                <span>{dict.inputControllerLabel}</span>
              </button>
              <button
                type="button"
                aria-pressed={inputDevice === 'wheel'}
                onClick={() => onChangeInputDevice('wheel')}
                className={`px-2.5 py-1 text-xs font-medium rounded transition-colors whitespace-nowrap ${
                  inputDevice === 'wheel'
                    ? 'bg-cyan-500/20 text-cyan-300'
                    : 'text-slate-300 hover:text-slate-100'
                }`}
              >
                {dict.inputWheelLabel}
              </button>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            {generated.notes.map((note) => (
              <div
                key={note.title}
                className="bg-[#0E131B] border border-[#1F2937] rounded-md p-3.5"
              >
                <div className="text-xs font-semibold text-cyan-300 mb-1">
                  {note.title}
                </div>
                <p className="text-[13px] text-slate-200 leading-relaxed">{note.detail}</p>
              </div>
            ))}
          </div>
        </section>
      </div>

      {/* Recent Applied Changes Log (Auto-Recorded Baseline & Troubleshooter Diffs) */}
      {changeLog.length > 0 && (
        <section className="bg-[#121721] border border-[#1F2937] rounded-lg p-4 flex flex-col gap-3">
          <div className="flex items-center justify-between gap-2 border-b border-[#1F2937] pb-2.5">
            <div className="flex items-center gap-2">
              <History className="w-4 h-4 text-cyan-400" aria-hidden="true" />
              <h2 className="text-sm font-semibold text-slate-100">
                {dict.recentChangesTitle} ({changeLog.length}/10)
              </h2>
            </div>
            <span className="text-xs text-slate-300">
              Click any record to inspect exact slider diffs
            </span>
          </div>

          <div className="flex flex-col gap-2">
            {changeLog.slice(0, 5).map((rec) => {
              const diffs = computeTuneDiffs(rec.previousTune, rec.appliedTune, profile, units);
              const isOpen = expandedChangeId === rec.id;
              return (
                <div
                  key={rec.id}
                  className="rounded-md border border-[#1F2937] bg-[#0E131B] overflow-hidden"
                >
                  <button
                    type="button"
                    aria-expanded={isOpen}
                    onClick={() => setExpandedChangeId(isOpen ? null : rec.id)}
                    className="w-full px-3.5 py-2.5 flex flex-wrap items-center justify-between gap-2 text-left hover:bg-[#141B26] transition-colors"
                  >
                    <div className="flex items-center gap-2.5 min-w-0">
                      <span
                        className={`text-[11px] font-mono-tabular font-semibold uppercase ${
                          rec.source === 'baseline' ? 'text-cyan-300' : 'text-amber-300'
                        }`}
                      >
                        {rec.source}
                      </span>
                      <span className="text-xs font-semibold text-slate-100 truncate">
                        {rec.summary}
                      </span>
                    </div>
                    <div className="flex items-center gap-3 text-xs font-mono-tabular text-slate-300 shrink-0">
                      <span>
                        {diffs.length} change{diffs.length === 1 ? '' : 's'}
                      </span>
                      <span className="text-slate-400">
                        {new Date(rec.timestamp).toLocaleTimeString([], {
                          hour: '2-digit',
                          minute: '2-digit',
                        })}
                      </span>
                    </div>
                  </button>

                  {isOpen && diffs.length > 0 && (
                    <div className="px-3.5 pb-3 pt-1 border-t border-[#1F2937] grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2">
                      {diffs.map((d) => (
                        <div
                          key={d.key}
                          className="rounded bg-[#121721] border border-[#1F2937] px-2.5 py-1.5 flex items-center justify-between gap-2 text-xs"
                        >
                          <span className="text-slate-300 truncate">{d.label}</span>
                          <span className="font-mono-tabular whitespace-nowrap">
                            <span className="text-slate-400">{d.fromFormatted}</span>
                            <span className="text-slate-500 mx-1">→</span>
                            <span className="text-cyan-300 font-semibold">{d.toFormatted}</span>
                          </span>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </section>
      )}

      {/* Preview Table of Generated Values */}
      <section className="bg-[#121721] border border-[#1F2937] rounded-lg overflow-hidden">
        <div className="px-4 py-3 border-b border-[#1F2937] flex flex-wrap items-center justify-between gap-2">
          <h2 className="text-sm font-semibold text-slate-100">
            Generated Values Preview
          </h2>
          <span className="text-xs text-slate-300">
            Locked stock or partial-tier components remain unchanged
          </span>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-[13px]">
            <thead>
              <tr className="border-b border-[#1F2937] bg-[#0E131B] text-slate-300 text-xs">
                <th className="py-2.5 px-4 font-semibold">Category</th>
                <th className="py-2.5 px-4 font-semibold">Setting</th>
                <th className="py-2.5 px-4 font-semibold text-right">Current</th>
                <th className="py-2.5 px-4 font-semibold text-right">Recommended Baseline</th>
                <th className="py-2.5 px-4 font-semibold text-right">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#1A2230]">
              {diffRows.map((row) => (
                <tr
                  key={`${row.category}-${row.label}`}
                  className={row.changed ? 'bg-cyan-500/[0.04]' : ''}
                >
                  <td className="py-2.5 px-4 text-slate-300">{row.category}</td>
                  <td className="py-2.5 px-4 text-slate-100 font-medium">{row.label}</td>
                  <td className="py-2.5 px-4 text-right font-mono-tabular text-slate-300">
                    {row.before}
                  </td>
                  <td
                    className={`py-2.5 px-4 text-right font-mono-tabular font-semibold ${
                      row.changed ? 'text-cyan-300' : 'text-slate-400'
                    }`}
                  >
                    {row.after}
                  </td>
                  <td className="py-2.5 px-4 text-right text-xs">
                    {row.changed ? (
                      <span className="text-emerald-400 font-medium">Updated</span>
                    ) : (
                      <span className="text-slate-400">Unchanged</span>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
};
