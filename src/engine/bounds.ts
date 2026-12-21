import { BodyStyle, CarProfile, TuneBounds, TuneSettings } from '../types/tuning';

export function clamp(value: number, min: number, max: number): number {
  if (typeof value !== 'number' || !Number.isFinite(value)) {
    return value === Infinity ? max : min;
  }
  return Math.max(min, Math.min(max, value));
}

export function roundTo(value: number, decimals: number): number {
  if (typeof value !== 'number' || !Number.isFinite(value)) return 0;
  const factor = Math.pow(10, decimals);
  return Math.round(value * factor) / factor;
}

/**
 * Canonical Forza Horizon 6 D-pad / slider step increments (in canonical Imperial units).
 * Guarantees every generated, patched, or manually dialed value is achievable in FH6.
 */
export const FH6_TUNE_STEPS = {
  tirePressure: 0.5, // PSI (15.0, 15.5, 16.0 ... 55.0)
  finalDrive: 0.01,
  gear: 0.01,
  camber: 0.1,
  toe: 0.1,
  caster: 0.1,
  arb: 0.1,
  spring: 1, // lb/in
  rideHeight: 0.1, // in
  damping: 0.1,
  aero: 1, // lbs
  brake: 1, // %
  diff: 1, // %
} as const;

export function snapToStep(value: number, step: number): number {
  if (!Number.isFinite(value) || !Number.isFinite(step) || step <= 0) return value;
  const decimals = step < 0.1 ? 2 : step < 1 ? 1 : 0;
  const snapped = Math.round(value / step) * step;
  const rounded = roundTo(snapped, decimals);
  return Object.is(rounded, -0) ? 0 : rounded;
}

export function getFh6FieldStep(field: keyof TuneSettings): number {
  switch (field) {
    case 'tirePressureFront':
    case 'tirePressureRear':
      return FH6_TUNE_STEPS.tirePressure;
    case 'finalDrive':
    case 'gears':
      return FH6_TUNE_STEPS.finalDrive;
    case 'camberFront':
    case 'camberRear':
    case 'toeFront':
    case 'toeRear':
    case 'casterFront':
      return FH6_TUNE_STEPS.camber;
    case 'arbFront':
    case 'arbRear':
      return FH6_TUNE_STEPS.arb;
    case 'springFront':
    case 'springRear':
      return FH6_TUNE_STEPS.spring;
    case 'rideHeightFront':
    case 'rideHeightRear':
      return FH6_TUNE_STEPS.rideHeight;
    case 'reboundFront':
    case 'reboundRear':
    case 'bumpFront':
    case 'bumpRear':
      return FH6_TUNE_STEPS.damping;
    case 'aeroFront':
    case 'aeroRear':
      return FH6_TUNE_STEPS.aero;
    case 'brakeBalance':
    case 'brakePressure':
      return FH6_TUNE_STEPS.brake;
    default:
      return FH6_TUNE_STEPS.diff;
  }
}

export function snapFieldToFh6Step(field: keyof TuneSettings, value: number): number {
  return snapToStep(value, getFh6FieldStep(field));
}

export function snapTuneToFh6Increments(tune: TuneSettings): TuneSettings {
  return {
    ...tune,
    tirePressureFront: snapToStep(tune.tirePressureFront, FH6_TUNE_STEPS.tirePressure),
    tirePressureRear: snapToStep(tune.tirePressureRear, FH6_TUNE_STEPS.tirePressure),
    finalDrive: snapToStep(tune.finalDrive, FH6_TUNE_STEPS.finalDrive),
    gears: tune.gears.map((g) => snapToStep(g, FH6_TUNE_STEPS.gear)),
    camberFront: snapToStep(tune.camberFront, FH6_TUNE_STEPS.camber),
    camberRear: snapToStep(tune.camberRear, FH6_TUNE_STEPS.camber),
    toeFront: snapToStep(tune.toeFront, FH6_TUNE_STEPS.toe),
    toeRear: snapToStep(tune.toeRear, FH6_TUNE_STEPS.toe),
    casterFront: snapToStep(tune.casterFront, FH6_TUNE_STEPS.caster),
    arbFront: snapToStep(tune.arbFront, FH6_TUNE_STEPS.arb),
    arbRear: snapToStep(tune.arbRear, FH6_TUNE_STEPS.arb),
    springFront: snapToStep(tune.springFront, FH6_TUNE_STEPS.spring),
    springRear: snapToStep(tune.springRear, FH6_TUNE_STEPS.spring),
    rideHeightFront: snapToStep(tune.rideHeightFront, FH6_TUNE_STEPS.rideHeight),
    rideHeightRear: snapToStep(tune.rideHeightRear, FH6_TUNE_STEPS.rideHeight),
    reboundFront: snapToStep(tune.reboundFront, FH6_TUNE_STEPS.damping),
    reboundRear: snapToStep(tune.reboundRear, FH6_TUNE_STEPS.damping),
    bumpFront: snapToStep(tune.bumpFront, FH6_TUNE_STEPS.damping),
    bumpRear: snapToStep(tune.bumpRear, FH6_TUNE_STEPS.damping),
    aeroFront: snapToStep(tune.aeroFront, FH6_TUNE_STEPS.aero),
    aeroRear: snapToStep(tune.aeroRear, FH6_TUNE_STEPS.aero),
    brakeBalance: snapToStep(tune.brakeBalance, FH6_TUNE_STEPS.brake),
    brakePressure: snapToStep(tune.brakePressure, FH6_TUNE_STEPS.brake),
    diffFrontAccel: snapToStep(tune.diffFrontAccel, FH6_TUNE_STEPS.diff),
    diffFrontDecel: snapToStep(tune.diffFrontDecel, FH6_TUNE_STEPS.diff),
    diffRearAccel: snapToStep(tune.diffRearAccel, FH6_TUNE_STEPS.diff),
    diffRearDecel: snapToStep(tune.diffRearDecel, FH6_TUNE_STEPS.diff),
    diffCenterBalance: snapToStep(tune.diffCenterBalance, FH6_TUNE_STEPS.diff),
  };
}

/**
 * Infers the most accurate CAD silhouette when an older saved car doesn't have bodyStyle set yet.
 */
export function inferBodyStyle(profile: CarProfile): BodyStyle {
  if (profile.bodyStyle) return profile.bodyStyle;
  const n = profile.name.toLowerCase();
  if (
    profile.discipline === 'cross_country' ||
    profile.suspensionType === 'Offroad' ||
    profile.weightLbs >= 4300 ||
    /\b(truck|raptor|bronco|defender|wrangler|hilux|tacoma|land cruiser|jimny|suv|ram|f-150|baja|trophy|unimog|g-class|urus)\b/.test(n)
  ) {
    return 'truck';
  }
  if (
    /\b(hatch|golf|gti|civic|yaris|focus|fiesta|clio|megane|rs3|a45|veloster|mini|cooper|delta|205|pulsar|swift|fit|jazz|panda|500|gr corolla|corolla hatch)\b/.test(n)
  ) {
    return 'hatchback';
  }
  if (
    profile.carClass === 'R' ||
    profile.carClass === 'X' ||
    profile.carClass === 'S2' ||
    profile.frontWeightPct <= 46 ||
    /\b(ferrari|lamborghini|mclaren|pagani|bugatti|koenigsegg|valkyrie|valhalla|senna|gt40|ford gt|nsx|r8|huracan|aventador|jesko|nevera|huayra|787b|furai|917|918|carrera gt|supercar|hypercar|prototype|wtac)\b/.test(n)
  ) {
    return 'supercar';
  }
  return 'coupe';
}

export function computeTuneBounds(profile: CarProfile): TuneBounds {
  const w = clamp(profile.weightLbs, 1000, 8000);
  const frontShare = clamp(profile.frontWeightPct, 30, 70) / 100;
  const rearShare = 1 - frontShare;

  const isOffroadSusp =
    profile.suspensionType === 'Offroad' || profile.suspensionType === 'Rally';
  const isDriftSusp = profile.suspensionType === 'Drift';

  // Realistic FH6 spring rate ranges scaled to corner weight and suspension class
  const baseMinScale = isOffroadSusp ? 0.08 : 0.14;
  const baseMaxScale = isOffroadSusp ? 0.42 : isDriftSusp ? 0.62 : 0.68;

  const sfMin = Math.round(clamp(w * frontShare * baseMinScale * 0.85, 80, 600) / 5) * 5;
  const sfMax = Math.round(clamp(w * frontShare * baseMaxScale * 1.15, sfMin + 350, 2200) / 10) * 10;
  const srMin = Math.round(clamp(w * rearShare * baseMinScale * 0.85, 80, 600) / 5) * 5;
  const srMax = Math.round(clamp(w * rearShare * baseMaxScale * 1.15, srMin + 350, 2200) / 10) * 10;

  const isRacePrototypeClass = profile.carClass === 'R' || profile.carClass === 'X';
  const isHyperClass =
    profile.carClass === 'S2' || profile.carClass === 'R' || profile.carClass === 'X';
  const isCompactClass =
    profile.carClass === 'D' || profile.carClass === 'C' || profile.carClass === 'B';

  let rhMin = 4.1;
  let rhMax = 7.4;
  if (profile.suspensionType === 'Offroad') {
    rhMin = 7.2;
    rhMax = 14.5;
  } else if (profile.suspensionType === 'Rally') {
    rhMin = 5.4;
    rhMax = 10.6;
  } else if (profile.suspensionType === 'Drift') {
    rhMin = 3.6;
    rhMax = 6.9;
  } else if (isRacePrototypeClass) {
    rhMin = 2.3;
    rhMax = 4.9;
  } else if (isHyperClass) {
    rhMin = 2.6;
    rhMax = 5.4;
  } else if (profile.drivetrain === 'FWD') {
    // Compact FWD street/touring chassis sit higher on FH6 race suspension (e.g. Integra Type R ~4.8"-7.8")
    rhMin = 4.8;
    rhMax = 7.8;
  } else if (w >= 3600) {
    // Heavier grand tourers / sedans / muscle cars
    rhMin = 4.4;
    rhMax = 7.8;
  } else if (isCompactClass) {
    rhMin = 4.5;
    rhMax = 7.6;
  }

  let aeroFrontMax = 230;
  let aeroRearMax = 325;
  if (isRacePrototypeClass) {
    aeroFrontMax = profile.drivetrain === 'FWD' ? 320 : 620;
    aeroRearMax = profile.drivetrain === 'FWD' ? 450 : 920;
  } else if (isHyperClass) {
    aeroFrontMax = profile.drivetrain === 'FWD' ? 300 : 520;
    aeroRearMax = profile.drivetrain === 'FWD' ? 420 : 780;
  } else if (profile.drivetrain === 'FWD') {
    // Standard FH6 Forza Front Splitter + Rear Wing on FWD builds (~233 F / 325 R)
    aeroFrontMax = 235;
    aeroRearMax = 325;
  } else if (profile.carClass === 'S1') {
    aeroFrontMax = 280;
    aeroRearMax = 400;
  } else if (profile.carClass === 'A') {
    aeroFrontMax = 240;
    aeroRearMax = 340;
  }

  const computed: TuneBounds = {
    springFront: { min: sfMin, max: sfMax },
    springRear: { min: srMin, max: srMax },
    rideHeightFront: { min: rhMin, max: rhMax },
    rideHeightRear: { min: rhMin, max: rhMax },
    aeroFront: { min: Math.round(aeroFrontMax * 0.25), max: aeroFrontMax },
    aeroRear: { min: Math.round(aeroRearMax * 0.25), max: aeroRearMax },
  };

  if (profile.customBoundsEnabled && profile.customBounds) {
    const safePair = (
      pair: { min: number; max: number } | undefined,
      fallback: { min: number; max: number },
      minSpan: number
    ) => {
      if (
        !pair ||
        typeof pair.min !== 'number' ||
        typeof pair.max !== 'number' ||
        !Number.isFinite(pair.min) ||
        !Number.isFinite(pair.max)
      ) {
        return fallback;
      }
      if (pair.max <= pair.min) {
        return { min: pair.min, max: roundTo(pair.min + minSpan, 1) };
      }
      return pair;
    };

    return {
      springFront: safePair(profile.customBounds.springFront, computed.springFront, 10),
      springRear: safePair(profile.customBounds.springRear, computed.springRear, 10),
      rideHeightFront: safePair(profile.customBounds.rideHeightFront, computed.rideHeightFront, 0.2),
      rideHeightRear: safePair(profile.customBounds.rideHeightRear, computed.rideHeightRear, 0.2),
      aeroFront: safePair(profile.customBounds.aeroFront, computed.aeroFront, 5),
      aeroRear: safePair(profile.customBounds.aeroRear, computed.aeroRear, 5),
    };
  }

  return computed;
}

export function buildDefaultGears(gearCount: number, isEv: boolean): number[] {
  const count = clamp(Math.round(gearCount), 1, 10);
  if (count === 1) return [isEv ? 1.85 : 2.2];
  if (count === 2) return isEv ? [2.15, 1.08] : [2.45, 1.3];
  if (count === 3) return [2.75, 1.65, 1.05];
  if (count === 4) return [2.85, 1.92, 1.38, 1.02];

  // Geometric progression from ~3.15 down to ~0.78
  const first = count >= 8 ? 3.85 : count >= 7 ? 3.45 : 3.15;
  const last = count >= 8 ? 0.68 : count >= 7 ? 0.74 : 0.82;
  const ratios: number[] = [];
  for (let i = 0; i < count; i++) {
    const t = i / (count - 1);
    // Slightly tighter upper gears via subtle power curve
    const ratio = first * Math.pow(last / first, Math.pow(t, 0.92));
    ratios.push(roundTo(ratio, 2));
  }
  return ratios;
}

export function createStockTune(profile: CarProfile): TuneSettings {
  const bounds = computeTuneBounds(profile);
  const fPct = profile.frontWeightPct / 100;

  const isOffroad =
    profile.suspensionType === 'Offroad' || profile.suspensionType === 'Rally';

  // Typical factory/default FH6 baseline before user tuning
  const springFront = Math.round(
    bounds.springFront.min + (bounds.springFront.max - bounds.springFront.min) * (isOffroad ? 0.36 : 0.52)
  );
  const springRear = Math.round(
    bounds.springRear.min + (bounds.springRear.max - bounds.springRear.min) * (isOffroad ? 0.36 : 0.52)
  );

  const rhMid = roundTo(
    bounds.rideHeightFront.min + (bounds.rideHeightFront.max - bounds.rideHeightFront.min) * 0.58,
    1
  );

  const reboundF = roundTo(6.5 + fPct * 5.2, 1);
  const reboundR = roundTo(6.5 + (1 - fPct) * 5.2, 1);

  return {
    tirePressureFront: isOffroad ? 28.0 : 30.0,
    tirePressureRear: isOffroad ? 28.0 : 30.0,

    finalDrive: profile.powertrain === 'EV' ? 3.55 : 3.7,
    gears: buildDefaultGears(profile.gearCount, profile.powertrain === 'EV'),

    camberFront: -1.0,
    camberRear: -0.8,
    toeFront: 0.0,
    toeRear: 0.0,
    casterFront: 5.0,

    arbFront: roundTo(20 + fPct * 16, 1),
    arbRear: roundTo(20 + (1 - fPct) * 16, 1),

    springFront,
    springRear,
    rideHeightFront: rhMid,
    rideHeightRear: rhMid,

    reboundFront: reboundF,
    reboundRear: reboundR,
    bumpFront: roundTo(reboundF * 0.62, 1),
    bumpRear: roundTo(reboundR * 0.62, 1),

    aeroFront: Math.round(
      bounds.aeroFront.min + (bounds.aeroFront.max - bounds.aeroFront.min) * 0.5
    ),
    aeroRear: Math.round(
      bounds.aeroRear.min + (bounds.aeroRear.max - bounds.aeroRear.min) * 0.5
    ),

    brakeBalance: 50,
    brakePressure: 100,

    diffFrontAccel: profile.drivetrain === 'FWD' ? 45 : 25,
    diffFrontDecel: 0,
    diffRearAccel: profile.drivetrain === 'RWD' ? 60 : 65,
    diffRearDecel: profile.drivetrain === 'RWD' ? 25 : 15,
    diffCenterBalance: 65,
  };
}

export function normalizeTuneForProfile(
  tune: TuneSettings,
  profile: CarProfile
): TuneSettings {
  const bounds = computeTuneBounds(profile);
  const targetCount = clamp(Math.round(profile.gearCount), 1, 10);
  const defaults = buildDefaultGears(targetCount, profile.powertrain === 'EV');
  const rawGears = Array.isArray(tune?.gears) ? tune.gears : [];
  const gears: number[] = [];
  for (let i = 0; i < targetCount; i++) {
    const rawG = rawGears[i];
    const safeG = typeof rawG === 'number' && Number.isFinite(rawG) ? rawG : defaults[i];
    gears.push(clamp(roundTo(safeG, 2), 0.48, 6.0));
  }

  // Explicitly rebuild only the canonical 28 TuneSettings fields so untrusted JSON imports
  // cannot smuggle arbitrary extra properties into application state or localStorage.
  return snapTuneToFh6Increments({
    tirePressureFront: clamp(tune.tirePressureFront, 15, 55),
    tirePressureRear: clamp(tune.tirePressureRear, 15, 55),
    finalDrive: clamp(tune.finalDrive, 2.2, 6.1),
    gears,
    camberFront: clamp(tune.camberFront, -5, 5),
    camberRear: clamp(tune.camberRear, -5, 5),
    toeFront: clamp(tune.toeFront, -5, 5),
    toeRear: clamp(tune.toeRear, -5, 5),
    casterFront: clamp(tune.casterFront, 1, 7),
    arbFront: clamp(tune.arbFront, 1, 65),
    arbRear: clamp(tune.arbRear, 1, 65),
    springFront: clamp(tune.springFront, bounds.springFront.min, bounds.springFront.max),
    springRear: clamp(tune.springRear, bounds.springRear.min, bounds.springRear.max),
    rideHeightFront: clamp(
      tune.rideHeightFront,
      bounds.rideHeightFront.min,
      bounds.rideHeightFront.max
    ),
    rideHeightRear: clamp(
      tune.rideHeightRear,
      bounds.rideHeightRear.min,
      bounds.rideHeightRear.max
    ),
    reboundFront: clamp(tune.reboundFront, 1, 20),
    reboundRear: clamp(tune.reboundRear, 1, 20),
    bumpFront: clamp(tune.bumpFront, 1, 20),
    bumpRear: clamp(tune.bumpRear, 1, 20),
    aeroFront: clamp(tune.aeroFront, bounds.aeroFront.min, bounds.aeroFront.max),
    aeroRear: clamp(tune.aeroRear, bounds.aeroRear.min, bounds.aeroRear.max),
    brakeBalance: clamp(tune.brakeBalance, 0, 100),
    brakePressure: clamp(tune.brakePressure, 0, 200),
    diffFrontAccel: clamp(tune.diffFrontAccel, 0, 100),
    diffFrontDecel: clamp(tune.diffFrontDecel, 0, 100),
    diffRearAccel: clamp(tune.diffRearAccel, 0, 100),
    diffRearDecel: clamp(tune.diffRearDecel, 0, 100),
    diffCenterBalance: clamp(tune.diffCenterBalance, 0, 100),
  });
}
