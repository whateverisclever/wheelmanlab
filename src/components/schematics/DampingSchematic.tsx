import React from 'react';
import { PhysicsAnalysis, TuneSettings } from '../../types/tuning';
import { clamp } from '../../engine/bounds';
import { CadLeaderCallout, DraftingGridBackdrop } from './BlueprintCanvas';

interface Props {
  tune: TuneSettings;
  analysis: PhysicsAnalysis;
  showCallouts?: boolean;
}

function buildDampedWavePath(
  rebound: number,
  bump: number,
  freqHz: number,
  padL: number,
  plotW: number,
  midY: number,
  amp: number
): string {
  const inverted = rebound < bump;
  const zeta = inverted
    ? 0.14
    : clamp(0.18 + (rebound / 20) * 0.52 + (bump / 20) * 0.24, 0.15, 1.35);
  const omega = clamp(freqHz * 5.2, 7, 17);
  const steps = 110;
  const duration = 2.0;

  const points: string[] = [];
  for (let i = 0; i <= steps; i++) {
    const t = (i / steps) * duration;
    const x = padL + (i / steps) * plotW;
    let yDisp = 0;
    if (t < 0.08) {
      yDisp = Math.sin((t / 0.08) * (Math.PI / 2));
    } else {
      const td = t - 0.08;
      if (zeta < 1) {
        const wd = omega * Math.sqrt(1 - zeta * zeta);
        yDisp = Math.exp(-zeta * omega * td) * Math.cos(wd * td);
      } else {
        yDisp = Math.exp((-0.55 * omega * td) / zeta);
      }
    }
    const y = midY - yDisp * amp;
    points.push(`${i === 0 ? 'M' : 'L'} ${x.toFixed(1)} ${y.toFixed(1)}`);
  }
  return points.join(' ');
}

export const DampingSchematic: React.FC<Props> = ({
  tune,
  analysis,
  showCallouts = true,
}) => {
  const W = 640;
  const H = 282;
  const padL = 224; // Room on left for Monotube Coilover Cutaway + CAD leader callouts
  const padR = 20;
  const plotW = W - padL - padR;
  const midY = 144;
  const amp = 78;

  const frontPath = buildDampedWavePath(
    tune.reboundFront,
    tune.bumpFront,
    analysis.pro.naturalFreqFrontHz,
    padL,
    plotW,
    midY,
    amp
  );
  const rearPath = buildDampedWavePath(
    tune.reboundRear,
    tune.bumpRear,
    analysis.pro.naturalFreqRearHz,
    padL,
    plotW,
    midY,
    amp
  );

  const ratioF = analysis.pro.bumpReboundRatioFrontPct;
  const ratioR = analysis.pro.bumpReboundRatioRearPct;
  const fHealthy = ratioF >= 40 && ratioF <= 70 && tune.reboundFront >= tune.bumpFront;
  const rHealthy = ratioR >= 40 && ratioR <= 70 && tune.reboundRear >= tune.bumpRear;
  const isInverted = tune.reboundFront < tune.bumpFront || tune.reboundRear < tune.bumpRear;

  const avgReb = (tune.reboundFront + tune.reboundRear) / 2;
  const avgBump = (tune.bumpFront + tune.bumpRear) / 2;
  const regime = isInverted
    ? 'Unstable — Rebound Softer Than Bump'
    : avgReb < 5.5
    ? 'Under-Damped — Extended Oscillation'
    : avgReb > 16.5
    ? 'Over-Damped — Harsh / Slow Recovery'
    : 'Controlled Critical Settle';

  // Monotube damper coordinates inside the main SVG
  const tubeCx = 56;
  const tubeTop = 64;
  const tubeH = 152;
  const pistonY = 132 + clamp((avgBump - avgReb) * 1.4, -18, 18);
  const gasDividerY = 186;

  return (
    <div className="flex flex-col gap-3">
      <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-slate-400">
        <span>Simulated Curb / Jump Impulse Response (0.0s – 2.0s)</span>
        <span
          className={`font-medium ${
            isInverted ? 'text-red-400' : 'text-emerald-400'
          }`}
        >
          {regime}
        </span>
      </div>

      <svg
        viewBox={`0 0 ${W} ${H}`}
        className="w-full h-auto max-h-[300px] bg-[#0A111A] rounded-lg border border-[#1E2B3C]"
        role="img"
        aria-label="Monotube Damper Cutaway and Damped Harmonic Oscillation Waveform"
      >
        <defs>
          <filter id="damp-glow" x="-25%" y="-25%" width="150%" height="150%">
            <feGaussianBlur stdDeviation="2.0" result="b" />
            <feMerge>
              <feMergeNode in="b" />
              <feMergeNode in="SourceGraphic" />
            </feMerge>
          </filter>
        </defs>

        <DraftingGridBackdrop
          idPrefix="damp"
          width={W}
          height={H}
          modelLabel="Monotube Damper Valving"
          viewLabel="IMPULSE TRACE 0–2.0S"
        />

        {/* LEFT CUTAWAY: CYAN & AMBER MONOTUBE DAMPER */}
        <g>
          {/* Top Pillowball Eye Mount */}
          <circle cx={tubeCx} cy={47} r="8" fill="#0B131E" stroke="#4CC9F0" strokeWidth="1.7" />
          <circle cx={tubeCx} cy={47} r="3.2" fill="#0A111A" stroke="#38BDF8" strokeWidth="1.1" />
          <line x1={tubeCx} y1={55} x2={tubeCx} y2={tubeTop} stroke="#4CC9F0" strokeWidth="3" />

          {/* Outer Threaded Cylinder Body */}
          <rect
            x={tubeCx - 22}
            y={tubeTop}
            width="44"
            height={tubeH}
            rx="4"
            fill="#0A121D"
            stroke="#4CC9F0"
            strokeWidth="1.7"
          />
          {/* External Coilover Thread Ticks */}
          {Array.from({ length: 12 }).map((_, i) => {
            const ty = tubeTop + 12 + i * 10;
            return (
              <g key={i} stroke="#38BDF8" strokeOpacity="0.4" strokeWidth="0.9">
                <line x1={tubeCx - 25} y1={ty} x2={tubeCx - 22} y2={ty} />
                <line x1={tubeCx + 22} y1={ty} x2={tubeCx + 25} y2={ty} />
              </g>
            );
          })}

          {/* Rebound Hydraulic Oil Chamber (Cyan) */}
          <rect
            x={tubeCx - 19}
            y={tubeTop + 3}
            width="38"
            height={Math.max(12, pistonY - tubeTop - 9)}
            fill="#38BDF8"
            fillOpacity={0.12 + (avgReb / 20) * 0.24}
          />

          {/* Bump Hydraulic Oil Chamber (Amber) */}
          <rect
            x={tubeCx - 19}
            y={pistonY + 6}
            width="38"
            height={Math.max(12, gasDividerY - (pistonY + 7))}
            fill="#F59E0B"
            fillOpacity={0.14 + (avgBump / 20) * 0.28}
          />

          {/* Nitrogen Gas Chamber + Floating Separator Piston */}
          <rect
            x={tubeCx - 19}
            y={gasDividerY + 2}
            width="38"
            height={tubeTop + tubeH - gasDividerY - 4}
            rx="2"
            fill="#162233"
            fillOpacity="0.72"
          />
          <line
            x1={tubeCx - 20}
            y1={gasDividerY}
            x2={tubeCx + 20}
            y2={gasDividerY}
            stroke="#94A3B8"
            strokeWidth="2.2"
          />
          <text
            x={tubeCx}
            y={gasDividerY + 18}
            textAnchor="middle"
            className="fill-slate-400 text-[8px] font-mono-tabular tracking-wider"
          >
            N2 GAS
          </text>

          {/* Piston Shaft (enters from top seal cleanly into shim valve stack — never pierces N2 gas chamber) */}
          <line
            x1={tubeCx}
            y1={tubeTop}
            x2={tubeCx}
            y2={pistonY - 5}
            stroke="#CBD5E1"
            strokeWidth="4.2"
          />
          <g filter="url(#damp-glow)">
            <rect
              x={tubeCx - 19}
              y={pistonY - 6}
              width="38"
              height="12"
              rx="1.5"
              fill="#231910"
              stroke={isInverted ? '#EF4444' : '#FB923C'}
              strokeWidth="1.6"
            />
            {/* Shim stack layers */}
            <line
              x1={tubeCx - 14}
              y1={pistonY - 9}
              x2={tubeCx + 14}
              y2={pistonY - 9}
              stroke="#4CC9F0"
              strokeWidth="1.5"
            />
            <line
              x1={tubeCx - 14}
              y1={pistonY + 9}
              x2={tubeCx + 14}
              y2={pistonY + 9}
              stroke="#F59E0B"
              strokeWidth="1.5"
            />
            {/* Dual oil bleed ports */}
            <line x1={tubeCx - 9} y1={pistonY - 6} x2={tubeCx - 9} y2={pistonY + 6} stroke="#0A111A" strokeWidth="2.4" />
            <line x1={tubeCx + 9} y1={pistonY - 6} x2={tubeCx + 9} y2={pistonY + 6} stroke="#0A111A" strokeWidth="2.4" />
          </g>

          {/* Oil Flow Micro-Arrows through valve ports */}
          <path
            d={`M ${tubeCx - 9} ${pistonY - 12} L ${tubeCx - 9} ${pistonY - 21} M ${tubeCx - 12} ${pistonY - 17} L ${tubeCx - 9} ${pistonY - 21} L ${tubeCx - 6} ${pistonY - 17}`}
            fill="none"
            stroke="#4CC9F0"
            strokeWidth="1.25"
            strokeLinecap="round"
          />
          <path
            d={`M ${tubeCx + 9} ${pistonY + 12} L ${tubeCx + 9} ${pistonY + 21} M ${tubeCx + 6} ${pistonY + 17} L ${tubeCx + 9} ${pistonY + 21} L ${tubeCx + 12} ${pistonY + 17}`}
            fill="none"
            stroke="#FB923C"
            strokeWidth="1.25"
            strokeLinecap="round"
          />

          {/* Bottom Eye Mount */}
          <line x1={tubeCx} y1={tubeTop + tubeH} x2={tubeCx} y2={227} stroke="#4CC9F0" strokeWidth="3" />
          <circle cx={tubeCx} cy={235} r="8" fill="#0B131E" stroke="#4CC9F0" strokeWidth="1.7" />
          <circle cx={tubeCx} cy={235} r="3.2" fill="#0A111A" stroke="#38BDF8" strokeWidth="1.1" />
        </g>

        {/* OFF-PART CAD LEADER CALLOUTS FOR MONOTUBE CUTAWAY */}
        <CadLeaderCallout
          anchorX={tubeCx + 20}
          anchorY={tubeTop + 26}
          elbowX={94}
          elbowY={62}
          labelX={106}
          align="left"
          label="Rebound"
          value={`${tune.reboundFront.toFixed(1)} / ${tune.reboundRear.toFixed(1)}`}
          tone="cyan"
          visible={showCallouts}
        />
        <CadLeaderCallout
          anchorX={tubeCx + 20}
          anchorY={pistonY}
          elbowX={94}
          elbowY={140}
          labelX={106}
          align="left"
          label="Shim Bump"
          value={`${tune.bumpFront.toFixed(1)} / ${tune.bumpRear.toFixed(1)}`}
          tone={isInverted ? 'red' : 'amber'}
          visible={showCallouts}
        />
        <CadLeaderCallout
          anchorX={tubeCx + 20}
          anchorY={gasDividerY + 10}
          elbowX={94}
          elbowY={218}
          labelX={106}
          align="left"
          label="Avg Ratio"
          value={`${Math.round((ratioF + ratioR) / 2)}% B/R`}
          tone={fHealthy && rHealthy ? 'cyan' : 'amber'}
          visible={showCallouts}
        />

        {/* RIGHT: DUAL-CHANNEL OSCILLOSCOPE PLOT */}
        <rect
          x={padL}
          y={38}
          width={plotW}
          height={208}
          rx="4"
          fill="#080F18"
          fillOpacity="0.82"
          stroke="#1E3046"
          strokeWidth="1.1"
        />

        {/* Horizontal Grid */}
        {[-1, -0.5, 0, 0.5, 1].map((v) => {
          const y = midY - v * amp;
          return (
            <line
              key={v}
              x1={padL}
              y1={y}
              x2={W - padR}
              y2={y}
              stroke={v === 0 ? '#3B5674' : '#132032'}
              strokeWidth={v === 0 ? 1.4 : 0.9}
              strokeDasharray={v === 0 ? '5 4' : undefined}
            />
          );
        })}

        {/* Vertical Time Markers */}
        {[0, 0.5, 1.0, 1.5, 2.0].map((sec) => {
          const x = padL + (sec / 2.0) * plotW;
          return (
            <g key={sec}>
              <line x1={x} y1={38} x2={x} y2={246} stroke="#132032" strokeWidth="0.9" />
              <text
                x={x}
                y={262}
                textAnchor="middle"
                className="fill-slate-400 text-[9.5px] font-mono-tabular"
              >
                {sec.toFixed(1)}s
              </text>
            </g>
          );
        })}

        <text x={padL - 7} y={midY - amp + 4} textAnchor="end" className="fill-amber-300/80 text-[8.5px] font-mono-tabular">
          BUMP
        </text>
        <text x={padL - 7} y={midY + 3} textAnchor="end" className="fill-slate-400 text-[8.5px] font-mono-tabular">
          REST
        </text>
        <text x={padL - 7} y={midY + amp + 4} textAnchor="end" className="fill-cyan-300/80 text-[8.5px] font-mono-tabular">
          REB
        </text>

        {/* Rear Wave (Glowing Amber) */}
        <path
          d={rearPath}
          fill="none"
          stroke="#FB923C"
          strokeWidth="2.3"
          strokeOpacity="0.9"
          filter="url(#damp-glow)"
        />

        {/* Front Wave (Crisp Cyan) */}
        <path
          d={frontPath}
          fill="none"
          stroke="#4CC9F0"
          strokeWidth="2.6"
          filter="url(#damp-glow)"
        />

        {/* Legend inside top-right of oscilloscope */}
        <g transform={`translate(${W - 142}, 52)`}>
          <line x1="0" y1="0" x2="14" y2="0" stroke="#4CC9F0" strokeWidth="2.5" />
          <text x="19" y="3.5" className="fill-slate-200 text-[9.5px]">
            Front
          </text>
          <line x1="62" y1="0" x2="76" y2="0" stroke="#FB923C" strokeWidth="2.3" />
          <text x="81" y="3.5" className="fill-slate-200 text-[9.5px]">
            Rear
          </text>
        </g>
      </svg>

      {/* Bump-to-Rebound Ratio Gauges */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
        {[
          { label: 'Front Bump / Rebound Ratio', val: ratioF, healthy: fHealthy },
          { label: 'Rear Bump / Rebound Ratio', val: ratioR, healthy: rHealthy },
        ].map((item) => (
          <div
            key={item.label}
            className="bg-[#0E131B] border border-[#1F2937] rounded-md px-3 py-2"
          >
            <div className="flex items-center justify-between text-xs mb-1.5">
              <span className="text-slate-400">{item.label}</span>
              <span
                className={`font-mono-tabular font-semibold ${
                  item.val > 100
                    ? 'text-red-400'
                    : item.healthy
                    ? 'text-emerald-400'
                    : 'text-amber-400'
                }`}
              >
                {item.val}%
              </span>
            </div>
            <div className="relative h-2 rounded-full bg-[#1A2230]">
              <div
                className="absolute inset-y-0 bg-emerald-500/30 border-x border-emerald-400/50"
                style={{ left: '40%', width: '30%' }}
              />
              <div
                className="absolute top-0 bottom-0 w-2 rounded-full -translate-x-1/2"
                style={{
                  left: `${clamp(item.val, 3, 97)}%`,
                  backgroundColor:
                    item.val > 100 ? '#EF4444' : item.healthy ? '#10B981' : '#F59E0B',
                }}
              />
            </div>
          </div>
        ))}
      </div>
    </div>
  );
};
