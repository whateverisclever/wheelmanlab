import React from 'react';
import { CarProfile, PhysicsAnalysis, TuneSettings, UnitSystem } from '../../types/tuning';
import { formatQuantity } from '../../engine/units';
import { getDisciplineTargets } from '../../engine/physicsEngine';
import { clamp } from '../../engine/bounds';
import { CadLeaderCallout, DraftingGridBackdrop } from './BlueprintCanvas';

interface Props {
  profile: CarProfile;
  tune: TuneSettings;
  analysis: PhysicsAnalysis;
  units: UnitSystem;
  showCallouts?: boolean;
}

function TireCrossSection({
  label,
  psi,
  idealPsi,
  patchPct,
  units,
  centerX,
  calloutSide,
  showCallouts,
}: {
  label: string;
  psi: number;
  idealPsi: number;
  patchPct: number;
  units: UnitSystem;
  centerX: number;
  calloutSide: 'left' | 'right';
  showCallouts: boolean;
}) {
  const diff = psi - idealPsi;
  const bulge = clamp(-diff * 0.9, -9, 10);
  const crown = clamp(diff * 0.65, -5, 8);
  const isOver = diff > 4.5;
  const isUnder = diff < -4.5;
  const isOptimal = Math.abs(diff) <= 2.5;

  const statusColor = isOver
    ? '#EF4444'
    : isUnder
    ? '#FB923C'
    : isOptimal
    ? '#10B981'
    : '#4CC9F0';

  const statusLabel = isOver
    ? 'Overinflated Crown'
    : isUnder
    ? 'Heavy Sidewall Flex'
    : isOptimal
    ? 'Optimal Footprint'
    : diff > 0
    ? 'Crisp / Slightly Firm'
    : 'Plush / Slightly Soft';

  const patchWidth = clamp(104 - Math.abs(diff) * 2.8, 52, 108);
  const patchX = centerX - patchWidth / 2;
  const roadY = 172;
  const rimTopY = 92;

  return (
    <g>
      {/* Axle Header & Pressure Readout */}
      <text
        x={centerX}
        y={42}
        textAnchor="middle"
        className="fill-slate-400 text-[10px] font-mono-tabular font-medium tracking-wider"
      >
        {label}
      </text>
      <text
        x={centerX}
        y={62}
        textAnchor="middle"
        className="fill-slate-100 text-[16px] font-semibold font-mono-tabular"
      >
        {formatQuantity(psi, 'pressure', units)}
      </text>
      <text
        x={centerX}
        y={76}
        textAnchor="middle"
        fill={statusColor}
        className="text-[9.5px] font-medium"
      >
        {statusLabel}
      </text>

      {/* Forged Alloy Wheel Barrel & Flanges (Cyan Blueprint Linework) */}
      <path
        d={`M ${centerX - 44} ${rimTopY} L ${centerX + 44} ${rimTopY} L ${centerX + 40} ${rimTopY + 22} L ${centerX - 40} ${rimTopY + 22} Z`}
        fill="#0B1523"
        stroke="#4CC9F0"
        strokeWidth="1.5"
      />
      <line x1={centerX - 30} y1={rimTopY} x2={centerX - 30} y2={rimTopY + 22} stroke="#38BDF8" strokeOpacity="0.45" strokeWidth="1.1" />
      <line x1={centerX + 30} y1={rimTopY} x2={centerX + 30} y2={rimTopY + 22} stroke="#38BDF8" strokeOpacity="0.45" strokeWidth="1.1" />
      {/* Valve Stem */}
      <line x1={centerX} y1={rimTopY} x2={centerX} y2={rimTopY - 8} stroke="#4CC9F0" strokeWidth="2" />

      {/* Tire Carcass + Sidewalls + Tread Belt (Cyan Structural Blueprint) */}
      <path
        d={`M ${centerX - 40} ${rimTopY + 20}
            Q ${centerX - 62 - bulge} ${rimTopY + 48}, ${centerX - 52} ${roadY - 5}
            Q ${centerX} ${roadY - 1 + crown}, ${centerX + 52} ${roadY - 5}
            Q ${centerX + 62 + bulge} ${rimTopY + 48}, ${centerX + 40} ${rimTopY + 20} Z`}
        fill="#0A121D"
        stroke="#4CC9F0"
        strokeWidth="2.0"
      />

      {/* Steel Belted Tread Ply */}
      <path
        d={`M ${centerX - 46} ${roadY - 10} Q ${centerX} ${roadY - 7 + crown * 0.85}, ${centerX + 46} ${roadY - 10}`}
        fill="none"
        stroke="#38BDF8"
        strokeOpacity="0.55"
        strokeWidth="2.0"
        strokeDasharray="6 3"
      />

      {/* Inner Pressurized Air Chamber Tint */}
      <path
        d={`M ${centerX - 32} ${rimTopY + 24}
            Q ${centerX - 50 - bulge * 0.7} ${rimTopY + 46}, ${centerX - 42} ${roadY - 15}
            Q ${centerX} ${roadY - 13 + crown * 0.7}, ${centerX + 42} ${roadY - 15}
            Q ${centerX + 50 + bulge * 0.7} ${rimTopY + 46}, ${centerX + 32} ${rimTopY + 24} Z`}
        fill={statusColor}
        fillOpacity="0.14"
      />

      {/* Road Surface Datum Line */}
      <line x1={centerX - 86} y1={roadY} x2={centerX + 86} y2={roadY} stroke="#38BDF8" strokeOpacity="0.5" strokeWidth="1.35" />

      {/* Glowing Contact Pressure Footprint Bar */}
      <line
        x1={patchX}
        y1={roadY}
        x2={patchX + patchWidth}
        y2={roadY}
        stroke={statusColor}
        strokeWidth="4.4"
        strokeLinecap="round"
        filter="url(#tire-glow)"
      />

      {/* Top-Down Thermal Contact Patch Footprint */}
      <g transform={`translate(${centerX - 60}, 192)`}>
        <text
          x="60"
          y="8"
          textAnchor="middle"
          className="fill-slate-400 text-[9.5px] font-mono-tabular"
        >
          Contact Footprint ({patchPct}%)
        </text>
        <rect
          x="0"
          y="16"
          width="120"
          height="56"
          rx="10"
          fill="#080F18"
          stroke="#27405C"
          strokeWidth="1.4"
        />
        {/* Tread grooves */}
        <line x1="27" y1="18" x2="27" y2="70" stroke="#192B40" strokeWidth="1.7" />
        <line x1="60" y1="18" x2="60" y2="70" stroke="#192B40" strokeWidth="1.7" />
        <line x1="93" y1="18" x2="93" y2="70" stroke="#192B40" strokeWidth="1.7" />

        {isUnder ? (
          <>
            <rect x="6" y="21" width="30" height="46" rx="6" fill={statusColor} fillOpacity="0.56" />
            <rect x="84" y="21" width="30" height="46" rx="6" fill={statusColor} fillOpacity="0.56" />
            <rect x="39" y="27" width="42" height="34" rx="5" fill={statusColor} fillOpacity="0.18" />
          </>
        ) : isOver ? (
          <rect x="37" y="21" width="46" height="46" rx="8" fill={statusColor} fillOpacity="0.62" />
        ) : (
          <rect
            x={60 - patchWidth / 2}
            y="20"
            width={patchWidth}
            height="48"
            rx="8"
            fill={statusColor}
            fillOpacity="0.46"
          />
        )}
      </g>

      {/* Off-Tire CAD Leader Callout */}
      {calloutSide === 'left' ? (
        <CadLeaderCallout
          anchorX={centerX - 54 - bulge * 0.4}
          anchorY={140}
          elbowX={centerX - 88}
          elbowY={122}
          labelX={centerX - 102}
          align="right"
          label="Patch Area"
          value={`${patchPct}%`}
          tone={isOver ? 'red' : isUnder ? 'amber' : 'cyan'}
          visible={showCallouts}
        />
      ) : (
        <CadLeaderCallout
          anchorX={centerX + 54 + bulge * 0.4}
          anchorY={140}
          elbowX={centerX + 88}
          elbowY={122}
          labelX={centerX + 102}
          align="left"
          label="Patch Area"
          value={`${patchPct}%`}
          tone={isOver ? 'red' : isUnder ? 'amber' : 'cyan'}
          visible={showCallouts}
        />
      )}
    </g>
  );
}

export const TiresSchematic: React.FC<Props> = ({
  profile,
  tune,
  analysis,
  units,
  showCallouts = true,
}) => {
  const targets = getDisciplineTargets(profile.discipline, profile.tireCompound);
  const avgPsi = (tune.tirePressureFront + tune.tirePressureRear) / 2;
  const responseRatio = clamp(((avgPsi - 15) / 40) * 100, 5, 95);

  return (
    <div className="flex flex-col gap-3">
      <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-slate-400">
        <span>
          Tire Compound:{' '}
          <strong className="text-slate-200 font-medium">{profile.tireCompound}</strong>
        </span>
        <span className="font-mono-tabular">
          Target Window: {formatQuantity(targets.idealPsiFront, 'pressure', units)} F ·{' '}
          {formatQuantity(targets.idealPsiRear, 'pressure', units)} R
        </span>
      </div>

      <svg
        viewBox="0 0 640 282"
        className="w-full h-auto max-h-[300px] bg-[#0A111A] rounded-lg border border-[#1E2B3C]"
        role="img"
        aria-label="CAD Front and Rear Tire Cross-Section and Contact Patch Schematic"
      >
        <defs>
          <filter id="tire-glow" x="-25%" y="-25%" width="150%" height="150%">
            <feGaussianBlur stdDeviation="2.1" result="b" />
            <feMerge>
              <feMergeNode in="b" />
              <feMergeNode in="SourceGraphic" />
            </feMerge>
          </filter>
        </defs>

        <DraftingGridBackdrop
          idPrefix="tire"
          width={640}
          height={282}
          modelLabel="Tire Carcass & Contact Patch"
          viewLabel={profile.tireCompound.toUpperCase()}
        />

        <TireCrossSection
          label="FRONT AXLE"
          psi={tune.tirePressureFront}
          idealPsi={targets.idealPsiFront}
          patchPct={analysis.pro.contactPatchFrontPct}
          units={units}
          centerX={195}
          calloutSide="left"
          showCallouts={showCallouts}
        />

        <line
          x1="320"
          y1="32"
          x2="320"
          y2="266"
          stroke="#1E3046"
          strokeDasharray="4 4"
        />

        <TireCrossSection
          label="REAR AXLE"
          psi={tune.tirePressureRear}
          idealPsi={targets.idealPsiRear}
          patchPct={analysis.pro.contactPatchRearPct}
          units={units}
          centerX={445}
          calloutSide="right"
          showCallouts={showCallouts}
        />
      </svg>

      {/* Grip vs Steering Response Gauge */}
      <div className="bg-[#0E131B] border border-[#1F2937] rounded-md px-3.5 py-2.5">
        <div className="flex items-center justify-between text-xs mb-1.5">
          <span className="text-slate-400">Mechanical Grip &amp; Compliance</span>
          <span className="text-slate-300 font-medium">Sidewall Stiffness Balance</span>
          <span className="text-slate-400">Turn-In Crispness</span>
        </div>
        <div className="relative h-2 rounded-full bg-[#1A2230] overflow-hidden">
          <div
            className="absolute inset-y-0 left-0 bg-cyan-500/40"
            style={{ width: `${responseRatio}%` }}
          />
          <div
            className="absolute top-0 bottom-0 w-1.5 bg-cyan-400 rounded-full -translate-x-1/2"
            style={{ left: `${responseRatio}%` }}
          />
        </div>
      </div>
    </div>
  );
};
