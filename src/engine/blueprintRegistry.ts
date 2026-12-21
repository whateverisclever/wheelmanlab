import { BodyStyle, CarProfile } from '../types/tuning';
import { inferBodyStyle } from './bounds';

export type BlueprintId = 'toyota-gt86' | 'rally-hatch' | 'mid-supercar' | 'baja-truck';

export const VALID_BLUEPRINT_IDS: readonly BlueprintId[] = [
  'toyota-gt86',
  'rally-hatch',
  'mid-supercar',
  'baja-truck',
];

export interface SideAnchors {
  /** Intrinsic image dimensions in pixels */
  w: number;
  h: number;
  /** Front wheel hub center in normalized image coordinates (0..1) */
  frontHub: [number, number];
  /** Rear wheel hub center in normalized image coordinates (0..1) */
  rearHub: [number, number];
  /** Tire outer radius normalized to image height */
  wheelR: number;
  /** Bottom road contact line normalized to image height */
  roadY: number;
  /** Strut tower top Y normalized to image height */
  strutTopFrontY: number;
  strutTopRearY: number;
  /** Front splitter tip [x, y] normalized */
  splitterTip: [number, number];
  /** Rear wing center [x, y] normalized */
  wingMount: [number, number];
  /** Roof peak [x, y] normalized for CFD airflow streamline wrapping */
  roofPeak: [number, number];
  /** Nose tip [x, y] normalized */
  noseTip: [number, number];
  /** Max downward ride-height drop in SVG px that keeps fender clean above tire */
  maxDropPx: number;
  /** Max upward ride-height lift in SVG px */
  maxLiftPx: number;
}

export interface FrontAnchors {
  w: number;
  h: number;
  leftTireX: number;
  rightTireX: number;
  tireW: number;
  /** Top of exposed tire section normalized to image height */
  tireTopY: number;
  roadY: number;
  /** Roll center Y normalized */
  rollCenterY: number;
  /** Lower front ARB cutaway bar Y normalized */
  arbY: number;
  /** Strut top X offset from center (normalized to width) & Y */
  strutTopOffsetX: number;
  strutTopY: number;
}

export interface TopAnchors {
  w: number;
  h: number;
  frontAxleX: number;
  rearAxleX: number;
  /** Half track width normalized to image height (distance from center Y to wheel center) */
  trackHalfY: number;
  gearboxX: number;
}

export interface BlueprintPack {
  id: BlueprintId;
  label: string;
  bodyStyle: BodyStyle;
  assets: {
    side: string;
    sideBody: string;
    sideWheels: string;
    front: string;
    frontBody: string;
    frontWheels: string;
    top: string;
  };
  side: SideAnchors;
  front: FrontAnchors;
  top: TopAnchors;
}

const BODY_STYLE_DEFAULT_BLUEPRINT: Record<BodyStyle, BlueprintId> = {
  coupe: 'toyota-gt86',
  hatchback: 'rally-hatch',
  supercar: 'mid-supercar',
  truck: 'baja-truck',
};

/**
 * Central Per-Car Blueprint Registry.
 * Future catalog updates can add exact individual car blueprints simply by registering
 * a new BlueprintId + 3 transparent local PNG layers and tagging the catalog car's `blueprintId`.
 */
export const BLUEPRINT_REGISTRY: Record<BlueprintId, BlueprintPack> = {
  'toyota-gt86': {
    id: 'toyota-gt86',
    label: 'Toyota GT86 Track Coupe',
    bodyStyle: 'coupe',
    assets: {
      side: '/assets/blueprints/toyota-gt86/side.png',
      sideBody: '/assets/blueprints/toyota-gt86/side-body.png',
      sideWheels: '/assets/blueprints/toyota-gt86/side-wheels.png',
      front: '/assets/blueprints/toyota-gt86/front.png',
      frontBody: '/assets/blueprints/toyota-gt86/front-body.png',
      frontWheels: '/assets/blueprints/toyota-gt86/front-wheels.png',
      top: '/assets/blueprints/toyota-gt86/top.png',
    },
    side: {
      w: 772,
      h: 235,
      frontHub: [0.215, 0.7319],
      rearHub: [0.7746, 0.7277],
      wheelR: 0.2383,
      roadY: 0.966,
      strutTopFrontY: 0.44,
      strutTopRearY: 0.41,
      splitterTip: [0.03, 0.87],
      wingMount: [0.955, 0.14],
      roofPeak: [0.54, 0.12],
      noseTip: [0.04, 0.68],
      maxDropPx: 5.5,
      maxLiftPx: 8.5,
    },
    front: {
      w: 365,
      h: 251,
      leftTireX: 0.1014,
      rightTireX: 0.8986,
      tireW: 0.14,
      tireTopY: 0.56,
      roadY: 0.9721,
      rollCenterY: 0.66,
      arbY: 0.78,
      strutTopOffsetX: 0.30,
      strutTopY: 0.45,
    },
    top: {
      w: 752,
      h: 332,
      frontAxleX: 0.215,
      rearAxleX: 0.765,
      trackHalfY: 0.405,
      gearboxX: 0.39,
    },
  },
  'rally-hatch': {
    id: 'rally-hatch',
    label: 'Rally Hot Hatchback',
    bodyStyle: 'hatchback',
    assets: {
      side: '/assets/blueprints/rally-hatch/side.png',
      sideBody: '/assets/blueprints/rally-hatch/side-body.png',
      sideWheels: '/assets/blueprints/rally-hatch/side-wheels.png',
      front: '/assets/blueprints/rally-hatch/front.png',
      frontBody: '/assets/blueprints/rally-hatch/front-body.png',
      frontWheels: '/assets/blueprints/rally-hatch/front-wheels.png',
      top: '/assets/blueprints/rally-hatch/top.png',
    },
    side: {
      w: 640,
      h: 258,
      frontHub: [0.2172, 0.7713],
      rearHub: [0.8313, 0.7713],
      wheelR: 0.2016,
      roadY: 0.9729,
      strutTopFrontY: 0.46,
      strutTopRearY: 0.48,
      splitterTip: [0.03, 0.85],
      wingMount: [0.95, 0.12],
      roofPeak: [0.52, 0.11],
      noseTip: [0.03, 0.65],
      maxDropPx: 6,
      maxLiftPx: 9.5,
    },
    front: {
      w: 339,
      h: 268,
      leftTireX: 0.1121,
      rightTireX: 0.8879,
      tireW: 0.135,
      tireTopY: 0.57,
      roadY: 0.9739,
      rollCenterY: 0.65,
      arbY: 0.79,
      strutTopOffsetX: 0.29,
      strutTopY: 0.47,
    },
    top: {
      w: 642,
      h: 312,
      frontAxleX: 0.2172,
      rearAxleX: 0.815,
      trackHalfY: 0.405,
      gearboxX: 0.36,
    },
  },
  'mid-supercar': {
    id: 'mid-supercar',
    label: 'Mid-Engine GT Supercar',
    bodyStyle: 'supercar',
    assets: {
      side: '/assets/blueprints/mid-supercar/side.png',
      sideBody: '/assets/blueprints/mid-supercar/side-body.png',
      sideWheels: '/assets/blueprints/mid-supercar/side-wheels.png',
      front: '/assets/blueprints/mid-supercar/front.png',
      frontBody: '/assets/blueprints/mid-supercar/front-body.png',
      frontWheels: '/assets/blueprints/mid-supercar/front-wheels.png',
      top: '/assets/blueprints/mid-supercar/top.png',
    },
    side: {
      w: 776,
      h: 210,
      frontHub: [0.232, 0.719],
      rearHub: [0.804, 0.714],
      wheelR: 0.248,
      roadY: 0.9667,
      strutTopFrontY: 0.44,
      strutTopRearY: 0.40,
      splitterTip: [0.025, 0.89],
      wingMount: [0.95, 0.16],
      roofPeak: [0.51, 0.12],
      noseTip: [0.03, 0.72],
      maxDropPx: 4.5,
      maxLiftPx: 7.5,
    },
    front: {
      w: 411,
      h: 257,
      leftTireX: 0.1095,
      rightTireX: 0.8881,
      tireW: 0.16,
      tireTopY: 0.58,
      roadY: 0.9728,
      rollCenterY: 0.68,
      arbY: 0.80,
      strutTopOffsetX: 0.31,
      strutTopY: 0.48,
    },
    top: {
      w: 772,
      h: 345,
      frontAxleX: 0.232,
      rearAxleX: 0.785,
      trackHalfY: 0.41,
      gearboxX: 0.52,
    },
  },
  'baja-truck': {
    id: 'baja-truck',
    label: 'Baja Trophy Truck',
    bodyStyle: 'truck',
    assets: {
      side: '/assets/blueprints/baja-truck/side.png',
      sideBody: '/assets/blueprints/baja-truck/side-body.png',
      sideWheels: '/assets/blueprints/baja-truck/side-wheels.png',
      front: '/assets/blueprints/baja-truck/front.png',
      frontBody: '/assets/blueprints/baja-truck/front-body.png',
      frontWheels: '/assets/blueprints/baja-truck/front-wheels.png',
      top: '/assets/blueprints/baja-truck/top.png',
    },
    side: {
      w: 787,
      h: 298,
      frontHub: [0.1855, 0.7483],
      rearHub: [0.7649, 0.7483],
      wheelR: 0.2282,
      roadY: 0.9765,
      strutTopFrontY: 0.43,
      strutTopRearY: 0.43,
      splitterTip: [0.05, 0.64],
      wingMount: [0.92, 0.34],
      roofPeak: [0.51, 0.08],
      noseTip: [0.03, 0.46],
      maxDropPx: 7.5,
      maxLiftPx: 11.5,
    },
    front: {
      w: 390,
      h: 328,
      leftTireX: 0.1282,
      rightTireX: 0.8718,
      tireW: 0.135,
      tireTopY: 0.58,
      roadY: 0.9787,
      rollCenterY: 0.60,
      arbY: 0.76,
      strutTopOffsetX: 0.26,
      strutTopY: 0.50,
    },
    top: {
      w: 785,
      h: 329,
      frontAxleX: 0.1855,
      rearAxleX: 0.755,
      trackHalfY: 0.40,
      gearboxX: 0.42,
    },
  },
};

/**
 * Security-hardened whitelist validator for `blueprintId`.
 * Rejects path traversal, URLs, or arbitrary strings from imported JSON packs/backups.
 */
export function sanitizeBlueprintId(raw: unknown): BlueprintId | undefined {
  if (typeof raw !== 'string') return undefined;
  const trimmed = raw.trim();
  if ((VALID_BLUEPRINT_IDS as readonly string[]).includes(trimmed)) {
    return trimmed as BlueprintId;
  }
  return undefined;
}

/**
 * Resolves the active BlueprintPack for any CarProfile:
 * 1. Exact per-car `profile.blueprintId` (if whitelisted)
 * 2. Inferred or chosen `bodyStyle` default pack
 * 3. Guaranteed safe fallback to Toyota GT86 Track Coupe
 */
export function resolveBlueprintPack(profile: CarProfile): BlueprintPack {
  const safeId = sanitizeBlueprintId(profile.blueprintId);
  if (safeId) return BLUEPRINT_REGISTRY[safeId];
  const style = inferBodyStyle(profile);
  const defaultId = BODY_STYLE_DEFAULT_BLUEPRINT[style] ?? 'toyota-gt86';
  return BLUEPRINT_REGISTRY[defaultId];
}

export interface ProjectedSideLayout {
  x: number;
  y: number;
  width: number;
  height: number;
  frontHub: { x: number; y: number };
  rearHub: { x: number; y: number };
  wheelR: number;
  roadY: number;
  strutTopFront: { x: number; y: number };
  strutTopRear: { x: number; y: number };
  splitterTip: { x: number; y: number };
  wingMount: { x: number; y: number };
  roofPeak: { x: number; y: number };
  noseTip: { x: number; y: number };
  midWheelbaseX: number;
}

/**
 * Projects a Side blueprint cleanly into a target SVG bounding box with the bottom
 * road contact line locked precisely to `targetRoadY`.
 */
export function projectSideBlueprint(
  pack: BlueprintPack,
  centerX: number,
  targetRoadY: number,
  maxWidth: number,
  maxHeight: number
): ProjectedSideLayout {
  const s = pack.side;
  const scale = Math.min(maxWidth / s.w, maxHeight / s.h);
  const width = s.w * scale;
  const height = s.h * scale;
  const x = centerX - width / 2;
  const y = targetRoadY - s.roadY * height;

  const frontHub = { x: x + s.frontHub[0] * width, y: y + s.frontHub[1] * height };
  const rearHub = { x: x + s.rearHub[0] * width, y: y + s.rearHub[1] * height };

  return {
    x,
    y,
    width,
    height,
    frontHub,
    rearHub,
    wheelR: s.wheelR * height,
    roadY: targetRoadY,
    strutTopFront: { x: frontHub.x, y: y + s.strutTopFrontY * height },
    strutTopRear: { x: rearHub.x, y: y + s.strutTopRearY * height },
    splitterTip: { x: x + s.splitterTip[0] * width, y: y + s.splitterTip[1] * height },
    wingMount: { x: x + s.wingMount[0] * width, y: y + s.wingMount[1] * height },
    roofPeak: { x: x + s.roofPeak[0] * width, y: y + s.roofPeak[1] * height },
    noseTip: { x: x + s.noseTip[0] * width, y: y + s.noseTip[1] * height },
    midWheelbaseX: (frontHub.x + rearHub.x) / 2,
  };
}

export interface ProjectedFrontLayout {
  x: number;
  y: number;
  width: number;
  height: number;
  centerX: number;
  leftTireX: number;
  rightTireX: number;
  tireW: number;
  tireTopY: number;
  tireH: number;
  roadY: number;
  rollCenter: { x: number; y: number };
  arbY: number;
  strutTopLeft: { x: number; y: number };
  strutTopRight: { x: number; y: number };
}

/**
 * Projects a Front Elevation blueprint centered at `centerX` with tires grounded at `targetRoadY`.
 */
export function projectFrontBlueprint(
  pack: BlueprintPack,
  centerX: number,
  targetRoadY: number,
  maxWidth: number,
  maxHeight: number
): ProjectedFrontLayout {
  const f = pack.front;
  const scale = Math.min(maxWidth / f.w, maxHeight / f.h);
  const width = f.w * scale;
  const height = f.h * scale;
  const x = centerX - width / 2;
  const y = targetRoadY - f.roadY * height;
  const tireTopY = y + f.tireTopY * height;

  return {
    x,
    y,
    width,
    height,
    centerX,
    leftTireX: x + f.leftTireX * width,
    rightTireX: x + f.rightTireX * width,
    tireW: f.tireW * width,
    tireTopY,
    tireH: Math.max(24, targetRoadY - tireTopY),
    roadY: targetRoadY,
    rollCenter: { x: centerX, y: y + f.rollCenterY * height },
    arbY: y + f.arbY * height,
    strutTopLeft: { x: centerX - f.strutTopOffsetX * width, y: y + f.strutTopY * height },
    strutTopRight: { x: centerX + f.strutTopOffsetX * width, y: y + f.strutTopY * height },
  };
}

export interface ProjectedTopLayout {
  x: number;
  y: number;
  width: number;
  height: number;
  frontAxleX: number;
  rearAxleX: number;
  centerY: number;
  topTrackY: number;
  bottomTrackY: number;
  gearboxX: number;
}

/**
 * Projects a Top-Down Planform blueprint centered at `(centerX, centerY)`.
 */
export function projectTopBlueprint(
  pack: BlueprintPack,
  centerX: number,
  centerY: number,
  maxWidth: number,
  maxHeight: number
): ProjectedTopLayout {
  const t = pack.top;
  const scale = Math.min(maxWidth / t.w, maxHeight / t.h);
  const width = t.w * scale;
  const height = t.h * scale;
  const x = centerX - width / 2;
  const y = centerY - height / 2;
  const halfTrack = t.trackHalfY * height;

  return {
    x,
    y,
    width,
    height,
    frontAxleX: x + t.frontAxleX * width,
    rearAxleX: x + t.rearAxleX * width,
    centerY,
    topTrackY: centerY - halfTrack,
    bottomTrackY: centerY + halfTrack,
    gearboxX: x + t.gearboxX * width,
  };
}
