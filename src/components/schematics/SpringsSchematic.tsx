import React, { useState } from 'react';
import {
  CarProfile,
  PhysicsAnalysis,
  TuneSettings,
  UnitSystem,
} from '../../types/tuning';
import { clamp, computeTuneBounds } from '../../engine/bounds';
import { formatQuantity } from '../../engine/units';
import {
  projectSideBlueprint,
  resolveBlueprintPack,
} from '../../engine/blueprintRegistry';
import {
  CadLeaderCallout,
  DraftingGridBackdrop,
  HybridSideBlueprint,
} from './BlueprintCanvas';

interface Props {
  profile: CarProfile;
  tune: TuneSettings;
  analysis: PhysicsAnalysis;
  units: UnitSystem;
  showCallouts?: boolean;
}

type PitchMode = 'static' | 'dive' | 'squat' | 'bump';

/**
 * Crisp amber X-ray coilover strut matching the motorsport CAD drafting style.
 */
const AmberCoiloverOverlay: React.FC<{
  x: number;
  topY: number;
  hubY: number;
  stiffnessNorm: number;
  tiltDeg?: number;
  bottoming?: boolean;
}> = ({ x, topY, hubY, stiffnessNorm, tiltDeg = 0, bottoming = false }) => {
  const stroke = bottoming ? '#EF4444' : '#FB923C';
  const height = Math.max(22, hubY - topY);
  const springTop = topY + 6;
  const springBot = topY + height * 0.74;
  const springH = Math.max(14, springBot - springTop);
  const coils = 5;
  const step = springH / coils;

  let coilPath = `M 0 ${springTop - topY}`;
  for (let i = 0; i < coils; i++) {
    const y1 = springTop - topY + i * step + step * 0.25;
    const y2 = springTop - topY + i * step + step * 0.75;
    coilPath += ` L -6.8 ${y1} L 6.8 ${y2}`;
  }
  coilPath += ` L 0 ${springBot - topY}`;

  return (
    <g transform={`translate(${x}, ${topY}) rotate(${tiltDeg})`}>
      {/* Upper camber top-hat mount plate (compact so it sits cleanly inside strut tower) */}
      <rect
        x="-7.5"
        y="-1.5"
        width="15"
        height="3.5"
        rx="1"
        fill="#0A111A"
        stroke={stroke}
        strokeWidth="1.35"
      />
      <line x1="-4.2" y1="-3.8" x2="-4.2" y2="-1.5" stroke={stroke} strokeWidth="1.3" />
      <line x1="4.2" y1="-3.8" x2="4.2" y2="-1.5" stroke={stroke} strokeWidth="1.3" />
      {/* Inner monotube damper rod extending down to axle hub */}
      <rect
        x="-2.5"
        y="3"
        width="5"
        height={height * 0.76}
        rx="1.1"
        fill="#0A111A"
        fillOpacity="0.82"
        stroke={stroke}
        strokeOpacity="0.7"
        strokeWidth="1.15"
      />
      <line
        x1="0"
        y1={height * 0.76}
        x2="0"
        y2={height}
        stroke={stroke}
        strokeWidth="2.2"
      />
      {/* Lower threaded spring perch */}
      <rect x="-7" y={springBot - topY} width="14" height="2.8" rx="1" fill={stroke} />
      {/* Helical coil spring */}
      <path
        d={coilPath}
        fill="none"
        stroke={stroke}
        strokeWidth={1.55 + stiffnessNorm * 1.35}
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </g>
  );
};

export const SpringsSchematic: React.FC<Props> = ({
  profile,
  tune,
  analysis,
  units,
  showCallouts = true,
}) => {
  const [pitchMode, setPitchMode] = useState<PitchMode>('static');
  const bounds = computeTuneBounds(profile);
  const pack = resolveBlueprintPack(profile);

  const sfNorm = clamp(
    (tune.springFront - bounds.springFront.min) /
      Math.max(1, bounds.springFront.max - bounds.springFront.min),
    0,
    1
  );
  const srNorm = clamp(
    (tune.springRear - bounds.springRear.min) /
      Math.max(1, bounds.springRear.max - bounds.springRear.min),
    0,
    1
  );
  const rhFNorm = clamp(
    (tune.rideHeightFront - bounds.rideHeightFront.min) /
      Math.max(0.1, bounds.rideHeightFront.max - bounds.rideHeightFront.min),
    0,
    1
  );
  const rhRNorm = clamp(
    (tune.rideHeightRear - bounds.rideHeightRear.min) /
      Math.max(0.1, bounds.rideHeightRear.max - bounds.rideHeightRear.min),
    0,
    1
  );

  // Dynamic load simulation compressions (0..1 normalized)
  let frontCompress = 0;
  let rearCompress = 0;
  if (pitchMode === 'dive') {
    frontCompress = (1.0 - sfNorm * 0.65) * 0.52;
    rearCompress = -(1.0 - srNorm * 0.55) * 0.22;
  } else if (pitchMode === 'squat') {
    frontCompress = -(1.0 - sfNorm * 0.55) * 0.22;
    rearCompress = (1.0 - srNorm * 0.65) * 0.52;
  } else if (pitchMode === 'bump') {
    frontCompress = (1.0 - sfNorm * 0.6) * 0.62;
    rearCompress = (1.0 - srNorm * 0.6) * 0.62;
  }

  const effFrontNorm = clamp(rhFNorm - frontCompress, 0, 1);
  const effRearNorm = clamp(rhRNorm - rearCompress, 0, 1);
  const avgNorm = (effFrontNorm + effRearNorm) / 2;

  // Map normalized ride height [0..1] strictly within zero-clip fender envelope:
  // 0.0 (slammed) -> +maxDropPx; 0.5 (mid) -> 0; 1.0 (max lift) -> -maxLiftPx
  const bodyOffsetY =
    avgNorm < 0.5
      ? (0.5 - avgNorm) * 2 * pack.side.maxDropPx
      : -(avgNorm - 0.5) * 2 * pack.side.maxLiftPx;

  // Front is on LEFT, Rear is on RIGHT -> nose down (front lower than rear) = negative rotation
  const pitchAngleDeg = clamp((effFrontNorm - effRearNorm) * 4.4, -3.4, 3.4);
  const isBottoming = effFrontNorm <= 0.06 || effRearNorm <= 0.06;
  const rakeIn = tune.rideHeightRear - tune.rideHeightFront;

  const W = 600;
  const H = 280;
  const roadY = 232;
  const layout = projectSideBlueprint(pack, W / 2, roadY, 392, 152);

  // Dashed ride-height datum line rises/lowers subtly with average clearance
  const datumLineY = roadY - 5 - avgNorm * 10;

  // Strut top anchors track the moving chassis body + exact pitch rotation smoothly inside the fender tower
  const frontStrutTopY = layout.strutTopFront.y + bodyOffsetY - pitchAngleDeg * 1.15;
  const rearStrutTopY = layout.strutTopRear.y + bodyOffsetY + pitchAngleDeg * 1.15;

  return (
    <div className="flex flex-col gap-3">
      <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
        <span className="text-slate-400 font-mono-tabular">
          Freq:{' '}
          <strong className="text-cyan-400">
            {analysis.pro.naturalFreqFrontHz.toFixed(2)} Hz
          </strong>{' '}
          F ·{' '}
          <strong className="text-amber-400">
            {analysis.pro.naturalFreqRearHz.toFixed(2)} Hz
          </strong>{' '}
          R · Rake:{' '}
          <strong className="text-slate-200">
            {rakeIn >= 0 ? '+' : ''}
            {formatQuantity(rakeIn, 'rideHeight', units)}
          </strong>
        </span>

        <div
          className="inline-flex items-center p-0.5 rounded-md bg-[#0E131B] border border-[#1F2937]"
          role="group"
          aria-label="Suspension Load Simulation"
        >
          {(
            [
              ['static', 'Static'],
              ['dive', 'Braking Dive'],
              ['squat', 'Accel Squat'],
              ['bump', 'Bump Hit'],
            ] as const
          ).map(([id, label]) => (
            <button
              key={id}
              type="button"
              onClick={() => setPitchMode(id)}
              className={`px-2 py-1 text-xs rounded transition-colors whitespace-nowrap ${
                pitchMode === id
                  ? 'bg-cyan-500/20 text-cyan-300 font-medium'
                  : 'text-slate-400 hover:text-slate-200'
              }`}
            >
              {label}
            </button>
          ))}
        </div>
      </div>

      <svg
        viewBox={`0 0 ${W} ${H}`}
        className="w-full h-auto max-h-[296px] bg-[#0A111A] rounded-lg border border-[#1F2937]"
        role="img"
        aria-label={`Hybrid Side Profile Springs and Ride Height Blueprint for ${pack.label}`}
      >
        <DraftingGridBackdrop
          idPrefix="springs"
          width={W}
          height={H}
          modelLabel={pack.label}
          viewLabel={`Side Elevation · Pitch ${pitchAngleDeg >= 0 ? '+' : ''}${pitchAngleDeg.toFixed(1)}°`}
        />

        {/* Road surface solid datum + dashed ride-height reference line (matching springs_example) */}
        <line
          x1="76"
          y1={roadY}
          x2="524"
          y2={roadY}
          stroke="#38BDF8"
          strokeOpacity="0.72"
          strokeWidth="1.5"
        />
        <line
          x1="76"
          y1={datumLineY}
          x2="524"
          y2={datumLineY}
          stroke="#38BDF8"
          strokeOpacity="0.45"
          strokeWidth="1.15"
          strokeDasharray="6 4"
        />

        {pitchMode === 'bump' && (
          <path
            d={`M ${layout.frontHub.x - 38} ${roadY} Q ${layout.frontHub.x} ${roadY - 14} ${layout.frontHub.x + 38} ${roadY} M ${layout.rearHub.x - 38} ${roadY} Q ${layout.rearHub.x} ${roadY - 14} ${layout.rearHub.x + 38} ${roadY}`}
            fill="#141E2E"
            stroke="#F59E0B"
            strokeWidth="1.4"
          />
        )}

        {/* Zero-Clip Layered Side Blueprint (wheels stay planted, body drops/lifts cleanly) */}
        <HybridSideBlueprint
          pack={pack}
          layout={layout}
          bodyOffsetY={bodyOffsetY}
          bodyPitchDeg={pitchAngleDeg}
        />

        {/* Live Glowing Amber X-Ray Coilovers anchored to exact front & rear wheel hubs */}
        <AmberCoiloverOverlay
          x={layout.frontHub.x}
          topY={frontStrutTopY}
          hubY={layout.frontHub.y}
          stiffnessNorm={sfNorm}
          tiltDeg={-6}
          bottoming={effFrontNorm <= 0.06}
        />
        <AmberCoiloverOverlay
          x={layout.rearHub.x}
          topY={rearStrutTopY}
          hubY={layout.rearHub.y}
          stiffnessNorm={srNorm}
          tiltDeg={3}
          bottoming={effRearNorm <= 0.06}
        />

        {/* Off-Car Perimeter CAD Leader-Line Callouts */}
        <CadLeaderCallout
          visible={showCallouts}
          anchorX={layout.frontHub.x - 4}
          anchorY={frontStrutTopY + 12}
          elbowX={148}
          elbowY={58}
          labelX={106}
          align="right"
          label="Front Spring"
          value={formatQuantity(tune.springFront, 'spring', units)}
          tone={effFrontNorm <= 0.06 ? 'red' : 'amber'}
        />
        <CadLeaderCallout
          visible={showCallouts}
          anchorX={layout.rearHub.x + 4}
          anchorY={rearStrutTopY + 12}
          elbowX={452}
          elbowY={58}
          labelX={494}
          align="left"
          label="Rear Spring"
          value={formatQuantity(tune.springRear, 'spring', units)}
          tone={effRearNorm <= 0.06 ? 'red' : 'amber'}
        />
        <CadLeaderCallout
          visible={showCallouts}
          anchorX={layout.frontHub.x - layout.wheelR - 8}
          anchorY={datumLineY}
          elbowX={112}
          elbowY={254}
          labelX={152}
          align="left"
          label="Front Height"
          value={formatQuantity(tune.rideHeightFront, 'rideHeight', units)}
          tone="cyan"
        />
        <CadLeaderCallout
          visible={showCallouts}
          anchorX={layout.rearHub.x + layout.wheelR + 8}
          anchorY={datumLineY}
          elbowX={488}
          elbowY={254}
          labelX={448}
          align="right"
          label="Rear Height"
          value={formatQuantity(tune.rideHeightRear, 'rideHeight', units)}
          tone="cyan"
        />

        {isBottoming && (
          <g>
            <rect
              x="160"
              y="26"
              width="280"
              height="20"
              rx="4"
              fill="#450A0A"
              fillOpacity="0.88"
              stroke="#EF4444"
              strokeWidth="1"
            />
            <text
              x="300"
              y="39.5"
              textAnchor="middle"
              className="fill-red-300 text-[9.5px] font-semibold"
            >
              Bump Stop Impact — Raise Ride Height or Springs
            </text>
          </g>
        )}
      </svg>
    </div>
  );
};
