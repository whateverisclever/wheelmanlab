import React from 'react';
import { BodyStyle } from '../../types/tuning';

interface BlueprintBackdropProps {
  idPrefix: string;
  width: number;
  height: number;
  tagLeft?: string;
  tagRight?: string;
}

/**
 * Shared motorsport CAD blueprint grid backdrop with subtle minor/major gridlines
 * and engineering corner registration ticks.
 */
export const CadBlueprintBackdrop: React.FC<BlueprintBackdropProps> = ({
  idPrefix,
  width,
  height,
  tagLeft,
  tagRight,
}) => {
  const minorId = `${idPrefix}-cad-minor`;
  const majorId = `${idPrefix}-cad-major`;

  return (
    <g aria-hidden="true">
      <defs>
        <pattern id={minorId} width="16" height="16" patternUnits="userSpaceOnUse">
          <path d="M 16 0 L 0 0 0 16" fill="none" stroke="#111A27" strokeWidth="0.75" />
        </pattern>
        <pattern id={majorId} width="80" height="80" patternUnits="userSpaceOnUse">
          <rect width="80" height="80" fill={`url(#${minorId})`} />
          <path d="M 80 0 L 0 0 0 80" fill="none" stroke="#172334" strokeWidth="1" />
        </pattern>
      </defs>

      <rect width={width} height={height} fill="#0A0E16" />
      <rect width={width} height={height} fill={`url(#${majorId})`} />

      {/* CAD Corner Registration Ticks */}
      <g stroke="#24344B" strokeWidth="1.2" fill="none">
        <path d="M 8 18 L 8 8 L 18 8" />
        <path d={`M ${width - 18} 8 L ${width - 8} 8 L ${width - 8} 18`} />
        <path d={`M 8 ${height - 18} L 8 ${height - 8} L 18 ${height - 8}`} />
        <path
          d={`M ${width - 18} ${height - 8} L ${width - 8} ${height - 8} L ${width - 8} ${height - 18}`}
        />
      </g>

      {tagLeft && (
        <text
          x="16"
          y="19"
          className="fill-slate-500 text-[8.5px] font-mono-tabular uppercase tracking-wider"
        >
          {tagLeft}
        </text>
      )}
      {tagRight && (
        <text
          x={width - 16}
          y="19"
          textAnchor="end"
          className="fill-slate-500 text-[8.5px] font-mono-tabular uppercase tracking-wider"
        >
          {tagRight}
        </text>
      )}
    </g>
  );
};

interface SideChassisProps {
  bodyStyle: BodyStyle;
  strokeColor?: string;
  showAero?: boolean;
  aeroFrontUnlocked?: boolean;
  aeroRearUnlocked?: boolean;
  wingAngleDeg?: number;
}

/**
 * Adaptive side-profile motorsport CAD silhouette facing RIGHT.
 * Wheel hub centers sit cleanly at x = -114 (rear) and x = +114 (front), y = +14.
 */
export const SideProfileChassis: React.FC<SideChassisProps> = ({
  bodyStyle,
  strokeColor = '#94A3B8',
  showAero = false,
  aeroFrontUnlocked = false,
  aeroRearUnlocked = false,
  wingAngleDeg = -14,
}) => {
  const splitterColor = aeroFrontUnlocked ? '#06B6D4' : '#475569';
  const wingColor = aeroRearUnlocked ? '#F59E0B' : '#475569';

  if (bodyStyle === 'supercar') {
    return (
      <g>
        {/* Main sculpted mid-engine hypercar body */}
        <path
          d="M -186 14 L -190 -4 L -174 -16 L -126 -24 L -74 -26 L -38 -50 L 34 -50 L 82 -26 L 146 -18 L 188 -6 L 194 12 L 184 18 L 154 18 A 40 40 0 0 0 74 18 L -74 18 A 40 40 0 0 0 -154 18 L -182 18 Z"
          fill="#111A28"
          stroke={strokeColor}
          strokeWidth="1.9"
          strokeLinejoin="round"
        />
        {/* Teardrop canopy glass */}
        <path
          d="M -54 -25 L -30 -44 L 30 -44 L 72 -25 Z"
          fill="#090E17"
          stroke="#334155"
          strokeWidth="1.3"
        />
        {/* Rear engine decklid louvres */}
        <line x1="-138" y1="-19" x2="-82" y2="-21" stroke="#29384F" strokeWidth="1.2" />
        <line x1="-128" y1="-14" x2="-92" y2="-15" stroke="#29384F" strokeWidth="1.1" />
        {/* Side aero intake scoop */}
        <path
          d="M -68 -8 L -34 -20 L -26 6 L -66 8 Z"
          fill="#0B111C"
          stroke="#06B6D4"
          strokeOpacity="0.45"
          strokeWidth="1.2"
        />
        {/* Sculpted character line & rocker skirt */}
        <path d="M -64 11 L 68 11" stroke="#334155" strokeWidth="1.4" />
        {/* Headlight & Taillight blades */}
        <path d="M 164 -9 L 186 -4" stroke="#06B6D4" strokeWidth="2.2" strokeLinecap="round" />
        <path d="M -186 -5 L -170 -10" stroke="#EF4444" strokeWidth="2.2" strokeLinecap="round" />
        {/* Rear Venturi diffuser */}
        <path d="M -188 12 L -162 12 L -156 19 L -184 19 Z" fill="#0B111C" stroke="#475569" strokeWidth="1.1" />

        {showAero && (
          <>
            {/* Carbon front splitter + tie rod */}
            <path d="M 162 15 L 204 15 L 204 20 L 158 20 Z" fill={splitterColor} />
            <line x1="184" y1="6" x2="194" y2="15" stroke={splitterColor} strokeWidth="1.4" />
            {/* Swan-neck GT wing */}
            <g transform="translate(-174, -18)">
              <path d="M 10 2 L 6 -28 L 0 -30" fill="none" stroke="#64748B" strokeWidth="2.2" />
              <g transform={`translate(-2, -31) rotate(${wingAngleDeg})`}>
                <path d="M -18 -2 Q 0 -6 18 0 L 16 4 Q 0 1 -18 3 Z" fill={wingColor} />
                <rect x="-20" y="-7" width="3" height="12" rx="1" fill={wingColor} fillOpacity="0.8" />
              </g>
            </g>
          </>
        )}
      </g>
    );
  }

  if (bodyStyle === 'hatchback') {
    return (
      <g>
        {/* Upright hot-hatch / rally silhouette */}
        <path
          d="M -164 14 L -168 -16 L -152 -56 L -128 -62 L 22 -62 L 76 -26 L 154 -18 L 172 -4 L 174 16 L 154 16 A 40 40 0 0 0 74 16 L -74 16 A 40 40 0 0 0 -154 16 Z"
          fill="#111A28"
          stroke={strokeColor}
          strokeWidth="1.9"
          strokeLinejoin="round"
        />
        {/* Side greenhouse windows with B/C pillars */}
        <path
          d="M -138 -25 L -124 -54 L 18 -54 L 64 -25 Z"
          fill="#090E17"
          stroke="#334155"
          strokeWidth="1.3"
        />
        <line x1="-32" y1="-54" x2="-26" y2="-25" stroke="#2A3A50" strokeWidth="3" />
        <line x1="-98" y1="-54" x2="-104" y2="-25" stroke="#2A3A50" strokeWidth="2.4" />
        {/* Rally fender flares & waist crease */}
        <path d="M -154 -14 L 156 -12" stroke="#273549" strokeWidth="1.2" />
        <path d="M -68 10 L 68 10" stroke="#334155" strokeWidth="1.4" />
        {/* Lights */}
        <path d="M 152 -12 L 169 -6" stroke="#06B6D4" strokeWidth="2.4" strokeLinecap="round" />
        <path d="M -166 -18 L -156 -22" stroke="#EF4444" strokeWidth="2.4" strokeLinecap="round" />

        {showAero && (
          <>
            <path d="M 150 14 L 188 14 L 188 19 L 146 19 Z" fill={splitterColor} />
            <line x1="168" y1="6" x2="178" y2="14" stroke={splitterColor} strokeWidth="1.3" />
            {/* WRC Twin-plane roof wing */}
            <g transform="translate(-156, -58)">
              <line x1="8" y1="2" x2="-4" y2="-10" stroke="#64748B" strokeWidth="2.2" />
              <g transform={`translate(-6, -11) rotate(${wingAngleDeg})`}>
                <rect x="-16" y="-3.5" width="32" height="6.5" rx="2" fill={wingColor} />
              </g>
            </g>
          </>
        )}
      </g>
    );
  }

  if (bodyStyle === 'truck') {
    return (
      <g>
        {/* Offroad Baja / Trophy Truck CAD silhouette */}
        <path
          d="M -182 10 L -184 -24 L -70 -26 L -60 -68 L 46 -68 L 78 -30 L 168 -24 L 182 -8 L 180 12 L 156 12 A 42 42 0 0 0 72 12 L -72 12 A 42 42 0 0 0 -156 12 Z"
          fill="#111A28"
          stroke={strokeColor}
          strokeWidth="1.9"
          strokeLinejoin="round"
        />
        {/* Cab window */}
        <path
          d="M -52 -30 L -46 -60 L 40 -60 L 66 -30 Z"
          fill="#090E17"
          stroke="#334155"
          strokeWidth="1.3"
        />
        <line x1="-6" y1="-60" x2="-4" y2="-30" stroke="#2A3A50" strokeWidth="2.8" />
        {/* Bed roll-cage & spare tire frame */}
        <path
          d="M -64 -62 L -114 -26 M -98 -38 L -162 -26"
          fill="none"
          stroke="#475569"
          strokeWidth="2.2"
          strokeLinecap="round"
        />
        {/* Front skid plate + bull bar */}
        <path d="M 164 12 L 188 -2 L 188 -16" fill="none" stroke="#64748B" strokeWidth="2" />
        {/* Body line */}
        <line x1="-178" y1="-12" x2="174" y2="-12" stroke="#273549" strokeWidth="1.2" />
        <path d="M 162 -18 L 178 -14" stroke="#06B6D4" strokeWidth="2.5" strokeLinecap="round" />
        <path d="M -182 -18 L -172 -18" stroke="#EF4444" strokeWidth="2.5" strokeLinecap="round" />

        {showAero && (
          <>
            <path d="M 156 11 L 194 11 L 194 16 L 152 16 Z" fill={splitterColor} />
            <g transform="translate(-174, -26)">
              <line x1="6" y1="0" x2="2" y2="-22" stroke="#64748B" strokeWidth="2.2" />
              <g transform={`translate(0, -24) rotate(${wingAngleDeg})`}>
                <rect x="-15" y="-3.5" width="30" height="6.5" rx="2" fill={wingColor} />
              </g>
            </g>
          </>
        )}
      </g>
    );
  }

  // Default: 'coupe' (JDM / GT Sports Coupe)
  return (
    <g>
      <path
        d="M -182 15 L -184 -10 L -150 -20 L -88 -54 L 22 -54 L 84 -22 L 166 -12 L 184 2 L 184 16 L 154 16 A 40 40 0 0 0 74 16 L -74 16 A 40 40 0 0 0 -154 16 Z"
        fill="#111A28"
        stroke={strokeColor}
        strokeWidth="1.9"
        strokeLinejoin="round"
      />
      {/* Fastback greenhouse */}
      <path
        d="M -112 -22 L -78 -47 L 18 -47 L 70 -22 Z"
        fill="#090E17"
        stroke="#334155"
        strokeWidth="1.3"
      />
      {/* B-pillar & quarter glass split */}
      <line x1="-22" y1="-47" x2="-16" y2="-22" stroke="#2A3A50" strokeWidth="2.6" />
      <line x1="-70" y1="-44" x2="-74" y2="-22" stroke="#1E293B" strokeWidth="1.4" />
      {/* Door seam, shoulder crease & rocker skirt */}
      <path d="M -146 -12 L 154 -8" stroke="#243347" strokeWidth="1.1" />
      <path d="M -68 10 L 68 10" stroke="#334155" strokeWidth="1.5" />
      {/* Side vent */}
      <path d="M 52 -6 L 64 -6 L 60 4 L 48 4 Z" fill="#0B111C" stroke="#334155" strokeWidth="1" />
      {/* Headlight & taillight accents */}
      <path d="M 158 -8 L 178 -2" stroke="#06B6D4" strokeWidth="2.3" strokeLinecap="round" />
      <path d="M -182 -8 L -166 -12" stroke="#EF4444" strokeWidth="2.3" strokeLinecap="round" />

      {showAero && (
        <>
          <path d="M 158 14 L 198 14 L 198 19 L 154 19 Z" fill={splitterColor} />
          <line x1="176" y1="6" x2="188" y2="14" stroke={splitterColor} strokeWidth="1.3" />
          <g transform="translate(-170, -18)">
            <line x1="8" y1="2" x2="4" y2="-26" stroke="#64748B" strokeWidth="2.2" />
            <g transform={`translate(2, -28) rotate(${wingAngleDeg})`}>
              <path d="M -18 -2 Q 0 -5 18 0 L 16 4 Q 0 1 -18 3 Z" fill={wingColor} />
              <rect x="-19" y="-6" width="2.5" height="10" rx="1" fill={wingColor} fillOpacity="0.85" />
            </g>
          </g>
        </>
      )}
    </g>
  );
};

interface FrontChassisProps {
  bodyStyle: BodyStyle;
}

/**
 * Adaptive front-on motorsport CAD silhouette for ArbsSchematic body-roll view.
 * Centered at (0, 0), rolling cleanly around its roll center.
 */
export const FrontProfileChassis: React.FC<FrontChassisProps> = ({ bodyStyle }) => {
  if (bodyStyle === 'supercar') {
    return (
      <g>
        {/* Wide low wedge body */}
        <path
          d="M -144 18 L -144 -6 L -120 -20 L -74 -26 L -54 -50 L 54 -50 L 74 -26 L 120 -20 L 144 -6 L 144 18 Z"
          fill="#111A28"
          stroke="#94A3B8"
          strokeWidth="1.9"
          strokeLinejoin="round"
        />
        <path d="M -64 -26 L -48 -44 L 48 -44 L 64 -26 Z" fill="#090E17" stroke="#334155" strokeWidth="1.3" />
        {/* Aero splitter */}
        <rect x="-148" y="16" width="296" height="4" rx="1.5" fill="#06B6D4" fillOpacity="0.7" />
        {/* Wide intercooler grille */}
        <rect x="-66" y="-6" width="132" height="16" rx="3" fill="#090E17" stroke="#2A374C" strokeWidth="1.2" />
        {/* Razor DRLs */}
        <path d="M -132 -6 L -92 -12" stroke="#06B6D4" strokeWidth="2.6" strokeLinecap="round" />
        <path d="M 132 -6 L 92 -12" stroke="#06B6D4" strokeWidth="2.6" strokeLinecap="round" />
        {/* Side mirrors */}
        <path d="M -78 -26 L -94 -30 L -94 -24 Z" fill="#1E293B" stroke="#64748B" strokeWidth="1" />
        <path d="M 78 -26 L 94 -30 L 94 -24 Z" fill="#1E293B" stroke="#64748B" strokeWidth="1" />
      </g>
    );
  }

  if (bodyStyle === 'hatchback') {
    return (
      <g>
        {/* Taller, narrower rally hot-hatch */}
        <path
          d="M -126 18 L -126 -20 L -98 -30 L -76 -70 L 76 -70 L 98 -30 L 126 -20 L 126 18 Z"
          fill="#111A28"
          stroke="#94A3B8"
          strokeWidth="1.9"
          strokeLinejoin="round"
        />
        <path d="M -86 -30 L -68 -62 L 68 -62 L 86 -30 Z" fill="#090E17" stroke="#334155" strokeWidth="1.3" />
        <rect x="-56" y="-8" width="112" height="18" rx="3" fill="#090E17" stroke="#2A374C" strokeWidth="1.2" />
        <rect x="-116" y="-14" width="26" height="10" rx="2" fill="#06B6D4" fillOpacity="0.65" />
        <rect x="90" y="-14" width="26" height="10" rx="2" fill="#06B6D4" fillOpacity="0.65" />
        <rect x="-108" y="-34" width="14" height="7" rx="2" fill="#1E293B" stroke="#64748B" strokeWidth="1" />
        <rect x="94" y="-34" width="14" height="7" rx="2" fill="#1E293B" stroke="#64748B" strokeWidth="1" />
      </g>
    );
  }

  if (bodyStyle === 'truck') {
    return (
      <g>
        {/* High-clearance Baja truck */}
        <path
          d="M -134 10 L -134 -32 L -102 -36 L -84 -78 L 84 -78 L 102 -36 L 134 -32 L 134 10 Z"
          fill="#111A28"
          stroke="#94A3B8"
          strokeWidth="1.9"
          strokeLinejoin="round"
        />
        <path d="M -90 -36 L -74 -70 L 74 -70 L 90 -36 Z" fill="#090E17" stroke="#334155" strokeWidth="1.3" />
        {/* Roof LED lightbar */}
        <rect x="-52" y="-83" width="104" height="4" rx="2" fill="#F59E0B" fillOpacity="0.8" />
        {/* Bull-bar & skid plate */}
        <rect x="-76" y="-22" width="152" height="20" rx="3" fill="#090E17" stroke="#334155" strokeWidth="1.4" />
        <path d="M -62 10 L -52 18 L 52 18 L 62 10 Z" fill="#1E293B" stroke="#64748B" strokeWidth="1.2" />
        <rect x="-124" y="-24" width="24" height="13" rx="2" fill="#06B6D4" fillOpacity="0.65" />
        <rect x="100" y="-24" width="24" height="13" rx="2" fill="#06B6D4" fillOpacity="0.65" />
      </g>
    );
  }

  // Default: 'coupe'
  return (
    <g>
      <path
        d="M -134 18 L -134 -16 L -100 -28 L -72 -62 L 72 -62 L 100 -28 L 134 -16 L 134 18 Z"
        fill="#111A28"
        stroke="#94A3B8"
        strokeWidth="1.9"
        strokeLinejoin="round"
      />
      <path d="M -82 -28 L -64 -54 L 64 -54 L 82 -28 Z" fill="#090E17" stroke="#334155" strokeWidth="1.3" />
      {/* Intercooler grille */}
      <rect x="-64" y="-6" width="128" height="16" rx="3" fill="#090E17" stroke="#2A374C" strokeWidth="1.2" />
      <line x1="-60" y1="2" x2="60" y2="2" stroke="#1E293B" strokeWidth="1.2" />
      {/* Headlights */}
      <path d="M -122 -12 L -94 -14 L -96 -4 L -122 -4 Z" fill="#06B6D4" fillOpacity="0.65" />
      <path d="M 122 -12 L 94 -14 L 96 -4 L 122 -4 Z" fill="#06B6D4" fillOpacity="0.65" />
      {/* Mirrors */}
      <rect x="-106" y="-32" width="14" height="6" rx="2" fill="#1E293B" stroke="#64748B" strokeWidth="1" />
      <rect x="92" y="-32" width="14" height="6" rx="2" fill="#1E293B" stroke="#64748B" strokeWidth="1" />
    </g>
  );
};

interface TopDownChassisProps {
  bodyStyle: BodyStyle;
}

/**
 * Adaptive top-down CAD chassis outline facing RIGHT, centered at (272, 127)
 * spanning roughly x=[94..450], y=[44..210].
 */
export const TopDownChassis: React.FC<TopDownChassisProps> = ({ bodyStyle }) => {
  if (bodyStyle === 'supercar') {
    return (
      <g>
        {/* Sculpted hourglass hypercar planform */}
        <path
          d="M 102 64 Q 100 48 134 46 L 210 46 Q 272 56 334 46 L 404 48 Q 446 54 452 127 Q 446 200 404 206 L 334 208 Q 272 198 210 208 L 134 208 Q 100 206 102 190 Z"
          fill="#0F1724"
          stroke="#334155"
          strokeWidth="1.9"
        />
        {/* Teardrop cockpit canopy */}
        <path
          d="M 218 82 Q 290 74 342 92 Q 354 127 342 162 Q 290 180 218 172 Q 198 127 218 82 Z"
          fill="#0A0F18"
          stroke="#253449"
          strokeWidth="1.3"
        />
        {/* Rear wing bar */}
        <rect x="92" y="54" width="12" height="146" rx="2" fill="#162133" stroke="#475569" strokeWidth="1.2" />
      </g>
    );
  }

  if (bodyStyle === 'hatchback') {
    return (
      <g>
        <path
          d="M 114 54 Q 114 48 130 48 L 392 48 Q 438 56 442 127 Q 438 198 392 206 L 130 206 Q 114 206 114 200 Z"
          fill="#0F1724"
          stroke="#334155"
          strokeWidth="1.9"
        />
        {/* Long hatchback roof & windshield */}
        <rect x="136" y="70" width="194" height="114" rx="14" fill="#0A0F18" stroke="#253449" strokeWidth="1.3" />
      </g>
    );
  }

  if (bodyStyle === 'truck') {
    return (
      <g>
        <rect
          x="96"
          y="46"
          width="352"
          height="162"
          rx="16"
          fill="#0F1724"
          stroke="#334155"
          strokeWidth="1.9"
        />
        {/* Pickup bed */}
        <rect x="108" y="60" width="114" height="134" rx="4" fill="#090E16" stroke="#243347" strokeWidth="1.3" />
        {/* Cab roof */}
        <rect x="234" y="62" width="110" height="130" rx="8" fill="#0C1420" stroke="#2B3D54" strokeWidth="1.3" />
      </g>
    );
  }

  // Default: 'coupe'
  return (
    <g>
      <path
        d="M 102 60 Q 104 48 134 48 L 398 48 Q 442 54 448 127 Q 442 200 398 206 L 134 206 Q 104 206 102 194 Z"
        fill="#0F1724"
        stroke="#334155"
        strokeWidth="1.9"
      />
      {/* Coupe cabin glass */}
      <path
        d="M 164 72 Q 252 66 340 78 Q 354 127 340 176 Q 252 188 164 182 Q 154 127 164 72 Z"
        fill="#0A0F18"
        stroke="#253449"
        strokeWidth="1.3"
      />
    </g>
  );
};

interface WheelRotorProps {
  cx: number;
  cy: number;
  radius?: number;
  heat?: number; // 0..1 brake rotor glow
  caliperColor?: string;
  caliperSide?: 'left' | 'right';
}

/**
 * Detailed CAD motorsport alloy wheel with cross-drilled ventilated brake rotor
 * and multi-piston brake caliper.
 */
export const CadWheelRotor: React.FC<WheelRotorProps> = ({
  cx,
  cy,
  radius = 33,
  heat = 0,
  caliperColor = '#64748B',
  caliperSide = 'left',
}) => {
  const rimR = radius * 0.68;
  const rotorR = radius * 0.56;
  const hubR = radius * 0.24;
  const rotorStroke = heat > 0.72 ? '#EF4444' : heat > 0.35 ? '#F59E0B' : '#475569';
  const rotorFill = heat > 0.72 ? '#EF4444' : '#F59E0B';
  const calX = caliperSide === 'left' ? -rotorR - 3 : rotorR - 4;

  return (
    <g transform={`translate(${cx}, ${cy})`}>
      {/* Outer tire carcass */}
      <circle cx="0" cy="0" r={radius} fill="#0F1622" stroke="#64748B" strokeWidth="2.4" />
      <circle cx="0" cy="0" r={radius - 4} fill="none" stroke="#1E293B" strokeWidth="1" strokeDasharray="4 3" />

      {/* Alloy rim lip */}
      <circle cx="0" cy="0" r={rimR} fill="#0B1018" stroke="#475569" strokeWidth="1.6" />

      {/* Ventilated Brake Rotor */}
      <circle
        cx="0"
        cy="0"
        r={rotorR}
        fill={heat > 0.08 ? rotorFill : '#1A2434'}
        fillOpacity={heat > 0.08 ? 0.18 + heat * 0.62 : 0.75}
        stroke={rotorStroke}
        strokeWidth={heat > 0.1 ? 1.8 : 1.1}
      />

      {/* Cross-drilled rotor slots */}
      {[0, 60, 120, 180, 240, 300].map((deg) => (
        <line
          key={deg}
          x1="0"
          y1={-(hubR + 2)}
          x2="0"
          y2={-(rotorR - 2.5)}
          stroke="#0A0E16"
          strokeOpacity="0.65"
          strokeWidth="1.1"
          transform={`rotate(${deg})`}
        />
      ))}

      {/* 5-Spoke Lightweight Motorsport Wheel Overlay */}
      {[0, 72, 144, 216, 288].map((deg) => (
        <line
          key={deg}
          x1="0"
          y1={-hubR}
          x2="0"
          y2={-rimR + 1}
          stroke="#64748B"
          strokeOpacity="0.58"
          strokeWidth="2.2"
          strokeLinecap="round"
          transform={`rotate(${deg + 18})`}
        />
      ))}

      {/* Multi-piston caliper */}
      <rect
        x={calX}
        y={-rotorR * 0.55}
        width="7.5"
        height={rotorR * 1.1}
        rx="2.5"
        fill={caliperColor}
        stroke="#0A0E16"
        strokeWidth="1"
      />

      {/* Centerlock hub nut */}
      <circle cx="0" cy="0" r={hubR} fill="#141E2E" stroke="#64748B" strokeWidth="1.3" />
      <circle cx="0" cy="0" r={hubR * 0.4} fill="#06B6D4" fillOpacity="0.7" />
    </g>
  );
};

interface CoiloverProps {
  x: number;
  topY: number;
  botY: number;
  stiffnessNorm: number;
  color: string;
}

/**
 * Motorsport monotube coilover strut assembly (top mount, threaded body,
 * spring perches, damper shaft, and variable-thickness coil spring).
 */
export const CadCoiloverUnit: React.FC<CoiloverProps> = ({
  x,
  topY,
  botY,
  stiffnessNorm,
  color,
}) => {
  const height = Math.max(26, botY - topY);
  const springTop = topY + 6;
  const springBot = botY - 8;
  const springH = Math.max(16, springBot - springTop);
  const coils = 5;
  const step = springH / coils;

  let coilPath = `M ${x} ${springTop}`;
  for (let i = 0; i < coils; i++) {
    const y1 = springTop + i * step + step * 0.25;
    const y2 = springTop + i * step + step * 0.75;
    coilPath += ` L ${x - 10} ${y1} L ${x + 10} ${y2}`;
  }
  coilPath += ` L ${x} ${springBot}`;

  return (
    <g>
      {/* Inner threaded damper body & chrome piston rod */}
      <rect
        x={x - 3.5}
        y={topY + 4}
        width="7"
        height={height * 0.55}
        rx="1.5"
        fill="#1E293B"
        stroke="#475569"
        strokeWidth="1"
      />
      <line x1={x} y1={topY + height * 0.55} x2={x} y2={botY} stroke="#94A3B8" strokeWidth="2.6" />

      {/* Top camber mount plate & lower spring perch */}
      <rect x={x - 12} y={topY} width="24" height="4.5" rx="1.5" fill="#334155" stroke="#64748B" strokeWidth="0.9" />
      <rect x={x - 11} y={springBot} width="22" height="3.5" rx="1" fill="#334155" />

      {/* Coil spring */}
      <path
        d={coilPath}
        fill="none"
        stroke={color}
        strokeWidth={1.6 + stiffnessNorm * 2.5}
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </g>
  );
};
