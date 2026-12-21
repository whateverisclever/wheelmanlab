import React, { useEffect, useMemo, useState } from 'react';
import { ArrowUpRight, Check, Undo2, Wrench } from 'lucide-react';
import {
  CarProfile,
  LanguageCode,
  RankedFix,
  SymptomPhase,
  TUNING_TABS,
  TuneSettings,
  TuningCategory,
  UnitSystem,
} from '../types/tuning';
import { getDict } from '../i18n/translations';
import {
  SYMPTOM_CATALOG,
  applyTunePatches,
  diagnoseSymptoms,
} from '../engine/troubleshooter';

interface Props {
  profile: CarProfile;
  currentTune: TuneSettings;
  units: UnitSystem;
  language: LanguageCode;
  preselectedSymptoms?: string[];
  onClearPreselected?: () => void;
  onApplyFix: (nextTune: TuneSettings, fixLabel?: string) => void;
  onOpenInStudio: (category: TuningCategory, fields: string[]) => void;
}

const PHASE_META: { id: SymptomPhase; title: string }[] = [
  { id: 'entry', title: 'Corner Entry' },
  { id: 'mid', title: 'Mid-Corner' },
  { id: 'exit', title: 'Corner Exit' },
  { id: 'bumps', title: 'Jumps, Bumps & Offroad' },
  { id: 'straight', title: 'Straight Line & Gearing' },
];

export const TroubleshooterView: React.FC<Props> = ({
  profile,
  currentTune,
  units,
  language,
  preselectedSymptoms,
  onClearPreselected,
  onApplyFix,
  onOpenInStudio,
}) => {
  const dict = getDict(language);
  const [selectedSymptoms, setSelectedSymptoms] = useState<string[]>(
    preselectedSymptoms ?? []
  );
  const [fromTelemetryBanner, setFromTelemetryBanner] = useState(
    Boolean(preselectedSymptoms && preselectedSymptoms.length > 0)
  );
  const [undoStack, setUndoStack] = useState<
    { fixId: string; title: string; prevTune: TuneSettings }[]
  >([]);

  useEffect(() => {
    if (preselectedSymptoms && preselectedSymptoms.length > 0) {
      setSelectedSymptoms(preselectedSymptoms);
      setFromTelemetryBanner(true);
      onClearPreselected?.();
    }
  }, [preselectedSymptoms, onClearPreselected]);

  const toggleSymptom = (id: string) => {
    setSelectedSymptoms((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
  };

  const fixes: RankedFix[] = useMemo(
    () => diagnoseSymptoms(selectedSymptoms, profile, currentTune, units),
    [selectedSymptoms, profile, currentTune, units]
  );

  const handleApplyFix = (fix: RankedFix) => {
    const snapshot: TuneSettings = {
      ...currentTune,
      gears: [...currentTune.gears],
    };
    const next = applyTunePatches(currentTune, fix.patches);
    setUndoStack((prev) => [{ fixId: fix.id, title: fix.title, prevTune: snapshot }, ...prev]);
    onApplyFix(next, fix.title);
  };

  const handleUndo = () => {
    if (undoStack.length === 0) return;
    const [latest, ...rest] = undoStack;
    setUndoStack(rest);
    onApplyFix(latest.prevTune);
  };

  return (
    <div className="max-w-6xl mx-auto p-4 lg:p-6 flex flex-col gap-5">
      {fromTelemetryBanner && (
        <div className="rounded-md border border-cyan-500/40 bg-cyan-500/10 px-3.5 py-2.5 flex items-center justify-between gap-3 text-xs text-cyan-200">
          <span>{dict.telemetryHandoffBanner}</span>
          <button
            type="button"
            onClick={() => setFromTelemetryBanner(false)}
            className="text-cyan-300 hover:text-cyan-100 font-medium whitespace-nowrap"
          >
            {dict.dismiss}
          </button>
        </div>
      )}

      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="font-display text-xl font-bold text-slate-100">
            Symptom Troubleshooter
          </h1>
          <p className="text-[13px] text-slate-300 mt-0.5">
            Select one or more handling issues you feel on track. Recommendations automatically respect your car’s drivetrain and upgrade tiers.
          </p>
        </div>

        <div className="flex items-center gap-2">
          {undoStack.length > 0 && (
            <button
              type="button"
              onClick={handleUndo}
              className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium rounded-md border border-amber-500/40 bg-amber-500/10 text-amber-300 hover:bg-amber-500/20 transition-colors"
            >
              <Undo2 className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Undo Last Fix ({undoStack[0].title})</span>
            </button>
          )}
          {selectedSymptoms.length > 0 && (
            <button
              type="button"
              onClick={() => setSelectedSymptoms([])}
              className="px-3 py-2 text-xs font-medium rounded-md border border-[#273244] bg-[#121721] text-slate-300 hover:text-slate-100 transition-colors"
            >
              Clear Selection ({selectedSymptoms.length})
            </button>
          )}
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
        {/* Left: Symptom Picker Grouped by Driving Phase */}
        <div className="lg:col-span-7 flex flex-col gap-4">
          {PHASE_META.map((phase) => {
            const items = SYMPTOM_CATALOG.filter((s) => s.phase === phase.id);
            return (
              <section
                key={phase.id}
                className="bg-[#121721] border border-[#1F2937] rounded-lg p-4"
              >
                <h2 className="text-xs font-semibold text-slate-200 mb-2.5">
                  {phase.title}
                </h2>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                  {items.map((symptom) => {
                    const active = selectedSymptoms.includes(symptom.id);
                    return (
                      <button
                        key={symptom.id}
                        type="button"
                        aria-pressed={active}
                        onClick={() => toggleSymptom(symptom.id)}
                        className={`text-left rounded-md border px-3 py-2.5 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-500 ${
                          active
                            ? 'border-cyan-400 bg-cyan-500/12 text-slate-100'
                            : 'border-[#1F2937] bg-[#0E131B] text-slate-300 hover:border-slate-600'
                        }`}
                      >
                        <div className="flex items-start justify-between gap-2">
                          <span className="text-xs font-semibold leading-snug">
                            {symptom.label}
                          </span>
                          {active && (
                            <Check className="w-3.5 h-3.5 text-cyan-400 shrink-0 mt-0.5" aria-hidden="true" />
                          )}
                        </div>
                        <p className="text-[11px] text-slate-400 mt-1 leading-snug">
                          {symptom.description}
                        </p>
                      </button>
                    );
                  })}
                </div>
              </section>
            );
          })}
        </div>

        {/* Right: Ranked Multi-Category Diagnostic Fixes */}
        <aside className="lg:col-span-5 bg-[#121721] border border-[#1F2937] rounded-lg p-4 lg:sticky lg:top-4">
          <div className="flex items-center justify-between gap-2 pb-3 border-b border-[#1F2937]">
            <div className="flex items-center gap-2">
              <Wrench className="w-4 h-4 text-cyan-400" aria-hidden="true" />
              <h2 className="text-sm font-semibold text-slate-100">
                Ranked Tuning Fixes
              </h2>
            </div>
            <span className="text-xs font-mono-tabular text-slate-400">
              {fixes.length} action{fixes.length === 1 ? '' : 's'}
            </span>
          </div>

          {selectedSymptoms.length === 0 ? (
            <div className="py-10 text-center text-xs text-slate-400">
              Pick one or more symptoms on the left to diagnose cross-category fixes ranked by impact.
            </div>
          ) : fixes.length === 0 ? (
            <div className="py-8 text-center text-xs text-slate-400">
              All relevant tuning sliders for the selected symptom(s) are either locked in Car Setup or already at their bounds.
            </div>
          ) : (
            <div className="mt-3 flex flex-col gap-3">
              {fixes.map((fix, idx) => {
                const impactColor =
                  fix.impact === 'High'
                    ? 'text-emerald-400'
                    : fix.impact === 'Medium'
                    ? 'text-cyan-400'
                    : 'text-slate-400';

                const categoryLabel =
                  TUNING_TABS.find((t) => t.id === fix.category)?.label ?? fix.category;

                return (
                  <div
                    key={fix.id}
                    className="rounded-md border border-[#1F2937] bg-[#0E131B] p-3.5 flex flex-col gap-2"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <div className="text-[11px] text-slate-400">
                          0{idx + 1}. {categoryLabel} ·{' '}
                          <span className={`font-semibold ${impactColor}`}>
                            {fix.impact} Impact
                          </span>
                        </div>
                        <h3 className="text-sm font-semibold text-slate-100 mt-0.5">
                          {fix.title}
                        </h3>
                      </div>
                    </div>

                    <div className="text-xs font-mono-tabular text-cyan-300 bg-[#121721] border border-[#1F2937] rounded px-2.5 py-1.5">
                      {fix.recommendation}
                    </div>

                    <p className="text-xs text-slate-400 leading-relaxed">
                      <strong className="text-slate-300 font-medium">Trade-Off:</strong>{' '}
                      {fix.tradeOff}
                    </p>

                    <div className="flex items-center gap-2 pt-1">
                      <button
                        type="button"
                        onClick={() => handleApplyFix(fix)}
                        className="flex-1 px-3 py-1.5 rounded bg-cyan-500 hover:bg-cyan-400 text-[#0A0D12] text-xs font-bold transition-colors"
                      >
                        Apply Fix
                      </button>
                      <button
                        type="button"
                        onClick={() =>
                          onOpenInStudio(
                            fix.category,
                            fix.patches.map((p) => String(p.field))
                          )
                        }
                        className="inline-flex items-center gap-1 px-3 py-1.5 rounded border border-[#273244] bg-[#121721] text-slate-300 hover:text-cyan-300 text-xs font-medium transition-colors"
                      >
                        <span>Open in Studio</span>
                        <ArrowUpRight className="w-3.5 h-3.5" aria-hidden="true" />
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </aside>
      </div>
    </div>
  );
};
