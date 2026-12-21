import {
  CarProfile,
  DISCIPLINE_META,
  TuneSettings,
  TuningCategory,
  UnitSystem,
} from '../types/tuning';
import { clamp, computeTuneBounds } from './bounds';
import { getEffectivePartUnlocks } from './upgradeTiers';
import { formatQuantity } from './units';

export interface SheetRow {
  label: string;
  value: string;
  hint?: string;
  locked?: boolean;
}

function sliderPctHint(
  val: number,
  min: number,
  max: number,
  showHint: boolean
): string | undefined {
  if (!showHint || max <= min) return undefined;
  const pct = Math.round(clamp(((val - min) / (max - min)) * 100, 0, 100));
  return `~${pct}% slider`;
}

export interface SheetSection {
  id: TuningCategory;
  title: string;
  locked: boolean;
  rows: SheetRow[];
}

export function buildFh6TuningSheet(
  profile: CarProfile,
  tune: TuneSettings,
  units: UnitSystem
): SheetSection[] {
  const unlocks = getEffectivePartUnlocks(profile);
  const parts = {
    suspension: unlocks.springs,
    arbs: unlocks.arbs,
    gearing: unlocks.finalDrive,
    aeroFront: unlocks.aeroFront,
    aeroRear: unlocks.aeroRear,
    brakes: unlocks.brakes,
    diff: unlocks.diffAxles,
  };
  const bounds = computeTuneBounds(profile);
  const showSliderHints = !profile.customBoundsEnabled;

  const gearRows: SheetRow[] = [
    {
      label: 'Final Drive',
      value: formatQuantity(tune.finalDrive, 'ratio', units),
      locked: !unlocks.finalDrive,
    },
    ...tune.gears.slice(0, profile.gearCount).map((ratio, idx) => ({
      label: `Gear ${idx + 1}`,
      value: formatQuantity(ratio, 'ratio', units),
      locked: !unlocks.individualGears,
    })),
  ];

  const diffRows: SheetRow[] = [];
  if (profile.drivetrain === 'FWD' || profile.drivetrain === 'AWD') {
    diffRows.push(
      { label: 'Front Acceleration', value: `${Math.round(tune.diffFrontAccel)}%`, locked: !unlocks.diffAxles },
      { label: 'Front Deceleration', value: `${Math.round(tune.diffFrontDecel)}%`, locked: !unlocks.diffAxles }
    );
  }
  if (profile.drivetrain === 'RWD' || profile.drivetrain === 'AWD') {
    diffRows.push(
      { label: 'Rear Acceleration', value: `${Math.round(tune.diffRearAccel)}%`, locked: !unlocks.diffAxles },
      { label: 'Rear Deceleration', value: `${Math.round(tune.diffRearDecel)}%`, locked: !unlocks.diffAxles }
    );
  }
  if (profile.drivetrain === 'AWD') {
    diffRows.push({
      label: 'Center Balance',
      value: `${Math.round(tune.diffCenterBalance)}% Rear`,
      locked: !unlocks.diffCenter,
    });
  }

  return [
    {
      id: 'tires',
      title: '1. Tires',
      locked: false,
      rows: [
        { label: 'Front Pressure', value: formatQuantity(tune.tirePressureFront, 'pressure', units) },
        { label: 'Rear Pressure', value: formatQuantity(tune.tirePressureRear, 'pressure', units) },
      ],
    },
    {
      id: 'gearing',
      title: '2. Gearing',
      locked: !unlocks.finalDrive,
      rows: gearRows,
    },
    {
      id: 'alignment',
      title: '3. Alignment',
      locked: !unlocks.alignment,
      rows: [
        { label: 'Front Camber', value: `${tune.camberFront.toFixed(1)}°`, locked: !unlocks.alignment },
        { label: 'Rear Camber', value: `${tune.camberRear.toFixed(1)}°`, locked: !unlocks.alignment },
        { label: 'Front Toe', value: `${tune.toeFront >= 0 ? '+' : ''}${tune.toeFront.toFixed(1)}°`, locked: !unlocks.alignment },
        { label: 'Rear Toe', value: `${tune.toeRear >= 0 ? '+' : ''}${tune.toeRear.toFixed(1)}°`, locked: !unlocks.alignment },
        { label: 'Front Caster', value: `${tune.casterFront.toFixed(1)}°`, locked: !unlocks.alignment },
      ],
    },
    {
      id: 'arbs',
      title: '4. Antiroll Bars',
      locked: !parts.arbs,
      rows: [
        { label: 'Front ARB', value: tune.arbFront.toFixed(1), locked: !parts.arbs },
        { label: 'Rear ARB', value: tune.arbRear.toFixed(1), locked: !parts.arbs },
      ],
    },
    {
      id: 'springs',
      title: '5. Springs',
      locked: !parts.suspension,
      rows: [
        {
          label: 'Front Springs',
          value: formatQuantity(tune.springFront, 'spring', units),
          hint: sliderPctHint(
            tune.springFront,
            bounds.springFront.min,
            bounds.springFront.max,
            showSliderHints && parts.suspension
          ),
          locked: !parts.suspension,
        },
        {
          label: 'Rear Springs',
          value: formatQuantity(tune.springRear, 'spring', units),
          hint: sliderPctHint(
            tune.springRear,
            bounds.springRear.min,
            bounds.springRear.max,
            showSliderHints && parts.suspension
          ),
          locked: !parts.suspension,
        },
        {
          label: 'Front Ride Height',
          value: formatQuantity(tune.rideHeightFront, 'rideHeight', units),
          hint: sliderPctHint(
            tune.rideHeightFront,
            bounds.rideHeightFront.min,
            bounds.rideHeightFront.max,
            showSliderHints && parts.suspension
          ),
          locked: !parts.suspension,
        },
        {
          label: 'Rear Ride Height',
          value: formatQuantity(tune.rideHeightRear, 'rideHeight', units),
          hint: sliderPctHint(
            tune.rideHeightRear,
            bounds.rideHeightRear.min,
            bounds.rideHeightRear.max,
            showSliderHints && parts.suspension
          ),
          locked: !parts.suspension,
        },
      ],
    },
    {
      id: 'damping',
      title: '6. Damping',
      locked: !parts.suspension,
      rows: [
        { label: 'Front Rebound', value: tune.reboundFront.toFixed(1), locked: !parts.suspension },
        { label: 'Rear Rebound', value: tune.reboundRear.toFixed(1), locked: !parts.suspension },
        { label: 'Front Bump', value: tune.bumpFront.toFixed(1), locked: !parts.suspension },
        { label: 'Rear Bump', value: tune.bumpRear.toFixed(1), locked: !parts.suspension },
      ],
    },
    {
      id: 'aero',
      title: '7. Aero',
      locked: !parts.aeroFront && !parts.aeroRear,
      rows: [
        {
          label: 'Front Downforce',
          value: parts.aeroFront ? formatQuantity(tune.aeroFront, 'aero', units) : 'Locked (Stock)',
          hint: sliderPctHint(
            tune.aeroFront,
            bounds.aeroFront.min,
            bounds.aeroFront.max,
            showSliderHints && parts.aeroFront
          ),
          locked: !parts.aeroFront,
        },
        {
          label: 'Rear Downforce',
          value: parts.aeroRear ? formatQuantity(tune.aeroRear, 'aero', units) : 'Locked (Stock)',
          hint: sliderPctHint(
            tune.aeroRear,
            bounds.aeroRear.min,
            bounds.aeroRear.max,
            showSliderHints && parts.aeroRear
          ),
          locked: !parts.aeroRear,
        },
      ],
    },
    {
      id: 'brake',
      title: '8. Brake',
      locked: !parts.brakes,
      rows: [
        { label: 'Braking Force Balance', value: `${Math.round(tune.brakeBalance)}% Front (FH6)`, locked: !parts.brakes },
        { label: 'Braking Force Pressure', value: `${Math.round(tune.brakePressure)}%`, locked: !parts.brakes },
      ],
    },
    {
      id: 'differential',
      title: '9. Differential',
      locked: !parts.diff,
      rows: diffRows,
    },
  ];
}

export function formatFh6SheetAsText(
  profile: CarProfile,
  tune: TuneSettings,
  units: UnitSystem,
  shareCode?: string
): string {
  const sections = buildFh6TuningSheet(profile, tune, units);
  const lines: string[] = [
    `WheelMan Lab — FH6 Setup Sheet (${units === 'imperial' ? 'IMP' : 'MET'})`,
    `[${profile.carClass}] ${profile.name} | ${DISCIPLINE_META[profile.discipline].label} | ${profile.drivetrain} | ${formatQuantity(profile.weightLbs, 'weight', units)} | ${formatQuantity(profile.horsepower, 'power', units)}`,
    '------------------------------------------------------------',
  ];

  for (const sec of sections) {
    lines.push(sec.locked ? `${sec.title} [LOCKED / STOCK]` : sec.title);
    for (const row of sec.rows) {
      if (row.locked) {
        lines.push(`  ${row.label}: Locked`);
      } else {
        lines.push(
          row.hint
            ? `  ${row.label}: ${row.value} (${row.hint})`
            : `  ${row.label}: ${row.value}`
        );
      }
    }
  }

  if (shareCode) {
    lines.push('------------------------------------------------------------');
    lines.push(`WheelMan Tune Code: ${shareCode}`);
  }

  return lines.join('\n');
}
