import test from 'node:test';
import assert from 'node:assert/strict';
import { VERIFIED_FH6_CAR_CATALOG, VERIFIED_FH6_CAR_TYPES } from '../data/fh6CarCatalog';
import {
  FH6_TUNE_STEPS,
  createStockTune,
  normalizeTuneForProfile,
  snapToStep,
} from './bounds';
import { generateBaselineTune } from './baselineGenerator';
import { diagnoseSymptoms } from './troubleshooter';
import {
  applyTelemetryCalibrationToEntry,
  catalogEntryToGarageCar,
  deriveCatalogDefaultUpgradeTiers,
  filterCatalogEntries,
  getTelemetryCalibrationKey,
  sanitizeTelemetryCalibrationMap,
  sanitizeTelemetryCalibrationRecord,
} from './catalogEngine';
import { BLUEPRINT_REGISTRY } from './blueprintRegistry';
import { CarClass, CarProfile, Discipline, Drivetrain, TuneSettings } from '../types/tuning';

function isMultipleOf(val: number, step: number): boolean {
  const scaled = val / step;
  return Math.abs(scaled - Math.round(scaled)) < 1e-6;
}

function assertValidFh6Increments(tune: TuneSettings, label: string): void {
  assert.ok(
    isMultipleOf(tune.tirePressureFront, FH6_TUNE_STEPS.tirePressure),
    `${label}: tirePressureFront=${tune.tirePressureFront} must be a 0.5 PSI multiple`
  );
  assert.ok(
    isMultipleOf(tune.tirePressureRear, FH6_TUNE_STEPS.tirePressure),
    `${label}: tirePressureRear=${tune.tirePressureRear} must be a 0.5 PSI multiple`
  );
  assert.ok(
    isMultipleOf(tune.finalDrive, FH6_TUNE_STEPS.finalDrive),
    `${label}: finalDrive=${tune.finalDrive} must be a 0.01 multiple`
  );
  for (let i = 0; i < tune.gears.length; i++) {
    assert.ok(
      isMultipleOf(tune.gears[i], FH6_TUNE_STEPS.gear),
      `${label}: gear[${i}]=${tune.gears[i]} must be a 0.01 multiple`
    );
  }
  for (const k of ['camberFront', 'camberRear', 'toeFront', 'toeRear', 'casterFront'] as const) {
    assert.ok(
      isMultipleOf(tune[k], FH6_TUNE_STEPS.camber),
      `${label}: ${k}=${tune[k]} must be a 0.1 multiple`
    );
  }
  for (const k of ['arbFront', 'arbRear'] as const) {
    assert.ok(
      isMultipleOf(tune[k], FH6_TUNE_STEPS.arb),
      `${label}: ${k}=${tune[k]} must be a 0.1 multiple`
    );
  }
  for (const k of ['springFront', 'springRear'] as const) {
    assert.ok(
      isMultipleOf(tune[k], FH6_TUNE_STEPS.spring),
      `${label}: ${k}=${tune[k]} must be an integer (1 lb/in)`
    );
  }
  for (const k of ['rideHeightFront', 'rideHeightRear'] as const) {
    assert.ok(
      isMultipleOf(tune[k], FH6_TUNE_STEPS.rideHeight),
      `${label}: ${k}=${tune[k]} must be a 0.1 multiple`
    );
  }
  for (const k of ['reboundFront', 'reboundRear', 'bumpFront', 'bumpRear'] as const) {
    assert.ok(
      isMultipleOf(tune[k], FH6_TUNE_STEPS.damping),
      `${label}: ${k}=${tune[k]} must be a 0.1 multiple`
    );
  }
  for (const k of ['aeroFront', 'aeroRear'] as const) {
    assert.ok(
      isMultipleOf(tune[k], FH6_TUNE_STEPS.aero),
      `${label}: ${k}=${tune[k]} must be an integer (1 lb)`
    );
  }
  for (const k of [
    'brakeBalance',
    'brakePressure',
    'diffFrontAccel',
    'diffFrontDecel',
    'diffRearAccel',
    'diffRearDecel',
    'diffCenterBalance',
  ] as const) {
    assert.ok(
      isMultipleOf(tune[k], FH6_TUNE_STEPS.brake),
      `${label}: ${k}=${tune[k]} must be a 1% integer`
    );
  }
}

test('v1.6: snapToStep enforces exact FH6 increments', () => {
  assert.equal(snapToStep(26.7, 0.5), 26.5);
  assert.equal(snapToStep(26.8, 0.5), 27.0);
  assert.equal(snapToStep(28.25, 0.5), 28.5);
  assert.equal(snapToStep(32.44, 0.1), 32.4);
  assert.equal(snapToStep(642.6, 1), 643);
  assert.equal(snapToStep(3.456, 0.01), 3.46);
});

test('v1.6: Baseline Generator & Troubleshooter strictly produce valid FH6 increments across all 7 disciplines', () => {
  const disciplines: Discipline[] = [
    'road',
    'street_touge',
    'high_speed',
    'dirt_rally',
    'cross_country',
    'drift',
    'drag',
  ];
  const classes: CarClass[] = ['D', 'A', 'S2', 'R'];
  const drivetrains: Drivetrain[] = ['FWD', 'RWD', 'AWD'];

  for (const discipline of disciplines) {
    for (const carClass of classes) {
      for (const drivetrain of drivetrains) {
        const profile: CarProfile = {
          id: `test-${discipline}-${carClass}-${drivetrain}`,
          name: 'Test Vehicle',
          carClass,
          discipline,
          weightLbs: 3100,
          frontWeightPct: drivetrain === 'FWD' ? 62 : drivetrain === 'AWD' ? 55 : 51,
          drivetrain,
          powertrain: 'ICE',
          horsepower: carClass === 'R' ? 950 : carClass === 'S2' ? 750 : carClass === 'A' ? 450 : 180,
          torqueLbFt: carClass === 'R' ? 700 : carClass === 'S2' ? 580 : carClass === 'A' ? 380 : 150,
          redlineRpm: 7800,
          peakPowerRpm: 7000,
          gearCount: 6,
          tireCompound: discipline === 'dirt_rally' ? 'Rally' : discipline === 'cross_country' ? 'Offroad' : 'Sport',
          suspensionType: 'Race',
          adjustableParts: {
            suspension: true,
            arbs: true,
            gearing: true,
            aeroFront: true,
            aeroRear: true,
            brakes: true,
            diff: true,
          },
          customBoundsEnabled: false,
        };
        const baseline = generateBaselineTune(profile, createStockTune(profile), 'controller');
        assertValidFh6Increments(baseline.tune, `${discipline}/${carClass}/${drivetrain}`);
      }
    }
  }

  // Dirty decimal normalization + Troubleshooter patch snapping
  const sampleProfile = catalogEntryToGarageCar(VERIFIED_FH6_CAR_CATALOG[0]).profile;
  sampleProfile.adjustableParts = {
    suspension: true,
    arbs: true,
    gearing: true,
    aeroFront: true,
    aeroRear: true,
    brakes: true,
    diff: true,
  };
  sampleProfile.upgradeTiers = {
    suspension: 'Race',
    arbs: 'Race',
    transmission: 'Race',
    brakes: 'Race',
    diff: 'Race',
    aeroFront: 'Forza',
    aeroRear: 'Forza',
  };
  const dirty = createStockTune(sampleProfile);
  dirty.tirePressureFront = 26.7;
  dirty.tirePressureRear = 27.3;
  dirty.arbFront = 24.47;
  dirty.springFront = 512.8;
  const normalized = normalizeTuneForProfile(dirty, sampleProfile);
  assert.equal(normalized.tirePressureFront, 26.5);
  assert.equal(normalized.tirePressureRear, 27.5);
  assert.equal(normalized.arbFront, 24.5);
  assert.equal(normalized.springFront, 513);

  const fixes = diagnoseSymptoms(['mid_understeer', 'exit_oversteer', 'entry_lockup'], sampleProfile, normalized);
  for (const fix of fixes) {
    for (const p of fix.patches) {
      if (p.field === 'tirePressureFront' || p.field === 'tirePressureRear') {
        assert.ok(isMultipleOf(p.toValue, 0.5), `Troubleshooter ${p.field}=${p.toValue} must snap to 0.5 PSI`);
      }
      if (p.field === 'arbFront' || p.field === 'arbRear') {
        assert.ok(isMultipleOf(p.toValue, 0.1), `Troubleshooter ${p.field}=${p.toValue} must snap to 0.1`);
      }
      if (p.field === 'springFront' || p.field === 'springRear') {
        assert.ok(isMultipleOf(p.toValue, 1), `Troubleshooter ${p.field}=${p.toValue} must snap to 1 lb/in`);
      }
    }
  }
});

test('v1.7: Full 690-car merged FH6 catalog integrity, 621 verified + 69 estimated split, and CSV cleanups', () => {
  assert.equal(VERIFIED_FH6_CAR_CATALOG.length, 690);
  assert.ok(VERIFIED_FH6_CAR_TYPES.length >= 35);

  const idSet = new Set<string>();
  const nameKeySet = new Set<string>();
  let fullVerifiedCount = 0;
  let estimatedCount = 0;

  for (const car of VERIFIED_FH6_CAR_CATALOG) {
    assert.ok(!idSet.has(car.id), `Duplicate catalog ID: ${car.id}`);
    idSet.add(car.id);

    const nameKey = `${car.year}|${car.make}|${car.model}`;
    assert.ok(!nameKeySet.has(nameKey), `Duplicate Year+Make+Model: ${nameKey}`);
    nameKeySet.add(nameKey);

    assert.ok(car.weightLbs >= 250 && car.weightLbs <= 18000, `${car.id} weight out of range: ${car.weightLbs}`);
    assert.ok(car.frontWeightPct >= 30 && car.frontWeightPct <= 70, `${car.id} weight % out of range: ${car.frontWeightPct}`);
    assert.ok(car.horsepower >= 3 && car.horsepower <= 3500, `${car.id} HP out of range: ${car.horsepower}`);
    assert.ok(car.torqueLbFt >= 4 && car.torqueLbFt <= 3500, `${car.id} torque out of range: ${car.torqueLbFt}`);
    assert.ok(car.redlineRpm >= 2000 && car.redlineRpm <= 25000, `${car.id} redline out of range: ${car.redlineRpm}`);
    assert.ok(car.peakPowerRpm >= 1500 && car.peakPowerRpm <= car.redlineRpm, `${car.id} peak RPM > redline`);
    assert.ok(car.gearCount >= 1 && car.gearCount <= 10, `${car.id} gear count out of range`);
    assert.ok(typeof car.carType === 'string' && car.carType.length > 0, `${car.id} missing carType`);

    if (car.rpmGearsDerived) {
      estimatedCount++;
    } else {
      fullVerifiedCount++;
      assert.ok(car.stockTireLabel && car.stockTireLabel.length > 0, `${car.id} missing stockTireLabel`);
      assert.ok(car.frontTireSize && car.frontTireSize.length > 0, `${car.id} missing frontTireSize`);
      assert.ok(car.rearTireSize && car.rearTireSize.length > 0, `${car.id} missing rearTireSize`);
      assert.ok(car.stockSuspensionLabel && car.stockSuspensionLabel.length > 0, `${car.id} missing stockSuspensionLabel`);
    }
  }

  assert.equal(fullVerifiedCount, 621);
  assert.equal(estimatedCount, 69);

  // Deduplicated 1996 Nissan NISMO 400R appears exactly once (retained ManteoMax-only car)
  const nismo400r = VERIFIED_FH6_CAR_CATALOG.filter(
    (c) => c.year === 1996 && /400R/i.test(`${c.make} ${c.model}`)
  );
  assert.equal(nismo400r.length, 1);
  assert.equal(nismo400r[0].rpmGearsDerived, true);

  // Fixed 2019 Hennessey VelociRaptor 6X6 weight split (97% -> 57%)
  const velociRaptor = VERIFIED_FH6_CAR_CATALOG.find(
    (c) => c.make === 'Hennessey' && /VelociRaptor 6X6/i.test(c.model)
  );
  assert.ok(velociRaptor, 'VelociRaptor 6X6 must exist');
  assert.equal(velociRaptor.frontWeightPct, 57);
  assert.equal(velociRaptor.rpmGearsDerived, false);

  // Duplicate GR GT Prototype (ID 4263) excluded while main 2025 GR GT Prototype exists
  assert.equal(
    VERIFIED_FH6_CAR_CATALOG.some((c) => /ID 4263/i.test(c.model)),
    false
  );
  const grGt = VERIFIED_FH6_CAR_CATALOG.filter(
    (c) => c.make === 'GR' && /GT Prototype/i.test(c.model)
  );
  assert.equal(grGt.length, 1);

  // 7 unique ForzaGarage special variants included with full FH6 verified specs
  const tougeTrueno = VERIFIED_FH6_CAR_CATALOG.find(
    (c) => c.make === 'Toyota' && /Touge Edition/i.test(c.model)
  );
  assert.ok(tougeTrueno);
  assert.equal(tougeTrueno.rpmGearsDerived, false);
  assert.equal(tougeTrueno.redlineRpm, 7700);
  assert.equal(tougeTrueno.stockTireLabel, 'Road');
  assert.equal(tougeTrueno.frontTireSize, '185/60 R14');

  // Extreme FH6 verified RPMs preserved without clamping (Unimog 2600 RPM & IONIQ 5 N 21000 RPM)
  const unimog = VERIFIED_FH6_CAR_CATALOG.find((c) => /Unimog U5023/i.test(c.model));
  assert.ok(unimog);
  assert.equal(unimog.redlineRpm, 2600);
  assert.equal(unimog.peakPowerRpm, 2300);
  assert.equal(unimog.gearCount, 8);

  const ioniq5n = VERIFIED_FH6_CAR_CATALOG.find((c) => /IONIQ 5 N/i.test(c.model));
  assert.ok(ioniq5n);
  assert.equal(ioniq5n.redlineRpm, 21000);
  assert.equal(ioniq5n.peakPowerRpm, 6600);
  assert.equal(ioniq5n.gearCount, 1);
  const ioniqGarage = catalogEntryToGarageCar(ioniq5n);
  assert.equal(ioniqGarage.profile.redlineRpm, 21000);
  assert.equal(ioniqGarage.profile.stockSuspensionLabel, 'Street Spring and Dampers');
  assert.equal(ioniqGarage.profile.frontTireSize, '275/35 R21');

  // Unreleased Legends Island DLC rows safely skipped
  assert.equal(
    VERIFIED_FH6_CAR_CATALOG.some((c) => c.make === 'Yangwang' && c.model === 'U9'),
    false
  );
  assert.equal(
    VERIFIED_FH6_CAR_CATALOG.some((c) => c.make === 'Maserati' && c.model === 'MCXtrema'),
    false
  );

  // Complete-stat blank-class cars included cleanly
  const machE = VERIFIED_FH6_CAR_CATALOG.find((c) => /Mach-E 1400/i.test(c.model));
  assert.ok(machE);
  assert.equal(machE.carClass, 'S1');
  assert.equal(machE.powertrain, 'EV');

  const hiluxAt38 = VERIFIED_FH6_CAR_CATALOG.find((c) => /AT38/i.test(c.model));
  assert.ok(hiluxAt38);
  assert.equal(hiluxAt38.carClass, 'D');

  // R Class vehicles present with Stock PI
  const rClassCars = VERIFIED_FH6_CAR_CATALOG.filter((c) => c.carClass === 'R');
  assert.ok(rClassCars.length >= 30);
  const valkyrie = rClassCars.find((c) => c.make === 'Aston Martin' && c.model === 'Valkyrie');
  assert.ok(valkyrie);
  assert.equal(valkyrie.stockPi, 924);

  // Car Type filtering works cleanly
  const driftFiltered = filterCatalogEntries(VERIFIED_FH6_CAR_CATALOG, {
    query: '',
    source: 'verified',
    carClass: 'all',
    drivetrain: 'all',
    bodyStyle: 'all',
    carType: 'Drift Cars',
  });
  assert.ok(driftFiltered.length >= 15);
  assert.ok(driftFiltered.every((c) => c.carType === 'Drift Cars'));
});

test('v1.7: Standard showroom catalog cars default to Stock upgrade tiers while carrying verified factory hardware specs', () => {
  const gr86 = VERIFIED_FH6_CAR_CATALOG.find(
    (c) => c.make === 'Toyota' && /\bGR86\b/i.test(c.model)
  );
  assert.ok(gr86, 'Toyota GR86 must be in catalog');
  assert.equal(gr86.blueprintId, 'toyota-gt86');
  assert.equal(gr86.rpmGearsDerived, false);
  assert.equal(gr86.redlineRpm, 7500);
  assert.equal(gr86.peakPowerRpm, 7000);
  assert.equal(gr86.gearCount, 6);
  assert.equal(gr86.stockTireLabel, 'Sport');
  assert.equal(gr86.frontTireSize, '215/45 R17');
  assert.equal(gr86.stockSuspensionLabel, 'Street Spring and Dampers');

  const gr86Garage = catalogEntryToGarageCar(gr86);
  assert.deepEqual(gr86Garage.profile.upgradeTiers, {
    suspension: 'Stock',
    arbs: 'Stock',
    transmission: 'Stock',
    brakes: 'Stock',
    diff: 'Stock',
    aeroFront: 'Stock',
    aeroRear: 'Stock',
  });
  assert.equal(gr86Garage.profile.adjustableParts.suspension, false);
  assert.equal(gr86Garage.profile.adjustableParts.arbs, false);
  assert.equal(gr86Garage.profile.adjustableParts.gearing, false);
  assert.equal(gr86Garage.profile.catalogId, gr86.id);
  assert.equal(gr86Garage.profile.stockTireLabel, 'Sport');
  assert.equal(gr86Garage.profile.frontTireSize, '215/45 R17');
  assert.equal(gr86Garage.profile.stockSuspensionLabel, 'Street Spring and Dampers');

  // Showroom Porsche 911 GT3 RS carries Race Spring & Dampers factory spec while still defaulting upgrade tiers to Stock
  const gt3rs = VERIFIED_FH6_CAR_CATALOG.find(
    (c) => c.year === 2023 && c.make === 'Porsche' && /911 GT3 RS/i.test(c.model)
  );
  assert.ok(gt3rs);
  assert.equal(gt3rs.stockSuspensionLabel, 'Race Spring and Dampers');
  const gt3rsGarage = catalogEntryToGarageCar(gt3rs);
  assert.equal(gt3rsGarage.profile.upgradeTiers?.suspension, 'Stock');
  assert.equal(gt3rsGarage.profile.stockSuspensionLabel, 'Race Spring and Dampers');

  // Forza Edition car gets pre-installed competition tiers
  const feCar = VERIFIED_FH6_CAR_CATALOG.find((c) => /Forza Edition/i.test(c.model));
  assert.ok(feCar);
  const feTiers = deriveCatalogDefaultUpgradeTiers(feCar);
  assert.notEqual(feTiers.suspension, 'Stock');
  assert.equal(feTiers.arbs, 'Race');
  assert.equal(feTiers.transmission, 'Race');

  // Formula Drift car gets Drift suspension & Drift diff
  const fdCar = VERIFIED_FH6_CAR_CATALOG.find((c) => c.make === 'Formula Drift');
  assert.ok(fdCar);
  const fdTiers = deriveCatalogDefaultUpgradeTiers(fdCar);
  assert.equal(fdTiers.suspension, 'Drift');
  assert.equal(fdTiers.diff, 'Drift');
});

test('v1.6: Permanent Telemetry Calibration sanitizes, overlays catalog entries, and binds on Garage load', () => {
  const cleanRec = sanitizeTelemetryCalibrationRecord({
    redlineRpm: 8450,
    peakPowerRpm: 9999, // exceeds redline -> must clamp to redline
    gearCount: 7,
    updatedAt: 1700000000000,
  });
  assert.ok(cleanRec);
  assert.equal(cleanRec.redlineRpm, 8450);
  assert.equal(cleanRec.peakPowerRpm, 8450);
  assert.equal(cleanRec.gearCount, 7);

  // Strip prototype pollution keys
  const rawMap = JSON.parse(
    '{"__proto__":{"redlineRpm":9000,"peakPowerRpm":8000,"gearCount":6},"test-car":{"redlineRpm":8200,"peakPowerRpm":7600,"gearCount":6}}'
  );
  const cleanMap = sanitizeTelemetryCalibrationMap(rawMap);
  assert.equal(Object.prototype.hasOwnProperty.call(cleanMap, '__proto__'), false);
  assert.equal(cleanMap['test-car']?.redlineRpm, 8200);

  const sampleCar = VERIFIED_FH6_CAR_CATALOG[0];
  const overlaid = applyTelemetryCalibrationToEntry(sampleCar, {
    [sampleCar.id]: cleanRec,
  });
  assert.equal(overlaid.isTelemetryCalibrated, true);
  assert.equal(overlaid.rpmGearsDerived, false);
  assert.equal(overlaid.redlineRpm, 8450);
  assert.equal(overlaid.gearCount, 7);

  const garageCar = catalogEntryToGarageCar(sampleCar, cleanRec);
  assert.equal(garageCar.profile.redlineRpm, 8450);
  assert.equal(garageCar.profile.gearCount, 7);
  assert.equal(getTelemetryCalibrationKey(garageCar.profile), sampleCar.id);
});

test('v1.6: All 4 vehicle blueprint packs keep Springs strut tower anchors safely below hood line', () => {
  for (const pack of Object.values(BLUEPRINT_REGISTRY)) {
    assert.ok(
      pack.side.strutTopFrontY >= 0.43,
      `${pack.id}: strutTopFrontY=${pack.side.strutTopFrontY} too high (risks hood clipping)`
    );
    assert.ok(
      pack.side.strutTopRearY >= 0.40,
      `${pack.id}: strutTopRearY=${pack.side.strutTopRearY} too high`
    );
  }
});
