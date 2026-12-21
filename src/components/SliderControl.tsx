import React, { useEffect, useState } from 'react';
import { Lock, Minus, Plus, RotateCcw } from 'lucide-react';
import { UnitSystem } from '../types/tuning';
import {
  QuantityType,
  fromDisplayValue,
  getPrecision,
  getUnitLabel,
  toDisplayValue,
} from '../engine/units';
import { clamp, snapToStep } from '../engine/bounds';

interface SliderControlProps {
  id: string;
  label: string;
  value: number; // Canonical imperial value
  stockValue: number; // Canonical imperial stock/baseline value
  min: number; // Canonical imperial min
  max: number; // Canonical imperial max
  step: number; // Canonical imperial step
  quantity: QuantityType;
  units: UnitSystem;
  locked?: boolean;
  lockReason?: string;
  highlighted?: boolean;
  leftHint?: string;
  rightHint?: string;
  onChange: (nextCanonical: number) => void;
}

export const SliderControl: React.FC<SliderControlProps> = ({
  id,
  label,
  value,
  stockValue,
  min,
  max,
  step,
  quantity,
  units,
  locked = false,
  lockReason,
  highlighted = false,
  leftHint,
  rightHint,
  onChange,
}) => {
  const precision = getPrecision(quantity, units);
  const unitLabel = getUnitLabel(quantity, units);
  const displayVal = toDisplayValue(value, quantity, units);
  const displayMin = toDisplayValue(min, quantity, units);
  const displayMax = toDisplayValue(max, quantity, units);

  const [editing, setEditing] = useState(false);
  const [draft, setDraft] = useState(displayVal.toFixed(precision));

  useEffect(() => {
    if (!editing) {
      setDraft(displayVal.toFixed(precision));
    }
  }, [displayVal, precision, editing]);

  const diffFromStock = value - stockValue;
  const isModified = Math.abs(diffFromStock) > step * 0.25;

  const commitDraft = () => {
    setEditing(false);
    const parsed = Number.parseFloat(draft);
    if (!Number.isFinite(parsed)) {
      setDraft(displayVal.toFixed(precision));
      return;
    }
    const canonical = clamp(fromDisplayValue(parsed, quantity, units), min, max);
    onChange(clamp(snapToStep(canonical, step), min, max));
  };

  const handleStep = (dir: -1 | 1) => {
    if (locked) return;
    const next = clamp(value + dir * step, min, max);
    onChange(clamp(snapToStep(next, step), min, max));
  };

  const stockPct = clamp(((stockValue - min) / Math.max(0.0001, max - min)) * 100, 0, 100);

  return (
    <div
      data-slider-id={id}
      className={`rounded-md border px-3 py-2.5 transition-colors ${
        highlighted
          ? 'border-amber-400 bg-amber-500/10'
          : locked
          ? 'border-[#1A2230] bg-[#0B0F17]/70 opacity-75'
          : 'border-[#1F2937] bg-[#0E131B]'
      }`}
    >
      <div className="flex items-center justify-between gap-2 mb-1.5">
        <div className="flex items-center gap-1.5 min-w-0">
          <label
            htmlFor={`slider-${id}`}
            className="text-[13px] font-medium text-slate-100 truncate"
          >
            {label}
          </label>
          {locked && (
            <span
              className="inline-flex items-center gap-1 text-[11px] text-slate-300 whitespace-nowrap"
              title={lockReason ?? 'Part locked in Car Setup'}
            >
              <Lock className="w-3 h-3" aria-hidden="true" />
              Locked
            </span>
          )}
        </div>

        <div className="flex items-center gap-1.5 shrink-0">
          {!locked && isModified && (
            <button
              type="button"
              onClick={() => onChange(stockValue)}
              title={`Reset ${label} to stock`}
              aria-label={`Reset ${label} to stock`}
              className="p-1 text-slate-400 hover:text-cyan-300 rounded transition-colors"
            >
              <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
            </button>
          )}

          {editing && !locked ? (
            <input
              type="text"
              inputMode="decimal"
              aria-label={`${label} exact value`}
              value={draft}
              autoFocus
              onChange={(e) => {
                if (/^-?\d*\.?\d*$/.test(e.target.value)) {
                  setDraft(e.target.value);
                }
              }}
              onBlur={commitDraft}
              onKeyDown={(e) => {
                if (e.key === 'Enter') commitDraft();
                if (e.key === 'Escape') {
                  setEditing(false);
                  setDraft(displayVal.toFixed(precision));
                }
              }}
              className="w-20 px-1.5 py-0.5 text-right text-[13px] font-mono-tabular bg-[#121721] text-cyan-300 border border-cyan-500 rounded focus:outline-none"
            />
          ) : (
            <button
              type="button"
              disabled={locked}
              onClick={() => !locked && setEditing(true)}
              title={locked ? lockReason : 'Click to type exact number'}
              className={`font-mono-tabular text-[13px] font-semibold px-1.5 py-0.5 rounded transition-colors ${
                locked
                  ? 'text-slate-400 cursor-not-allowed'
                  : isModified
                  ? 'text-cyan-300 hover:bg-cyan-500/10'
                  : 'text-slate-100 hover:bg-slate-800'
              }`}
            >
              {displayVal.toFixed(precision)}
              {unitLabel ? (
                <span className="text-[11px] text-slate-300 ml-0.5 font-normal">
                  {unitLabel}
                </span>
              ) : null}
            </button>
          )}
        </div>
      </div>

      {/* Slider Row with - / + Fine Stepper Buttons */}
      <div className="flex items-center gap-2">
        <button
          type="button"
          disabled={locked || value <= min}
          onClick={() => handleStep(-1)}
          aria-label={`Decrease ${label}`}
          className="w-6 h-6 inline-flex items-center justify-center rounded border border-[#243042] bg-[#121721] text-slate-300 hover:text-cyan-300 hover:border-cyan-500/50 disabled:opacity-35 disabled:cursor-not-allowed shrink-0 transition-colors"
        >
          <Minus className="w-3 h-3" aria-hidden="true" />
        </button>

        <div className="relative flex-1 flex items-center">
          {/* Stock baseline tick marker */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute top-1/2 -translate-y-1/2 w-0.5 h-3 bg-slate-500/70 rounded"
            style={{ left: `${stockPct}%` }}
          />
          <input
            id={`slider-${id}`}
            type="range"
            min={min}
            max={max}
            step={step}
            value={value}
            disabled={locked}
            onChange={(e) => onChange(clamp(snapToStep(Number.parseFloat(e.target.value), step), min, max))}
            className="wm-slider relative z-10"
          />
        </div>

        <button
          type="button"
          disabled={locked || value >= max}
          onClick={() => handleStep(1)}
          aria-label={`Increase ${label}`}
          className="w-6 h-6 inline-flex items-center justify-center rounded border border-[#243042] bg-[#121721] text-slate-300 hover:text-cyan-300 hover:border-cyan-500/50 disabled:opacity-35 disabled:cursor-not-allowed shrink-0 transition-colors"
        >
          <Plus className="w-3 h-3" aria-hidden="true" />
        </button>
      </div>

      {/* Min / Max or Directional Hints */}
      <div className="flex items-center justify-between text-[11px] text-slate-400 mt-1.5 font-mono-tabular">
        <span>{leftHint ?? `${displayMin.toFixed(precision)}${unitLabel ? ` ${unitLabel}` : ''}`}</span>
        <span>{rightHint ?? `${displayMax.toFixed(precision)}${unitLabel ? ` ${unitLabel}` : ''}`}</span>
      </div>
    </div>
  );
};
