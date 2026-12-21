import {
  BaselineResult,
  CarProfile,
  DrivingNote,
  InputDevice,
  SavedDynoRun,
  TRACK_LENGTH_META,
  TuneSettings,
} from '../types/tuning';
import {
  FH6_TUNE_STEPS,
  buildDefaultGears,
  clamp,
  computeTuneBounds,
  roundTo,
  snapToStep,
  snapTuneToFh6Increments,
} from './bounds';
import { getDisciplineTargets } from './physicsEngine';
import { getEffectivePartUnlocks } from './upgradeTiers';

/**
 * Builds powerband-matched individual gear ratios when a car has Race Transmission unlocked.
 * Uses observed dyno powerband (or peakPowerRpm / redlineRpm) + track length so shift drops
 * land inside the engine's real torque-to-peak-HP sweet spot.
 */
function buildPowerbandMatchedGears(
  profile: CarProfile,
  trackLength: 'short' | 'balanced' | 'long',
  latestDynoRun?: SavedDynoRun
): number[] {
  const baseGears = buildDefaultGears(profile.gearCount, profile.powertrain === 'EV');
  if (profile.powertrain === 'EV' || profile.gearCount <= 2) {
    return baseGears;
  }

  const redline = latestDynoRun?.redlineRpm || profile.redlineRpm || 7500;
  const peakRpm = latestDynoRun?.peakPowerRpm || profile.peakPowerRpm || Math.round(redline * 0.88);
  const powerbandNorm = clamp(peakRpm / Math.max(3000, redline), 0.65, 0.97);

  // Engines with higher-revving peaky powerbands (e.g., VTEC / rotary) benefit from closer upper gears;
  // torquier engines tolerate slightly wider spacing.
  const closeRatioFactor = clamp(1 + (powerbandNorm - 0.84) * 0.35, 0.94, 1.07);
  const trackSpreadBias = trackLength === 'short' ? 1.03 : trackLength === 'long' ? 0.97 : 1.0;

  const adjusted = baseGears.map((ratio, idx) => {
    if (idx === 0) return roundTo(clamp(ratio * (trackLength === 'short' ? 1.03 : 1.0), 0.48, 6.0), 2);
    const upperFraction = idx / Math.max(1, baseGears.length - 1);
    // Keep upper gears progressively tighter for peaky engines or short technical tracks
    const mod = 1 + (closeRatioFactor * trackSpreadBias - 1) * upperFraction;
    return roundTo(clamp(ratio * mod, 0.48, 6.0), 2);
  });

  // Guarantee strict monotonically decreasing gear ratios (no inverted gears)
  for (let i = 1; i < adjusted.length; i++) {
    if (adjusted[i] >= adjusted[i - 1] - 0.08) {
      adjusted[i] = roundTo(clamp(adjusted[i - 1] - 0.12, 0.48, 6.0), 2);
    }
  }
  return adjusted;
}

export function generateBaselineTune(
  profile: CarProfile,
  referenceTune: TuneSettings,
  inputDevice: InputDevice = 'controller',
  latestDynoRun?: SavedDynoRun
): BaselineResult {
  const bounds = computeTuneBounds(profile);
  const trackLength = profile.trackLength ?? 'balanced';
  const targets = getDisciplineTargets(profile.discipline, profile.tireCompound, trackLength);
  const fPct = clamp(profile.frontWeightPct, 30, 70) / 100;
  const rPct = 1 - fPct;
  const unlocks = getEffectivePartUnlocks(profile);

  // Power-to-weight index (HP per 1,000 lbs; typical D-class ~65, A-class ~140-185, S2 ~320+)
  const hpPer1000Lbs = profile.horsepower / Math.max(1.2, profile.weightLbs / 1000);
  const pwrNorm = clamp((hpPer1000Lbs - 80) / 240, 0, 1);

  // Compound grip multiplier for spring/damping platform control
  const compoundPlatformMult =
    profile.tireCompound === 'Slick'
      ? 1.08
      : profile.tireCompound === 'Semi-Slick'
      ? 1.04
      : profile.tireCompound === 'Stock' || profile.tireCompound === 'Street'
      ? 0.94
      : 1.0;

  // Start from referenceTune so every locked part stays strictly untouched
  const next: TuneSettings = {
    ...referenceTune,
    gears: [...referenceTune.gears],
  };

  // 1. Tires (always tunable in FH6, strictly 0.5 PSI increments)
  next.tirePressureFront = snapToStep(clamp(targets.idealPsiFront, 15, 55), FH6_TUNE_STEPS.tirePressure);
  next.tirePressureRear = snapToStep(clamp(targets.idealPsiRear, 15, 55), FH6_TUNE_STEPS.tirePressure);

  // 2. Gearing — honors granular Sport (Final Drive only) vs Race (Final Drive + Individual Gears)
  if (unlocks.finalDrive) {
    const candidateGears = unlocks.individualGears
      ? buildPowerbandMatchedGears(profile, trackLength, latestDynoRun)
      : next.gears.slice(0, profile.gearCount);

    const pwr = profile.horsepower / Math.max(1400, profile.weightLbs);
    let targetTopMph = clamp(128 + Math.pow(pwr * 10, 0.55) * 58, 130, 275);
    if (profile.discipline === 'high_speed') targetTopMph *= 1.12;
    if (profile.discipline === 'street_touge') targetTopMph *= 0.93;
    if (profile.discipline === 'dirt_rally') targetTopMph *= 0.88;
    if (profile.discipline === 'cross_country') targetTopMph *= 0.9;
    if (profile.discipline === 'drift') targetTopMph *= 0.84;
    if (profile.discipline === 'drag') targetTopMph *= 0.96;

    // Track length gearing modifier (Short = tighter accel, Long = taller top end)
    if (trackLength === 'short') targetTopMph *= 0.9;
    if (trackLength === 'long') targetTopMph *= 1.11;

    const tireDiaInches =
      profile.suspensionType === 'Offroad'
        ? 33.0
        : profile.suspensionType === 'Rally'
        ? 27.2
        : 25.8;
    const topGear = Math.max(0.48, candidateGears[candidateGears.length - 1] ?? 0.85);
    const idealFd =
      (profile.redlineRpm * tireDiaInches * Math.PI) /
      (topGear * targetTopMph * 1056);

    next.finalDrive = roundTo(clamp(idealFd, 2.2, 6.1), 2);
    if (unlocks.individualGears) {
      next.gears = candidateGears;
    }
  }

  // 3. Alignment (requires Race / Rally / Drift / Offroad suspension)
  if (unlocks.alignment) {
    const fwdCamberBoost = profile.drivetrain === 'FWD' && profile.discipline !== 'drag' ? -0.2 : 0;
    next.camberFront = roundTo(clamp(targets.idealCamberFront + fwdCamberBoost, -5, 5), 1);
    next.camberRear = roundTo(targets.idealCamberRear, 1);
    next.toeFront =
      profile.discipline === 'drift'
        ? 1.5
        : profile.discipline === 'street_touge' ||
          profile.discipline === 'dirt_rally' ||
          trackLength === 'short'
        ? 0.2
        : 0.1;
    next.toeRear =
      profile.discipline === 'high_speed' || trackLength === 'long'
        ? -0.2
        : profile.discipline === 'drift'
        ? 0.0
        : profile.drivetrain === 'FWD' && profile.discipline !== 'drag'
        ? 0.0
        : -0.1;
    next.casterFront =
      profile.discipline === 'drift'
        ? 6.8
        : profile.discipline === 'high_speed' || trackLength === 'long'
        ? 6.2
        : profile.discipline === 'cross_country'
        ? 5.2
        : 5.8;
  }

  // 4. Antiroll Bars (requires Race ARBs) — Drivetrain & power-to-weight calibrated
  if (unlocks.arbs) {
    const baseArbScale =
      profile.discipline === 'cross_country'
        ? 0.34
        : profile.discipline === 'dirt_rally'
        ? 0.44
        : profile.discipline === 'drift'
        ? 0.62
        : profile.discipline === 'street_touge'
        ? 0.56
        : 0.64;

    const arbScale = baseArbScale * (0.94 + pwrNorm * 0.12) * compoundPlatformMult;

    // Drivetrain-specific balance:
    // - FWD: modestly firmer rear ARB relative to weight share for controlled lift-off rotation
    // - AWD: slightly rear-shifted ARB to cure natural AWD mid-corner push
    // - RWD: slightly front-biased ARB (more so on high-power builds) to plant exit traction
    const balanceBias =
      profile.discipline === 'drift'
        ? -0.05
        : profile.drivetrain === 'FWD'
        ? -0.07
        : profile.drivetrain === 'AWD'
        ? -0.05
        : 0.02 + pwrNorm * 0.03;

    const frontFrac = clamp(fPct + balanceBias, 0.35, 0.65);
    const rearFrac = 1 - frontFrac;
    const arbBudget = 64 * arbScale;
    next.arbFront = roundTo(clamp(1 + arbBudget * frontFrac * 1.15, 6, 54), 1);
    next.arbRear = roundTo(clamp(1 + arbBudget * rearFrac * 1.15, 6, 54), 1);
  }

  // 5. Springs & Ride Height (requires adjustable suspension)
  if (unlocks.springs) {
    const cornerMassFrontLbs = profile.weightLbs * fPct * 0.5 * 0.86;
    const cornerMassRearLbs = profile.weightLbs * rPct * 0.5 * 0.86;

    // Scale spring frequency subtly by compound grip and power-to-weight platform demands
    const freqFront = targets.idealFreqHz * compoundPlatformMult * (0.96 + pwrNorm * 0.08);
    const rearFreqMult =
      profile.discipline === 'drag'
        ? 0.82
        : profile.discipline === 'drift'
        ? 0.92
        : profile.drivetrain === 'FWD'
        ? 1.02
        : profile.drivetrain === 'RWD'
        ? 0.95 - pwrNorm * 0.03
        : 0.98;
    const freqRear = freqFront * rearFreqMult;

    const idealSpringF =
      (cornerMassFrontLbs * Math.pow(2 * Math.PI * freqFront, 2)) / (386.09 * 0.52);
    const idealSpringR =
      (cornerMassRearLbs * Math.pow(2 * Math.PI * freqRear, 2)) / (386.09 * 0.52);

    next.springFront = Math.round(
      clamp(idealSpringF, bounds.springFront.min, bounds.springFront.max)
    );
    next.springRear = Math.round(
      clamp(idealSpringR, bounds.springRear.min, bounds.springRear.max)
    );

    const rhF =
      bounds.rideHeightFront.min +
      (bounds.rideHeightFront.max - bounds.rideHeightFront.min) *
        targets.idealRideHeightNorm;
    const rhR =
      bounds.rideHeightRear.min +
      (bounds.rideHeightRear.max - bounds.rideHeightRear.min) *
        clamp(targets.idealRideHeightNorm + (profile.discipline === 'road' ? 0.04 : 0), 0, 1);

    next.rideHeightFront = roundTo(clamp(rhF, bounds.rideHeightFront.min, bounds.rideHeightFront.max), 1);
    next.rideHeightRear = roundTo(clamp(rhR, bounds.rideHeightRear.min, bounds.rideHeightRear.max), 1);
  }

  // 6. Damping (requires adjustable suspension)
  if (unlocks.damping) {
    const dampScale =
      (profile.discipline === 'cross_country'
        ? 0.72
        : profile.discipline === 'dirt_rally'
        ? 0.82
        : 1.0) *
      (0.95 + pwrNorm * 0.1) *
      compoundPlatformMult;

    const rwdRearTractionMod = profile.drivetrain === 'RWD' && profile.discipline !== 'drift' ? 0.94 : 1.0;
    const rebF = clamp((6.8 + fPct * 7.6) * dampScale, 3.5, 16.5);
    const rebR = clamp((6.8 + rPct * 7.6) * dampScale * rwdRearTractionMod, 3.5, 16.5);
    next.reboundFront = roundTo(rebF, 1);
    next.reboundRear = roundTo(rebR, 1);
    next.bumpFront = roundTo(clamp(rebF * targets.idealBumpRatio, 1.5, rebF - 0.8), 1);
    next.bumpRear = roundTo(clamp(rebR * targets.idealBumpRatio, 1.5, rebR - 0.8), 1);
  }

  // 7. Aero (respect individual Front / Rear locks & Track Length drag trade-off)
  const baseAeroFrac =
    profile.discipline === 'high_speed' || profile.discipline === 'drag'
      ? 0.15
      : profile.discipline === 'road'
      ? 0.78
      : profile.discipline === 'street_touge'
      ? 0.65
      : profile.discipline === 'dirt_rally'
      ? 0.55
      : 0.4;

  const trackAeroAdj = trackLength === 'short' ? 0.08 : trackLength === 'long' ? -0.14 : 0;
  const aeroTargetFrac = clamp(baseAeroFrac + trackAeroAdj, 0.1, 0.92);

  if (unlocks.aeroFront) {
    next.aeroFront = Math.round(
      bounds.aeroFront.min +
        (bounds.aeroFront.max - bounds.aeroFront.min) * clamp(aeroTargetFrac + 0.08, 0.1, 0.95)
    );
  }
  if (unlocks.aeroRear) {
    const desiredRear = unlocks.aeroFront
      ? next.aeroFront * ((1 - targets.idealAeroBalance) / targets.idealAeroBalance)
      : bounds.aeroRear.min + (bounds.aeroRear.max - bounds.aeroRear.min) * aeroTargetFrac;
    next.aeroRear = Math.round(clamp(desiredRear, bounds.aeroRear.min, bounds.aeroRear.max));
  }

  // 8. Brakes (requires Race Brakes) — FH6 fixed convention (>50% = Front)
  if (unlocks.brakes) {
    next.brakeBalance =
      profile.discipline === 'drift'
        ? 62
        : profile.discipline === 'high_speed' || trackLength === 'long'
        ? 54
        : profile.discipline === 'dirt_rally' || profile.discipline === 'cross_country'
        ? 52
        : profile.drivetrain === 'FWD'
        ? 52
        : 53;
    next.brakePressure =
      profile.discipline === 'cross_country' || profile.discipline === 'dirt_rally'
        ? 100
        : 108;
  }

  // 9. Differential — honors Sport Diff (axles only) vs Race/Rally/Drift/Offroad (full + AWD Center)
  if (unlocks.diffAxles) {
    if (profile.drivetrain === 'RWD') {
      if (profile.discipline === 'drift') {
        next.diffRearAccel = 96;
        next.diffRearDecel = 72;
      } else if (profile.discipline === 'drag') {
        next.diffRearAccel = 95;
        next.diffRearDecel = 15;
      } else {
        // High power-to-weight RWD builds get calmer accel lock to stop snap wheelspin
        const pwrPenalty = Math.round(pwrNorm * 14);
        next.diffRearAccel = clamp(62 - pwrPenalty, 40, 70);
        next.diffRearDecel = profile.discipline === 'street_touge' || trackLength === 'short' ? 20 : 26;
      }
    } else if (profile.drivetrain === 'FWD') {
      // FWD benefits from assertive front accel lock (scaled by P/W) and low decel so nose turns in cleanly
      next.diffFrontAccel =
        profile.discipline === 'drag' ? 82 : Math.round(clamp(54 + pwrNorm * 18, 48, 74));
      next.diffFrontDecel = profile.discipline === 'street_touge' || trackLength === 'short' ? 4 : 6;
    } else {
      // AWD
      if (profile.discipline === 'dirt_rally' || profile.discipline === 'cross_country') {
        next.diffFrontAccel = 34;
        next.diffFrontDecel = 5;
        next.diffRearAccel = 68;
        next.diffRearDecel = 18;
        if (unlocks.diffCenter) next.diffCenterBalance = 60;
      } else if (profile.discipline === 'drag') {
        next.diffFrontAccel = 80;
        next.diffFrontDecel = 0;
        next.diffRearAccel = 92;
        next.diffRearDecel = 0;
        if (unlocks.diffCenter) next.diffCenterBalance = 62;
      } else {
        next.diffFrontAccel = Math.round(clamp(24 + pwrNorm * 12, 22, 38));
        next.diffFrontDecel = 4;
        next.diffRearAccel = Math.round(clamp(70 - pwrNorm * 8, 58, 74));
        next.diffRearDecel = trackLength === 'short' ? 16 : 20;
        if (unlocks.diffCenter) {
          next.diffCenterBalance = trackLength === 'short' ? 72 : 68;
        }
      }
    }
  }

  // Generate Driving Style & Input-Device Adaptation Notes
  const notes: DrivingNote[] = [];

  if (inputDevice === 'wheel') {
    const wheelDisciplineDetail =
      profile.discipline === 'drift'
        ? 'With 900° steering and FFB active, let the wheel self-steer through transitions—catch the rim lightly as front tires align instead of forcing countersteer, and use long-travel throttle pedal modulation to hold steady slip angle.'
        : profile.discipline === 'dirt_rally' || profile.discipline === 'cross_country'
        ? 'Use smooth, deliberate wheel inputs over loose surfaces and feel for FFB front-axle lightness before scrub turns into understeer. Feather brake release off the pedal to settle nose pitch before crests.'
        : profile.drivetrain === 'FWD'
        ? 'On wheel and pedals, avoid exceeding front tire slip angle past peak FFB resistance—unwind steering progressively as you roll onto long-travel throttle so the front diff pulls you out of the apex cleanly.'
        : 'With long-travel pedals and direct 1:1 steering, bleed off brake pressure smoothly into the apex (progressive trail-braking) to keep front load planted, then unwind the wheel linearly as you squeeze throttle to prevent abrupt rear slip.';

    notes.push({
      title: 'Wheel & Pedals Execution Strategy',
      detail: wheelDisciplineDetail,
    });
  } else {
    const controllerDisciplineDetail =
      profile.discipline === 'drift'
        ? 'On controller, feather the analog stick along the top rim for micro-adjustments rather than tapping left-to-right, and pulse the right trigger between 60–85% travel to maintain drift angle without spinning out.'
        : profile.discipline === 'dirt_rally' || profile.discipline === 'cross_country'
        ? 'Let FH6’s speed-sensitive steering filter assist mid-corner stability by rolling the left stick smoothly around its upper arc, and keep left-trigger trail-braking brief (20–40% travel) to pivot without locking wheels on gravel.'
        : profile.drivetrain === 'FWD'
        ? 'Roll the left stick smoothly along the top edge instead of slamming full lock—Forza’s controller filter protects peak slip angle best with steady arc inputs. Squeeze the right trigger progressively past 50% as you straighten out to prevent wheelspin.'
        : 'Work with FH6’s speed-sensitive steering filter by rolling the analog stick smoothly along the top rim for finer cornering precision. Because gamepad triggers have short travel, trail-brake with light 25–45% LT pressure into turn-in and squeeze RT smoothly out of tight corners.';

    notes.push({
      title: 'Controller Execution Strategy',
      detail: controllerDisciplineDetail,
    });
  }

  if (trackLength !== 'balanced' && unlocks.finalDrive) {
    notes.push({
      title: `${TRACK_LENGTH_META[trackLength].label} Gearing & Aero Calibration`,
      detail:
        trackLength === 'short'
          ? 'Final drive and upper gears are tightened for rapid corner-exit pull on technical layouts, paired with slightly higher downforce for apex speed.'
          : 'Gearing is stretched toward your car’s aerodynamic speed ceiling with trimmed drag aero so you pull cleanly down long straights without bouncing off the rev limiter.',
    });
  }

  if (latestDynoRun && unlocks.individualGears) {
    notes.push({
      title: 'Dyno-Matched Powerband Shift Points',
      detail: `Upper gear spacing is matched to your saved dyno pull (${latestDynoRun.peakHp} HP @ ${latestDynoRun.peakPowerRpm} RPM, redline ${latestDynoRun.redlineRpm} RPM) so upshifts drop right into peak torque.`,
    });
  }

  if (profile.drivetrain === 'RWD' && profile.horsepower >= 550 && profile.discipline !== 'drift') {
    notes.push({
      title: 'Progressive Throttle on Exit',
      detail:
        'With high power through the rear axle, squeeze the throttle progressively as you unwind steering out of slow corners rather than snapping full throttle at apex.',
    });
  }

  if (profile.frontWeightPct <= 45) {
    notes.push({
      title: 'Trail-Brake to Load the Nose',
      detail:
        'Rear-biased weight distribution responds best to light trail-braking into turn-in so front tires bite before rotating smoothly around the apex. Avoid sudden mid-corner lift-off.',
    });
  }

  if (profile.frontWeightPct >= 57) {
    notes.push({
      title: 'Brake Early, Rotate Cleanly',
      detail:
        'Nose-heavy balance prefers completing most braking in a straight line so the front tires have full grip budget for initial turn-in.',
    });
  }

  if (profile.discipline === 'drift') {
    notes.push({
      title: 'Angle Control via Throttle & Caster',
      detail:
        'Initiate with brief weight transfer or a quick handbrake tap; let the high 6.8° front caster guide countersteer while holding drift angle with smooth throttle modulation.',
    });
  } else if (profile.discipline === 'cross_country' || profile.discipline === 'dirt_rally') {
    notes.push({
      title: 'Settle the Chassis Before Crests & Landings',
      detail:
        'Brake straight before blind crests and stay lightly on throttle as wheels touch down from jumps so the rear suspension absorbs impact without pitching the nose.',
    });
  } else if (profile.discipline === 'high_speed') {
    notes.push({
      title: 'Smooth Steering Inputs Above 160 MPH',
      detail:
        'Low-drag aero prioritizes straight-line speed and stability; use deliberate, gradual lane changes at high velocity to keep aero balance planted.',
    });
  } else if (profile.discipline === 'drag') {
    notes.push({
      title: 'Launch RPM Discipline',
      detail:
        'Soft rear pressure and high diff lock maximize straight-line hookup. Modulate launch RPM just below wheelspin threshold for the fastest 0–60 ft split.',
    });
  }

  if (profile.powertrain === 'EV') {
    notes.push({
      title: 'Instant EV Torque Delivery',
      detail:
        'Peak torque arrives from 0 RPM across wide gear spans. Unwind steering slightly earlier on corner exit to keep all tires pulling forward without scrubbing.',
    });
  }

  const lockedCategories = [
    !unlocks.alignment,
    !unlocks.arbs,
    !unlocks.finalDrive,
    !unlocks.aeroFront,
    !unlocks.aeroRear,
    !unlocks.brakes,
    !unlocks.diffAxles,
  ].filter(Boolean).length;

  const partialGearingNote =
    unlocks.finalDrive && !unlocks.individualGears
      ? ' Sport Transmission detected (tuned Final Drive only; individual gears kept stock).'
      : '';

  const summary =
    lockedCategories > 0
      ? `Calculated a ${TRACK_LENGTH_META[trackLength].shortLabel.toLowerCase()}-track ${profile.drivetrain} baseline respecting ${lockedCategories} locked component${lockedCategories > 1 ? 's' : ''}.${partialGearingNote}`
      : `Calculated a ${TRACK_LENGTH_META[trackLength].shortLabel.toLowerCase()}-track ${profile.drivetrain} baseline calibrated to power-to-weight (${Math.round(hpPer1000Lbs)} HP/1000 lb), corner mass, and FH6 damping ratios.${partialGearingNote}`;

  return { tune: snapTuneToFh6Increments(next), notes, summary };
}
