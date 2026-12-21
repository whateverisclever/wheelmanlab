import {
  AdjustableParts,
  AeroUpgradeTier,
  ArbUpgradeTier,
  BrakeUpgradeTier,
  CarProfile,
  DiffUpgradeTier,
  EffectivePartUnlocks,
  SuspensionType,
  TransmissionUpgradeTier,
  UpgradeTiers,
} from '../types/tuning';

export const SUSPENSION_TIERS: readonly SuspensionType[] = [
  'Stock',
  'Street',
  'Sport',
  'Race',
  'Rally',
  'Drift',
  'Offroad',
];

export const ARB_TIERS: readonly ArbUpgradeTier[] = ['Stock', 'Street', 'Sport', 'Race'];
export const TRANSMISSION_TIERS: readonly TransmissionUpgradeTier[] = [
  'Stock',
  'Street',
  'Sport',
  'Race',
];
export const BRAKE_TIERS: readonly BrakeUpgradeTier[] = ['Stock', 'Street', 'Sport', 'Race'];
export const DIFF_TIERS: readonly DiffUpgradeTier[] = [
  'Stock',
  'Sport',
  'Race',
  'Rally',
  'Drift',
  'Offroad',
];
export const AERO_TIERS: readonly AeroUpgradeTier[] = ['Stock', 'Forza'];

const ADJUSTABLE_SUSPENSION_TIERS = new Set<SuspensionType>([
  'Race',
  'Rally',
  'Drift',
  'Offroad',
]);

const FULL_DIFF_TIERS = new Set<DiffUpgradeTier>([
  'Race',
  'Rally',
  'Drift',
  'Offroad',
]);

/**
 * Infers authentic Forza Horizon 6 upgrade tiers for legacy saved profiles that
 * only persisted boolean `adjustableParts` + `suspensionType`.
 */
export function inferUpgradeTiers(profile: CarProfile): UpgradeTiers {
  const existing = profile.upgradeTiers;
  const parts = profile.adjustableParts;

  const suspension: SuspensionType = existing?.suspension
    ? existing.suspension
    : parts.suspension
    ? ADJUSTABLE_SUSPENSION_TIERS.has(profile.suspensionType)
      ? profile.suspensionType
      : 'Race'
    : ADJUSTABLE_SUSPENSION_TIERS.has(profile.suspensionType)
    ? 'Sport'
    : profile.suspensionType;

  const arbs: ArbUpgradeTier =
    existing?.arbs ?? (parts.arbs ? 'Race' : 'Stock');

  const transmission: TransmissionUpgradeTier =
    existing?.transmission ?? (parts.gearing ? 'Race' : 'Stock');

  const brakes: BrakeUpgradeTier =
    existing?.brakes ?? (parts.brakes ? 'Race' : 'Stock');

  const diff: DiffUpgradeTier =
    existing?.diff ??
    (parts.diff
      ? profile.discipline === 'dirt_rally'
        ? 'Rally'
        : profile.discipline === 'drift'
        ? 'Drift'
        : profile.discipline === 'cross_country'
        ? 'Offroad'
        : 'Race'
      : 'Stock');

  const aeroFront: AeroUpgradeTier =
    existing?.aeroFront ?? (parts.aeroFront ? 'Forza' : 'Stock');

  const aeroRear: AeroUpgradeTier =
    existing?.aeroRear ?? (parts.aeroRear ? 'Forza' : 'Stock');

  return {
    suspension,
    arbs,
    transmission,
    brakes,
    diff,
    aeroFront,
    aeroRear,
  };
}

/**
 * Synchronizes legacy boolean `adjustableParts` from granular FH6 upgrade tiers
 * so WML1 share codes, older JSON consumers, and existing physics helpers remain aligned.
 */
export function deriveAdjustablePartsFromTiers(tiers: UpgradeTiers): AdjustableParts {
  return {
    suspension: ADJUSTABLE_SUSPENSION_TIERS.has(tiers.suspension),
    arbs: tiers.arbs === 'Race',
    gearing: tiers.transmission === 'Sport' || tiers.transmission === 'Race',
    aeroFront: tiers.aeroFront === 'Forza',
    aeroRear: tiers.aeroRear === 'Forza',
    brakes: tiers.brakes === 'Race',
    diff: tiers.diff !== 'Stock',
  };
}

/**
 * Single source of truth for Forza Horizon 6 tuning unlock rules:
 * - Sport Transmission unlocks Final Drive ONLY (individual gears stay locked)
 * - Race Transmission unlocks Final Drive + Individual Gears
 * - Street / Sport Suspension keeps Alignment, Springs, Ride Height & Damping locked
 * - Race / Rally / Drift / Offroad Suspension unlocks Alignment, Springs, Ride Height & Damping
 * - Sport Differential unlocks Axle Accel/Decel while keeping AWD Center Balance locked
 * - Race / Rally / Drift / Offroad Differential unlocks all diff sliders including AWD Center
 */
export function getEffectivePartUnlocks(profile: CarProfile): EffectivePartUnlocks {
  const tiers = inferUpgradeTiers(profile);
  const suspUnlocked = ADJUSTABLE_SUSPENSION_TIERS.has(tiers.suspension);
  return {
    alignment: suspUnlocked,
    springs: suspUnlocked,
    damping: suspUnlocked,
    arbs: tiers.arbs === 'Race',
    finalDrive: tiers.transmission === 'Sport' || tiers.transmission === 'Race',
    individualGears: tiers.transmission === 'Race',
    aeroFront: tiers.aeroFront === 'Forza',
    aeroRear: tiers.aeroRear === 'Forza',
    brakes: tiers.brakes === 'Race',
    diffAxles: tiers.diff !== 'Stock',
    diffCenter: FULL_DIFF_TIERS.has(tiers.diff),
  };
}

export function describeTransmissionUnlock(tier: TransmissionUpgradeTier): string {
  switch (tier) {
    case 'Race':
      return 'Final Drive + All Gears';
    case 'Sport':
      return 'Final Drive Only';
    default:
      return 'Locked';
  }
}

export function describeDiffUnlock(tier: DiffUpgradeTier, isAwd: boolean): string {
  if (tier === 'Stock') return 'Locked';
  if (tier === 'Sport') return isAwd ? 'Axles Only (Center Locked)' : 'Accel / Decel';
  return isAwd ? 'Full Diff + Center Split' : 'Full Accel / Decel';
}
