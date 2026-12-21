import React from 'react';
import { PhysicsAnalysis, UnitSystem, ViewMode } from '../types/tuning';
import { clamp } from '../engine/bounds';
import { formatQuantity } from '../engine/units';

interface Props {
  analysis: PhysicsAnalysis;
  viewMode: ViewMode;
  units: UnitSystem;
}

function BalanceMeter({
  label,
  value,
  verdict,
}: {
  label: string;
  value: number; // -100 to +100
  verdict: string;
}) {
  const pct = clamp(((value + 100) / 200) * 100, 4, 96);
  const abs = Math.abs(value);
  const tone =
    abs <= 12
      ? 'text-emerald-400'
      : abs <= 34
      ? 'text-cyan-400'
      : 'text-amber-400';
  const dotColor =
    abs <= 12 ? '#10B981' : abs <= 34 ? '#06B6D4' : '#F59E0B';

  return (
    <div className="bg-[#0E131B] border border-[#1F2937] rounded-md px-3 py-2.5">
      <div className="flex items-center justify-between gap-2 mb-1.5">
        <span className="text-xs font-medium text-slate-300">{label}</span>
        <span className={`text-[11px] font-medium ${tone}`}>{verdict}</span>
      </div>
      <div className="relative h-2 rounded-full bg-[#1A2230]">
        {/* Neutral center line */}
        <div className="absolute left-1/2 top-0 bottom-0 w-px bg-slate-500/80" />
        {/* Fill from center to marker */}
        <div
          className="absolute top-0 bottom-0 rounded-full opacity-40"
          style={{
            left: value >= 0 ? '50%' : `${pct}%`,
            width: `${Math.abs(pct - 50)}%`,
            backgroundColor: dotColor,
          }}
        />
        {/* Active marker */}
        <div
          className="absolute top-1/2 -translate-y-1/2 -translate-x-1/2 w-2.5 h-2.5 rounded-full border border-[#0A0D12]"
          style={{ left: `${pct}%`, backgroundColor: dotColor }}
        />
      </div>
      <div className="flex items-center justify-between text-[11px] text-slate-400 mt-1.5 font-mono-tabular">
        <span>Understeer</span>
        <span className="text-slate-300">{value > 0 ? `+${value}` : value}</span>
        <span>Oversteer</span>
      </div>
    </div>
  );
}

export const CorneringBalanceStrip: React.FC<Props> = ({
  analysis,
  viewMode,
  units,
}) => {
  const { balance, balanceVerdict, pro, plainEnglishSummary } = analysis;

  return (
    <section
      aria-label="Holistic Cornering Balance"
      className="bg-[#121721] border border-[#1F2937] rounded-lg p-3.5 flex flex-col gap-3"
    >
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h2 className="text-xs font-semibold text-slate-100 tracking-wide">
          Holistic Cornering Balance
        </h2>
        <p className="text-[13px] text-slate-300">{plainEnglishSummary}</p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-2.5">
        <BalanceMeter
          label="Corner Entry"
          value={balance.entry}
          verdict={balanceVerdict.entry}
        />
        <BalanceMeter
          label="Mid-Corner"
          value={balance.mid}
          verdict={balanceVerdict.mid}
        />
        <BalanceMeter
          label="Corner Exit"
          value={balance.exit}
          verdict={balanceVerdict.exit}
        />
      </div>

      {/* Pro Mode Engineering Telemetry Strip */}
      {viewMode === 'pro' && (
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-2 pt-2 border-t border-[#1F2937]">
          <div className="bg-[#0E131B] border border-[#1F2937] rounded px-2.5 py-1.5">
            <div className="text-[11px] text-slate-300">Mech Balance</div>
            <div className="font-mono-tabular text-sm font-semibold text-cyan-300">
              {pro.mechanicalBalance.toFixed(2)}
            </div>
          </div>
          <div className="bg-[#0E131B] border border-[#1F2937] rounded px-2.5 py-1.5">
            <div className="text-[11px] text-slate-300">Aero Balance</div>
            <div className="font-mono-tabular text-sm font-semibold text-cyan-300">
              {pro.aeroBalance.toFixed(2)}
            </div>
          </div>
          <div className="bg-[#0E131B] border border-[#1F2937] rounded px-2.5 py-1.5">
            <div className="text-[11px] text-slate-300">Susp Freq (F/R)</div>
            <div className="font-mono-tabular text-sm font-semibold text-slate-100">
              {pro.naturalFreqFrontHz.toFixed(1)}/{pro.naturalFreqRearHz.toFixed(1)}{' '}
              <span className="text-[11px] text-slate-300 font-normal">Hz</span>
            </div>
          </div>
          <div className="bg-[#0E131B] border border-[#1F2937] rounded px-2.5 py-1.5">
            <div className="text-[11px] text-slate-300">Bump/Reb (F/R)</div>
            <div className="font-mono-tabular text-sm font-semibold text-slate-100">
              {pro.bumpReboundRatioFrontPct}%/{pro.bumpReboundRatioRearPct}%
            </div>
          </div>
          <div className="bg-[#0E131B] border border-[#1F2937] rounded px-2.5 py-1.5">
            <div className="text-[11px] text-slate-300">Front Roll Stiff</div>
            <div className="font-mono-tabular text-sm font-semibold text-slate-100">
              {pro.rollStiffnessFrontPct}%
            </div>
          </div>
          <div className="bg-[#0E131B] border border-[#1F2937] rounded px-2.5 py-1.5">
            <div className="text-[11px] text-slate-300">Est. Top Speed</div>
            <div className="font-mono-tabular text-sm font-semibold text-emerald-300">
              {formatQuantity(pro.estimatedTopSpeedMph, 'speed', units)}
            </div>
          </div>
        </div>
      )}
    </section>
  );
};
