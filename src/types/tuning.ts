export type CarClass = 'D' | 'C' | 'B' | 'A' | 'S1' | 'S2' | 'R' | 'X';

export const CAR_CLASSES_ORDERED: readonly CarClass[] = [
  'D',
  'C',
  'B',
  'A',
  'S1',
  'S2',
  'R',
  'X',
];

export const CAR_CLASS_PI_RANGE: Record<CarClass, string> = {
  D: '100–400',
  C: '401–500',
  B: '501–600',
  A: '601–700',
  S1: '701–800',
  S2: '801–900',
  R: '901–998',
  X: '999',
};

export type BodyStyle = 'coupe' | 'hatchback' | 'supercar' | 'truck';

export const BODY_STYLE_META: Record<BodyStyle, { label: string; shortLabel: string }> = {
  coupe: { label: 'Sport Coupe / Sedan', shortLabel: 'Coupe' },
  hatchback: { label: 'Hot Hatch / Rally Compact', shortLabel: 'Hatch' },
  supercar: { label: 'Mid-Engine Supercar / GT', shortLabel: 'Supercar' },
  truck: { label: 'Trophy Truck / Offroad SUV', shortLabel: 'Truck' },
};

export type CatalogSource = 'verified' | 'template' | 'pack';

export type Discipline =
  | 'road'
  | 'street_touge'
  | 'high_speed'
  | 'dirt_rally'
  | 'cross_country'
  | 'drift'
  | 'drag';

export type Drivetrain = 'RWD' | 'FWD' | 'AWD';
export type Powertrain = 'ICE' | 'EV';

export type TireCompound =
  | 'Stock'
  | 'Street'
  | 'Sport'
  | 'Semi-Slick'
  | 'Slick'
  | 'Rally'
  | 'Offroad'
  | 'Drift'
  | 'Drag'
  | 'Snow';

export type SuspensionType =
  | 'Stock'
  | 'Street'
  | 'Sport'
  | 'Race'
  | 'Rally'
  | 'Drift'
  | 'Offroad';

export type ArbUpgradeTier = 'Stock' | 'Street' | 'Sport' | 'Race';
export type TransmissionUpgradeTier = 'Stock' | 'Street' | 'Sport' | 'Race';
export type BrakeUpgradeTier = 'Stock' | 'Street' | 'Sport' | 'Race';
export type DiffUpgradeTier = 'Stock' | 'Sport' | 'Race' | 'Rally' | 'Drift' | 'Offroad';
export type AeroUpgradeTier = 'Stock' | 'Forza';
export type TrackLength = 'short' | 'balanced' | 'long';

export interface UpgradeTiers {
  suspension: SuspensionType;
  arbs: ArbUpgradeTier;
  transmission: TransmissionUpgradeTier;
  brakes: BrakeUpgradeTier;
  diff: DiffUpgradeTier;
  aeroFront: AeroUpgradeTier;
  aeroRear: AeroUpgradeTier;
}

export interface EffectivePartUnlocks {
  alignment: boolean;
  springs: boolean;
  damping: boolean;
  arbs: boolean;
  finalDrive: boolean;
  individualGears: boolean;
  aeroFront: boolean;
  aeroRear: boolean;
  brakes: boolean;
  diffAxles: boolean;
  diffCenter: boolean;
}

export type UnitSystem = 'imperial' | 'metric';
export type ViewMode = 'simple' | 'pro' | 'rating';
export type LanguageCode = 'en' | 'zh-CN' | 'ja' | 'es' | 'de' | 'fr';
export type InputDevice = 'controller' | 'wheel';

export type WorkspaceTab =
  | 'studio'
  | 'baseline'
  | 'troubleshooter'
  | 'telemetry'
  | 'comparison'
  | 'garage'
  | 'settings';

export type ImportMode = 'merge' | 'replace';

export interface BridgeSettings {
  wsPort: number;
  udpPort: number;
}

export interface FourCornerValues {
  fl: number;
  fr: number;
  rl: number;
  rr: number;
}

export interface LiveTelemetrySample {
  timestampMs: number;
  elapsedSec: number;
  isRaceOn: boolean;
  speedMph: number;
  rpm: number;
  maxRpm: number;
  idleRpm: number;
  gear: number; // 0 = R, 1..10 = forward, 11 = N
  throttlePct: number; // 0-100
  brakePct: number; // 0-100
  steerPct: number; // -100 to +100
  powerHp: number;
  torqueLbFt: number;
  boostPsi: number;
  lateralG: number;
  longitudinalG: number;
  carClassIndex: number; // 0=D..6=X
  performanceIndex: number; // 100..999
  drivetrainIndex: number; // 0=FWD, 1=RWD, 2=AWD
  numCylinders: number; // 0 = EV
  tireTempF: FourCornerValues;
  tireSlipRatio: FourCornerValues;
  tireSlipAngle: FourCornerValues;
  tireSlipCombined: FourCornerValues;
  suspensionTravelNorm: FourCornerValues; // 0..1
}

export interface DynoPoint {
  rpm: number;
  hp: number;
  torqueLbFt: number;
}

export interface SavedDynoRun {
  id: string;
  label: string;
  savedAt: number;
  peakHp: number;
  peakTorqueLbFt: number;
  peakPowerRpm: number;
  redlineRpm: number;
  gearCount: number;
  inefficiencyCount: number;
  curve: DynoPoint[];
}

export interface SessionSummaryPoint {
  elapsedSec: number;
  speedMph: number;
  frontSlip: number;
  rearSlip: number;
  maxSuspTravel: number; // 0..1
  avgTireTempF: number;
}

export interface InefficiencyCounts {
  understeer: number;
  wheelspin: number;
  brake_lockup: number;
  bottoming_out: number;
  shift_timing: number;
}

export interface SavedDrivingSession {
  id: string;
  label: string;
  savedAt: number;
  durationSec: number;
  sampleCount: number;
  peakSpeedMph: number;
  avgTireTempF: number;
  inefficiencyCounts: InefficiencyCounts;
  totalInefficiencies: number;
  points: SessionSummaryPoint[];
  tuneSnapshot: TuneSettings;
}

export interface TuneDiffItem {
  key: string;
  category: TuningCategory;
  label: string;
  fromFormatted: string;
  toFormatted: string;
  deltaRaw: number;
}

export interface TuneChangeRecord {
  id: string;
  timestamp: number;
  source: 'baseline' | 'troubleshooter';
  summary: string;
  previousTune: TuneSettings;
  appliedTune: TuneSettings;
  changedCount: number;
}

export type InefficiencyType =
  | 'understeer'
  | 'wheelspin'
  | 'brake_lockup'
  | 'bottoming_out'
  | 'shift_timing';

export interface InefficiencyEvent {
  id: string;
  type: InefficiencyType;
  elapsedSec: number;
  severity: 'high' | 'medium';
  speedMph: number;
  rpm: number;
  gear: number;
  metricValue: string;
  mappedSymptomId: string;
}

export interface TelemetryAutofillPatch {
  carClass?: CarClass;
  drivetrain?: Drivetrain;
  powertrain?: Powertrain;
  horsepower?: number;
  torqueLbFt?: number;
  redlineRpm?: number;
  peakPowerRpm?: number;
  gearCount?: number;
}

export type TuningCategory =
  | 'tires'
  | 'gearing'
  | 'alignment'
  | 'arbs'
  | 'springs'
  | 'damping'
  | 'aero'
  | 'brake'
  | 'differential';

export interface AdjustableParts {
  suspension: boolean;
  arbs: boolean;
  gearing: boolean;
  aeroFront: boolean;
  aeroRear: boolean;
  brakes: boolean;
  diff: boolean;
}

export interface RangeBound {
  min: number;
  max: number;
}

export interface TuneBounds {
  springFront: RangeBound; // lb/in (canonical imperial)
  springRear: RangeBound; // lb/in
  rideHeightFront: RangeBound; // inches
  rideHeightRear: RangeBound; // inches
  aeroFront: RangeBound; // lbs
  aeroRear: RangeBound; // lbs
}

export interface TuneSettings {
  // 1. Tires (PSI)
  tirePressureFront: number;
  tirePressureRear: number;

  // 2. Gearing
  finalDrive: number;
  gears: number[]; // length 1..10

  // 3. Alignment (degrees)
  camberFront: number;
  camberRear: number;
  toeFront: number;
  toeRear: number;
  casterFront: number;

  // 4. Antiroll Bars (1.0 - 65.0)
  arbFront: number;
  arbRear: number;

  // 5. Springs (lb/in) & Ride Height (in)
  springFront: number;
  springRear: number;
  rideHeightFront: number;
  rideHeightRear: number;

  // 6. Damping (1.0 - 20.0)
  reboundFront: number;
  reboundRear: number;
  bumpFront: number;
  bumpRear: number;

  // 7. Aero (lbs)
  aeroFront: number;
  aeroRear: number;

  // 8. Brake (% - FH6 fixed convention: >50% shifts braking force to Front)
  brakeBalance: number;
  brakePressure: number;

  // 9. Differential (%)
  diffFrontAccel: number;
  diffFrontDecel: number;
  diffRearAccel: number;
  diffRearDecel: number;
  diffCenterBalance: number; // 0% Front <-> 100% Rear
}

export type FactorySpecTier =
  | 'stock'
  | 'forza_edition'
  | 'drift'
  | 'rally'
  | 'offroad'
  | 'track_race';

export interface TelemetryCalibrationRecord {
  redlineRpm: number;
  peakPowerRpm: number;
  gearCount: number;
  updatedAt: number;
}

export type TelemetryCalibrationMap = Record<string, TelemetryCalibrationRecord>;

export interface CarProfile {
  id: string;
  catalogId?: string;
  name: string;
  carClass: CarClass;
  stockPi?: number;
  carType?: string;
  discipline: Discipline;
  trackLength?: TrackLength;
  bodyStyle?: BodyStyle;
  blueprintId?: string;
  weightLbs: number;
  frontWeightPct: number; // 30 - 70
  drivetrain: Drivetrain;
  powertrain: Powertrain;
  horsepower: number;
  torqueLbFt: number;
  redlineRpm: number;
  peakPowerRpm: number;
  gearCount: number; // 1 - 10
  tireCompound: TireCompound;
  stockTireLabel?: string;
  frontTireSize?: string;
  rearTireSize?: string;
  suspensionType: SuspensionType;
  stockSuspensionLabel?: string;
  adjustableParts: AdjustableParts;
  upgradeTiers?: UpgradeTiers;
  customBoundsEnabled: boolean;
  customBounds?: Partial<TuneBounds>;
}

export interface CatalogCarEntry {
  id: string;
  year: number;
  make: string;
  model: string;
  bodyStyle: BodyStyle;
  blueprintId?: string;
  carClass: CarClass;
  stockPi?: number;
  carType?: string;
  factorySpec?: FactorySpecTier;
  hasFactoryAero?: boolean;
  rpmGearsDerived?: boolean;
  defaultDiscipline: Discipline;
  weightLbs: number;
  frontWeightPct: number;
  drivetrain: Drivetrain;
  powertrain: Powertrain;
  horsepower: number;
  torqueLbFt: number;
  redlineRpm: number;
  peakPowerRpm: number;
  gearCount: number;
  tireCompound: TireCompound;
  stockTireLabel?: string;
  frontTireSize?: string;
  rearTireSize?: string;
  suspensionType: SuspensionType;
  stockSuspensionLabel?: string;
  source: CatalogSource;
  notes?: string;
  upgradeTiers?: UpgradeTiers;
  customBoundsEnabled?: boolean;
  customBounds?: Partial<TuneBounds>;
}

export interface GarageCarEntry {
  profile: CarProfile;
  stockTune: TuneSettings;
  currentTune: TuneSettings;
  checkpointTune: TuneSettings;
  updatedAt: number;
  autofillNeedsReview?: boolean;
  dynoHistory?: SavedDynoRun[];
  savedSessions?: SavedDrivingSession[];
  changeLog?: TuneChangeRecord[];
}

export interface PerformanceRatings {
  speed: number;
  handling: number;
  acceleration: number;
  launch: number;
  braking: number;
  offroad: number;
}

export interface CorneringBalance {
  entry: number; // -100 (Heavy Understeer) to +100 (Heavy Oversteer)
  mid: number;
  exit: number;
}

export interface GearCurvePoint {
  gear: number;
  ratio: number;
  minSpeedMph: number;
  maxSpeedMph: number;
  shiftDropRpm: number;
  isInverted: boolean;
}

export interface CategoryScore {
  id: string;
  label: string;
  score: number; // 0-100
  stockScore: number; // 0-100
  summary: string;
}

export type AlertSeverity = 'critical' | 'warning' | 'tip';

export interface ConflictAlert {
  id: string;
  severity: AlertSeverity;
  title: string;
  description: string;
  category: TuningCategory;
  targetFields: string[];
}

export interface ProMetrics {
  mechanicalBalance: number; // 0.00 - 1.00 (FH6 target ~0.55-0.65)
  aeroBalance: number; // 0.00 - 1.00 (FH6 target ~0.40-0.50)
  naturalFreqFrontHz: number;
  naturalFreqRearHz: number;
  bumpReboundRatioFrontPct: number;
  bumpReboundRatioRearPct: number;
  rollStiffnessFrontPct: number;
  estimatedTopSpeedMph: number;
  gearSpacingEfficiencyPct: number;
  contactPatchFrontPct: number;
  contactPatchRearPct: number;
  bottomingRiskPct: number;
}

export interface PhysicsAnalysis {
  balance: CorneringBalance;
  ratings: PerformanceRatings;
  stockRatings: PerformanceRatings;
  overallScore: number; // 0-100
  stockOverallScore: number; // 0-100
  grade: 'S' | 'A' | 'B' | 'C' | 'D';
  stockGrade: 'S' | 'A' | 'B' | 'C' | 'D';
  categoryScores: CategoryScore[];
  pro: ProMetrics;
  gearCurve: GearCurvePoint[];
  alerts: ConflictAlert[];
  plainEnglishSummary: string;
  balanceVerdict: {
    entry: string;
    mid: string;
    exit: string;
  };
}

export interface DrivingNote {
  title: string;
  detail: string;
}

export interface BaselineResult {
  tune: TuneSettings;
  notes: DrivingNote[];
  summary: string;
}

export type SymptomPhase = 'entry' | 'mid' | 'exit' | 'bumps' | 'straight';

export interface SymptomDefinition {
  id: string;
  phase: SymptomPhase;
  label: string;
  description: string;
}

export interface TunePatch {
  field: keyof TuneSettings;
  gearIndex?: number;
  fromValue: number;
  toValue: number;
}

export interface RankedFix {
  id: string;
  category: TuningCategory;
  title: string;
  recommendation: string;
  impact: 'High' | 'Medium' | 'Fine-Tune';
  tradeOff: string;
  patches: TunePatch[];
}

export type TelemetryMode = 'simulated' | 'live-udp-ws';

export interface TelemetryFrame {
  mode: TelemetryMode;
  connected: boolean;
  timestamp: number;
  analysis: PhysicsAnalysis;
}

export interface TelemetrySourceAdapter {
  readonly mode: TelemetryMode;
  evaluate(
    profile: CarProfile,
    currentTune: TuneSettings,
    stockTune: TuneSettings
  ): TelemetryFrame;
}

export const DISCIPLINE_META: Record<
  Discipline,
  { label: string; shortLabel: string; description: string }
> = {
  road: {
    label: 'Road Racing',
    shortLabel: 'Road',
    description: 'Balanced circuit asphalt grip, crisp apex stability, and consistent braking.',
  },
  street_touge: {
    label: 'Street / Touge',
    shortLabel: 'Touge',
    description: 'Tight technical corners, uneven public roads, agile turn-in, and compliance.',
  },
  high_speed: {
    label: 'High-Speed / Wangan',
    shortLabel: 'Wangan',
    description: 'High-speed stability, low-drag aero balance, and long top-end gearing.',
  },
  dirt_rally: {
    label: 'Dirt / Rally',
    shortLabel: 'Rally',
    description: 'Mixed gravel and tarmac grip, compliant travel, and predictable rotation.',
  },
  cross_country: {
    label: 'Cross Country',
    shortLabel: 'Cross Country',
    description: 'High ground clearance, jump landing absorption, and deep-terrain stability.',
  },
  drift: {
    label: 'Drift',
    shortLabel: 'Drift',
    description: 'Sustained angle control, strong front bite, and predictable rear breakaway.',
  },
  drag: {
    label: 'Drag',
    shortLabel: 'Drag',
    description: 'Maximum launch traction, rearward squat transfer, and tight sprint ratios.',
  },
};

export const TRACK_LENGTH_META: Record<
  TrackLength,
  { label: string; shortLabel: string; description: string }
> = {
  short: {
    label: 'Short / Technical',
    shortLabel: 'Short',
    description: 'Tighter gear spacing and stronger mid-range acceleration for twisty or short circuits.',
  },
  balanced: {
    label: 'Balanced (All-Round)',
    shortLabel: 'Balanced',
    description: 'Reachable class-appropriate top speed with versatile acceleration for mixed tracks.',
  },
  long: {
    label: 'Long / High-Speed',
    shortLabel: 'Long',
    description: 'Taller gearing and trimmed drag aero for long straights and high-speed sprints.',
  },
};

export const TUNING_TABS: { id: TuningCategory; label: string; shortLabel: string }[] = [
  { id: 'tires', label: 'Tires', shortLabel: 'Tires' },
  { id: 'gearing', label: 'Gearing', shortLabel: 'Gearing' },
  { id: 'alignment', label: 'Alignment', shortLabel: 'Align' },
  { id: 'arbs', label: 'Antiroll Bars', shortLabel: 'ARBs' },
  { id: 'springs', label: 'Springs', shortLabel: 'Springs' },
  { id: 'damping', label: 'Damping', shortLabel: 'Damping' },
  { id: 'aero', label: 'Aero', shortLabel: 'Aero' },
  { id: 'brake', label: 'Brake', shortLabel: 'Brake' },
  { id: 'differential', label: 'Differential', shortLabel: 'Diff' },
];
