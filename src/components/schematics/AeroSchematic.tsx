import React from 'react';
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

export const AeroSchematic: React.FC<Props> = ({
  profile,
  tune,
  analysis,
  units,
  showCallouts = true,
}) => {
  const bounds = computeTuneBounds(profile);
  const pack = resolveBlueprintPack(profile);
  const fUnlocked = profile.adjustableParts.aeroFront;
  const rUnlocked = profile.adjustableParts.aeroRear;

  const effFront = fUnlocked ? tune.aeroFront : bounds.aeroFront.min;
  const effRear = rUnlocked ? tune.aeroRear : bounds.aeroRear.min;

  const fNorm = clamp(
    (effFront - bounds.aeroFront.min) /
      Math.max(1, bounds.aeroFront.max - bounds.aeroFront.min),
    0.1,
    1
  );
  const rNorm = clamp(
    (effRear - bounds.aeroRear.min) /
      Math.max(1, bounds.aeroRear.max - bounds.aeroRear.min),
    0.1,
    1
  );

  const aeroBal = analysis.pro.aeroBalance; // 0 = Rear, 1 = Front
  const inSweetSpot = aeroBal >= 0.4 && aeroBal <= 0.5;

  const W = 600;
  const H = 280;
  const roadY = 232;
  const layout = projectSideBlueprint(pack, W / 2, roadY, 376, 146);

  // Front is on LEFT (frontHub.x), Rear is on RIGHT (rearHub.x)
  // So aeroBalance = 1.0 (100% Front) moves CoP toward frontHub.x (left)
  const copX =
    layout.rearHub.x - clamp(aeroBal, 0.1, 0.9) * (layout.rearHub.x - layout.frontHub.x);
  const copY = layout.frontHub.y - layout.wheelR * 0.7;

  const frontArrowLen = 22 + fNorm * 36;
  const rearArrowLen = 22 + rNorm * 40;
  const dragArrowLen = 24 + ((fNorm + rNorm) / 2) * 38;
  const wingTiltDeg = 6 + rNorm * 16;

  return (
    <div className="flex flex-col gap-3">
      <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-slate-400">
        <span>Wind Tunnel Downforce &amp; Drag Vector Profile</span>
        <span className="font-mono-tabular">
          Total Downforce:{' '}
          <strong className="text-amber-300">
            {formatQuantity(effFront + effRear, 'aero', units)}
          </strong>{' '}
          · Est. Top Speed:{' '}
          <strong className="text-slate-200">
            {formatQuantity(analysis.pro.estimatedTopSpeedMph, 'speed', units)}
          </strong>
        </span>
      </div>

      <svg
        viewBox={`0 0 ${W} ${H}`}
        className="w-full h-auto max-h-[296px] bg-[#0A111A] rounded-lg border border-[#1F2937]"
        role="img"
        aria-label={`Hybrid Aerodynamic Wind Tunnel Blueprint for ${pack.label}`}
      >
        <DraftingGridBackdrop
          idPrefix="aero"
          width={W}
          height={H}
          modelLabel={pack.label}
          viewLabel={`CFD Profile · CoP ${(aeroBal * 100).toFixed(0)}% Front`}
        />

        {/* Laminar CFD Airflow Streamlines entering from LEFT (front) and exiting RIGHT (rear wing) */}
        {[58, 82, 106, 132, 158].map((y, idx) => {
          const liftOverRoof = Math.max(0, 150 - idx * 24) * 0.2;
          const upwash = rNorm * 16;
          return (
            <path
              key={y}
              d={`M 24 ${y} C 92 ${y}, ${layout.noseTip.x - 10} ${y - 6}, ${layout.roofPeak.x} ${Math.min(y - 12, layout.roofPeak.y - 8 - liftOverRoof + idx * 14)} C ${layout.rearHub.x} ${Math.min(y - 8, layout.wingMount.y + idx * 16)}, ${layout.wingMount.x + 28} ${y - 6 - upwash * 0.6}, 576 ${y - 10 - upwash}`}
              fill="none"
              stroke="#38BDF8"
              strokeOpacity={0.14 + idx * 0.055}
              strokeWidth={idx === 2 ? '1.5' : '1.1'}
              strokeDasharray="10 6"
            />
          );
        })}

        {/* Underbody Ground-Effect Flow */}
        <path
          d={`M 54 ${roadY - 5} L ${layout.rearHub.x + 36} ${roadY - 5} Q ${layout.wingMount.x + 14} ${roadY - 9} ${layout.wingMount.x + 48} ${roadY - 22}`}
          fill="none"
          stroke="#38BDF8"
          strokeOpacity="0.35"
          strokeWidth="1.2"
          strokeDasharray="5 4"
        />

        {/* Road Datum Line */}
        <line
          x1="44"
          y1={roadY}
          x2="556"
          y2={roadY}
          stroke="#38BDF8"
          strokeOpacity="0.65"
          strokeWidth="1.5"
        />

        {/* Hybrid Side Profile Cyan Blueprint */}
        <HybridSideBlueprint pack={pack} layout={layout} opacity={0.92} />

        {/* Active Amber Front Splitter Highlight */}
        <g>
          <path
            d={`M ${layout.splitterTip.x - 10} ${layout.splitterTip.y + 4} L ${layout.splitterTip.x + 22} ${layout.splitterTip.y + 4}`}
            stroke={fUnlocked ? '#FB923C' : '#64748B'}
            strokeWidth="3.2"
            strokeLinecap="round"
          />
          {/* Front Downforce Arrow pushing down onto nose/splitter */}
          <line
            x1={layout.splitterTip.x + 10}
            y1={layout.noseTip.y - 12 - frontArrowLen}
            x2={layout.splitterTip.x + 10}
            y2={layout.noseTip.y - 10}
            stroke={fUnlocked ? '#FB923C' : '#64748B'}
            strokeWidth="2.8"
          />
          <polygon
            points={`${layout.splitterTip.x + 5},${layout.noseTip.y - 12} ${layout.splitterTip.x + 15},${layout.noseTip.y - 12} ${layout.splitterTip.x + 10},${layout.noseTip.y - 2}`}
            fill={fUnlocked ? '#FB923C' : '#64748B'}
          />
        </g>

        {/* Active Amber Rear Wing Element & Downforce Arrow */}
        <g>
          <g transform={`translate(${layout.wingMount.x}, ${layout.wingMount.y}) rotate(${wingTiltDeg})`}>
            <path
              d="M -16 -1 Q 0 -5 16 0 L 14 3.5 Q 0 1 -16 3 Z"
              fill={rUnlocked ? '#FB923C' : '#64748B'}
              fillOpacity={rUnlocked ? 0.92 : 0.45}
            />
          </g>
          <line
            x1={layout.wingMount.x}
            y1={Math.max(36, layout.wingMount.y - 14 - rearArrowLen)}
            x2={layout.wingMount.x}
            y2={layout.wingMount.y - 12}
            stroke={rUnlocked ? '#FB923C' : '#64748B'}
            strokeWidth="2.8"
          />
          <polygon
            points={`${layout.wingMount.x - 5},${layout.wingMount.y - 14} ${layout.wingMount.x + 5},${layout.wingMount.y - 14} ${layout.wingMount.x},${layout.wingMount.y - 4}`}
            fill={rUnlocked ? '#FB923C' : '#64748B'}
          />
        </g>

        {/* Rearward Aero Drag Vector (pulling RIGHT behind the car facing left) */}
        <g transform={`translate(${layout.x + layout.width + 8}, ${layout.rearHub.y - 22})`}>
          <line x1="0" y1="0" x2={dragArrowLen} y2="0" stroke="#EF4444" strokeWidth="2.2" />
          <polygon
            points={`${dragArrowLen},-4.5 ${dragArrowLen + 9},0 ${dragArrowLen},4.5`}
            fill="#EF4444"
          />
        </g>

        {/* Center of Pressure (CoP) Crosshair Marker */}
        <g transform={`translate(${copX}, ${copY})`}>
          <circle
            cx="0"
            cy="0"
            r="6"
            fill="#0A111A"
            stroke={inSweetSpot ? '#38BDF8' : '#FB923C'}
            strokeWidth="1.6"
          />
          <circle cx="0" cy="0" r="2.1" fill={inSweetSpot ? '#38BDF8' : '#FB923C'} />
          <line
            x1="0"
            y1="6"
            x2="0"
            y2={roadY - copY}
            stroke={inSweetSpot ? '#38BDF8' : '#FB923C'}
            strokeOpacity="0.65"
            strokeWidth="1"
            strokeDasharray="3 3"
          />
        </g>

        {/* Off-Car Perimeter CAD Leader-Line Callouts */}
        <CadLeaderCallout
          visible={showCallouts}
          anchorX={layout.splitterTip.x + 10}
          anchorY={layout.noseTip.y - 12 - frontArrowLen * 0.55}
          elbowX={94}
          elbowY={56}
          labelX={124}
          align="left"
          label="Front Downforce"
          value={fUnlocked ? formatQuantity(effFront, 'aero', units) : 'Stock Locked'}
          tone={fUnlocked ? 'amber' : 'slate'}
        />
        <CadLeaderCallout
          visible={showCallouts}
          anchorX={layout.wingMount.x}
          anchorY={Math.max(40, layout.wingMount.y - 14 - rearArrowLen * 0.55)}
          elbowX={466}
          elbowY={56}
          labelX={436}
          align="right"
          label="Rear Downforce"
          value={rUnlocked ? formatQuantity(effRear, 'aero', units) : 'Stock Locked'}
          tone={rUnlocked ? 'amber' : 'slate'}
        />
        <CadLeaderCallout
          visible={showCallouts}
          anchorX={copX}
          anchorY={roadY - 2}
          elbowX={copX - 18}
          elbowY={256}
          labelX={copX - 48}
          align="right"
          label="Center of Pressure"
          value={`${(aeroBal * 100).toFixed(0)}% Front`}
          tone={inSweetSpot ? 'cyan' : 'amber'}
        />
        <CadLeaderCallout
          visible={showCallouts}
          anchorX={layout.x + layout.width + 8 + dragArrowLen}
          anchorY={layout.rearHub.y - 22}
          elbowX={526}
          elbowY={254}
          labelX={496}
          align="right"
          label="Aero Drag / Top"
          value={formatQuantity(analysis.pro.estimatedTopSpeedMph, 'speed', units)}
          tone="red"
        />
      </svg>

      {/* FH6 Aero Balance Meter */}
      <div className="bg-[#0E131B] border border-[#1F2937] rounded-md px-3.5 py-2.5">
        <div className="flex items-center justify-between text-xs mb-1.5">
          <span className="text-slate-400">0.00 (Rear Planted)</span>
          <span className="font-mono-tabular font-medium text-slate-200">
            Aero Balance:{' '}
            <strong className={inSweetSpot ? 'text-emerald-400' : 'text-amber-400'}>
              {aeroBal.toFixed(2)}
            </strong>{' '}
            <span className="text-slate-400 font-sans font-normal">
              (FH6 Sweet Spot 0.40–0.50)
            </span>
          </span>
          <span className="text-slate-400">1.00 (Front Sharp)</span>
        </div>
        <div className="relative h-2.5 rounded-full bg-[#1A2230]">
          <div
            className="absolute inset-y-0 bg-emerald-500/30 border-x border-emerald-400/60"
            style={{ left: '40%', width: '10%' }}
          />
          <div
            className="absolute top-0 bottom-0 w-2 rounded-full -translate-x-1/2"
            style={{
              left: `${clamp(aeroBal * 100, 3, 97)}%`,
              backgroundColor: inSweetSpot ? '#10B981' : '#F59E0B',
            }}
          />
        </div>
      </div>
    </div>
  );
};
