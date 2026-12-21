import {
  CarProfile,
  DynoPoint,
  InefficiencyCounts,
  InefficiencyEvent,
  LiveTelemetrySample,
  SavedDrivingSession,
  SessionSummaryPoint,
  TelemetryAutofillPatch,
  TuneSettings,
} from '../types/tuning';
import { mapUdpCarClass, mapUdpDrivetrain } from './udpParser';

export interface DynoSummary {
  curve: DynoPoint[];
  peakHp: number;
  peakPowerRpm: number;
  peakTorqueLbFt: number;
  peakTorqueRpm: number;
  observedRedlineRpm: number;
  observedMaxGear: number;
}

export const MAX_SESSION_SAMPLES = 3000; // 5 minutes at 10Hz

/**
 * Extracts a clean WOT Dyno Pull (HP & Torque vs RPM) curve and peak figures
 * from captured FH6 UDP telemetry samples.
 */
export function buildDynoSummary(samples: LiveTelemetrySample[]): DynoSummary {
  const bins = new Map<number, { hp: number; torqueLbFt: number; count: number }>();
  let peakHp = 0;
  let peakPowerRpm = 0;
  let peakTorqueLbFt = 0;
  let peakTorqueRpm = 0;
  let observedRedlineRpm = 0;
  let observedMaxGear = 0;

  for (const s of samples) {
    if (!s.isRaceOn) continue;
    if (s.maxRpm > observedRedlineRpm && s.maxRpm <= 22000) {
      observedRedlineRpm = Math.round(s.maxRpm / 50) * 50;
    }
    if (s.gear >= 1 && s.gear <= 10 && s.gear > observedMaxGear) {
      observedMaxGear = s.gear;
    }

    // Wide-Open Throttle clean dyno pull filter
    const isWot = s.throttlePct >= 82 && s.brakePct < 5 && s.rpm >= 1000 && s.powerHp > 15;
    if (!isWot) continue;

    if (s.powerHp > peakHp) {
      peakHp = s.powerHp;
      peakPowerRpm = Math.round(s.rpm / 50) * 50;
    }
    if (s.torqueLbFt > peakTorqueLbFt) {
      peakTorqueLbFt = s.torqueLbFt;
      peakTorqueRpm = Math.round(s.rpm / 50) * 50;
    }

    const binRpm = Math.round(s.rpm / 250) * 250;
    const prev = bins.get(binRpm);
    if (!prev) {
      bins.set(binRpm, { hp: s.powerHp, torqueLbFt: s.torqueLbFt, count: 1 });
    } else {
      // Keep clean high-load envelope while smoothing transient spikes
      bins.set(binRpm, {
        hp: Math.max(prev.hp, s.powerHp * 0.92 + prev.hp * 0.08),
        torqueLbFt: Math.max(prev.torqueLbFt, s.torqueLbFt * 0.92 + prev.torqueLbFt * 0.08),
        count: prev.count + 1,
      });
    }
  }

  const curve: DynoPoint[] = Array.from(bins.entries())
    .sort((a, b) => a[0] - b[0])
    .map(([rpm, v]) => ({
      rpm,
      hp: Math.round(v.hp),
      torqueLbFt: Math.round(v.torqueLbFt),
    }));

  return {
    curve,
    peakHp: Math.round(peakHp),
    peakPowerRpm,
    peakTorqueLbFt: Math.round(peakTorqueLbFt),
    peakTorqueRpm,
    observedRedlineRpm,
    observedMaxGear,
  };
}

/**
 * Extracts all build specification fields reliably available from FH6 UDP telemetry.
 * Deliberately excludes fields FH6 UDP never transmits (Name, Weight, Front Weight %,
 * Tire Compound, Suspension Type, Adjustable Part Locks).
 */
export function extractAutofillProfilePatch(
  samples: LiveTelemetrySample[]
): TelemetryAutofillPatch {
  const activeSamples = samples.filter((s) => s.isRaceOn);
  if (activeSamples.length === 0) return {};

  const latest = activeSamples[activeSamples.length - 1];
  const dyno = buildDynoSummary(activeSamples);
  const patch: TelemetryAutofillPatch = {};

  const mappedClass = mapUdpCarClass(latest.carClassIndex, latest.performanceIndex);
  if (mappedClass) patch.carClass = mappedClass;

  const mappedDrivetrain = mapUdpDrivetrain(latest.drivetrainIndex);
  if (mappedDrivetrain) patch.drivetrain = mappedDrivetrain;

  // EV detection: Forza sends NumCylinders === 0 (or IdleRpm < 100) for electric vehicles
  patch.powertrain = latest.numCylinders === 0 || latest.idleRpm < 100 ? 'EV' : 'ICE';

  if (dyno.peakHp >= 30) patch.horsepower = Math.min(3000, dyno.peakHp);
  if (dyno.peakTorqueLbFt >= 30) patch.torqueLbFt = Math.min(3000, dyno.peakTorqueLbFt);
  if (dyno.observedRedlineRpm >= 3000) {
    patch.redlineRpm = Math.min(20000, dyno.observedRedlineRpm);
  }
  if (dyno.peakPowerRpm >= 2000) {
    const redlineCap = patch.redlineRpm ?? 20000;
    patch.peakPowerRpm = Math.min(redlineCap, dyno.peakPowerRpm);
  }
  if (dyno.observedMaxGear >= 1 && dyno.observedMaxGear <= 10) {
    patch.gearCount = dyno.observedMaxGear;
  }

  return patch;
}

/**
 * Scans a telemetry session for actionable handling & drivetrain inefficiencies
 * and maps each to WheelMan Lab's Troubleshooter symptom IDs.
 */
export function detectInefficiencies(samples: LiveTelemetrySample[]): InefficiencyEvent[] {
  const events: InefficiencyEvent[] = [];
  const lastFiredByType = new Map<string, number>();
  const COOLDOWN_SEC = 2.8;

  const canFire = (type: string, elapsedSec: number) => {
    const last = lastFiredByType.get(type);
    return last === undefined || elapsedSec - last >= COOLDOWN_SEC;
  };

  const pushEvent = (ev: Omit<InefficiencyEvent, 'id'>) => {
    lastFiredByType.set(ev.type, ev.elapsedSec);
    events.push({
      ...ev,
      id: `${ev.type}-${ev.elapsedSec.toFixed(1)}-${events.length}`,
    });
  };

  for (const s of samples) {
    if (!s.isRaceOn) continue;

    const frontSlip = (s.tireSlipCombined.fl + s.tireSlipCombined.fr) / 2;
    const rearSlip = (s.tireSlipCombined.rl + s.tireSlipCombined.rr) / 2;
    const maxSusp = Math.max(
      s.suspensionTravelNorm.fl,
      s.suspensionTravelNorm.fr,
      s.suspensionTravelNorm.rl,
      s.suspensionTravelNorm.rr
    );

    // 1. Brake Lock-Up (heavy braking with large negative slip ratio)
    const minFrontLongSlip = Math.min(s.tireSlipRatio.fl, s.tireSlipRatio.fr);
    if (s.brakePct >= 55 && s.speedMph >= 25 && minFrontLongSlip <= -0.85) {
      if (canFire('brake_lockup', s.elapsedSec)) {
        pushEvent({
          type: 'brake_lockup',
          elapsedSec: s.elapsedSec,
          severity: minFrontLongSlip <= -1.1 ? 'high' : 'medium',
          speedMph: s.speedMph,
          rpm: s.rpm,
          gear: s.gear,
          metricValue: `${Math.round(Math.abs(minFrontLongSlip) * 100)}% slip @ ${Math.round(s.brakePct)}% brake`,
          mappedSymptomId: 'entry_lockup',
        });
      }
    }

    // 2. Corner Understeer (turning at speed, front slip clearly exceeds rear slip)
    if (
      Math.abs(s.steerPct) >= 22 &&
      s.speedMph >= 35 &&
      s.brakePct < 35 &&
      frontSlip >= 0.92 &&
      frontSlip - rearSlip >= 0.28
    ) {
      if (canFire('understeer', s.elapsedSec)) {
        pushEvent({
          type: 'understeer',
          elapsedSec: s.elapsedSec,
          severity: frontSlip >= 1.15 ? 'high' : 'medium',
          speedMph: s.speedMph,
          rpm: s.rpm,
          gear: s.gear,
          metricValue: `F ${frontSlip.toFixed(2)} vs R ${rearSlip.toFixed(2)} slip`,
          mappedSymptomId: 'mid_understeer',
        });
      }
    }

    // 3. Corner-Exit Wheelspin / Oversteer (heavy throttle + excessive rear slip)
    if (s.throttlePct >= 70 && s.speedMph >= 20 && rearSlip >= 1.02 && rearSlip - frontSlip >= 0.25) {
      if (canFire('wheelspin', s.elapsedSec)) {
        pushEvent({
          type: 'wheelspin',
          elapsedSec: s.elapsedSec,
          severity: rearSlip >= 1.25 ? 'high' : 'medium',
          speedMph: s.speedMph,
          rpm: s.rpm,
          gear: s.gear,
          metricValue: `Rear slip ${rearSlip.toFixed(2)} @ ${Math.round(s.throttlePct)}% throttle`,
          mappedSymptomId: 'exit_oversteer',
        });
      }
    }

    // 4. Suspension Bottoming Out (compression hitting bump stops >= 96%)
    if (s.speedMph >= 25 && maxSusp >= 0.96) {
      if (canFire('bottoming_out', s.elapsedSec)) {
        pushEvent({
          type: 'bottoming_out',
          elapsedSec: s.elapsedSec,
          severity: maxSusp >= 0.99 ? 'high' : 'medium',
          speedMph: s.speedMph,
          rpm: s.rpm,
          gear: s.gear,
          metricValue: `${Math.round(Math.min(1, maxSusp) * 100)}% bump travel`,
          mappedSymptomId: 'bumps_bottom_out',
        });
      }
    }

    // 5. Rev-Limiter Bounce / Suboptimal Shift Timing
    if (s.maxRpm > 3000 && s.throttlePct >= 85 && s.rpm >= s.maxRpm * 0.985 && s.gear >= 1) {
      if (canFire('shift_timing', s.elapsedSec)) {
        pushEvent({
          type: 'shift_timing',
          elapsedSec: s.elapsedSec,
          severity: 'medium',
          speedMph: s.speedMph,
          rpm: s.rpm,
          gear: s.gear,
          metricValue: `${Math.round(s.rpm)} / ${Math.round(s.maxRpm)} RPM (G${s.gear})`,
          mappedSymptomId: 'straight_rev_limit',
        });
      }
    }
  }

  return events;
}

export const MAX_SAVED_SESSION_POINTS = 160;

/**
 * Downsamples an active driving telemetry buffer into a compact, storage-safe
 * SavedDrivingSession snapshot (<= 160 timeline points + inefficiency summary + tune snapshot).
 */
export function buildSavedDrivingSession(
  samples: LiveTelemetrySample[],
  inefficiencies: InefficiencyEvent[],
  currentTune: TuneSettings,
  label: string
): SavedDrivingSession {
  const active = samples.filter((s) => s.isRaceOn);
  const source = active.length >= 2 ? active : samples;
  const now = Date.now();
  const baseElapsed = source.length > 0 ? source[0].elapsedSec : 0;
  const lastElapsed = source.length > 0 ? source[source.length - 1].elapsedSec : 0;
  const durationSec = Math.max(0, Number((lastElapsed - baseElapsed).toFixed(1)));

  let peakSpeedMph = 0;
  let tireTempSum = 0;
  for (const s of source) {
    if (s.speedMph > peakSpeedMph) peakSpeedMph = s.speedMph;
    tireTempSum += (s.tireTempF.fl + s.tireTempF.fr + s.tireTempF.rl + s.tireTempF.rr) / 4;
  }
  const avgTireTempF = source.length > 0 ? Math.round(tireTempSum / source.length) : 0;

  const points: SessionSummaryPoint[] = [];
  if (source.length > 0) {
    const stride = Math.max(1, source.length / MAX_SAVED_SESSION_POINTS);
    for (let i = 0; i < MAX_SAVED_SESSION_POINTS; i++) {
      const idx = Math.min(source.length - 1, Math.floor(i * stride));
      const s = source[idx];
      const frontSlip = (s.tireSlipCombined.fl + s.tireSlipCombined.fr) / 2;
      const rearSlip = (s.tireSlipCombined.rl + s.tireSlipCombined.rr) / 2;
      const maxSuspTravel = Math.max(
        s.suspensionTravelNorm.fl,
        s.suspensionTravelNorm.fr,
        s.suspensionTravelNorm.rl,
        s.suspensionTravelNorm.rr
      );
      const avgTemp = (s.tireTempF.fl + s.tireTempF.fr + s.tireTempF.rl + s.tireTempF.rr) / 4;
      points.push({
        elapsedSec: Number(Math.max(0, s.elapsedSec - baseElapsed).toFixed(1)),
        speedMph: Number(s.speedMph.toFixed(1)),
        frontSlip: Number(frontSlip.toFixed(2)),
        rearSlip: Number(rearSlip.toFixed(2)),
        maxSuspTravel: Number(Math.min(1, Math.max(0, maxSuspTravel)).toFixed(2)),
        avgTireTempF: Math.round(avgTemp),
      });
      if (idx >= source.length - 1) break;
    }
  }

  const inefficiencyCounts: InefficiencyCounts = {
    understeer: 0,
    wheelspin: 0,
    brake_lockup: 0,
    bottoming_out: 0,
    shift_timing: 0,
  };
  for (const ev of inefficiencies) {
    inefficiencyCounts[ev.type] = (inefficiencyCounts[ev.type] ?? 0) + 1;
  }

  return {
    id: `sess-${now}`,
    label: label.trim().slice(0, 64) || 'Driving Session',
    savedAt: now,
    durationSec,
    sampleCount: source.length,
    peakSpeedMph: Math.round(peakSpeedMph),
    avgTireTempF,
    inefficiencyCounts,
    totalInefficiencies: inefficiencies.length,
    points,
    tuneSnapshot: {
      ...currentTune,
      gears: [...currentTune.gears],
    },
  };
}

/**
 * Generates a realistic, deterministic 36-second FH6 driving & dyno demo run
 * tailored to the user's active car so visitors without a local bridge can test immediately.
 */
export function generateDemoTelemetryRun(profile: CarProfile): LiveTelemetrySample[] {
  const samples: LiveTelemetrySample[] = [];
  const totalSec = 36;
  const hz = 10;
  const totalFrames = totalSec * hz;

  const classMap: Record<string, number> = { D: 0, C: 1, B: 2, A: 3, S1: 4, S2: 5, R: 6, X: 7 };
  const dtMap: Record<string, number> = { FWD: 0, RWD: 1, AWD: 2 };

  const carClassIndex = classMap[profile.carClass] ?? 3;
  const drivetrainIndex = dtMap[profile.drivetrain] ?? 1;
  const isEv = profile.powertrain === 'EV';
  const maxRpm = profile.redlineRpm;
  const idleRpm = isEv ? 0 : 950;
  const peakRpm = Math.min(maxRpm - 300, Math.max(idleRpm + 1500, profile.peakPowerRpm));
  const targetHp = Math.max(120, profile.horsepower);
  const targetTq = Math.max(110, profile.torqueLbFt);
  const gearCount = Math.max(1, Math.min(10, profile.gearCount));

  // Synthesize smooth engine torque & HP curve
  const calcPowerAtRpm = (rpm: number, throttle: number) => {
    const norm = Math.max(0, Math.min(1, (rpm - idleRpm) / Math.max(1000, maxRpm - idleRpm)));
    const peakNorm = (peakRpm - idleRpm) / Math.max(1000, maxRpm - idleRpm);
    // Torque peaks around ~0.58-0.72 of rev range for ICE, flat early for EV
    const torqueShape = isEv
      ? Math.max(0.45, 1 - Math.pow(Math.max(0, norm - 0.55), 1.6) * 0.9)
      : Math.max(0.38, 1 - Math.pow((norm - 0.62) / 0.65, 2) * 0.45);
    const tq = targetTq * torqueShape * (throttle / 100);
    // Realistic HP = Torque * RPM / 5252 scaled so peak matches targetHp
    const rawHpPeak = targetTq * (1 - Math.pow((peakNorm - 0.62) / 0.65, 2) * 0.45) * (peakRpm / 5252);
    const scale = rawHpPeak > 20 ? targetHp / rawHpPeak : 1;
    const hp = Math.min(targetHp * 1.02, Math.max(0, ((tq * rpm) / 5252) * scale));
    return { hp, tq };
  };

  for (let i = 0; i < totalFrames; i++) {
    const t = i / hz; // 0..36s

    let speedMph = 45;
    let rpm = 3200;
    let gear = Math.min(2, gearCount);
    let throttlePct = 65;
    let brakePct = 0;
    let steerPct = 0;
    let lateralG = 0;
    let longG = 0.2;
    let frontSlip = 0.25;
    let rearSlip = 0.28;
    let frontLongSlip = 0.05;
    let suspBase = 0.45;
    let suspSpike = 0;

    if (t < 11) {
      // Phase 1 (0-11s): Clean WOT Dyno Pull through Gears 2 -> 3 -> 4 (touches rev limiter at 10.4s)
      const p = t / 11;
      throttlePct = 100;
      brakePct = 0;
      steerPct = Math.sin(t * 0.6) * 3;
      speedMph = 38 + p * 124;
      longG = 0.65 - p * 0.25;
      if (t < 4.0) {
        gear = Math.min(2, gearCount);
        rpm = idleRpm + (maxRpm - idleRpm) * (0.28 + (t / 4.0) * 0.68);
      } else if (t < 7.8) {
        gear = Math.min(3, gearCount);
        rpm = idleRpm + (maxRpm - idleRpm) * (0.58 + ((t - 4.0) / 3.8) * 0.39);
      } else {
        gear = Math.min(Math.max(4, Math.min(gearCount, 5)), gearCount);
        rpm = idleRpm + (maxRpm - idleRpm) * (0.64 + Math.min(0.355, ((t - 7.8) / 2.6) * 0.355));
      }
      frontSlip = 0.22;
      rearSlip = 0.35;
      suspBase = 0.48;
    } else if (t < 16) {
      // Phase 2 (11-16s): Heavy Braking Zone -> Front Brake Lock-Up around 12.6s
      const p = (t - 11) / 5;
      throttlePct = 0;
      brakePct = p < 0.72 ? 86 : 40;
      steerPct = p > 0.6 ? 18 : -2;
      speedMph = 162 - p * 102;
      gear = Math.min(Math.max(2, Math.round(4 - p * 2)), gearCount);
      rpm = idleRpm + (maxRpm - idleRpm) * (0.72 - p * 0.25);
      longG = -1.25;
      lateralG = p > 0.6 ? 0.55 : 0.05;
      const isLockWindow = t >= 12.2 && t <= 13.4;
      frontLongSlip = isLockWindow ? -1.16 : -0.35;
      frontSlip = isLockWindow ? 1.18 : 0.42;
      rearSlip = 0.32;
      suspBase = 0.68;
    } else if (t < 23) {
      // Phase 3 (16-23s): Fast Sweeping Right-Hander -> Mid-Corner Understeer (18.5s - 20.5s)
      const p = (t - 16) / 7;
      throttlePct = 52 + p * 18;
      brakePct = 0;
      steerPct = 48 + Math.sin(p * Math.PI) * 26;
      speedMph = 60 + p * 22;
      gear = Math.min(3, gearCount);
      rpm = idleRpm + (maxRpm - idleRpm) * (0.54 + p * 0.16);
      lateralG = 1.18;
      longG = 0.12;
      const isUndersteerWindow = t >= 18.2 && t <= 20.4;
      frontSlip = isUndersteerWindow ? 1.18 : 0.72;
      rearSlip = 0.54;
      suspBase = 0.64;
    } else if (t < 28) {
      // Phase 4 (23-28s): Corner Exit Full Throttle -> Rear Wheelspin / Oversteer (24.5s)
      const p = (t - 23) / 5;
      throttlePct = 95;
      brakePct = 0;
      steerPct = 28 - p * 24;
      speedMph = 82 + p * 46;
      gear = Math.min(3, gearCount);
      rpm = idleRpm + (maxRpm - idleRpm) * (0.68 + p * 0.26);
      lateralG = 0.75 * (1 - p);
      longG = 0.58;
      const isSpinWindow = t >= 24.0 && t <= 25.4;
      frontSlip = 0.38;
      rearSlip = isSpinWindow ? 1.32 : 0.55;
      suspBase = 0.56;
    } else {
      // Phase 5 (28-36s): Touge Compression Dip -> Suspension Bottoming Out (30.8s) + Cool-down
      const p = (t - 28) / 8;
      throttlePct = p < 0.6 ? 88 : 45;
      brakePct = p > 0.75 ? 35 : 0;
      steerPct = Math.sin(t * 1.1) * 14;
      speedMph = 128 + (p < 0.6 ? p * 35 : (0.6 - p) * 65);
      gear = Math.min(Math.max(3, Math.min(5, gearCount)), gearCount);
      rpm = idleRpm + (maxRpm - idleRpm) * (0.66 + (p < 0.6 ? p * 0.24 : -0.15));
      lateralG = Math.sin(t * 1.1) * 0.45;
      longG = p < 0.6 ? 0.32 : -0.4;
      const isBumpWindow = t >= 30.4 && t <= 31.2;
      suspBase = 0.54;
      suspSpike = isBumpWindow ? 0.45 : 0;
      frontSlip = 0.34;
      rearSlip = 0.36;
    }

    const { hp, tq } = calcPowerAtRpm(rpm, throttlePct);
    const tempBase = 186 + (t / totalSec) * 26;

    samples.push({
      timestampMs: Math.round(t * 1000),
      elapsedSec: Number(t.toFixed(1)),
      isRaceOn: true,
      speedMph: Number(speedMph.toFixed(1)),
      rpm: Math.round(rpm),
      maxRpm,
      idleRpm,
      gear,
      throttlePct: Math.round(throttlePct),
      brakePct: Math.round(brakePct),
      steerPct: Math.round(steerPct),
      powerHp: Math.round(hp),
      torqueLbFt: Math.round(tq),
      boostPsi: isEv ? 0 : Number(((throttlePct / 100) * 16.5 - 3.2).toFixed(1)),
      lateralG: Number(lateralG.toFixed(2)),
      longitudinalG: Number(longG.toFixed(2)),
      carClassIndex,
      performanceIndex: 800,
      drivetrainIndex,
      numCylinders: isEv ? 0 : 6,
      tireTempF: {
        fl: Math.round(tempBase + (frontSlip > 1 ? 24 : 4)),
        fr: Math.round(tempBase + (frontSlip > 1 ? 18 : 2)),
        rl: Math.round(tempBase + (rearSlip > 1 ? 28 : 0)),
        rr: Math.round(tempBase + (rearSlip > 1 ? 25 : -2)),
      },
      tireSlipRatio: {
        fl: Number(frontLongSlip.toFixed(2)),
        fr: Number((frontLongSlip * 0.94).toFixed(2)),
        rl: Number((rearSlip > 1 ? rearSlip * 0.85 : 0.08).toFixed(2)),
        rr: Number((rearSlip > 1 ? rearSlip * 0.8 : 0.06).toFixed(2)),
      },
      tireSlipAngle: {
        fl: Number((frontSlip * 0.72).toFixed(2)),
        fr: Number((frontSlip * 0.68).toFixed(2)),
        rl: Number((rearSlip * 0.65).toFixed(2)),
        rr: Number((rearSlip * 0.62).toFixed(2)),
      },
      tireSlipCombined: {
        fl: Number(frontSlip.toFixed(2)),
        fr: Number((frontSlip * 0.95).toFixed(2)),
        rl: Number(rearSlip.toFixed(2)),
        rr: Number((rearSlip * 0.96).toFixed(2)),
      },
      suspensionTravelNorm: {
        fl: Number(Math.min(1, suspBase + suspSpike + (lateralG > 0.8 ? 0.14 : 0)).toFixed(2)),
        fr: Number(Math.min(1, suspBase + suspSpike * 0.92).toFixed(2)),
        rl: Number(Math.min(1, suspBase * 0.94 + suspSpike * 0.85).toFixed(2)),
        rr: Number(Math.min(1, suspBase * 0.92 + suspSpike * 0.8).toFixed(2)),
      },
    });
  }

  return samples;
}
