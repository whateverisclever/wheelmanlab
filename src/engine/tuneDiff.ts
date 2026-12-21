import {
  CarProfile,
  TuneDiffItem,
  TuneSettings,
  TuningCategory,
  UnitSystem,
} from '../types/tuning';
import { formatQuantity, QuantityType } from './units';

interface DiffFieldDef {
  field: keyof TuneSettings;
  category: TuningCategory;
  label: string;
  quantity: QuantityType;
  tolerance: number;
  applies?: (profile: CarProfile) => boolean;
}

const SCALAR_DIFF_FIELDS: DiffFieldDef[] = [
  { field: 'tirePressureFront', category: 'tires', label: 'Front Tire Pressure', quantity: 'pressure', tolerance: 0.05 },
  { field: 'tirePressureRear', category: 'tires', label: 'Rear Tire Pressure', quantity: 'pressure', tolerance: 0.05 },
  { field: 'finalDrive', category: 'gearing', label: 'Final Drive', quantity: 'ratio', tolerance: 0.005 },
  { field: 'camberFront', category: 'alignment', label: 'Front Camber', quantity: 'angle', tolerance: 0.05 },
  { field: 'camberRear', category: 'alignment', label: 'Rear Camber', quantity: 'angle', tolerance: 0.05 },
  { field: 'toeFront', category: 'alignment', label: 'Front Toe', quantity: 'angle', tolerance: 0.05 },
  { field: 'toeRear', category: 'alignment', label: 'Rear Toe', quantity: 'angle', tolerance: 0.05 },
  { field: 'casterFront', category: 'alignment', label: 'Front Caster', quantity: 'angle', tolerance: 0.05 },
  { field: 'arbFront', category: 'arbs', label: 'Front ARB', quantity: 'stiffness', tolerance: 0.05 },
  { field: 'arbRear', category: 'arbs', label: 'Rear ARB', quantity: 'stiffness', tolerance: 0.05 },
  { field: 'springFront', category: 'springs', label: 'Front Springs', quantity: 'spring', tolerance: 0.5 },
  { field: 'springRear', category: 'springs', label: 'Rear Springs', quantity: 'spring', tolerance: 0.5 },
  { field: 'rideHeightFront', category: 'springs', label: 'Front Ride Height', quantity: 'rideHeight', tolerance: 0.05 },
  { field: 'rideHeightRear', category: 'springs', label: 'Rear Ride Height', quantity: 'rideHeight', tolerance: 0.05 },
  { field: 'reboundFront', category: 'damping', label: 'Front Rebound', quantity: 'stiffness', tolerance: 0.05 },
  { field: 'reboundRear', category: 'damping', label: 'Rear Rebound', quantity: 'stiffness', tolerance: 0.05 },
  { field: 'bumpFront', category: 'damping', label: 'Front Bump', quantity: 'stiffness', tolerance: 0.05 },
  { field: 'bumpRear', category: 'damping', label: 'Rear Bump', quantity: 'stiffness', tolerance: 0.05 },
  { field: 'aeroFront', category: 'aero', label: 'Front Downforce', quantity: 'aero', tolerance: 0.5 },
  { field: 'aeroRear', category: 'aero', label: 'Rear Downforce', quantity: 'aero', tolerance: 0.5 },
  { field: 'brakeBalance', category: 'brake', label: 'Brake Balance', quantity: 'percent', tolerance: 0.5 },
  { field: 'brakePressure', category: 'brake', label: 'Brake Pressure', quantity: 'percent', tolerance: 0.5 },
  {
    field: 'diffFrontAccel',
    category: 'differential',
    label: 'Front Diff Accel',
    quantity: 'percent',
    tolerance: 0.5,
    applies: (p) => p.drivetrain === 'FWD' || p.drivetrain === 'AWD',
  },
  {
    field: 'diffFrontDecel',
    category: 'differential',
    label: 'Front Diff Decel',
    quantity: 'percent',
    tolerance: 0.5,
    applies: (p) => p.drivetrain === 'FWD' || p.drivetrain === 'AWD',
  },
  {
    field: 'diffRearAccel',
    category: 'differential',
    label: 'Rear Diff Accel',
    quantity: 'percent',
    tolerance: 0.5,
    applies: (p) => p.drivetrain === 'RWD' || p.drivetrain === 'AWD',
  },
  {
    field: 'diffRearDecel',
    category: 'differential',
    label: 'Rear Diff Decel',
    quantity: 'percent',
    tolerance: 0.5,
    applies: (p) => p.drivetrain === 'RWD' || p.drivetrain === 'AWD',
  },
  {
    field: 'diffCenterBalance',
    category: 'differential',
    label: 'Center Diff Balance',
    quantity: 'percent',
    tolerance: 0.5,
    applies: (p) => p.drivetrain === 'AWD',
  },
];

/**
 * Computes a clean, unit-formatted slider-by-slider diff between any two tunes
 * for Baseline/Troubleshooter Change Logs and Saved Driving Session comparisons.
 */
export function computeTuneDiffs(
  fromTune: TuneSettings,
  toTune: TuneSettings,
  profile: CarProfile,
  units: UnitSystem
): TuneDiffItem[] {
  const diffs: TuneDiffItem[] = [];

  for (const def of SCALAR_DIFF_FIELDS) {
    if (def.applies && !def.applies(profile)) continue;
    const fromVal = fromTune[def.field];
    const toVal = toTune[def.field];
    if (typeof fromVal !== 'number' || typeof toVal !== 'number') continue;
    if (Math.abs(toVal - fromVal) > def.tolerance) {
      diffs.push({
        key: String(def.field),
        category: def.category,
        label: def.label,
        fromFormatted: formatQuantity(fromVal, def.quantity, units),
        toFormatted: formatQuantity(toVal, def.quantity, units),
        deltaRaw: Number((toVal - fromVal).toFixed(3)),
      });
    }
  }

  const maxGears = Math.min(profile.gearCount, fromTune.gears.length, toTune.gears.length);
  for (let i = 0; i < maxGears; i++) {
    const f = fromTune.gears[i];
    const t = toTune.gears[i];
    if (Math.abs(t - f) > 0.005) {
      diffs.push({
        key: `gear-${i}`,
        category: 'gearing',
        label: `Gear ${i + 1}`,
        fromFormatted: formatQuantity(f, 'ratio', units),
        toFormatted: formatQuantity(t, 'ratio', units),
        deltaRaw: Number((t - f).toFixed(3)),
      });
    }
  }

  return diffs;
}
