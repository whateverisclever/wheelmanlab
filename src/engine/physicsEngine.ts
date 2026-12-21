import {
  CarProfile,
  CategoryScore,
  ConflictAlert,
  CorneringBalance,
  Discipline,
  GearCurvePoint,
  PerformanceRatings,
  PhysicsAnalysis,
  ProMetrics,
  TireCompound,
  TrackLength,
  TuneBounds,
  TuneSettings,
} from '../types/tuning';
import { clamp, computeTuneBounds, roundTo, snapToStep } from './bounds';
import { getEffectivePartUnlocks } from './upgradeTiers';

interface DisciplineTargets {
  idealPsiFront: number;
  idealPsiRear: number;
  idealMechanicalBalance: number;
  idealAeroBalance: number;
  idealFreqHz: number;
  idealRideHeightNorm: number; // 0 = min, 1 = max
  idealBumpRatio: number; // 0.50-0.65 typical
  idealCamberFront: number;
  idealCamberRear: number;
  idealBalanceEntry: number;
  idealBalanceMid: number;
  idealBalanceExit: number;
}

const COMPOUND_BASE_PSI: Record<TireCompound, number> = {
  Stock: 30.0,
  Street: 29.0,
  Sport: 28.5,
  'Semi-Slick': 27.5,
  Slick: 26.5,
  Rally: 22.5,
  Offroad: 20.5,
  Drift: 32.0,
  Drag: 17.5,
  Snow: 23.0,
};

const COMPOUND_GRIP_SCORE: Record<TireCompound, number> = {
  Stock: 5.2,
  Street: 6.0,
  Sport: 6.9,
  'Semi-Slick': 7.9,
  Slick: 8.9,
  Rally: 6.7,
  Offroad: 5.8,
  Drift: 5.6,
  Drag: 6.2,
  Snow: 6.1,
};

const COMPOUND_OFFROAD_SCORE: Record<TireCompound, number> = {
  Stock: 4.5,
  Street: 4.2,
  Sport: 3.8,
  'Semi-Slick': 3.0,
  Slick: 2.2,
  Rally: 7.4,
  Offroad: 8.6,
  Drift: 3.4,
  Drag: 2.6,
  Snow: 7.2,
};

export function getDisciplineTargets(
  discipline: Discipline,
  compound: TireCompound,
  trackLength: TrackLength = 'balanced'
): DisciplineTargets {
  const compoundPsi = COMPOUND_BASE_PSI[compound];
  const lengthAeroShift = trackLength === 'short' ? 0.02 : trackLength === 'long' ? -0.02 : 0;
  const lengthFreqMult = trackLength === 'short' ? 1.03 : trackLength === 'long' ? 0.98 : 1.0;

  let base: DisciplineTargets;
  switch (discipline) {
    case 'road':
      base = {
        idealPsiFront: clamp(compoundPsi - 0.5, 25.5, 29.0),
        idealPsiRear: clamp(compoundPsi - 0.5, 25.5, 29.0),
        idealMechanicalBalance: 0.6,
        idealAeroBalance: clamp(0.44 + lengthAeroShift, 0.38, 0.5),
        idealFreqHz: Number((2.6 * lengthFreqMult).toFixed(2)),
        idealRideHeightNorm: trackLength === 'long' ? 0.16 : 0.22,
        idealBumpRatio: 0.6,
        idealCamberFront: -1.6,
        idealCamberRear: -1.0,
        idealBalanceEntry: trackLength === 'short' ? 9 : 6,
        idealBalanceMid: trackLength === 'short' ? 3 : 0,
        idealBalanceExit: 4,
      };
      break;
    case 'street_touge':
      base = {
        idealPsiFront: snapToStep(clamp(compoundPsi - 1.0, 25.0, 28.5), 0.5),
        idealPsiRear: snapToStep(clamp(compoundPsi - 1.0, 25.0, 28.5), 0.5),
        idealMechanicalBalance: 0.58,
        idealAeroBalance: clamp(0.45 + lengthAeroShift, 0.39, 0.51),
        idealFreqHz: Number((2.25 * lengthFreqMult).toFixed(2)),
        idealRideHeightNorm: trackLength === 'long' ? 0.32 : 0.38,
        idealBumpRatio: 0.56,
        idealCamberFront: -1.5,
        idealCamberRear: -0.9,
        idealBalanceEntry: 10,
        idealBalanceMid: 4,
        idealBalanceExit: 6,
      };
      break;
    case 'high_speed':
      base = {
        idealPsiFront: snapToStep(clamp(compoundPsi + 0.5, 26.5, 30.0), 0.5),
        idealPsiRear: snapToStep(clamp(compoundPsi + 0.5, 26.5, 30.0), 0.5),
        idealMechanicalBalance: 0.62,
        idealAeroBalance: 0.4,
        idealFreqHz: 2.7,
        idealRideHeightNorm: 0.16,
        idealBumpRatio: 0.62,
        idealCamberFront: -1.1,
        idealCamberRear: -0.7,
        idealBalanceEntry: -4,
        idealBalanceMid: -6,
        idealBalanceExit: -4,
      };
      break;
    case 'dirt_rally':
      base = {
        idealPsiFront: 21.5,
        idealPsiRear: 21.0,
        idealMechanicalBalance: 0.56,
        idealAeroBalance: clamp(0.45 + lengthAeroShift, 0.4, 0.5),
        idealFreqHz: 1.55,
        idealRideHeightNorm: 0.72,
        idealBumpRatio: 0.52,
        idealCamberFront: -1.0,
        idealCamberRear: -0.6,
        idealBalanceEntry: 12,
        idealBalanceMid: 8,
        idealBalanceExit: 10,
      };
      break;
    case 'cross_country':
      base = {
        idealPsiFront: 19.5,
        idealPsiRear: 19.0,
        idealMechanicalBalance: 0.58,
        idealAeroBalance: 0.43,
        idealFreqHz: 1.25,
        idealRideHeightNorm: 0.9,
        idealBumpRatio: 0.48,
        idealCamberFront: -0.7,
        idealCamberRear: -0.4,
        idealBalanceEntry: 4,
        idealBalanceMid: 2,
        idealBalanceExit: 4,
      };
      break;
    case 'drift':
      base = {
        idealPsiFront: 29.0,
        idealPsiRear: 36.0,
        idealMechanicalBalance: 0.52,
        idealAeroBalance: 0.48,
        idealFreqHz: 2.2,
        idealRideHeightNorm: 0.25,
        idealBumpRatio: 0.58,
        idealCamberFront: -3.5,
        idealCamberRear: -0.6,
        idealBalanceEntry: 32,
        idealBalanceMid: 45,
        idealBalanceExit: 58,
      };
      break;
    case 'drag':
      base = {
        idealPsiFront: 42.0,
        idealPsiRear: 16.5,
        idealMechanicalBalance: 0.65,
        idealAeroBalance: 0.42,
        idealFreqHz: 1.7,
        idealRideHeightNorm: 0.5,
        idealBumpRatio: 0.5,
        idealCamberFront: -0.2,
        idealCamberRear: 0.0,
        idealBalanceEntry: -10,
        idealBalanceMid: -12,
        idealBalanceExit: -8,
      };
      break;
  }
  return base;
}

export function computeGearCurve(
  profile: CarProfile,
  tune: TuneSettings
): { curve: GearCurvePoint[]; estimatedTopSpeedMph: number; spacingEfficiencyPct: number } {
  const tireDiaInches =
    profile.suspensionType === 'Offroad'
      ? 33.0
      : profile.suspensionType === 'Rally'
      ? 27.2
      : 25.8;

  // Theoretical gearing top speed: speed(mph) = (rpm * tireDia * pi) / (ratio * finalDrive * 1056)
  // Plus aerodynamic drag speed ceiling anchored to horsepower & aero downforce
  const unlocks = getEffectivePartUnlocks(profile);
  const totalAeroLbs =
    (unlocks.aeroFront ? tune.aeroFront : 80) +
    (unlocks.aeroRear ? tune.aeroRear : 110);
  const dragFactor = 0.31 + (totalAeroLbs / 1000) * 0.14;
  const aeroTopSpeedCeiling = Math.pow(
    (profile.horsepower * 375) / (dragFactor * 0.00256 * 22.5),
    1 / 3
  );

  const curve: GearCurvePoint[] = [];
  let prevMaxSpeed = 0;
  const ratios = tune.gears.slice(0, profile.gearCount);

  for (let i = 0; i < ratios.length; i++) {
    const ratio = Math.max(0.48, ratios[i]);
    const effectiveRatio = ratio * tune.finalDrive;
    const rawTopSpeed = (profile.redlineRpm * tireDiaInches * Math.PI) / (effectiveRatio * 1056);
    const maxSpeedMph = roundTo(clamp(rawTopSpeed, 18, 340), 1);

    let shiftDropRpm = profile.powertrain === 'EV' ? 0 : 1200;
    let minSpeedMph = 0;
    let isInverted = false;

    if (i > 0) {
      const prevRatio = Math.max(0.48, ratios[i - 1]);
      if (ratio >= prevRatio) {
        isInverted = true;
      }
      const prevSpeed = curve[i - 1].maxSpeedMph;
      minSpeedMph = prevSpeed;
      shiftDropRpm = Math.round(clamp(profile.redlineRpm * (ratio / prevRatio), 800, profile.redlineRpm));
    }

    curve.push({
      gear: i + 1,
      ratio,
      minSpeedMph: roundTo(minSpeedMph, 1),
      maxSpeedMph,
      shiftDropRpm,
      isInverted,
    });
    prevMaxSpeed = maxSpeedMph;
  }

  const gearedTopSpeed = prevMaxSpeed || 140;
  // Real top speed is limited by whichever is lower: rev limiter in top gear or aero drag wall
  const estimatedTopSpeedMph = roundTo(
    Math.min(gearedTopSpeed, aeroTopSpeedCeiling * 1.06),
    1
  );

  // Measure spacing efficiency (how smoothly gears progress and how close top gear sits to aero ceiling)
  let spacingPenalty = 0;
  for (let i = 1; i < curve.length; i++) {
    if (curve[i].isInverted) spacingPenalty += 30;
    const dropFraction = curve[i].shiftDropRpm / profile.redlineRpm;
    // Ideal drop keeps engine between 62% and 84% of redline
    if (dropFraction < 0.55) spacingPenalty += (0.55 - dropFraction) * 65;
    if (dropFraction > 0.9) spacingPenalty += (dropFraction - 0.9) * 55;
  }

  const ceilingRatio = gearedTopSpeed / Math.max(85, aeroTopSpeedCeiling);
  if (ceilingRatio < 0.85) {
    spacingPenalty += (0.85 - ceilingRatio) * 55; // Hits limiter way too early
  } else if (ceilingRatio > 1.32) {
    spacingPenalty += (ceilingRatio - 1.32) * 38; // Overgeared, never uses top gear
  }

  const spacingEfficiencyPct = Math.round(clamp(100 - spacingPenalty, 20, 100));

  return {
    curve,
    estimatedTopSpeedMph,
    spacingEfficiencyPct,
  };
}

function computeContactPatchPct(psi: number, idealPsi: number, camberDeg: number, idealCamber: number): number {
  const psiDev = Math.abs(psi - idealPsi);
  const psiPenalty = psiDev * (psi > idealPsi ? 2.4 : 2.1);
  const camberDev = Math.abs(camberDeg - idealCamber);
  const camberPenalty = camberDev * 4.5;
  return Math.round(clamp(100 - psiPenalty - camberPenalty, 35, 100));
}

function computeCorneringBalance(
  profile: CarProfile,
  tune: TuneSettings,
  bounds: TuneBounds
): { balance: CorneringBalance; pro: Omit<ProMetrics, 'estimatedTopSpeedMph' | 'gearSpacingEfficiencyPct'> } {
  const fWeight = profile.frontWeightPct / 100;
  const rWeight = 1 - fWeight;

  // 1. Roll Stiffness & FH6 Mechanical Balance
  const totalArb = Math.max(2, tune.arbFront + tune.arbRear);
  const arbFrontShare = tune.arbFront / totalArb;
  const totalSpring = Math.max(100, tune.springFront + tune.springRear);
  const springFrontShare = tune.springFront / totalSpring;

  // Weighted roll stiffness distribution (% front)
  const rollStiffnessFrontPct = roundTo((arbFrontShare * 0.62 + springFrontShare * 0.38) * 100, 1);

  // FH6 Mechanical Balance: ~0.60 when roll stiffness slightly leads weight distribution for neutral grip
  const weightDelta = rollStiffnessFrontPct / 100 - fWeight;
  // Higher mechanical balance = more front-biased/understeer stability, lower = sharper rear rotation
  const mechanicalBalance = roundTo(clamp(0.58 + weightDelta * 1.15, 0.15, 0.92), 2);

  // 2. Aero Balance (FH6 target ~0.40 - 0.50)
  const effAeroF = profile.adjustableParts.aeroFront ? tune.aeroFront : bounds.aeroFront.min;
  const effAeroR = profile.adjustableParts.aeroRear ? tune.aeroRear : bounds.aeroRear.min;
  const aeroBalance = roundTo(clamp(effAeroF / Math.max(1, effAeroF + effAeroR), 0.15, 0.85), 2);

  // 3. Natural Suspension Frequencies (Hz)
  // f = (1 / 2pi) * sqrt(k_wheel / m_corner)
  // Using representative motion ratio (0.72) and sprung mass fraction (0.86)
  const cornerMassFrontLbs = profile.weightLbs * fWeight * 0.5 * 0.86;
  const cornerMassRearLbs = profile.weightLbs * rWeight * 0.5 * 0.86;
  const wheelRateFront = tune.springFront * 0.52;
  const wheelRateRear = tune.springRear * 0.52;
  const naturalFreqFrontHz = roundTo(
    (1 / (2 * Math.PI)) * Math.sqrt((wheelRateFront * 386.09) / Math.max(150, cornerMassFrontLbs)),
    2
  );
  const naturalFreqRearHz = roundTo(
    (1 / (2 * Math.PI)) * Math.sqrt((wheelRateRear * 386.09) / Math.max(150, cornerMassRearLbs)),
    2
  );

  const bumpReboundRatioFrontPct = Math.round((tune.bumpFront / Math.max(0.5, tune.reboundFront)) * 100);
  const bumpReboundRatioRearPct = Math.round((tune.bumpRear / Math.max(0.5, tune.reboundRear)) * 100);

  const targets = getDisciplineTargets(profile.discipline, profile.tireCompound, profile.trackLength);
  const contactPatchFrontPct = computeContactPatchPct(
    tune.tirePressureFront,
    targets.idealPsiFront,
    tune.camberFront,
    targets.idealCamberFront
  );
  const contactPatchRearPct = computeContactPatchPct(
    tune.tirePressureRear,
    targets.idealPsiRear,
    tune.camberRear,
    targets.idealCamberRear
  );

  // Bottoming risk (especially high when low ride height + soft springs on rough disciplines)
  const rhFrontNorm =
    (tune.rideHeightFront - bounds.rideHeightFront.min) /
    Math.max(0.5, bounds.rideHeightFront.max - bounds.rideHeightFront.min);
  const rhRearNorm =
    (tune.rideHeightRear - bounds.rideHeightRear.min) /
    Math.max(0.5, bounds.rideHeightRear.max - bounds.rideHeightRear.min);
  const avgRhNorm = (rhFrontNorm + rhRearNorm) / 2;
  const avgSpringNorm =
    ((tune.springFront - bounds.springFront.min) /
      Math.max(50, bounds.springFront.max - bounds.springFront.min) +
      (tune.springRear - bounds.springRear.min) /
        Math.max(50, bounds.springRear.max - bounds.springRear.min)) /
    2;
  const terrainSeverity =
    profile.discipline === 'cross_country'
      ? 1.55
      : profile.discipline === 'dirt_rally'
      ? 1.25
      : profile.discipline === 'street_touge'
      ? 0.9
      : 0.65;
  const bottomingRiskPct = Math.round(
    clamp((1 - avgRhNorm) * 65 * terrainSeverity + (1 - avgSpringNorm) * 28 * terrainSeverity - (tune.bumpFront + tune.bumpRear) * 0.7, 0, 100)
  );

  // ---- PHASE BALANCE CALCULATIONS (-100 Understeer .. 0 Neutral .. +100 Oversteer) ----
  // Remember FH6 fixed brake convention: brakeBalance > 50 = Front bias (stability/understeer), < 50 = Rear bias (rotation/oversteer)
  const brakeBiasEffect = (50 - tune.brakeBalance) * 1.45;
  const decelDiffEffect =
    profile.drivetrain === 'FWD'
      ? (15 - tune.diffFrontDecel) * 0.45
      : profile.drivetrain === 'RWD'
      ? (25 - tune.diffRearDecel) * 0.52
      : (18 - tune.diffRearDecel) * 0.35 + (10 - tune.diffFrontDecel) * 0.25;
  const toeEntryEffect = tune.toeFront * 9.5 - tune.toeRear * 11.0;
  const casterEffect = (tune.casterFront - 5.0) * 2.2;
  const dampingEntryEffect = (tune.bumpRear - tune.reboundFront) * 1.8;
  const arbDeltaEffect = (tune.arbRear - tune.arbFront) * 1.15;
  const springDeltaEffect = (springFrontShare - fWeight) * -125;
  const psiBalanceEffect = (tune.tirePressureRear - tune.tirePressureFront) * 1.6;
  const camberBalanceEffect = (Math.abs(tune.camberFront) - Math.abs(tune.camberRear)) * 4.5;
  const aeroBalanceEffect = (aeroBalance - 0.44) * 95; // More front aero share -> more oversteer

  // Corner Entry Balance
  const entry = roundTo(
    clamp(
      brakeBiasEffect +
        decelDiffEffect +
        toeEntryEffect +
        casterEffect +
        dampingEntryEffect +
        arbDeltaEffect * 0.45 +
        camberBalanceEffect * 0.4,
      -100,
      100
    ),
    0
  );

  // Mid-Corner Balance
  const mid = roundTo(
    clamp(
      arbDeltaEffect * 0.85 +
        springDeltaEffect * 0.9 +
        psiBalanceEffect * 0.8 +
        camberBalanceEffect * 0.75 +
        aeroBalanceEffect * 0.7 +
        toeEntryEffect * 0.35,
      -100,
      100
    ),
    0
  );

  // Corner Exit Balance
  let diffExitEffect = 0;
  if (profile.drivetrain === 'RWD') {
    diffExitEffect = (tune.diffRearAccel - 45) * 0.65 + (profile.horsepower / 800) * 12;
  } else if (profile.drivetrain === 'FWD') {
    diffExitEffect = -(tune.diffFrontAccel - 30) * 0.55 - (profile.horsepower / 600) * 10;
  } else {
    // AWD: Center balance toward 100% Rear adds exit oversteer; toward 0% Front adds understeer
    diffExitEffect =
      (tune.diffCenterBalance - 62) * 0.95 +
      (tune.diffRearAccel - 60) * 0.32 -
      (tune.diffFrontAccel - 30) * 0.35;
  }
  const rearSquatCompliance = (tune.springRear - tune.springFront) * 0.02 + (tune.bumpRear - tune.bumpFront) * 1.4;
  const exit = roundTo(
    clamp(
      diffExitEffect +
        arbDeltaEffect * 0.35 +
        rearSquatCompliance +
        psiBalanceEffect * 0.75 +
        aeroBalanceEffect * 0.55 -
        tune.toeRear * 8.0,
      -100,
      100
    ),
    0
  );

  return {
    balance: { entry, mid, exit },
    pro: {
      mechanicalBalance,
      aeroBalance,
      naturalFreqFrontHz,
      naturalFreqRearHz,
      bumpReboundRatioFrontPct,
      bumpReboundRatioRearPct,
      rollStiffnessFrontPct,
      contactPatchFrontPct,
      contactPatchRearPct,
      bottomingRiskPct,
    },
  };
}

function computeRatings(
  profile: CarProfile,
  tune: TuneSettings,
  bounds: TuneBounds,
  balance: CorneringBalance,
  pro: ProMetrics
): PerformanceRatings {
  const pwr = profile.horsepower / Math.max(1200, profile.weightLbs); // HP per lb

  // Anchor Speed (1.0 - 10.0)
  const baseSpeed = clamp(2.8 + (pro.estimatedTopSpeedMph - 105) / 23.5, 1.8, 9.8);
  const totalAeroNorm =
    ((profile.adjustableParts.aeroFront
      ? (tune.aeroFront - bounds.aeroFront.min) / Math.max(1, bounds.aeroFront.max - bounds.aeroFront.min)
      : 0.3) +
      (profile.adjustableParts.aeroRear
        ? (tune.aeroRear - bounds.aeroRear.min) / Math.max(1, bounds.aeroRear.max - bounds.aeroRear.min)
        : 0.3)) /
    2;
  const speed = roundTo(clamp(baseSpeed - totalAeroNorm * 0.55 + (pro.gearSpacingEfficiencyPct - 75) * 0.012, 1.0, 10.0), 1);

  // Anchor Handling (1.0 - 10.0)
  const baseHandling =
    COMPOUND_GRIP_SCORE[profile.tireCompound] -
    clamp((profile.weightLbs - 2800) / 2400, -0.7, 1.4) +
    (profile.suspensionType === 'Race' ? 0.5 : profile.suspensionType === 'Offroad' ? -0.5 : 0.1);
  const contactBonus = ((pro.contactPatchFrontPct + pro.contactPatchRearPct) / 2 - 80) * 0.025;
  const aeroGripBonus = totalAeroNorm * 0.85;
  const balanceQuality =
    1 -
    (Math.abs(balance.entry) + Math.abs(balance.mid) + Math.abs(balance.exit)) / 240;
  const mechPenalty = Math.abs(pro.mechanicalBalance - 0.6) * 1.4;
  const dampingPenalty =
    (tune.reboundFront < tune.bumpFront || tune.reboundRear < tune.bumpRear ? 0.65 : 0) +
    Math.abs(pro.bumpReboundRatioFrontPct - 60) * 0.008;
  const rhNorm =
    ((tune.rideHeightFront - bounds.rideHeightFront.min) /
      Math.max(0.5, bounds.rideHeightFront.max - bounds.rideHeightFront.min) +
      (tune.rideHeightRear - bounds.rideHeightRear.min) /
        Math.max(0.5, bounds.rideHeightRear.max - bounds.rideHeightRear.min)) /
    2;
  const cgHandlingBonus = (0.45 - rhNorm) * 0.55;
  const handling = roundTo(
    clamp(
      baseHandling + contactBonus + aeroGripBonus + (balanceQuality - 0.55) * 1.1 - mechPenalty - dampingPenalty + cgHandlingBonus,
      1.0,
      10.0
    ),
    1
  );

  // Anchor Acceleration (1.0 - 10.0)
  const baseAccel = clamp(3.2 + Math.pow(pwr * 10, 0.72) * 3.1 + (profile.powertrain === 'EV' ? 0.5 : 0), 2.0, 9.7);
  const gearAccelBonus = (pro.gearSpacingEfficiencyPct - 75) * 0.022 + (tune.finalDrive - 3.6) * 0.16;
  const rearPatchAccel = (pro.contactPatchRearPct - 80) * 0.014;
  const accelDragPenalty = totalAeroNorm * 0.25;
  const acceleration = roundTo(
    clamp(baseAccel + gearAccelBonus + rearPatchAccel - accelDragPenalty, 1.0, 10.0),
    1
  );

  // Anchor Launch (1.0 - 10.0)
  const dtLaunchBonus = profile.drivetrain === 'AWD' ? 1.4 : profile.drivetrain === 'RWD' ? 0.2 : -0.7;
  const baseLaunch = clamp(3.5 + Math.pow(pwr * 10, 0.65) * 2.5 + dtLaunchBonus + (profile.powertrain === 'EV' ? 0.5 : 0), 2.0, 9.8);
  const firstGear = tune.gears[0] ?? 2.8;
  const firstGearEff = firstGear * tune.finalDrive;
  // Sweet spot ~10.5 - 13.5 for ICE, ~6.5 - 9.0 for EV
  const idealFirst = profile.powertrain === 'EV' ? 7.8 : 11.8;
  const firstGearPenalty = Math.abs(firstGearEff - idealFirst) * 0.08;
  const rearTireTraction = (32 - tune.tirePressureRear) * 0.035;
  const awdCenterBonus = profile.drivetrain === 'AWD' ? (1 - Math.abs(tune.diffCenterBalance - 62) / 50) * 0.35 : 0;
  const launch = roundTo(
    clamp(baseLaunch - firstGearPenalty + clamp(rearTireTraction, -0.4, 0.45) + awdCenterBonus, 1.0, 10.0),
    1
  );

  // Anchor Braking (1.0 - 10.0)
  const baseBraking =
    COMPOUND_GRIP_SCORE[profile.tireCompound] * 0.85 +
    (profile.adjustableParts.brakes ? 0.7 : 0) -
    clamp((profile.weightLbs - 3000) / 3000, -0.5, 1.2);
  // FH6 fixed convention: sweet spot ~51-55% front for maximum balanced stopping without rear lockup
  const biasPenalty = Math.abs(tune.brakeBalance - 53) * 0.035;
  const pressureBonus =
    tune.brakePressure >= 95 && tune.brakePressure <= 135
      ? (tune.brakePressure - 95) * 0.008
      : tune.brakePressure > 135
      ? 0.32 - (tune.brakePressure - 135) * 0.015
      : -(95 - tune.brakePressure) * 0.02;
  const frontGripBrake = (pro.contactPatchFrontPct - 80) * 0.018;
  const braking = roundTo(
    clamp(baseBraking - biasPenalty + pressureBonus + frontGripBrake + totalAeroNorm * 0.35, 1.0, 10.0),
    1
  );

  // Anchor Offroad (1.0 - 10.0)
  const baseOffroad =
    COMPOUND_OFFROAD_SCORE[profile.tireCompound] +
    (profile.drivetrain === 'AWD' ? 0.9 : -0.3) +
    (profile.suspensionType === 'Offroad' ? 1.1 : profile.suspensionType === 'Rally' ? 0.65 : -0.4);
  const clearanceBonus = (rhNorm - 0.45) * 1.6;
  const complianceBonus = (2.1 - (pro.naturalFreqFrontHz + pro.naturalFreqRearHz) / 2) * 0.55;
  const offroadPsiBonus = (28 - (tune.tirePressureFront + tune.tirePressureRear) / 2) * 0.055;
  const offroadBottomPenalty = pro.bottomingRiskPct * 0.016;
  const offroad = roundTo(
    clamp(
      baseOffroad + clearanceBonus + clamp(complianceBonus, -0.7, 0.85) + clamp(offroadPsiBonus, -0.5, 0.55) - offroadBottomPenalty,
      1.0,
      10.0
    ),
    1
  );

  return { speed, handling, acceleration, launch, braking, offroad };
}

function scoreToGrade(score: number): 'S' | 'A' | 'B' | 'C' | 'D' {
  if (score >= 90) return 'S';
  if (score >= 80) return 'A';
  if (score >= 68) return 'B';
  if (score >= 54) return 'C';
  return 'D';
}

function computeDisciplineAudit(
  profile: CarProfile,
  tune: TuneSettings,
  bounds: TuneBounds,
  balance: CorneringBalance,
  pro: ProMetrics
): { overall: number; categories: Omit<CategoryScore, 'stockScore'>[] } {
  const targets = getDisciplineTargets(profile.discipline, profile.tireCompound);

  // 1. Grip & Contact Patch
  const gripScore = Math.round(
    clamp((pro.contactPatchFrontPct + pro.contactPatchRearPct) / 2, 20, 100)
  );

  // 2. Chassis Balance
  const entryDiff = Math.abs(balance.entry - targets.idealBalanceEntry);
  const midDiff = Math.abs(balance.mid - targets.idealBalanceMid);
  const exitDiff = Math.abs(balance.exit - targets.idealBalanceExit);
  const mechDiff = Math.abs(pro.mechanicalBalance - targets.idealMechanicalBalance) * 140;
  const arbRatio = Math.max(tune.arbFront, tune.arbRear) / Math.max(1, Math.min(tune.arbFront, tune.arbRear));
  const arbExploitPen = arbRatio > 3.8 ? (arbRatio - 3.8) * 12 : 0;
  const chassisScore = Math.round(
    clamp(100 - (entryDiff * 0.45 + midDiff * 0.55 + exitDiff * 0.4 + mechDiff * 0.45 + arbExploitPen), 15, 100)
  );

  // 3. Suspension Compliance
  const avgFreq = (pro.naturalFreqFrontHz + pro.naturalFreqRearHz) / 2;
  const freqPen = Math.abs(avgFreq - targets.idealFreqHz) * 28;
  const avgRhNorm =
    ((tune.rideHeightFront - bounds.rideHeightFront.min) /
      Math.max(0.5, bounds.rideHeightFront.max - bounds.rideHeightFront.min) +
      (tune.rideHeightRear - bounds.rideHeightRear.min) /
        Math.max(0.5, bounds.rideHeightRear.max - bounds.rideHeightRear.min)) /
    2;
  const rhPen = Math.abs(avgRhNorm - targets.idealRideHeightNorm) * 32;
  const dampAvgRatio = (pro.bumpReboundRatioFrontPct + pro.bumpReboundRatioRearPct) / 2;
  const dampPen =
    Math.abs(dampAvgRatio - targets.idealBumpRatio * 100) * 0.7 +
    (tune.reboundFront < tune.bumpFront || tune.reboundRear < tune.bumpRear ? 25 : 0);
  const suspensionScore = Math.round(clamp(100 - freqPen - rhPen - dampPen, 15, 100));

  // 4. Drivetrain & Gearing
  let diffPen = 0;
  if (profile.discipline === 'drift' && profile.drivetrain === 'RWD') {
    diffPen = Math.abs(tune.diffRearAccel - 95) * 0.45;
  } else if (profile.drivetrain === 'AWD') {
    diffPen = Math.abs(tune.diffCenterBalance - (profile.discipline === 'dirt_rally' ? 58 : 66)) * 0.45;
  }
  const drivetrainScore = Math.round(
    clamp(pro.gearSpacingEfficiencyPct * 0.72 + (100 - diffPen) * 0.28, 15, 100)
  );

  // 5. Aero & Braking
  const aeroPen =
    profile.adjustableParts.aeroFront || profile.adjustableParts.aeroRear
      ? Math.abs(pro.aeroBalance - targets.idealAeroBalance) * 120
      : 6;
  const brakePen =
    Math.abs(tune.brakeBalance - (profile.discipline === 'drift' ? 62 : 52)) * 1.1 +
    (tune.brakePressure > 155 ? (tune.brakePressure - 155) * 0.6 : tune.brakePressure < 80 ? (80 - tune.brakePressure) * 0.6 : 0);
  const aeroBrakeScore = Math.round(clamp(100 - aeroPen - brakePen, 15, 100));

  const overall = Math.round(
    gripScore * 0.22 +
      chassisScore * 0.25 +
      suspensionScore * 0.22 +
      drivetrainScore * 0.16 +
      aeroBrakeScore * 0.15
  );

  return {
    overall,
    categories: [
      {
        id: 'grip',
        label: 'Grip & Contact Patch',
        score: gripScore,
        summary:
          gripScore >= 85
            ? 'Tire pressure and camber keep the contact patch flat and responsive.'
            : 'Pressures or camber angles are leaving mechanical grip on the table.',
      },
      {
        id: 'chassis',
        label: 'Chassis Balance',
        score: chassisScore,
        summary:
          chassisScore >= 85
            ? 'ARBs and spring bias align cleanly with weight distribution.'
            : 'Front-to-rear roll balance creates avoidable understeer or tail-happiness.',
      },
      {
        id: 'suspension',
        label: 'Suspension Compliance',
        score: suspensionScore,
        summary:
          suspensionScore >= 85
            ? 'Spring frequency, ride height, and damping match surface demands.'
            : 'Spring stiffness, travel, or bump/rebound ratio fights this terrain.',
      },
      {
        id: 'drivetrain',
        label: 'Drivetrain & Gearing',
        score: drivetrainScore,
        summary:
          drivetrainScore >= 85
            ? 'Gear ratios stay in the powerband with effective torque delivery.'
            : 'Gear spacing or differential lock is holding back exit drive.',
      },
      {
        id: 'aero_braking',
        label: 'Aero & Braking',
        score: aeroBrakeScore,
        summary:
          aeroBrakeScore >= 85
            ? 'Downforce balance and brake bias support stable, late braking.'
            : 'Aero split or brake bias/pressure risks drag loss or lockup.',
      },
    ],
  };
}

export function detectConflictAlerts(
  profile: CarProfile,
  tune: TuneSettings,
  bounds: TuneBounds,
  balance: CorneringBalance,
  pro: ProMetrics,
  gearCurve: GearCurvePoint[]
): ConflictAlert[] {
  const alerts: ConflictAlert[] = [];

  // CRITICAL 1: Rebound softer than Bump
  if (profile.adjustableParts.suspension && (tune.reboundFront < tune.bumpFront || tune.reboundRear < tune.bumpRear)) {
    const affected: string[] = [];
    if (tune.reboundFront < tune.bumpFront) affected.push('reboundFront', 'bumpFront');
    if (tune.reboundRear < tune.bumpRear) affected.push('reboundRear', 'bumpRear');
    alerts.push({
      id: 'crit-rebound-lt-bump',
      severity: 'critical',
      title: 'Rebound Softer Than Bump',
      description:
        'Bump stiffness exceeds Rebound stiffness, causing pogo-stick bounce and unstable wheel control over bumps.',
      category: 'damping',
      targetFields: affected,
    });
  }

  // CRITICAL 2: Inverted gear ratios
  const invertedGear = gearCurve.find((g) => g.isInverted);
  if (profile.adjustableParts.gearing && invertedGear) {
    alerts.push({
      id: 'crit-inverted-gear',
      severity: 'critical',
      title: `Inverted Gear Ratio (Gear ${invertedGear.gear})`,
      description: `Gear ${invertedGear.gear} is numerically higher than or equal to Gear ${invertedGear.gear - 1}, causing an RPM spike instead of upshifting.`,
      category: 'gearing',
      targetFields: [`gear-${invertedGear.gear - 1}`],
    });
  }

  // CRITICAL 3: Severe bottoming-out risk on rough surfaces
  if (
    profile.adjustableParts.suspension &&
    (profile.discipline === 'cross_country' || profile.discipline === 'dirt_rally') &&
    pro.bottomingRiskPct >= 72
  ) {
    alerts.push({
      id: 'crit-bottoming-out',
      severity: 'critical',
      title: 'Severe Bottoming-Out Risk',
      description:
        'Low ride height paired with soft springs on off-pavement terrain will slam bump stops on jumps and crests.',
      category: 'springs',
      targetFields: ['rideHeightFront', 'rideHeightRear', 'springFront', 'springRear'],
    });
  }

  // CRITICAL 4: Extreme brake lockup or unstable rear bias
  if (profile.adjustableParts.brakes) {
    if (tune.brakeBalance < 40 && profile.discipline !== 'drift') {
      alerts.push({
        id: 'crit-rear-brake-bias',
        severity: 'critical',
        title: 'Extreme Rear Brake Bias',
        description:
          'Under FH6 brake bias convention (<40% Front), the rear axle locks first under threshold braking, causing sudden entry spins.',
        category: 'brake',
        targetFields: ['brakeBalance'],
      });
    } else if (tune.brakePressure > 165) {
      alerts.push({
        id: 'crit-brake-pressure',
        severity: 'critical',
        title: 'Excessive Brake Pressure',
        description:
          'Brake pressure above 165% makes non-ABS threshold braking twitchy and triggers premature wheel lock-up.',
        category: 'brake',
        targetFields: ['brakePressure'],
      });
    }
  }

  // WARNING 1: Extreme FH5-style ARB split penalized in FH6
  const arbRatio = Math.max(tune.arbFront, tune.arbRear) / Math.max(1, Math.min(tune.arbFront, tune.arbRear));
  if (profile.adjustableParts.arbs && arbRatio > 4.0) {
    alerts.push({
      id: 'warn-arb-split',
      severity: 'warning',
      title: 'Extreme ARB Split Penalized in FH6',
      description: `Front/Rear ARB ratio is ${arbRatio.toFixed(1)}:1. FH6 penalizes extreme 1/65 splits with snap loss of traction over curbs.`,
      category: 'arbs',
      targetFields: ['arbFront', 'arbRear'],
    });
  }

  // WARNING 2: Bump-to-Rebound ratio outside 35%-75%
  if (
    profile.adjustableParts.suspension &&
    tune.reboundFront >= tune.bumpFront &&
    tune.reboundRear >= tune.bumpRear &&
    (pro.bumpReboundRatioFrontPct < 35 ||
      pro.bumpReboundRatioFrontPct > 75 ||
      pro.bumpReboundRatioRearPct < 35 ||
      pro.bumpReboundRatioRearPct > 75)
  ) {
    alerts.push({
      id: 'warn-damp-ratio',
      severity: 'warning',
      title: 'Bump-to-Rebound Ratio Outside Sweet Spot',
      description: `Front ${pro.bumpReboundRatioFrontPct}% / Rear ${pro.bumpReboundRatioRearPct}%. Aim for 45%–70% so the chassis settles cleanly after bumps.`,
      category: 'damping',
      targetFields: ['bumpFront', 'bumpRear', 'reboundFront', 'reboundRear'],
    });
  }

  // WARNING 3: Compounding understeer or oversteer stack
  const frontSpringNorm =
    (tune.springFront - bounds.springFront.min) /
    Math.max(1, bounds.springFront.max - bounds.springFront.min);
  if (balance.mid <= -35 && tune.arbFront > tune.arbRear + 8 && frontSpringNorm > 0.65) {
    alerts.push({
      id: 'warn-understeer-stack',
      severity: 'warning',
      title: 'Compounding Understeer Stack',
      description:
        'Stiff front ARBs and stiff front springs are stacking together, pushing the nose wide through mid-corner.',
      category: 'arbs',
      targetFields: ['arbFront', 'springFront'],
    });
  } else if (balance.mid >= 42 && profile.discipline !== 'drift') {
    alerts.push({
      id: 'warn-oversteer-stack',
      severity: 'warning',
      title: 'Aggressive Oversteer Balance',
      description:
        'Combined rear stiffness and alignment push mid-corner balance strongly toward oversteer; rear grip may snap away.',
      category: 'arbs',
      targetFields: ['arbRear', 'arbFront'],
    });
  }

  // WARNING 4: Aero balance outside 0.35 - 0.55 on asphalt speed disciplines
  if (
    profile.adjustableParts.aeroFront &&
    profile.adjustableParts.aeroRear &&
    (profile.discipline === 'road' || profile.discipline === 'high_speed') &&
    (pro.aeroBalance < 0.35 || pro.aeroBalance > 0.55)
  ) {
    alerts.push({
      id: 'warn-aero-balance',
      severity: 'warning',
      title: 'Aero Balance Out of Window',
      description: `Aero balance is ${pro.aeroBalance.toFixed(2)} (target 0.40–0.50). High-speed corners will feel unbalanced compared to slow corners.`,
      category: 'aero',
      targetFields: ['aeroFront', 'aeroRear'],
    });
  }

  // WARNING 5: Excessive negative camber for Offroad / Drag
  if (
    profile.adjustableParts.suspension &&
    (profile.discipline === 'cross_country' || profile.discipline === 'drag') &&
    (tune.camberFront < -2.4 || tune.camberRear < -2.0)
  ) {
    alerts.push({
      id: 'warn-camber-offroad-drag',
      severity: 'warning',
      title: 'Excessive Negative Camber',
      description:
        'Heavy negative camber shrinks straight-line braking and launch contact patch on drag strips and loose terrain.',
      category: 'alignment',
      targetFields: ['camberFront', 'camberRear'],
    });
  }

  // TIP 1: Tire pressure optimization
  const targets = getDisciplineTargets(profile.discipline, profile.tireCompound);
  if (
    Math.abs(tune.tirePressureFront - targets.idealPsiFront) > 4.0 ||
    Math.abs(tune.tirePressureRear - targets.idealPsiRear) > 4.0
  ) {
    alerts.push({
      id: 'tip-tire-pressure',
      severity: 'tip',
      title: 'Tire Pressure Opportunity',
      description: `Dial pressures closer to ${targets.idealPsiFront.toFixed(1)} F / ${targets.idealPsiRear.toFixed(1)} R PSI for optimal ${profile.tireCompound} contact patch.`,
      category: 'tires',
      targetFields: ['tirePressureFront', 'tirePressureRear'],
    });
  }

  // TIP 2: Top gear spacing tip
  if (profile.adjustableParts.gearing && pro.gearSpacingEfficiencyPct < 74 && !invertedGear) {
    alerts.push({
      id: 'tip-gearing-spacing',
      severity: 'tip',
      title: 'Final Drive Can Be Optimized',
      description:
        'Adjust Final Drive so top gear lands cleanly near the aero speed ceiling without bouncing off the rev limiter early.',
      category: 'gearing',
      targetFields: ['finalDrive'],
    });
  }

  return alerts;
}

function describePhase(val: number): string {
  if (val <= -35) return 'Heavy Understeer';
  if (val <= -12) return 'Mild Understeer';
  if (val < 12) return 'Neutral';
  if (val < 35) return 'Mild Oversteer';
  return 'Aggressive Oversteer';
}

export function analyzeTune(
  profile: CarProfile,
  currentTune: TuneSettings,
  stockTune: TuneSettings
): PhysicsAnalysis {
  const bounds = computeTuneBounds(profile);

  // Current tune analysis
  const curGear = computeGearCurve(profile, currentTune);
  const curDyn = computeCorneringBalance(profile, currentTune, bounds);
  const curPro: ProMetrics = {
    ...curDyn.pro,
    estimatedTopSpeedMph: curGear.estimatedTopSpeedMph,
    gearSpacingEfficiencyPct: curGear.spacingEfficiencyPct,
  };
  const ratings = computeRatings(profile, currentTune, bounds, curDyn.balance, curPro);
  const curAudit = computeDisciplineAudit(profile, currentTune, bounds, curDyn.balance, curPro);

  // Stock tune baseline analysis
  const stockGear = computeGearCurve(profile, stockTune);
  const stockDyn = computeCorneringBalance(profile, stockTune, bounds);
  const stockPro: ProMetrics = {
    ...stockDyn.pro,
    estimatedTopSpeedMph: stockGear.estimatedTopSpeedMph,
    gearSpacingEfficiencyPct: stockGear.spacingEfficiencyPct,
  };
  const stockRatings = computeRatings(profile, stockTune, bounds, stockDyn.balance, stockPro);
  const stockAudit = computeDisciplineAudit(profile, stockTune, bounds, stockDyn.balance, stockPro);

  const categoryScores: CategoryScore[] = curAudit.categories.map((cat, idx) => ({
    ...cat,
    stockScore: stockAudit.categories[idx]?.score ?? cat.score,
  }));

  const alerts = detectConflictAlerts(
    profile,
    currentTune,
    bounds,
    curDyn.balance,
    curPro,
    curGear.curve
  );

  const balanceVerdict = {
    entry: describePhase(curDyn.balance.entry),
    mid: describePhase(curDyn.balance.mid),
    exit: describePhase(curDyn.balance.exit),
  };

  const plainEnglishSummary = `${balanceVerdict.entry} on entry, ${balanceVerdict.mid.toLowerCase()} mid-corner, and ${balanceVerdict.exit.toLowerCase()} on throttle exit.`;

  return {
    balance: curDyn.balance,
    ratings,
    stockRatings,
    overallScore: curAudit.overall,
    stockOverallScore: stockAudit.overall,
    grade: scoreToGrade(curAudit.overall),
    stockGrade: scoreToGrade(stockAudit.overall),
    categoryScores,
    pro: curPro,
    gearCurve: curGear.curve,
    alerts,
    plainEnglishSummary,
    balanceVerdict,
  };
}
