import { CarClass, Drivetrain, FourCornerValues, LiveTelemetrySample } from '../types/tuning';

const MIN_HORIZON_DASH_BYTES = 324;
const MAX_FORZA_DASH_BYTES = 384;
const MPS_TO_MPH = 2.236936292;
const WATTS_TO_HP = 1 / 745.699872;
const NM_TO_LBFT = 1 / 1.35581795;
const GRAVITY_MPS2 = 9.80665;

function finiteClamp(val: number, min: number, max: number, fallback = 0): number {
  if (!Number.isFinite(val)) return fallback;
  return Math.max(min, Math.min(max, val));
}

function clampCorners(c: FourCornerValues, min: number, max: number): FourCornerValues {
  return {
    fl: finiteClamp(c.fl, min, max),
    fr: finiteClamp(c.fr, min, max),
    rl: finiteClamp(c.rl, min, max),
    rr: finiteClamp(c.rr, min, max),
  };
}

export function mapUdpCarClass(index: number, performanceIndex?: number): CarClass | undefined {
  const rounded = Math.round(index);
  if (rounded === 6) {
    if (performanceIndex !== undefined && performanceIndex >= 999) return 'X';
    return 'R';
  }
  const map: Record<number, CarClass> = {
    0: 'D',
    1: 'C',
    2: 'B',
    3: 'A',
    4: 'S1',
    5: 'S2',
    7: 'X',
  };
  return map[rounded];
}

export function mapUdpDrivetrain(index: number): Drivetrain | undefined {
  const map: Record<number, Drivetrain> = {
    0: 'FWD',
    1: 'RWD',
    2: 'AWD',
  };
  return map[Math.round(index)];
}

export function isValidForzaPacketSize(byteLength: number): boolean {
  if (byteLength === 311) return true;
  return byteLength >= MIN_HORIZON_DASH_BYTES && byteLength <= MAX_FORZA_DASH_BYTES;
}

/**
 * Parses a raw Forza Horizon 4/5/6 (324-byte Horizon Dash) or Motorsport (311/331-byte Dash)
 * Little-Endian UDP binary packet into a validated LiveTelemetrySample.
 */
export function parseForzaUdpPacket(
  buffer: ArrayBuffer | Uint8Array,
  sessionStartMs?: number
): LiveTelemetrySample | null {
  const bytes = buffer instanceof Uint8Array ? buffer : new Uint8Array(buffer);
  if (!isValidForzaPacketSize(bytes.byteLength)) {
    return null;
  }

  const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
  const isRaceOn = view.getInt32(0, true) === 1;
  const timestampMs = view.getUint32(4, true);

  const maxRpm = Math.round(finiteClamp(view.getFloat32(8, true), 0, 25000));
  const idleRpm = Math.round(finiteClamp(view.getFloat32(12, true), 0, 5000));
  const rpm = Math.round(finiteClamp(view.getFloat32(16, true), 0, 25000));

  const accelX = view.getFloat32(20, true);
  const accelZ = view.getFloat32(28, true);

  const suspensionTravelNorm = clampCorners(
    {
      fl: view.getFloat32(68, true),
      fr: view.getFloat32(72, true),
      rl: view.getFloat32(76, true),
      rr: view.getFloat32(80, true),
    },
    0,
    1.25
  );

  const tireSlipRatio = clampCorners(
    {
      fl: view.getFloat32(84, true),
      fr: view.getFloat32(88, true),
      rl: view.getFloat32(92, true),
      rr: view.getFloat32(96, true),
    },
    -10,
    10
  );

  const tireSlipAngle = clampCorners(
    {
      fl: view.getFloat32(164, true),
      fr: view.getFloat32(168, true),
      rl: view.getFloat32(172, true),
      rr: view.getFloat32(176, true),
    },
    -10,
    10
  );

  const tireSlipCombined = clampCorners(
    {
      fl: view.getFloat32(180, true),
      fr: view.getFloat32(184, true),
      rl: view.getFloat32(188, true),
      rr: view.getFloat32(192, true),
    },
    0,
    10
  );

  const carClassIndex = finiteClamp(view.getInt32(216, true), 0, 7);
  const performanceIndex = finiteClamp(view.getInt32(220, true), 100, 999, 100);
  const drivetrainIndex = finiteClamp(view.getInt32(224, true), 0, 2);
  const numCylinders = finiteClamp(view.getInt32(228, true), 0, 24);

  // Forza Horizon 4/5/6 (324+ bytes, excluding 311/331 Motorsport layouts) includes a 12-byte block at bytes 232..243
  const dashOffset =
    bytes.byteLength === 311 || bytes.byteLength === 331 ? 0 : 12;

  const speedMps = view.getFloat32(244 + dashOffset, true);
  const powerWatts = view.getFloat32(248 + dashOffset, true);
  const torqueNm = view.getFloat32(252 + dashOffset, true);

  const tireTempF = clampCorners(
    {
      fl: view.getFloat32(256 + dashOffset, true),
      fr: view.getFloat32(260 + dashOffset, true),
      rl: view.getFloat32(264 + dashOffset, true),
      rr: view.getFloat32(268 + dashOffset, true),
    },
    0,
    600
  );

  const boostPsi = finiteClamp(view.getFloat32(272 + dashOffset, true), -30, 120);

  const accelRaw = view.getUint8(303 + dashOffset);
  const brakeRaw = view.getUint8(304 + dashOffset);
  const gearRaw = view.getUint8(307 + dashOffset);
  const steerRaw = view.getInt8(308 + dashOffset);

  const elapsedSec =
    sessionStartMs !== undefined && timestampMs >= sessionStartMs
      ? (timestampMs - sessionStartMs) / 1000
      : 0;

  return {
    timestampMs,
    elapsedSec: finiteClamp(elapsedSec, 0, 86400),
    isRaceOn,
    speedMph: finiteClamp(Math.abs(speedMps) * MPS_TO_MPH, 0, 420),
    rpm,
    maxRpm,
    idleRpm,
    gear: finiteClamp(gearRaw, 0, 11),
    throttlePct: finiteClamp((accelRaw / 255) * 100, 0, 100),
    brakePct: finiteClamp((brakeRaw / 255) * 100, 0, 100),
    steerPct: finiteClamp((steerRaw / 127) * 100, -100, 100),
    powerHp: finiteClamp(Math.max(0, powerWatts) * WATTS_TO_HP, 0, 5000),
    torqueLbFt: finiteClamp(Math.max(0, torqueNm) * NM_TO_LBFT, 0, 5000),
    boostPsi,
    lateralG: finiteClamp(accelX / GRAVITY_MPS2, -6, 6),
    longitudinalG: finiteClamp(accelZ / GRAVITY_MPS2, -6, 6),
    carClassIndex,
    performanceIndex,
    drivetrainIndex,
    numCylinders,
    tireTempF,
    tireSlipRatio,
    tireSlipAngle,
    tireSlipCombined,
    suspensionTravelNorm,
  };
}

/**
 * Formats tire temperature in °F (imperial) or °C (metric).
 */
export function formatTireTemp(tempF: number, units: 'imperial' | 'metric'): string {
  if (units === 'metric') {
    const c = ((tempF - 32) * 5) / 9;
    return `${Math.round(c)}°C`;
  }
  return `${Math.round(tempF)}°F`;
}
