import React from 'react';
import { CarProfile, TuneSettings } from '../../types/tuning';
import { clamp } from '../../engine/bounds';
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
  profile?: CarProfile;
  tune: TuneSettings;
  showCallouts?: boolean;
}

/**
 * Cross-drilled amber-to-crimson brake rotor & multi-piston caliper X-ray overlay
 * rendered cleanly behind/inside the blueprint's multi-spoke wheel hub (matching brakes_example).
 */
const AmberBrakeRotorOverlay: React.FC<{
  cx: number;
  cy: number;
  wheelR: number;
  heat: number;
  caliperSide: 'front' | 'rear';
}> = ({ cx, cy, wheelR, heat, caliperSide }) => {
  const rotorR = wheelR * 0.56;
  const hatR = wheelR * 0.24;
  const color = heat > 0.74 ? '#EF4444' : '#FB923C';
  const strokeW = 1.3 + heat * 1.1;
  const glowOpacity = 0.08 + heat * 0.24;

  // Caliper hugs rear edge of front rotor (right side) and front edge of rear rotor (left side)
  const calSign = caliperSide === 'front' ? 1 : -1;
  const calX = calSign > 0 ? rotorR * 0.55 : -rotorR * 0.55 - 7.5;

  return (
    <g transform={`translate(${cx}, ${cy})`}>
      {/* Subtle thermal glow behind rotor */}
      <circle cx="0" cy="0" r={rotorR + 3} fill={color} fillOpacity={glowOpacity} />
      {/* Ventilated cross-drilled rotor disc */}
      <circle
        cx="0"
        cy="0"
        r={rotorR}
        fill={color}
        fillOpacity={0.07 + heat * 0.16}
        stroke={color}
        strokeWidth={strokeW}
      />
      <circle
        cx="0"
        cy="0"
        r={hatR}
        fill="#0A111A"
        fillOpacity="0.45"
        stroke={color}
        strokeOpacity="0.7"
        strokeWidth="1"
      />
      {/* Cross-drilled ventilation dot pattern */}
      {[0, 45, 90, 135, 180, 225, 270, 315].map((deg) => {
        const rad = (deg * Math.PI) / 180;
        const r1 = hatR + (rotorR - hatR) * 0.38;
        const r2 = hatR + (rotorR - hatR) * 0.74;
        return (
          <g key={deg}>
            <circle
              cx={Math.cos(rad) * r1}
              cy={Math.sin(rad) * r1}
              r="1.05"
              fill={color}
              fillOpacity={0.55 + heat * 0.45}
            />
            <circle
              cx={Math.cos(rad + 0.16) * r2}
              cy={Math.sin(rad + 0.16) * r2}
              r="1.05"
              fill={color}
              fillOpacity={0.55 + heat * 0.45}
            />
          </g>
        );
      })}

      {/* Multi-piston fixed caliper */}
      <rect
        x={calX}
        y={-rotorR * 0.58}
        width="7.5"
        height={rotorR * 1.16}
        rx="2.6"
        fill="#0A111A"
        fillOpacity="0.82"
        stroke={color}
        strokeWidth="1.7"
      />
      <line
        x1={calX + 3.75}
        y1={-rotorR * 0.34}
        x2={calX + 3.75}
        y2={rotorR * 0.34}
        stroke={color}
        strokeWidth="1"
        strokeDasharray="2.5 2"
      />
    </g>
  );
};

export const BrakeSchematic: React.FC<Props> = ({
  profile,
  tune,
  showCallouts = true,
}) => {
  const pack = profile
    ? resolveBlueprintPack(profile)
    : resolveBlueprintPack({
        id: 'fallback',
        name: 'GT86',
        carClass: 'A',
        discipline: 'road',
        bodyStyle: 'coupe',
        weightLbs: 2800,
        frontWeightPct: 53,
        drivetrain: 'RWD',
        powertrain: 'ICE',
        horsepower: 300,
        torqueLbFt: 250,
        redlineRpm: 7500,
        peakPowerRpm: 7000,
        gearCount: 6,
        tireCompound: 'Sport',
        suspensionType: 'Race',
        adjustableParts: {
          suspension: true,
          arbs: true,
          gearing: true,
          aeroFront: true,
          aeroRear: true,
          brakes: true,
          diff: true,
        },
        customBoundsEnabled: false,
      });

  // FH6 Fixed Convention: >50% shifts braking force toward Front; <50% shifts toward Rear
  const frontBias = tune.brakeBalance;
  const rearBias = 100 - tune.brakeBalance;
  const pressureScale = clamp(tune.brakePressure / 100, 0.2, 2.0);

  const frontHeat = clamp((frontBias / 100) * pressureScale * 0.95, 0.12, 1);
  const rearHeat = clamp((rearBias / 100) * pressureScale * 0.95, 0.12, 1);

  const diveDeg = clamp(1.2 + pressureScale * 2.2 + (frontBias - 50) * 0.035, 0.8, 5.4);
  // Car faces LEFT, so braking nose dive pitches counter-clockwise (-deg) cleanly within fender clearance
  const visualPitchDeg = -clamp(diveDeg * 0.45, 0.4, 2.4);

  const frontLockRisk = Math.round(clamp(frontHeat * 92, 5, 100));
  const rearLockRisk = Math.round(clamp(rearHeat * 105, 5, 100));

  const frontEstTempC = Math.round(210 + frontHeat * 640);
  const rearEstTempC = Math.round(180 + rearHeat * 590);

  const biasVerdict =
    frontBias >= 58
      ? 'Front-Biased — High Stability, Mild Braking Understeer'
      : frontBias <= 46
      ? 'Rear-Biased — Sharp Trail-Brake Rotation, Rear Lock-Up Risk'
      : 'Balanced FH6 Threshold Zone (50%–56% Front)';

  const W = 600;
  const H = 276;
  const roadY = 230;
  const layout = projectSideBlueprint(pack, W / 2, roadY, 396, 154);

  return (
    <div className="flex flex-col gap-3">
      <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-slate-400">
        <span>FH6 Brake Convention: Higher % = Front Bias</span>
        <span
          className={`font-medium ${
            frontBias < 42 || tune.brakePressure > 165
              ? 'text-red-400'
              : frontBias >= 50 && frontBias <= 56
              ? 'text-emerald-400'
              : 'text-amber-400'
          }`}
        >
          {biasVerdict}
        </span>
      </div>

      <svg
        viewBox={`0 0 ${W} ${H}`}
        className="w-full h-auto max-h-[290px] bg-[#0A111A] rounded-lg border border-[#1F2937]"
        role="img"
        aria-label={`Hybrid Braking Thermal Rotor Blueprint for ${pack.label}`}
      >
        <DraftingGridBackdrop
          idPrefix="brake"
          width={W}
          height={H}
          modelLabel={pack.label}
          viewLabel={`Pressure ${tune.brakePressure}% · Dive ${diveDeg.toFixed(1)}°`}
        />

        {/* Road Datum Line */}
        <line
          x1="76"
          y1={roadY}
          x2="524"
          y2={roadY}
          stroke="#38BDF8"
          strokeOpacity="0.68"
          strokeWidth="1.5"
        />

        {/* Forward Weight-Transfer Vector (pointing LEFT toward nose) */}
        <g transform="translate(242, 42)">
          <line x1="116" y1="0" x2="10" y2="0" stroke="#F59E0B" strokeOpacity="0.8" strokeWidth="1.8" />
          <polygon points="10,-4 0,0 10,4" fill="#F59E0B" />
          <text
            x="60"
            y="-7"
            textAnchor="middle"
            className="fill-amber-300 text-[8.5px] font-mono-tabular"
          >
            FORWARD LOAD TRANSFER
          </text>
        </g>

        {/* Layer 1: Glowing Cross-Drilled Brake Rotors & Calipers inside hubs */}
        <AmberBrakeRotorOverlay
          cx={layout.frontHub.x}
          cy={layout.frontHub.y}
          wheelR={layout.wheelR}
          heat={frontHeat}
          caliperSide="front"
        />
        <AmberBrakeRotorOverlay
          cx={layout.rearHub.x}
          cy={layout.rearHub.y}
          wheelR={layout.wheelR}
          heat={rearHeat}
          caliperSide="rear"
        />

        {/* Layer 2: Crisp Cyan Side Blueprint (multi-spoke wheels sit over rotors, body pitches cleanly) */}
        <HybridSideBlueprint
          pack={pack}
          layout={layout}
          bodyPitchDeg={visualPitchDeg}
          opacity={0.94}
        />

        {/* Off-Car Perimeter CAD Leader-Line Callouts */}
        <CadLeaderCallout
          visible={showCallouts}
          anchorX={layout.frontHub.x - layout.wheelR * 0.45}
          anchorY={layout.frontHub.y - layout.wheelR * 0.45}
          elbowX={138}
          elbowY={64}
          labelX={106}
          align="right"
          label="Front Brake Force"
          value={`${frontBias}% · ~${frontEstTempC}°C`}
          tone={frontHeat > 0.74 ? 'red' : 'amber'}
        />
        <CadLeaderCallout
          visible={showCallouts}
          anchorX={layout.rearHub.x + layout.wheelR * 0.45}
          anchorY={layout.rearHub.y - layout.wheelR * 0.45}
          elbowX={462}
          elbowY={64}
          labelX={494}
          align="left"
          label="Rear Brake Force"
          value={`${rearBias}% · ~${rearEstTempC}°C`}
          tone={rearHeat > 0.74 ? 'red' : 'amber'}
        />
        <CadLeaderCallout
          visible={showCallouts}
          anchorX={layout.frontHub.x + layout.wheelR * 0.4}
          anchorY={layout.frontHub.y + layout.wheelR * 0.4}
          elbowX={168}
          elbowY={254}
          labelX={132}
          align="right"
          label="Line Pressure"
          value={`${tune.brakePressure}%`}
          tone="cyan"
        />
        <CadLeaderCallout
          visible={showCallouts}
          anchorX={layout.rearHub.x - layout.wheelR * 0.4}
          anchorY={layout.rearHub.y + layout.wheelR * 0.4}
          elbowX={432}
          elbowY={254}
          labelX={468}
          align="left"
          label="Braking Pitch"
          value={`${diveDeg.toFixed(1)}° Dive`}
          tone="cyan"
        />
      </svg>

      {/* Lock-Up Risk Bars */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
        {[
          { label: 'Front Lock-Up Risk', pct: frontLockRisk },
          { label: 'Rear Lock-Up Risk', pct: rearLockRisk },
        ].map((item) => (
          <div
            key={item.label}
            className="bg-[#0E131B] border border-[#1F2937] rounded-md px-3 py-2"
          >
            <div className="flex items-center justify-between text-xs mb-1.5">
              <span className="text-slate-400">{item.label}</span>
              <span
                className={`font-mono-tabular font-semibold ${
                  item.pct >= 78
                    ? 'text-red-400'
                    : item.pct >= 58
                    ? 'text-amber-400'
                    : 'text-emerald-400'
                }`}
              >
                {item.pct}%
              </span>
            </div>
            <div className="h-2 rounded-full bg-[#1A2230] overflow-hidden">
              <div
                className="h-full rounded-full transition-all duration-150"
                style={{
                  width: `${item.pct}%`,
                  backgroundColor:
                    item.pct >= 78 ? '#EF4444' : item.pct >= 58 ? '#F59E0B' : '#10B981',
                }}
              />
            </div>
          </div>
        ))}
      </div>
    </div>
  );
};
