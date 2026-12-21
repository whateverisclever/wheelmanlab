import React from 'react';
import { CarProfile, PhysicsAnalysis, TuneSettings } from '../../types/tuning';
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
  analysis: PhysicsAnalysis;
  showCallouts?: boolean;
}

export const ArbsSchematic: React.FC<Props> = ({
  profile,
  tune,
  analysis,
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

  const avgArb = (tune.arbFront + tune.arbRear) / 2;
  // Simulate 1.2G cornering body roll angle (softer ARBs = more body roll)
  const rollDeg = clamp(6.8 - (avgArb / 65) * 5.2, 1.0, 7.2);
  // Subtle visual roll on the chassis body so tires stay cleanly planted with zero clipping
  const visualRollDeg = clamp(rollDeg * 0.72, 0.7, 5.2);

  const frontIntensity = clamp(tune.arbFront / 65, 0.15, 1);
  const rearIntensity = clamp(tune.arbRear / 65, 0.15, 1);
  const mechBal = analysis.pro.mechanicalBalance; // 0.00 - 1.00, FH6 sweet spot 0.55 - 0.65
  const inSweetSpot = mechBal >= 0.55 && mechBal <= 0.65;

  const W = 600;
  const H = 284;
  const roadY = 238;
  const layout = projectFrontBlueprint(pack, W / 2, roadY, 272, 188);

  const barLeftX = layout.leftTireX + layout.tireW * 0.65;
  const barRightX = layout.rightTireX - layout.tireW * 0.65;
  const barY = layout.arbY;
  const bushLeftX = layout.centerX - (barRightX - barLeftX) * 0.28;
  const bushRightX = layout.centerX + (barRightX - barLeftX) * 0.28;
  const endLinkTopY = barY - 22;
  const endLinkBotY = barY + 12;

  return (
    <div className="flex flex-col gap-3">
      <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-slate-400">
        <span>Simulated 1.2G Cornering Load — Body Roll &amp; Sway Bar Torsion</span>
        <span className="font-mono-tabular">
          Roll Angle: <strong className="text-slate-200">{rollDeg.toFixed(1)}°</strong> · Front Roll Share:{' '}
          <strong className="text-cyan-400">{analysis.pro.rollStiffnessFrontPct}%</strong>
        </span>
      </div>

      <svg
        viewBox={`0 0 ${W} ${H}`}
        className="w-full h-auto max-h-[296px] bg-[#0A111A] rounded-lg border border-[#1F2937]"
        role="img"
        aria-label={`Hybrid Antiroll Bar Blueprint for ${pack.label} showing 1.2G Body Roll and Amber Sway Bar Torsion`}
      >
        <DraftingGridBackdrop
          idPrefix="arb"
          width={W}
          height={H}
          modelLabel={pack.label}
          viewLabel={`1.2G Lateral Roll · ${rollDeg.toFixed(1)}°`}
        />

        {/* Road Datum Line */}
        <line
          x1="120"
          y1={roadY}
          x2="480"
          y2={roadY}
          stroke="#38BDF8"
          strokeOpacity="0.6"
          strokeWidth="1.5"
        />

        {/* Lateral G Vector Cue */}
        <g transform="translate(242, 34)">
          <line x1="0" y1="0" x2="104" y2="0" stroke="#38BDF8" strokeOpacity="0.7" strokeWidth="1.6" />
          <polygon points="104,-4 114,0 104,4" fill="#38BDF8" fillOpacity="0.85" />
          <text
            x="55"
            y="-6"
            textAnchor="middle"
            className="fill-cyan-300 text-[8.5px] font-mono-tabular"
          >
            1.2G LATERAL FORCE
          </text>
        </g>

        {/* Zero-Clip Layered Front Blueprint (upper chassis rolls smoothly over grounded cyan tires) */}
        <HybridFrontBlueprint
          pack={pack}
          layout={layout}
          rollDeg={visualRollDeg}
          showStaticWheels={true}
        />

        {/* Live Amber Antiroll Sway Bar X-Ray Assembly (Lower Front Cutaway) */}
        <g>
          {/* End-links connecting sway bar arms to lower control arms */}
          <line
            x1={barLeftX}
            y1={endLinkTopY}
            x2={barLeftX - 5}
            y2={endLinkBotY}
            stroke="#F59E0B"
            strokeWidth="2.1"
            strokeLinecap="round"
          />
          <line
            x1={barRightX}
            y1={endLinkTopY}
            x2={barRightX + 5}
            y2={endLinkBotY}
            stroke="#F59E0B"
            strokeWidth="2.1"
            strokeLinecap="round"
          />
          <circle cx={barLeftX - 5} cy={endLinkBotY} r="3" fill="#0A111A" stroke="#FB923C" strokeWidth="1.6" />
          <circle cx={barRightX + 5} cy={endLinkBotY} r="3" fill="#0A111A" stroke="#FB923C" strokeWidth="1.6" />

          {/* Main Sway Bar Torsion Tube */}
          <path
            d={`M ${barLeftX} ${endLinkTopY + 3} L ${barLeftX + 12} ${barY - 6} Q ${barLeftX + 22} ${barY} ${bushLeftX} ${barY} L ${bushRightX} ${barY} Q ${barRightX - 22} ${barY} ${barRightX - 12} ${barY - 6} L ${barRightX} ${endLinkTopY + 3}`}
            fill="none"
            stroke="#FB923C"
            strokeWidth={2.2 + frontIntensity * 3.0}
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          {/* Subtle inner core highlight */}
          <line
            x1={bushLeftX}
            y1={barY}
            x2={bushRightX}
            y2={barY}
            stroke="#FDE68A"
            strokeOpacity={0.3 + frontIntensity * 0.45}
            strokeWidth="1"
          />

          {/* Subframe Bushing Clamps */}
          <rect
            x={bushLeftX - 5}
            y={barY - 6.5}
            width="10"
            height="13"
            rx="2"
            fill="#0A111A"
            stroke="#FB923C"
            strokeWidth="1.6"
          />
          <rect
            x={bushRightX - 5}
            y={barY - 6.5}
            width="10"
            height="13"
            rx="2"
            fill="#0A111A"
            stroke="#FB923C"
            strokeWidth="1.6"
          />

          {/* Concentric Torsion-Twist Arcs at Bar Center (matching antiroll_bar_example) */}
          {[10, 16, 22].map((r, idx) => (
            <g
              key={r}
              opacity={0.3 + frontIntensity * 0.65 - idx * 0.14}
              stroke="#FB923C"
              strokeWidth="1.35"
              fill="none"
            >
              <path d={`M ${layout.centerX - r * 0.65} ${barY - r * 0.72} A ${r} ${r} 0 0 0 ${layout.centerX - r * 0.65} ${barY + r * 0.72}`} />
              <path d={`M ${layout.centerX + r * 0.65} ${barY - r * 0.72} A ${r} ${r} 0 0 1 ${layout.centerX + r * 0.65} ${barY + r * 0.72}`} />
            </g>
          ))}
        </g>

        {/* Outside vs Inside Tire Load Indicators */}
        <text
          x={layout.leftTireX}
          y={roadY + 18}
          textAnchor="middle"
          className="fill-slate-400 text-[9px] font-mono-tabular"
        >
          Inside Unload ▼
        </text>
        <text
          x={layout.rightTireX}
          y={roadY + 18}
          textAnchor="middle"
          className="fill-amber-300 text-[9px] font-mono-tabular"
        >
          Outside Load ▲
        </text>

        {/* Off-Car CAD Leader-Line Callouts */}
        <CadLeaderCallout
          visible={showCallouts}
          anchorX={layout.centerX - layout.width * 0.34}
          anchorY={layout.y + layout.height * 0.25}
          elbowX={148}
          elbowY={82}
          labelX={112}
          align="right"
          label="Body Roll (1.2G)"
          value={`${rollDeg.toFixed(1)}°`}
          tone="cyan"
        />
        <CadLeaderCallout
          visible={showCallouts}
          anchorX={bushLeftX}
          anchorY={barY}
          elbowX={150}
          elbowY={198}
          labelX={112}
          align="right"
          label="Front ARB"
          value={`${tune.arbFront.toFixed(1)}`}
          tone="amber"
        />
        <CadLeaderCallout
          visible={showCallouts}
          anchorX={layout.centerX + layout.width * 0.25}
          anchorY={layout.rollCenter.y - 12}
          elbowX={452}
          elbowY={82}
          labelX={488}
          align="left"
          label="Front Roll Share"
          value={`${analysis.pro.rollStiffnessFrontPct}%`}
          tone="cyan"
        />
        <CadLeaderCallout
          visible={showCallouts}
          anchorX={barRightX}
          anchorY={barY}
          elbowX={452}
          elbowY={198}
          labelX={488}
          align="left"
          label="Rear ARB"
          value={`${tune.arbRear.toFixed(1)}`}
          tone={rearIntensity > 0.7 ? 'amber' : 'amber'}
        />
      </svg>

      {/* FH6 Mechanical Balance Gauge */}
      <div className="bg-[#0E131B] border border-[#1F2937] rounded-md px-3.5 py-2.5">
        <div className="flex items-center justify-between text-xs mb-1.5">
          <span className="text-slate-400">0.00 (Oversteer)</span>
          <span className="font-mono-tabular font-medium text-slate-200">
            Mechanical Balance:{' '}
            <strong className={inSweetSpot ? 'text-emerald-400' : 'text-amber-400'}>
              {mechBal.toFixed(2)}
            </strong>{' '}
            <span className="text-slate-400 font-sans font-normal">
              (FH6 Sweet Spot 0.55–0.65)
            </span>
          </span>
          <span className="text-slate-400">1.00 (Understeer)</span>
        </div>
        <div className="relative h-2.5 rounded-full bg-[#1A2230]">
          <div
            className="absolute inset-y-0 bg-emerald-500/30 border-x border-emerald-400/60"
            style={{ left: '55%', width: '10%' }}
          />
          <div
            className="absolute top-0 bottom-0 w-2 rounded-full -translate-x-1/2"
            style={{
              left: `${clamp(mechBal * 100, 3, 97)}%`,
              backgroundColor: inSweetSpot ? '#10B981' : '#F59E0B',
            }}
          />
        </div>
      </div>
    </div>
  );
};
