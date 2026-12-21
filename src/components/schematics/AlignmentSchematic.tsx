import React, { useState } from 'react';
import { CarProfile, TuneSettings } from '../../types/tuning';
import { clamp } from '../../engine/bounds';
import {
  projectFrontBlueprint,
  resolveBlueprintPack,
} from '../../engine/blueprintRegistry';
import {
  CadLeaderCallout,
  DraftingGridBackdrop,
  HybridFrontBlueprint,
} from './BlueprintCanvas';

interface Props {
  profile?: CarProfile;
  tune: TuneSettings;
  showCallouts?: boolean;
}

export const AlignmentSchematic: React.FC<Props> = ({
  profile,
  tune,
  showCallouts = true,
}) => {
  const [axleView, setAxleView] = useState<'front' | 'rear'>('front');
  const [cornerLoad, setCornerLoad] = useState<'static' | 'loaded'>('static');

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

  const W = 600;
  const H = 286;
  const roadY = 230;
  const layout = projectFrontBlueprint(pack, W / 2, roadY, 268, 184);

  const activeCamber = axleView === 'front' ? tune.camberFront : tune.camberRear;
  const activeToe = axleView === 'front' ? tune.toeFront : tune.toeRear;

  // Under 1.1G cornering roll, outside tire gains ~+1.6 deg positive roll camber
  const rollComp = cornerLoad === 'loaded' ? (axleView === 'front' ? 1.6 : 1.35) : 0;
  const effectiveCamber = activeCamber + rollComp;
  // Visual magnification so subtle -1.5 deg FH6 changes read crisply on blueprint
  const visualTiltDeg = clamp(effectiveCamber * 3.1, -18, 18);

  const flatness = Math.abs(effectiveCamber);
  const contactTone: 'amber' | 'cyan' =
    cornerLoad === 'loaded' && flatness <= 0.65 ? 'cyan' : 'amber';
  const contactLabel =
    cornerLoad === 'loaded'
      ? flatness <= 0.65
        ? 'Optimal Flat Patch'
        : effectiveCamber < 0
        ? 'Inner Edge Bias'
        : 'Outer Rollover'
      : activeCamber < -0.2
      ? 'Negative Static'
      : activeCamber > 0.2
      ? 'Positive Static'
      : 'Vertical 0.0°';

  const formatToe = (val: number) =>
    val > 0.01
      ? `+${val.toFixed(1)}° Out`
      : val < -0.01
      ? `${val.toFixed(1)}° In`
      : '0.0° Neutral';

  const tireW = clamp(layout.tireW, 24, 38);
  const tireH = clamp(layout.tireH + 14, 52, 74);

  // Build crisp amber coilover + wishbone X-ray assembly behind each front wheel
  const renderWheelAssembly = (side: 'left' | 'right') => {
    const cx = side === 'left' ? layout.leftTireX : layout.rightTireX;
    // Negative camber leans TOP of tire INWARD toward vehicle centerline
    // Left side: inward = clockwise (+deg). Right side: inward = counter-clockwise (-deg).
    const rotDeg = side === 'left' ? -visualTiltDeg : visualTiltDeg;
    const innerSign = side === 'left' ? 1 : -1;
    const strutX = side === 'left' ? layout.strutTopLeft.x : layout.strutTopRight.x;
    const strutY = layout.strutTopLeft.y;
    const knuckleX = cx + innerSign * (tireW * 0.45);
    const knuckleY = roadY - tireH * 0.48;
    const subframeX = layout.centerX - innerSign * (layout.width * 0.17);

    // Mini coilover spring zig-zag from strut top to knuckle
    const dx = knuckleX - strutX;
    const dy = knuckleY - strutY;
    const len = Math.hypot(dx, dy);
    const ux = dx / Math.max(1, len);
    const uy = dy / Math.max(1, len);
    const px = -uy;
    const py = ux;
    let springPath = `M ${strutX + ux * 8} ${strutY + uy * 8}`;
    const coils = 5;
    for (let i = 0; i < coils; i++) {
      const t1 = 0.2 + (i + 0.25) * (0.55 / coils);
      const t2 = 0.2 + (i + 0.75) * (0.55 / coils);
      springPath += ` L ${strutX + dx * t1 + px * 5.5} ${strutY + dy * t1 + py * 5.5}`;
      springPath += ` L ${strutX + dx * t2 - px * 5.5} ${strutY + dy * t2 - py * 5.5}`;
    }
    springPath += ` L ${strutX + dx * 0.8} ${strutY + dy * 0.8}`;

    // Camber angle arc beneath road datum
    const arcR = 34;
    const rad = (rotDeg * Math.PI) / 180;
    const arcEndX = cx - Math.sin(rad) * arcR;
    const arcEndY = roadY + Math.cos(rad) * arcR;

    return (
      <g key={side}>
        {/* Double-wishbone control arms & CV axle (amber X-ray) */}
        <line
          x1={subframeX}
          y1={knuckleY - 7}
          x2={knuckleX}
          y2={knuckleY - 12}
          stroke="#F59E0B"
          strokeOpacity="0.72"
          strokeWidth="1.5"
        />
        <line
          x1={subframeX}
          y1={knuckleY + 12}
          x2={knuckleX}
          y2={knuckleY + 13}
          stroke="#F59E0B"
          strokeOpacity="0.88"
          strokeWidth="1.8"
        />
        {/* CV joint boot */}
        <circle cx={subframeX} cy={knuckleY + 12} r="2.6" fill="#0A111A" stroke="#F59E0B" strokeWidth="1.3" />
        {/* Strut shaft + amber coilover */}
        <line
          x1={strutX}
          y1={strutY}
          x2={knuckleX}
          y2={knuckleY}
          stroke="#F59E0B"
          strokeOpacity="0.55"
          strokeWidth="1.6"
        />
        <path
          d={springPath}
          fill="none"
          stroke="#FB923C"
          strokeWidth="1.45"
          strokeLinejoin="round"
        />

        {/* Vertical dashed plumb reference line */}
        <line
          x1={cx}
          y1={roadY - tireH - 22}
          x2={cx}
          y2={roadY + 42}
          stroke="#4CC9F0"
          strokeOpacity="0.6"
          strokeWidth="1.1"
          strokeDasharray="4 3"
        />

        {/* Tilting Amber Tire + Centerline Axis pivoted at contact patch */}
        <g transform={`translate(${cx}, ${roadY}) rotate(${rotDeg})`}>
          {/* Tire centerline axis extending above & below road datum */}
          <line
            x1="0"
            y1={-tireH - 18}
            x2="0"
            y2="42"
            stroke="#F59E0B"
            strokeWidth="1.35"
          />
          {/* Tire profile outline */}
          <rect
            x={-tireW / 2}
            y={-tireH}
            width={tireW}
            height={tireH}
            rx="5.5"
            fill="#0A111A"
            fillOpacity="0.62"
            stroke="#FB923C"
            strokeWidth="2.1"
          />
          {/* Inner tread grooves */}
          <line
            x1={-tireW * 0.22}
            y1={-tireH + 5}
            x2={-tireW * 0.22}
            y2={-4}
            stroke="#F59E0B"
            strokeOpacity="0.38"
            strokeWidth="1"
          />
          <line
            x1={tireW * 0.22}
            y1={-tireH + 5}
            x2={tireW * 0.22}
            y2={-4}
            stroke="#F59E0B"
            strokeOpacity="0.38"
            strokeWidth="1"
          />
        </g>

        {/* Contact patch highlight bar */}
        <line
          x1={cx - tireW * 0.56}
          y1={roadY + 3}
          x2={cx + tireW * 0.56}
          y2={roadY + 3}
          stroke={contactTone === 'cyan' ? '#38BDF8' : '#FB923C'}
          strokeWidth="2.4"
          strokeLinecap="round"
        />

        {/* Camber angle arc below road line */}
        {Math.abs(rotDeg) > 0.6 && (
          <path
            d={`M ${cx} ${roadY + arcR} A ${arcR} ${arcR} 0 0 ${rotDeg > 0 ? 1 : 0} ${arcEndX} ${arcEndY}`}
            fill="none"
            stroke="#F59E0B"
            strokeWidth="1.4"
          />
        )}
      </g>
    );
  };

  return (
    <div className="flex flex-col gap-3">
      <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
        <div
          className="inline-flex items-center p-0.5 rounded-md bg-[#0E131B] border border-[#1F2937]"
          role="group"
          aria-label="Alignment Axle Selection"
        >
          {(['front', 'rear'] as const).map((ax) => (
            <button
              key={ax}
              type="button"
              onClick={() => setAxleView(ax)}
              className={`px-2.5 py-1 text-xs rounded transition-colors whitespace-nowrap ${
                axleView === ax
                  ? 'bg-cyan-500/20 text-cyan-300 font-medium'
                  : 'text-slate-400 hover:text-slate-200'
              }`}
            >
              {ax === 'front' ? 'Front Axle' : 'Rear Axle'}
            </button>
          ))}
        </div>

        <div
          className="inline-flex items-center p-0.5 rounded-md bg-[#0E131B] border border-[#1F2937]"
          role="group"
          aria-label="Camber Load Preview"
        >
          <button
            type="button"
            onClick={() => setCornerLoad('static')}
            className={`px-2.5 py-1 text-xs rounded transition-colors whitespace-nowrap ${
              cornerLoad === 'static'
                ? 'bg-cyan-500/20 text-cyan-300 font-medium'
                : 'text-slate-400 hover:text-slate-200'
            }`}
          >
            Static
          </button>
          <button
            type="button"
            onClick={() => setCornerLoad('loaded')}
            className={`px-2.5 py-1 text-xs rounded transition-colors whitespace-nowrap ${
              cornerLoad === 'loaded'
                ? 'bg-cyan-500/20 text-cyan-300 font-medium'
                : 'text-slate-400 hover:text-slate-200'
            }`}
          >
            Loaded Cornering
          </button>
        </div>
      </div>

      <svg
        viewBox={`0 0 ${W} ${H}`}
        className="w-full h-auto max-h-[300px] bg-[#0A111A] rounded-lg border border-[#1F2937]"
        role="img"
        aria-label={`Hybrid Alignment Blueprint for ${pack.label} showing Camber, Toe, and Caster`}
      >
        <DraftingGridBackdrop
          idPrefix="align"
          width={W}
          height={H}
          modelLabel={pack.label}
          viewLabel={`${axleView === 'front' ? 'Front' : 'Rear'} Elevation · ${cornerLoad === 'loaded' ? '1.1G Load' : 'Static'}`}
        />

        {/* Road Datum Line */}
        <line
          x1="120"
          y1={roadY}
          x2="480"
          y2={roadY}
          stroke="#38BDF8"
          strokeOpacity="0.65"
          strokeWidth="1.5"
        />

        {/* Hybrid Front Blueprint (static lower wheels hidden so live tilting amber wheels render cleanly) */}
        <HybridFrontBlueprint
          pack={pack}
          layout={layout}
          rollDeg={cornerLoad === 'loaded' ? 2.2 : 0}
          showStaticWheels={false}
        />

        {/* Live Amber Tilting Wheels + Wishbone/Coilover X-Ray */}
        {renderWheelAssembly('left')}
        {renderWheelAssembly('right')}

        {/* Off-Car Perimeter CAD Leader-Line Callouts */}
        <CadLeaderCallout
          visible={showCallouts}
          anchorX={layout.leftTireX}
          anchorY={roadY - tireH - 6}
          elbowX={138}
          elbowY={82}
          labelX={106}
          align="right"
          label={axleView === 'front' ? 'Front Camber' : 'Rear Camber'}
          value={`${activeCamber.toFixed(1)}°`}
          tone="amber"
        />
        <CadLeaderCallout
          visible={showCallouts}
          anchorX={layout.strutTopLeft.x}
          anchorY={layout.strutTopLeft.y + 8}
          elbowX={148}
          elbowY={198}
          labelX={106}
          align="right"
          label="Front Caster"
          value={`${tune.casterFront.toFixed(1)}°`}
          tone="cyan"
        />
        <CadLeaderCallout
          visible={showCallouts}
          anchorX={layout.rightTireX}
          anchorY={roadY - tireH * 0.55}
          elbowX={462}
          elbowY={82}
          labelX={494}
          align="left"
          label={axleView === 'front' ? 'Front Toe' : 'Rear Toe'}
          value={formatToe(activeToe)}
          tone="amber"
        />
        <CadLeaderCallout
          visible={showCallouts}
          anchorX={layout.rightTireX + tireW * 0.35}
          anchorY={roadY + 3}
          elbowX={462}
          elbowY={198}
          labelX={494}
          align="left"
          label="Contact Patch"
          value={contactLabel}
          tone={contactTone}
        />
      </svg>

      {/* Compact Synchronized Geometry Strip (All 5 FH6 Alignment Parameters) */}
      <div className="grid grid-cols-3 gap-2.5">
        <div className="bg-[#0E131B] border border-[#1F2937] rounded-md px-3 py-2">
          <div className="text-[11px] text-slate-400 mb-0.5">Camber (F / R)</div>
          <div className="text-xs font-mono-tabular text-slate-100">
            <span className="text-amber-300">{tune.camberFront.toFixed(1)}°</span>
            <span className="text-slate-500 mx-1.5">/</span>
            <span className="text-cyan-300">{tune.camberRear.toFixed(1)}°</span>
          </div>
        </div>
        <div className="bg-[#0E131B] border border-[#1F2937] rounded-md px-3 py-2">
          <div className="text-[11px] text-slate-400 mb-0.5">Toe (F / R)</div>
          <div className="text-xs font-mono-tabular text-slate-100">
            <span className="text-amber-300">{formatToe(tune.toeFront)}</span>
            <span className="text-slate-500 mx-1">/</span>
            <span className="text-cyan-300">{formatToe(tune.toeRear)}</span>
          </div>
        </div>
        <div className="bg-[#0E131B] border border-[#1F2937] rounded-md px-3 py-2">
          <div className="text-[11px] text-slate-400 mb-0.5">Kingpin Caster</div>
          <div className="text-xs font-mono-tabular text-cyan-300">
            {tune.casterFront.toFixed(1)}°{' '}
            <span className="text-[10px] text-slate-400 font-sans">
              {tune.casterFront >= 6.0 ? 'High Gain' : tune.casterFront <= 3.5 ? 'Light' : 'Balanced'}
            </span>
          </div>
        </div>
      </div>
    </div>
  );
};
