import React, { useMemo, useState } from 'react';
import { BookmarkPlus, RotateCcw } from 'lucide-react';
import {
  CarProfile,
  PerformanceRatings,
  TuneSettings,
  UnitSystem,
} from '../types/tuning';
import { analyzeTune } from '../engine/physicsEngine';
import { QuantityType, formatDelta, formatQuantity } from '../engine/units';
import { clamp } from '../engine/bounds';
import { GearingSchematic } from './schematics/GearingSchematic';

interface Props {
  profile: CarProfile;
  currentTune: TuneSettings;
  stockTune: TuneSettings;
  checkpointTune: TuneSettings;
  units: UnitSystem;
  onUpdateCheckpoint: () => void;
  onRevertToAnchor: (anchorTune: TuneSettings) => void;
  onRevertSingleField: (field: keyof TuneSettings, val: number, gearIndex?: number) => void;
}

type AnchorMode = 'stock' | 'checkpoint';

const RATING_ROWS: { key: keyof PerformanceRatings; label: string }[] = [
  { key: 'speed', label: 'Speed' },
  { key: 'handling', label: 'Handling' },
  { key: 'acceleration', label: 'Acceleration' },
  { key: 'launch', label: 'Launch' },
  { key: 'braking', label: 'Braking' },
  { key: 'offroad', label: 'Offroad' },
];

const DIFF_META: {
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
  { key: 'brakeBalance', category: 'Brake', label: 'Brake Balance', quantity: 'percent' },
  { key: 'brakePressure', category: 'Brake', label: 'Brake Pressure', quantity: 'percent' },
  { key: 'diffFrontAccel', category: 'Differential', label: 'Front Accel Diff', quantity: 'percent' },
  { key: 'diffFrontDecel', category: 'Differential', label: 'Front Decel Diff', quantity: 'percent' },
  { key: 'diffRearAccel', category: 'Differential', label: 'Rear Accel Diff', quantity: 'percent' },
  { key: 'diffRearDecel', category: 'Differential', label: 'Rear Decel Diff', quantity: 'percent' },
  { key: 'diffCenterBalance', category: 'Differential', label: 'AWD Center Balance', quantity: 'percent' },
];

export const BeforeAfterView: React.FC<Props> = ({
  profile,
  currentTune,
  stockTune,
  checkpointTune,
  units,
  onUpdateCheckpoint,
  onRevertToAnchor,
  onRevertSingleField,
}) => {
  const [anchorMode, setAnchorMode] = useState<AnchorMode>('stock');
  const anchorTune = anchorMode === 'stock' ? stockTune : checkpointTune;

  const afterAnalysis = useMemo(
    () => analyzeTune(profile, currentTune, anchorTune),
    [profile, currentTune, anchorTune]
  );
  const beforeAnalysis = useMemo(
    () => analyzeTune(profile, anchorTune, anchorTune),
    [profile, anchorTune]
  );

  const changedRows = useMemo(() => {
    const rows: {
      id: string;
      category: string;
      label: string;
      field: keyof TuneSettings;
      gearIndex?: number;
      beforeVal: number;
      afterVal: number;
      beforeStr: string;
      afterStr: string;
      deltaStr: string;
    }[] = [];

    for (const meta of DIFF_META) {
      const b = anchorTune[meta.key];
      const a = currentTune[meta.key];
      if (Math.abs(a - b) > 0.005) {
        rows.push({
          id: meta.key,
          category: meta.category,
          label: meta.label,
          field: meta.key,
          beforeVal: b,
          afterVal: a,
          beforeStr: formatQuantity(b, meta.quantity, units),
          afterStr: formatQuantity(a, meta.quantity, units),
          deltaStr: formatDelta(a - b, meta.quantity, units),
        });
      }
    }

    for (let i = 0; i < profile.gearCount; i++) {
      const b = anchorTune.gears[i] ?? 1.0;
      const a = currentTune.gears[i] ?? b;
      if (Math.abs(a - b) > 0.005) {
        rows.push({
          id: `gear-${i}`,
          category: 'Gearing',
          label: `Gear ${i + 1}`,
          field: 'gears',
          gearIndex: i,
          beforeVal: b,
          afterVal: a,
          beforeStr: formatQuantity(b, 'ratio', units),
          afterStr: formatQuantity(a, 'ratio', units),
          deltaStr: formatDelta(a - b, 'ratio', units),
        });
      }
    }

    return rows;
  }, [anchorTune, currentTune, profile.gearCount, units]);

  const scoreDelta = afterAnalysis.overallScore - beforeAnalysis.overallScore;

  return (
    <div className="max-w-6xl mx-auto p-4 lg:p-6 flex flex-col gap-5">
      {/* Header & Anchor Controls */}
      <div className="bg-[#121721] border border-[#1F2937] rounded-lg p-4 flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="font-display text-xl font-bold text-slate-100">
            Before &amp; After Comparison
          </h1>
          <p className="text-xs text-slate-400 mt-0.5">
            Compare your current tune against Initial Stock or your Saved Checkpoint to inspect exact shifts.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <div
            className="inline-flex items-center p-0.5 rounded-md bg-[#0E131B] border border-[#243042]"
            role="group"
            aria-label="Comparison Anchor"
          >
            <button
              type="button"
              onClick={() => setAnchorMode('stock')}
              aria-pressed={anchorMode === 'stock'}
              className={`px-3 py-1.5 text-xs font-medium rounded transition-colors whitespace-nowrap ${
                anchorMode === 'stock'
                  ? 'bg-cyan-500/20 text-cyan-300'
                  : 'text-slate-400 hover:text-slate-200'
              }`}
            >
              vs. Stock Tune
            </button>
            <button
              type="button"
              onClick={() => setAnchorMode('checkpoint')}
              aria-pressed={anchorMode === 'checkpoint'}
              className={`px-3 py-1.5 text-xs font-medium rounded transition-colors whitespace-nowrap ${
                anchorMode === 'checkpoint'
                  ? 'bg-cyan-500/20 text-cyan-300'
                  : 'text-slate-400 hover:text-slate-200'
              }`}
            >
              vs. Saved Checkpoint
            </button>
          </div>

          <button
            type="button"
            onClick={onUpdateCheckpoint}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md border border-cyan-500/40 bg-cyan-500/10 text-cyan-300 hover:bg-cyan-500/20 text-xs font-medium transition-colors"
          >
            <BookmarkPlus className="w-3.5 h-3.5" aria-hidden="true" />
            <span>Update Checkpoint</span>
          </button>

          <button
            type="button"
            onClick={() => onRevertToAnchor(anchorTune)}
            disabled={changedRows.length === 0}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md border border-[#273244] bg-[#0E131B] text-slate-300 hover:text-red-300 hover:border-red-500/40 disabled:opacity-40 text-xs font-medium transition-colors"
          >
            <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
            <span>Revert All to {anchorMode === 'stock' ? 'Stock' : 'Checkpoint'}</span>
          </button>
        </div>
      </div>

      {/* Top Metrics Grid: Overall Score + Side-by-Side 1-10 Bars */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
        {/* Overall Discipline Score Shift */}
        <section className="lg:col-span-4 bg-[#121721] border border-[#1F2937] rounded-lg p-4 flex flex-col justify-between gap-4">
          <div>
            <h2 className="text-xs font-semibold text-slate-300">
              Discipline Suitability Shift
            </h2>
            <div className="mt-4 flex items-end gap-3 font-mono-tabular">
              <div>
                <div className="text-[10px] text-slate-500 mb-1">
                  {anchorMode === 'stock' ? 'Stock' : 'Checkpoint'}
                </div>
                <span className="text-2xl font-semibold text-slate-400 leading-none">
                  {beforeAnalysis.overallScore}{' '}
                  <span className="text-base">({beforeAnalysis.grade})</span>
                </span>
              </div>
              <span className="text-slate-500 text-lg pb-0.5 leading-none" aria-hidden="true">→</span>
              <div>
                <div className="text-[10px] text-cyan-400 mb-1">Current</div>
                <span className="text-3xl font-bold text-slate-100 leading-none">
                  {afterAnalysis.overallScore}{' '}
                  <span className="text-xl text-cyan-400">({afterAnalysis.grade})</span>
                </span>
              </div>
            </div>
            <div
              className={`mt-2 text-sm font-mono-tabular font-semibold ${
                scoreDelta > 0
                  ? 'text-emerald-400'
                  : scoreDelta < 0
                  ? 'text-red-400'
                  : 'text-slate-400'
              }`}
            >
              {scoreDelta > 0 ? `+${scoreDelta}` : scoreDelta} pts net change
            </div>
          </div>

          <div className="pt-3 border-t border-[#1F2937] text-xs text-slate-400">
            <div>
              Modified Settings:{' '}
              <strong className="font-mono-tabular text-slate-200">{changedRows.length}</strong>
            </div>
            <p className="mt-1.5 leading-relaxed">{afterAnalysis.plainEnglishSummary}</p>
          </div>
        </section>

        {/* Side-by-Side 1.0 - 10.0 Performance Bars */}
        <section className="lg:col-span-8 bg-[#121721] border border-[#1F2937] rounded-lg p-4">
          <div className="flex items-center justify-between mb-3">
            <h2 className="text-xs font-semibold text-slate-200">
              Estimated Tuning Ratings (1.0–10.0)
            </h2>
            <span className="text-[11px] text-slate-400">
              Slate bar = Before · Highlight bar = After
            </span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-x-6 gap-y-3">
            {RATING_ROWS.map(({ key, label }) => {
              const beforeVal = beforeAnalysis.ratings[key];
              const afterVal = afterAnalysis.ratings[key];
              const delta = Number((afterVal - beforeVal).toFixed(1));
              return (
                <div key={key} className="flex flex-col gap-1">
                  <div className="flex items-center justify-between text-xs">
                    <span className="text-slate-300 font-medium">{label}</span>
                    <span className="font-mono-tabular">
                      <span className="text-slate-500">{beforeVal.toFixed(1)}</span>
                      <span className="text-slate-600 mx-1">→</span>
                      <strong className="text-slate-100">{afterVal.toFixed(1)}</strong>
                      <span
                        className={`ml-1.5 text-[11px] ${
                          delta > 0
                            ? 'text-emerald-400'
                            : delta < 0
                            ? 'text-red-400'
                            : 'text-slate-500'
                        }`}
                      >
                        {delta > 0 ? `+${delta.toFixed(1)}` : delta < 0 ? delta.toFixed(1) : '0.0'}
                      </span>
                    </span>
                  </div>
                  <div className="relative h-2.5 rounded-full bg-[#1A2230] overflow-hidden">
                    <div
                      className="absolute inset-y-0 left-0 bg-slate-500/45 rounded-full"
                      style={{ width: `${(beforeVal / 10) * 100}%` }}
                    />
                    <div
                      className="absolute inset-y-0 left-0 rounded-full opacity-90"
                      style={{
                        width: `${(afterVal / 10) * 100}%`,
                        backgroundColor:
                          delta > 0 ? '#10B981' : delta < 0 ? '#EF4444' : '#06B6D4',
                      }}
                    />
                  </div>
                </div>
              );
            })}
          </div>
        </section>
      </div>

      {/* Overlaid Handling Balance & Overlaid Gearing Curve */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        {/* Overlaid Entry / Mid / Exit Balance Shift */}
        <section className="bg-[#121721] border border-[#1F2937] rounded-lg p-4 flex flex-col gap-3">
          <div className="flex items-center justify-between">
            <h2 className="text-xs font-semibold text-slate-200">
              Handling Balance Shift (Ghost = Before · Cyan = After)
            </h2>
          </div>

          {(
            [
              ['Corner Entry', beforeAnalysis.balance.entry, afterAnalysis.balance.entry],
              ['Mid-Corner', beforeAnalysis.balance.mid, afterAnalysis.balance.mid],
              ['Corner Exit', beforeAnalysis.balance.exit, afterAnalysis.balance.exit],
            ] as const
          ).map(([label, bVal, aVal]) => {
            const bPct = clamp(((bVal + 100) / 200) * 100, 4, 96);
            const aPct = clamp(((aVal + 100) / 200) * 100, 4, 96);
            const shift = aVal - bVal;
            return (
              <div
                key={label}
                className="bg-[#0E131B] border border-[#1F2937] rounded-md px-3 py-2.5"
              >
                <div className="flex items-center justify-between text-xs mb-2">
                  <span className="text-slate-200 font-medium">{label}</span>
                  <span className="font-mono-tabular text-[11px] text-slate-400">
                    {bVal} → <strong className="text-cyan-300">{aVal}</strong>{' '}
                    ({shift > 0 ? `+${shift}` : shift})
                  </span>
                </div>
                <div className="relative h-3 rounded-full bg-[#1A2230]">
                  <div className="absolute left-1/2 top-0 bottom-0 w-px bg-slate-500/80" />
                  {/* Connecting shift span */}
                  <div
                    className="absolute top-1 bottom-1 bg-cyan-400/50 rounded-full"
                    style={{
                      left: `${Math.min(bPct, aPct)}%`,
                      width: `${Math.max(1.5, Math.abs(aPct - bPct))}%`,
                    }}
                  />
                  {/* Before ghost dot */}
                  <div
                    className="absolute top-1/2 -translate-y-1/2 -translate-x-1/2 w-3 h-3 rounded-full border-2 border-slate-400 bg-[#0E131B]"
                    style={{ left: `${bPct}%` }}
                    title={`Before: ${bVal}`}
                  />
                  {/* After active dot */}
                  <div
                    className="absolute top-1/2 -translate-y-1/2 -translate-x-1/2 w-3 h-3 rounded-full bg-cyan-400 border border-[#0A0D12]"
                    style={{ left: `${aPct}%` }}
                    title={`After: ${aVal}`}
                  />
                </div>
                <div className="flex items-center justify-between text-[10px] text-slate-500 mt-1">
                  <span>Understeer</span>
                  <span>Neutral</span>
                  <span>Oversteer</span>
                </div>
              </div>
            );
          })}
        </section>

        {/* Overlaid Gearing Curve */}
        <section className="bg-[#121721] border border-[#1F2937] rounded-lg p-4">
          <div className="flex items-center justify-between mb-2">
            <h2 className="text-xs font-semibold text-slate-200">
              Overlaid Gearing Curve (Dashed = Before · Solid = After)
            </h2>
          </div>
          <GearingSchematic
            profile={profile}
            tune={currentTune}
            analysis={afterAnalysis}
            baselineCurve={beforeAnalysis.gearCurve}
            units={units}
            compact
          />
        </section>
      </div>

      {/* Changed Sliders Diff Table */}
      <section className="bg-[#121721] border border-[#1F2937] rounded-lg overflow-hidden">
        <div className="px-4 py-3 border-b border-[#1F2937] flex items-center justify-between">
          <h2 className="text-sm font-semibold text-slate-100">
            Changed Sliders Diff Table
          </h2>
          <span className="text-xs text-slate-400 font-mono-tabular">
            {changedRows.length} modified
          </span>
        </div>

        {changedRows.length === 0 ? (
          <div className="py-10 text-center text-xs text-slate-400">
            Your current tune matches the selected {anchorMode === 'stock' ? 'Stock' : 'Checkpoint'} anchor with zero differences.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="border-b border-[#1F2937] bg-[#0E131B] text-slate-400">
                  <th className="py-2.5 px-4 font-medium">Category</th>
                  <th className="py-2.5 px-4 font-medium">Setting</th>
                  <th className="py-2.5 px-4 font-medium text-right">Before</th>
                  <th className="py-2.5 px-4 font-medium text-right">After</th>
                  <th className="py-2.5 px-4 font-medium text-right">Delta</th>
                  <th className="py-2.5 px-4 font-medium text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#1A2230]">
                {changedRows.map((row) => (
                  <tr key={row.id} className="hover:bg-[#161D2A]">
                    <td className="py-2 px-4 text-slate-400">{row.category}</td>
                    <td className="py-2 px-4 text-slate-200 font-medium">{row.label}</td>
                    <td className="py-2 px-4 text-right font-mono-tabular text-slate-400">
                      {row.beforeStr}
                    </td>
                    <td className="py-2 px-4 text-right font-mono-tabular font-semibold text-slate-100">
                      {row.afterStr}
                    </td>
                    <td
                      className={`py-2 px-4 text-right font-mono-tabular font-medium ${
                        row.afterVal > row.beforeVal ? 'text-cyan-400' : 'text-amber-400'
                      }`}
                    >
                      {row.deltaStr}
                    </td>
                    <td className="py-2 px-4 text-right">
                      <button
                        type="button"
                        onClick={() =>
                          onRevertSingleField(row.field, row.beforeVal, row.gearIndex)
                        }
                        className="inline-flex items-center gap-1 text-[11px] text-slate-400 hover:text-cyan-300 transition-colors"
                      >
                        <RotateCcw className="w-3 h-3" aria-hidden="true" />
                        <span>Revert</span>
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  );
};
