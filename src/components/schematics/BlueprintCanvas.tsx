import React, { useState } from 'react';
import {
  BlueprintPack,
  ProjectedFrontLayout,
  ProjectedSideLayout,
  ProjectedTopLayout,
} from '../../engine/blueprintRegistry';
import {
  FrontProfileChassis,
  SideProfileChassis,
  TopDownChassis,
} from './CadPrimitives';

interface DraftingGridProps {
  idPrefix: string;
  width: number;
  height: number;
  modelLabel?: string;
  viewLabel?: string;
}

/**
 * Precision automotive drafting-table backdrop matching WheelMan Lab v1.5's
 * two-tone cyan-and-amber blueprint aesthetic (#0A111A canvas + crisp hairline grid).
 */
export const DraftingGridBackdrop: React.FC<DraftingGridProps> = ({
  idPrefix,
  width,
  height,
  modelLabel,
  viewLabel,
}) => {
  const minorId = `${idPrefix}-bp-minor`;
  const majorId = `${idPrefix}-bp-major`;

  return (
    <g aria-hidden="true">
      <defs>
        <pattern id={minorId} width="18" height="18" patternUnits="userSpaceOnUse">
          <path d="M 18 0 L 0 0 0 18" fill="none" stroke="#111D2C" strokeWidth="0.7" />
        </pattern>
        <pattern id={majorId} width="90" height="90" patternUnits="userSpaceOnUse">
          <rect width="90" height="90" fill={`url(#${minorId})`} />
          <path d="M 90 0 L 0 0 0 90" fill="none" stroke="#192A3F" strokeWidth="1" />
        </pattern>
      </defs>

      <rect width={width} height={height} fill="#0A111A" />
      <rect width={width} height={height} fill={`url(#${majorId})`} />

      {/* Crisp corner registration ticks */}
      <g stroke="#253C57" strokeWidth="1.15" fill="none">
        <path d="M 9 19 L 9 9 L 19 9" />
        <path d={`M ${width - 19} 9 L ${width - 9} 9 L ${width - 9} 19`} />
        <path d={`M 9 ${height - 19} L 9 ${height - 9} L 19 ${height - 9}`} />
        <path
          d={`M ${width - 19} ${height - 9} L ${width - 9} ${height - 9} L ${width - 9} ${height - 19}`}
        />
      </g>

      {modelLabel && (
        <text
          x="18"
          y="21"
          className="fill-slate-400 text-[9.5px] font-medium tracking-wide"
        >
          {modelLabel}
        </text>
      )}
      {viewLabel && (
        <text
          x={width - 18}
          y="21"
          textAnchor="end"
          className="fill-slate-500 text-[9px] font-mono-tabular tracking-wide"
        >
          {viewLabel}
        </text>
      )}
    </g>
  );
};

export interface CadLeaderCalloutProps {
  /** Exact point on the mechanical component the leader line points to */
  anchorX: number;
  anchorY: number;
  /** Elbow bend point in the open margin outside the car silhouette */
  elbowX: number;
  elbowY: number;
  /** End of horizontal shelf where the label text sits */
  labelX: number;
  align: 'left' | 'right';
  label: string;
  value: string;
  tone?: 'amber' | 'cyan' | 'red' | 'slate';
  visible?: boolean;
}

const TONE_MAP = {
  amber: { line: '#F59E0B', dot: '#FB923C', valueClass: 'fill-amber-300' },
  cyan: { line: '#38BDF8', dot: '#4CC9F0', valueClass: 'fill-cyan-300' },
  red: { line: '#EF4444', dot: '#F87171', valueClass: 'fill-red-400' },
  slate: { line: '#64748B', dot: '#94A3B8', valueClass: 'fill-slate-400' },
};

/**
 * Off-car CAD engineering leader-line callout:
 * Anchor dot on mechanical part -> 45-deg elbow -> horizontal shelf -> compact label + tabular value.
 * Never overlaps the vehicle silhouette.
 */
export const CadLeaderCallout: React.FC<CadLeaderCalloutProps> = ({
  anchorX,
  anchorY,
  elbowX,
  elbowY,
  labelX,
  align,
  label,
  value,
  tone = 'amber',
  visible = true,
}) => {
  if (!visible) return null;
  const palette = TONE_MAP[tone];
  const textAnchor = align === 'left' ? 'start' : 'end';
  const textX = align === 'left' ? labelX + 5 : labelX - 5;

  return (
    <g>
      <circle cx={anchorX} cy={anchorY} r="2.6" fill={palette.dot} />
      <circle
        cx={anchorX}
        cy={anchorY}
        r="5.2"
        fill="none"
        stroke={palette.line}
        strokeOpacity="0.45"
        strokeWidth="1"
      />
      <polyline
        points={`${anchorX},${anchorY} ${elbowX},${elbowY} ${labelX},${elbowY}`}
        fill="none"
        stroke={palette.line}
        strokeOpacity="0.78"
        strokeWidth="1.15"
        strokeLinejoin="round"
      />
      <text
        x={textX}
        y={elbowY - 3}
        textAnchor={textAnchor}
        className="fill-slate-400 text-[8.5px] font-medium"
      >
        {label}
      </text>
      <text
        x={textX}
        y={elbowY + 9}
        textAnchor={textAnchor}
        className={`${palette.valueClass} text-[10.5px] font-mono-tabular font-semibold`}
      >
        {value}
      </text>
    </g>
  );
};

interface HybridSideBlueprintProps {
  pack: BlueprintPack;
  layout: ProjectedSideLayout;
  /** Vertical body offset in SVG px (positive = lower, negative = higher). Wheels stay planted! */
  bodyOffsetY?: number;
  /** Pitch rotation in degrees around wheelbase center (negative = nose dive on left). */
  bodyPitchDeg?: number;
  /** Opacity of cyan blueprint linework (0.65..1) */
  opacity?: number;
}

/**
 * Zero-clip layered Side Profile blueprint:
 * - Grounded wheels remain strictly anchored on the road datum line.
 * - Masked cyan chassis body translates vertically (Ride Height) and pitches (Brake Dive)
 *   cleanly around the wheels with zero fender clipping.
 * - Includes automatic inline SVG fallback if a local image asset ever fails to load.
 */
export const HybridSideBlueprint: React.FC<HybridSideBlueprintProps> = ({
  pack,
  layout,
  bodyOffsetY = 0,
  bodyPitchDeg = 0,
  opacity = 0.94,
}) => {
  const [imgFailed, setImgFailed] = useState(false);

  // Clamp downward drop safely to measured fender clearance so tires never clip through bodywork
  const safeDropY = Math.max(-pack.side.maxLiftPx, Math.min(pack.side.maxDropPx, bodyOffsetY));
  const pivotX = layout.midWheelbaseX;
  const pivotY = (layout.frontHub.y + layout.rearHub.y) / 2;

  if (imgFailed) {
    return (
      <g transform={`translate(${layout.midWheelbaseX}, ${layout.frontHub.y - 14}) scale(-1, 1)`}>
        <g transform={`translate(0, ${safeDropY}) rotate(${-bodyPitchDeg})`}>
          <SideProfileChassis bodyStyle={pack.bodyStyle} strokeColor="#4CC9F0" />
        </g>
      </g>
    );
  }

  return (
    <g opacity={opacity}>
      {/* Layer 1: Grounded Blueprint Wheels (locked to road datum line) */}
      <image
        href={pack.assets.sideWheels}
        x={layout.x}
        y={layout.y}
        width={layout.width}
        height={layout.height}
        preserveAspectRatio="none"
        onError={() => setImgFailed(true)}
      />

      {/* Layer 2: Masked Blueprint Chassis Body (moves independently for Ride Height & Pitch) */}
      <g transform={`translate(0, ${safeDropY}) rotate(${bodyPitchDeg}, ${pivotX}, ${pivotY})`}>
        <image
          href={pack.assets.sideBody}
          x={layout.x}
          y={layout.y}
          width={layout.width}
          height={layout.height}
          preserveAspectRatio="none"
          onError={() => setImgFailed(true)}
        />
      </g>
    </g>
  );
};

interface HybridFrontBlueprintProps {
  pack: BlueprintPack;
  layout: ProjectedFrontLayout;
  /** Roll angle in degrees around the calibrated roll center */
  rollDeg?: number;
  /** Set false on Alignment tab so live tilting amber tires cleanly replace static cyan tires */
  showStaticWheels?: boolean;
  opacity?: number;
}

/**
 * Zero-clip layered Front Elevation blueprint:
 * - Static grounded tires stay planted on the road line (or hide cleanly for live cambered tires).
 * - Upper cyan chassis shell rolls smoothly around its calibrated roll center.
 */
export const HybridFrontBlueprint: React.FC<HybridFrontBlueprintProps> = ({
  pack,
  layout,
  rollDeg = 0,
  showStaticWheels = true,
  opacity = 0.94,
}) => {
  const [imgFailed, setImgFailed] = useState(false);

  if (imgFailed) {
    return (
      <g transform={`translate(${layout.centerX}, ${layout.rollCenter.y}) rotate(${rollDeg})`}>
        <FrontProfileChassis bodyStyle={pack.bodyStyle} />
      </g>
    );
  }

  return (
    <g opacity={opacity}>
      {showStaticWheels && (
        <image
          href={pack.assets.frontWheels}
          x={layout.x}
          y={layout.y}
          width={layout.width}
          height={layout.height}
          preserveAspectRatio="none"
          onError={() => setImgFailed(true)}
        />
      )}
      <g transform={`rotate(${rollDeg}, ${layout.rollCenter.x}, ${layout.rollCenter.y})`}>
        <image
          href={pack.assets.frontBody}
          x={layout.x}
          y={layout.y}
          width={layout.width}
          height={layout.height}
          preserveAspectRatio="none"
          onError={() => setImgFailed(true)}
        />
      </g>
    </g>
  );
};

interface HybridTopBlueprintProps {
  pack: BlueprintPack;
  layout: ProjectedTopLayout;
  opacity?: number;
}

/**
 * Crisp Top-Down Planform cyan blueprint facing LEFT (matching WheelMan Lab's Front -> Rear flow).
 */
export const HybridTopBlueprint: React.FC<HybridTopBlueprintProps> = ({
  pack,
  layout,
  opacity = 0.92,
}) => {
  const [imgFailed, setImgFailed] = useState(false);

  if (imgFailed) {
    return (
      <g transform={`translate(${layout.x + layout.width}, ${layout.y}) scale(-1, 1)`}>
        <TopDownChassis bodyStyle={pack.bodyStyle} />
      </g>
    );
  }

  return (
    <image
      href={pack.assets.top}
      x={layout.x}
      y={layout.y}
      width={layout.width}
      height={layout.height}
      opacity={opacity}
      preserveAspectRatio="none"
      onError={() => setImgFailed(true)}
    />
  );
};
