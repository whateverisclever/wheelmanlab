import React from 'react';
import {
  CarProfile,
  GearCurvePoint,
  PhysicsAnalysis,
  TuneSettings,
  UnitSystem,
} from '../../types/tuning';
import { formatQuantity, toDisplayValue } from '../../engine/units';
import { DraftingGridBackdrop } from './BlueprintCanvas';

interface Props {
  profile: CarProfile;
  tune: TuneSettings;
  analysis: PhysicsAnalysis;
  units: UnitSystem;
  baselineCurve?: GearCurvePoint[];
  compact?: boolean;
}

export const GearingSchematic: React.FC<Props> = ({
  profile,
  tune,
  analysis,
  units,
  baselineCurve,
  compact = false,
}) => {
  const curve = analysis.gearCurve;
  const maxCurveSpeedMph = Math.max(
    140,
    ...curve.map((g) => g.maxSpeedMph),
    ...(baselineCurve ? baselineCurve.map((g) => g.maxSpeedMph) : [])
  );
  const maxSpeedAxisMph = Math.ceil(maxCurveSpeedMph / 25) * 25;
  // Always leave clean headroom above redline so G1..Gn labels never collide with top plot border or header
  const maxRpm = Math.ceil((profile.redlineRpm + 800) / 1000) * 1000;

  const padL = 52;
  const padR = 22;
  const padT = 44;
  const padB = 34;
  const W = 560;
  const H = compact ? 242 : 290;
  const plotW = W - padL - padR;
  const plotH = H - padT - padB;

  const xOf = (mph: number) => padL + (mph / maxSpeedAxisMph) * plotW;
  const yOf = (rpm: number) => padT + plotH - (rpm / maxRpm) * plotH;

  const powerBandTopY = yOf(Math.min(profile.redlineRpm, profile.peakPowerRpm * 1.07));
  const powerBandBotY = yOf(profile.peakPowerRpm * 0.78);
  const redlineY = yOf(profile.redlineRpm);

  const buildPolyline = (pts: GearCurvePoint[]) => {
    const coords: string[] = [];
    pts.forEach((g, idx) => {
      if (idx === 0) {
        coords.push(
          `${xOf(0).toFixed(1)},${yOf(profile.powertrain === 'EV' ? 0 : 1200).toFixed(1)}`
        );
      } else {
        coords.push(`${xOf(g.minSpeedMph).toFixed(1)},${yOf(g.shiftDropRpm).toFixed(1)}`);
      }
      coords.push(`${xOf(g.maxSpeedMph).toFixed(1)},${yOf(profile.redlineRpm).toFixed(1)}`);
    });
    return coords.join(' ');
  };

  const speedTicks = [0, 0.25, 0.5, 0.75, 1].map((t) => t * maxSpeedAxisMph);
  const rpmTicks = [0, 0.25, 0.5, 0.75, 1].map((t) => Math.round(t * maxRpm));

  return (
    <div className="flex flex-col gap-3">
      <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-slate-400">
        <span>
          {profile.gearCount}-Speed {profile.powertrain} · Final Drive{' '}
          <strong className="text-slate-200 font-mono-tabular">
            {tune.finalDrive.toFixed(2)}
          </strong>
        </span>
        <span className="font-mono-tabular">
          Est. Top Speed:{' '}
          <strong className="text-cyan-400">
            {formatQuantity(analysis.pro.estimatedTopSpeedMph, 'speed', units)}
          </strong>{' '}
          · Spacing:{' '}
          <strong className="text-slate-200">
            {analysis.pro.gearSpacingEfficiencyPct}%
          </strong>
        </span>
      </div>

      <svg
        viewBox={`0 0 ${W} ${H}`}
        className="w-full h-auto max-h-[296px] bg-[#0A111A] rounded-lg border border-[#1F2937]"
        role="img"
        aria-label="CAD Telemetry RPM versus Speed Sawtooth Gear Ratio Curve"
      >
        <DraftingGridBackdrop
          idPrefix={compact ? 'gear-compact' : 'gear-main'}
          width={W}
          height={H}
          modelLabel={`Gearbox · ${profile.gearCount}-Spd · FD ${tune.finalDrive.toFixed(2)}`}
          viewLabel={`Redline ${profile.redlineRpm.toLocaleString()} RPM`}
        />

        {/* Plot Frame */}
        <rect
          x={padL}
          y={padT}
          width={plotW}
          height={plotH}
          fill="#091019"
          fillOpacity="0.72"
          stroke="#1E2D40"
          strokeWidth="1"
        />

        {/* Grid lines */}
        {rpmTicks.map((rpm) => (
          <g key={rpm}>
            <line
              x1={padL}
              y1={yOf(rpm)}
              x2={W - padR}
              y2={yOf(rpm)}
              stroke="#172334"
              strokeWidth="1"
            />
            <text
              x={padL - 8}
              y={yOf(rpm) + 3.5}
              textAnchor="end"
              className="fill-slate-400 text-[10px] font-mono-tabular"
            >
              {(rpm / 1000).toFixed(0)}k
            </text>
          </g>
        ))}

        {speedTicks.map((mph) => (
          <g key={mph}>
            <line
              x1={xOf(mph)}
              y1={padT}
              x2={xOf(mph)}
              y2={H - padB}
              stroke="#172334"
              strokeWidth="1"
            />
            <text
              x={xOf(mph)}
              y={H - padB + 15}
              textAnchor="middle"
              className="fill-slate-400 text-[10px] font-mono-tabular"
            >
              {Math.round(toDisplayValue(mph, 'speed', units))}
            </text>
          </g>
        ))}

        {/* Axis labels */}
        <text
          x={padL + plotW / 2}
          y={H - 5}
          textAnchor="middle"
          className="fill-slate-400 text-[10px]"
        >
          Speed ({units === 'imperial' ? 'MPH' : 'KM/H'})
        </text>
        <text
          x={14}
          y={padT + plotH / 2}
          textAnchor="middle"
          transform={`rotate(-90 14 ${padT + plotH / 2})`}
          className="fill-slate-400 text-[10px]"
        >
          RPM
        </text>

        {/* Optimal Peak Power Band */}
        <rect
          x={padL}
          y={powerBandTopY}
          width={plotW}
          height={Math.max(6, powerBandBotY - powerBandTopY)}
          fill="#38BDF8"
          fillOpacity="0.11"
        />
        <text
          x={W - padR - 6}
          y={Math.min(H - padB - 6, powerBandTopY + 12)}
          textAnchor="end"
          className="fill-cyan-300/90 text-[8.5px] font-mono-tabular font-medium"
        >
          Peak Powerband
        </text>

        {/* Redline Ceiling */}
        <line
          x1={padL}
          y1={redlineY}
          x2={W - padR}
          y2={redlineY}
          stroke="#FB923C"
          strokeWidth="1.2"
          strokeDasharray="5 4"
        />

        {/* Aero-limited estimated top speed vertical guide */}
        <line
          x1={xOf(analysis.pro.estimatedTopSpeedMph)}
          y1={padT}
          x2={xOf(analysis.pro.estimatedTopSpeedMph)}
          y2={H - padB}
          stroke="#10B981"
          strokeWidth="1.4"
          strokeDasharray="3 3"
        />

        {/* Optional Baseline Overlay */}
        {baselineCurve && baselineCurve.length > 0 && (
          <polyline
            fill="none"
            stroke="#64748B"
            strokeWidth="1.75"
            strokeDasharray="5 4"
            points={buildPolyline(baselineCurve)}
          />
        )}

        {/* Active Gear Sawtooth Curve */}
        <polyline
          fill="none"
          stroke="#38BDF8"
          strokeWidth="2.35"
          strokeLinejoin="round"
          points={buildPolyline(curve)}
        />

        {/* Gear Peak Markers & Shift Drop Dots */}
        {curve.map((g, idx) => {
          const cx = xOf(g.maxSpeedMph);
          const cy = redlineY;
          const prevX = idx > 0 ? xOf(curve[idx - 1].maxSpeedMph) : -999;
          const tightSpacing = cx - prevX < 19;
          const labelY = Math.max(padT + 10, cy - (tightSpacing && idx % 2 === 1 ? 16 : 7));
          return (
            <g key={g.gear}>
              {idx > 0 && (
                <circle
                  cx={xOf(g.minSpeedMph)}
                  cy={yOf(g.shiftDropRpm)}
                  r="2.4"
                  fill="#0A111A"
                  stroke="#38BDF8"
                  strokeWidth="1.4"
                />
              )}
              <circle
                cx={cx}
                cy={cy}
                r="3.6"
                fill={g.isInverted ? '#EF4444' : '#FB923C'}
                stroke="#0A111A"
                strokeWidth="1.2"
              />
              <text
                x={Math.min(W - padR - 8, Math.max(padL + 8, cx))}
                y={labelY}
                textAnchor="middle"
                className={`text-[9px] font-mono-tabular font-semibold ${
                  g.isInverted ? 'fill-red-400' : 'fill-slate-100'
                }`}
              >
                G{g.gear}
              </text>
            </g>
          );
        })}
      </svg>

      {!compact && (
        <div className="grid grid-cols-3 sm:grid-cols-5 gap-2">
          {curve.slice(0, 5).map((g) => (
            <div
              key={g.gear}
              className={`bg-[#0E131B] border rounded px-2.5 py-1.5 text-xs ${
                g.isInverted ? 'border-red-500/60' : 'border-[#1F2937]'
              }`}
            >
              <div className="text-slate-400 text-[10px]">Gear {g.gear}</div>
              <div className="font-mono-tabular text-slate-100 font-medium">
                {formatQuantity(g.maxSpeedMph, 'speed', units)}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};
