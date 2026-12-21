import React from 'react';
import { CarProfile, TuneSettings } from '../../types/tuning';
import {
  projectTopBlueprint,
  resolveBlueprintPack,
} from '../../engine/blueprintRegistry';
import {
  CadLeaderCallout,
  DraftingGridBackdrop,
  HybridTopBlueprint,
} from './BlueprintCanvas';

interface Props {
  profile: CarProfile;
  tune: TuneSettings;
  showCallouts?: boolean;
}

export const DifferentialSchematic: React.FC<Props> = ({
  profile,
  tune,
  showCallouts = true,
}) => {
  const pack = resolveBlueprintPack(profile);
  const isAwd = profile.drivetrain === 'AWD';
  const isFwd = profile.drivetrain === 'FWD';
  const isRwd = profile.drivetrain === 'RWD';

  const frontPowerPct = isFwd ? 100 : isRwd ? 0 : 100 - tune.diffCenterBalance;
  const rearPowerPct = isRwd ? 100 : isFwd ? 0 : tune.diffCenterBalance;

  const frontDriven = isFwd || isAwd;
  const rearDriven = isRwd || isAwd;

  const W = 600;
  const H = 280;
  const layout = projectTopBlueprint(pack, W / 2, H / 2 + 2, 370, 174);

  const fx = layout.frontAxleX;
  const rx = layout.rearAxleX;
  const cy = layout.centerY;
  const topY = layout.topTrackY;
  const botY = layout.bottomTrackY;
  const gx = layout.gearboxX;
  const centerDiffX = (fx + rx) / 2;

  const frontStrokeW = frontDriven ? 2.2 + (tune.diffFrontAccel / 100) * 2.2 : 1.3;
  const rearStrokeW = rearDriven ? 2.2 + (tune.diffRearAccel / 100) * 2.2 : 1.3;
  const frontColor = frontDriven ? '#FB923C' : '#334155';
  const rearColor = rearDriven ? '#FB923C' : '#334155';

  // Render driven axle housing, CV boots, half-shafts, and wheel rim contour outlines (matching diff_example)
  const renderAxleXray = (
    axX: number,
    driven: boolean,
    strokeW: number,
    color: string
  ) => (
    <g>
      {/* Driven tire outer X-ray contours */}
      {driven && (
        <>
          <rect
            x={axX - 24}
            y={topY - 12}
            width="48"
            height="20"
            rx="8"
            fill="#0A111A"
            fillOpacity="0.45"
            stroke={color}
            strokeWidth="1.9"
          />
          <rect
            x={axX - 24}
            y={botY - 8}
            width="48"
            height="20"
            rx="8"
            fill="#0A111A"
            fillOpacity="0.45"
            stroke={color}
            strokeWidth="1.9"
          />
        </>
      )}

      {/* Half-shafts */}
      <line
        x1={axX}
        y1={topY + 4}
        x2={axX}
        y2={botY - 4}
        stroke={color}
        strokeOpacity={driven ? 0.92 : 0.35}
        strokeWidth={strokeW}
      />

      {/* Inner & outer CV boots */}
      {driven && (
        <>
          <rect x={axX - 4.5} y={cy - 22} width="9" height="6" rx="1.5" fill="#0A111A" stroke={color} strokeWidth="1.3" />
          <rect x={axX - 4.5} y={cy + 16} width="9" height="6" rx="1.5" fill="#0A111A" stroke={color} strokeWidth="1.3" />
          <rect x={axX - 4.5} y={topY + 9} width="9" height="6" rx="1.5" fill="#0A111A" stroke={color} strokeWidth="1.3" />
          <rect x={axX - 4.5} y={botY - 15} width="9" height="6" rx="1.5" fill="#0A111A" stroke={color} strokeWidth="1.3" />
        </>
      )}

      {/* Differential Pumpkin Housing */}
      <path
        d={`M ${axX - 11} ${cy - 7} L ${axX + 2} ${cy - 14} Q ${axX + 12} ${cy - 14} ${axX + 12} ${cy} Q ${axX + 12} ${cy + 14} ${axX + 2} ${cy + 14} L ${axX - 11} ${cy + 7} Z`}
        fill="#0A111A"
        fillOpacity="0.88"
        stroke={color}
        strokeOpacity={driven ? 0.98 : 0.4}
        strokeWidth="1.8"
      />
      <circle
        cx={axX + 2}
        cy={cy}
        r="4"
        fill="none"
        stroke={color}
        strokeOpacity={driven ? 0.85 : 0.3}
        strokeWidth="1.2"
      />
    </g>
  );

  return (
    <div className="flex flex-col gap-3">
      <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-slate-400">
        <span>
          Drivetrain Layout:{' '}
          <strong className="text-slate-200">{profile.drivetrain}</strong> ({profile.powertrain})
        </span>
        <span className="font-mono-tabular">
          Torque Split:{' '}
          <strong className="text-cyan-400">{frontPowerPct}% F</strong> ·{' '}
          <strong className="text-amber-400">{rearPowerPct}% R</strong>
        </span>
      </div>

      <svg
        viewBox={`0 0 ${W} ${H}`}
        className="w-full h-auto max-h-[292px] bg-[#0A111A] rounded-lg border border-[#1F2937]"
        role="img"
        aria-label={`Hybrid Top-Down Drivetrain and Differential Blueprint for ${pack.label}`}
      >
        <DraftingGridBackdrop
          idPrefix="diff"
          width={W}
          height={H}
          modelLabel={pack.label}
          viewLabel={`Top Planform · ${profile.drivetrain} ${profile.powertrain}`}
        />

        {/* Layer 1: Crisp Cyan Top-Down Chassis Planform (facing LEFT like diff_example) */}
        <HybridTopBlueprint pack={pack} layout={layout} opacity={0.9} />

        {/* Layer 2: Technical Drivetrain & Differential X-Ray Cutaway */}
        {/* Bellhousing / Gearbox Outline */}
        <path
          d={`M ${gx - 18} ${cy - 14} Q ${gx - 22} ${cy} ${gx - 18} ${cy + 14} L ${gx + 14} ${cy + 8} L ${gx + 14} ${cy - 8} Z`}
          fill="#0A111A"
          fillOpacity="0.72"
          stroke={isAwd ? '#38BDF8' : '#4CC9F0'}
          strokeWidth="1.5"
        />

        {/* Driveshaft + Universal Joint Couplings */}
        {(isRwd || isAwd) && (
          <g>
            <line
              x1={isAwd ? fx + 10 : gx + 14}
              y1={cy - 2.2}
              x2={rx - 10}
              y2={cy - 2.2}
              stroke={isAwd ? '#FB923C' : '#4CC9F0'}
              strokeOpacity="0.85"
              strokeWidth="1.35"
            />
            <line
              x1={isAwd ? fx + 10 : gx + 14}
              y1={cy + 2.2}
              x2={rx - 10}
              y2={cy + 2.2}
              stroke={isAwd ? '#FB923C' : '#4CC9F0'}
              strokeOpacity="0.85"
              strokeWidth="1.35"
            />
            {/* Center bearing / transfer case */}
            {isAwd ? (
              <g transform={`translate(${centerDiffX}, ${cy})`}>
                <rect
                  x="-14"
                  y="-11"
                  width="28"
                  height="22"
                  rx="4"
                  fill="#0A111A"
                  stroke="#38BDF8"
                  strokeWidth="1.8"
                />
                <circle cx="0" cy="0" r="4" fill="#FB923C" />
              </g>
            ) : (
              <rect
                x={(gx + rx) / 2 - 5}
                y={cy - 4.5}
                width="10"
                height="9"
                rx="1.5"
                fill="#0A111A"
                stroke="#4CC9F0"
                strokeWidth="1.3"
              />
            )}
          </g>
        )}

        {/* Front & Rear Differential + Half-Shaft X-Ray */}
        {renderAxleXray(fx, frontDriven, frontStrokeW, frontColor)}
        {renderAxleXray(rx, rearDriven, rearStrokeW, rearColor)}

        {/* Off-Car Perimeter CAD Leader-Line Callouts */}
        <CadLeaderCallout
          visible={showCallouts}
          anchorX={fx}
          anchorY={topY - 6}
          elbowX={138}
          elbowY={50}
          labelX={106}
          align="right"
          label="Front Diff Accel"
          value={frontDriven ? `${tune.diffFrontAccel}% Lock` : 'Undriven'}
          tone={frontDriven ? 'amber' : 'slate'}
        />
        <CadLeaderCallout
          visible={showCallouts}
          anchorX={fx}
          anchorY={botY + 6}
          elbowX={138}
          elbowY={232}
          labelX={106}
          align="right"
          label="Front Diff Decel"
          value={frontDriven ? `${tune.diffFrontDecel}% Lock` : 'Undriven'}
          tone={frontDriven ? 'cyan' : 'slate'}
        />
        <CadLeaderCallout
          visible={showCallouts}
          anchorX={rx}
          anchorY={topY - 6}
          elbowX={462}
          elbowY={50}
          labelX={494}
          align="left"
          label="Rear Diff Accel"
          value={rearDriven ? `${tune.diffRearAccel}% Lock` : 'Undriven'}
          tone={rearDriven ? 'amber' : 'slate'}
        />
        <CadLeaderCallout
          visible={showCallouts}
          anchorX={rx}
          anchorY={botY + 6}
          elbowX={462}
          elbowY={232}
          labelX={494}
          align="left"
          label="Rear Diff Decel"
          value={rearDriven ? `${tune.diffRearDecel}% Lock` : 'Undriven'}
          tone={rearDriven ? 'cyan' : 'slate'}
        />
        {isAwd && (
          <CadLeaderCallout
            visible={showCallouts}
            anchorX={centerDiffX}
            anchorY={cy + 11}
            elbowX={centerDiffX}
            elbowY={256}
            labelX={centerDiffX + 26}
            align="left"
            label="Center Split"
            value={`${frontPowerPct}% F / ${rearPowerPct}% R`}
            tone="cyan"
          />
        )}
      </svg>

      {/* Torque Split / Exit Behavior Bar */}
      <div className="bg-[#0E131B] border border-[#1F2937] rounded-md px-3.5 py-2.5">
        <div className="flex items-center justify-between text-xs mb-1.5">
          <span className="text-cyan-400 font-mono-tabular">Front Pull ({frontPowerPct}%)</span>
          <span className="text-slate-300 font-medium">
            {isAwd
              ? 'AWD Center Torque Distribution'
              : isRwd
              ? 'RWD Throttle Lock Behavior'
              : 'FWD Front Traction & Torque Steer'}
          </span>
          <span className="text-amber-400 font-mono-tabular">Rear Push ({rearPowerPct}%)</span>
        </div>
        <div className="h-2.5 rounded-full bg-[#1A2230] flex overflow-hidden">
          <div
            className="bg-cyan-500/75 h-full transition-all duration-150"
            style={{ width: `${frontPowerPct}%` }}
          />
          <div
            className="bg-amber-500/75 h-full transition-all duration-150"
            style={{ width: `${rearPowerPct}%` }}
          />
        </div>
      </div>
    </div>
  );
};
