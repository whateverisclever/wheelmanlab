import { UnitSystem } from '../types/tuning';

export const PSI_TO_BAR = 0.0689476;
export const LBS_TO_KG = 0.45359237;
export const LBIN_TO_NMM = 0.175126835;
export const IN_TO_CM = 2.54;
export const MPH_TO_KMH = 1.609344;
export const HP_TO_KW = 0.745699872;
export const LBFT_TO_NM = 1.35581795;

export type QuantityType =
  | 'pressure'
  | 'weight'
  | 'spring'
  | 'rideHeight'
  | 'aero'
  | 'speed'
  | 'power'
  | 'torque'
  | 'angle'
  | 'percent'
  | 'ratio'
  | 'stiffness';

export function toDisplayValue(
  canonicalImperial: number,
  quantity: QuantityType,
  units: UnitSystem
): number {
  if (units === 'imperial') return canonicalImperial;
  switch (quantity) {
    case 'pressure':
      return canonicalImperial * PSI_TO_BAR;
    case 'weight':
    case 'aero':
      return canonicalImperial * LBS_TO_KG;
    case 'spring':
      return canonicalImperial * LBIN_TO_NMM;
    case 'rideHeight':
      return canonicalImperial * IN_TO_CM;
    case 'speed':
      return canonicalImperial * MPH_TO_KMH;
    case 'power':
      return canonicalImperial * HP_TO_KW;
    case 'torque':
      return canonicalImperial * LBFT_TO_NM;
    default:
      return canonicalImperial;
  }
}

export function fromDisplayValue(
  displayValue: number,
  quantity: QuantityType,
  units: UnitSystem
): number {
  if (units === 'imperial') return displayValue;
  switch (quantity) {
    case 'pressure':
      return displayValue / PSI_TO_BAR;
    case 'weight':
    case 'aero':
      return displayValue / LBS_TO_KG;
    case 'spring':
      return displayValue / LBIN_TO_NMM;
    case 'rideHeight':
      return displayValue / IN_TO_CM;
    case 'speed':
      return displayValue / MPH_TO_KMH;
    case 'power':
      return displayValue / HP_TO_KW;
    case 'torque':
      return displayValue / LBFT_TO_NM;
    default:
      return displayValue;
  }
}

export function getUnitLabel(quantity: QuantityType, units: UnitSystem): string {
  switch (quantity) {
    case 'pressure':
      return units === 'imperial' ? 'PSI' : 'BAR';
    case 'weight':
      return units === 'imperial' ? 'lbs' : 'kg';
    case 'aero':
      return units === 'imperial' ? 'lbs' : 'kgf';
    case 'spring':
      return units === 'imperial' ? 'lb/in' : 'N/mm';
    case 'rideHeight':
      return units === 'imperial' ? 'in' : 'cm';
    case 'speed':
      return units === 'imperial' ? 'MPH' : 'KM/H';
    case 'power':
      return units === 'imperial' ? 'HP' : 'kW';
    case 'torque':
      return units === 'imperial' ? 'lb-ft' : 'Nm';
    case 'angle':
      return '°';
    case 'percent':
      return '%';
    case 'ratio':
      return ':1';
    case 'stiffness':
      return '';
  }
}

export function getPrecision(quantity: QuantityType, units: UnitSystem): number {
  switch (quantity) {
    case 'pressure':
      return units === 'imperial' ? 1 : 2;
    case 'weight':
    case 'aero':
    case 'speed':
    case 'power':
    case 'torque':
      return 0;
    case 'spring':
      return units === 'imperial' ? 0 : 1;
    case 'rideHeight':
      return 1;
    case 'angle':
      return 1;
    case 'percent':
      return 0;
    case 'ratio':
      return 2;
    case 'stiffness':
      return 1;
  }
}

export function formatQuantity(
  canonicalImperial: number,
  quantity: QuantityType,
  units: UnitSystem,
  includeUnit = true
): string {
  const val = toDisplayValue(canonicalImperial, quantity, units);
  const dec = getPrecision(quantity, units);
  const formatted = val.toFixed(dec);
  if (!includeUnit) return formatted;
  const label = getUnitLabel(quantity, units);
  if (!label) return formatted;
  if (label === '°' || label === '%' || label === ':1') {
    return `${formatted}${label}`;
  }
  return `${formatted} ${label}`;
}

export function formatDelta(
  deltaCanonical: number,
  quantity: QuantityType,
  units: UnitSystem
): string {
  const val = toDisplayValue(deltaCanonical, quantity, units);
  const dec = getPrecision(quantity, units);
  const sign = val > 0 ? '+' : '';
  const label = getUnitLabel(quantity, units);
  const num = `${sign}${val.toFixed(dec)}`;
  if (!label) return num;
  if (label === '°' || label === '%' || label === ':1') {
    return `${num}${label}`;
  }
  return `${num} ${label}`;
}
