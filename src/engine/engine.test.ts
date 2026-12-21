import test from 'node:test';
import assert from 'node:assert/strict';
import { fromDisplayValue, toDisplayValue, formatQuantity } from './units';
import { createStarterGarage } from '../data/presets';
import { analyzeTune } from './physicsEngine';
import { generateBaselineTune } from './baselineGenerator';
import { applyTunePatches, diagnoseSymptoms } from './troubleshooter';
import { exportGarageJson, parseImportedGarageJson } from '../storage/garageStorage';

test('unit conversions round-trip accurately between imperial and metric', () => {
  const quantities = [
    { q: 'pressure' as const, val: 28.5 },
    { q: 'weight' as const, val: 3180 },
    { q: 'spring' as const, val: 650 },
    { q: 'rideHeight' as const, val: 4.5 },
    { q: 'aero' as const, val: 320 },
    { q: 'speed' as const, val: 185 },
    { q: 'power' as const, val: 740 },
    { q: 'torque' as const, val: 590 },
  ];

  for (const { q, val } of quantities) {
    const metric = toDisplayValue(val, q, 'metric');
    const back = fromDisplayValue(metric, q, 'metric');
    assert.ok(Math.abs(back - val) < 1e-6, `Round-trip failed for ${q}`);
  }

  assert.equal(formatQuantity(29.0, 'pressure', 'imperial'), '29.0 PSI');
  assert.equal(formatQuantity(29.0, 'pressure', 'metric'), '2.00 BAR');
});

test('FH6 brake balance convention: >50% Front stabilizes entry (shifts understeer), <50% Rear rotates', () => {
  const [touge] = createStarterGarage();
  const frontBiased = analyzeTune(
    touge.profile,
    { ...touge.stockTune, brakeBalance: 60 },
    touge.stockTune
  );
  const rearBiased = analyzeTune(
    touge.profile,
    { ...touge.stockTune, brakeBalance: 44 },
    touge.stockTune
  );

  assert.ok(
    frontBiased.balance.entry < rearBiased.balance.entry,
    `Expected Front bias (${frontBiased.balance.entry}) to be less oversteery than Rear bias (${rearBiased.balance.entry})`
  );
});

test('physics engine responds directionally to ARBs, Aero, and Offroad Springs', () => {
  const garage = createStarterGarage();
  const supercar = garage[1]; // S1 AWD Road Supercar
  const truck = garage[3]; // Cross Country Trophy Truck

  // Stiffening Front ARB shifts Mid-Corner toward understeer (lower value)
  const softFrontArb = analyzeTune(
    supercar.profile,
    { ...supercar.stockTune, arbFront: 16, arbRear: 32 },
    supercar.stockTune
  );
  const stiffFrontArb = analyzeTune(
    supercar.profile,
    { ...supercar.stockTune, arbFront: 46, arbRear: 16 },
    supercar.stockTune
  );
  assert.ok(stiffFrontArb.balance.mid < softFrontArb.balance.mid);

  // Increasing Aero boosts Handling and trims Speed
  const lowAero = analyzeTune(
    supercar.profile,
    { ...supercar.stockTune, aeroFront: 90, aeroRear: 120 },
    supercar.stockTune
  );
  const highAero = analyzeTune(
    supercar.profile,
    { ...supercar.stockTune, aeroFront: 320, aeroRear: 460 },
    supercar.stockTune
  );
  assert.ok(highAero.ratings.handling > lowAero.ratings.handling);
  assert.ok(highAero.ratings.speed < lowAero.ratings.speed);

  // Raising ride height + softening springs improves Offroad rating
  const slammedTruck = analyzeTune(
    truck.profile,
    {
      ...truck.stockTune,
      rideHeightFront: 7.4,
      rideHeightRear: 7.4,
      springFront: 700,
      springRear: 700,
    },
    truck.stockTune
  );
  const tallSoftTruck = analyzeTune(
    truck.profile,
    {
      ...truck.stockTune,
      rideHeightFront: 13.8,
      rideHeightRear: 13.8,
      springFront: 260,
      springRear: 250,
    },
    truck.stockTune
  );
  assert.ok(tallSoftTruck.ratings.offroad > slammedTruck.ratings.offroad);

  // All 6 ratings remain strictly within [1.0, 10.0]
  for (const val of Object.values(highAero.ratings)) {
    assert.ok(val >= 1.0 && val <= 10.0);
  }
});

test('conflict alerts engine detects critical and warning contradictions accurately', () => {
  const garage = createStarterGarage();
  const supercar = garage[1];

  const brokenTune = {
    ...supercar.stockTune,
    reboundFront: 5.0,
    bumpFront: 9.5, // Critical: Rebound < Bump
    arbFront: 60.0,
    arbRear: 8.0, // Warning: >4:1 ARB split
    brakeBalance: 35, // Critical: Extreme rear brake bias
    gears: [3.2, 2.2, 2.4, 1.4, 1.1, 0.9, 0.78], // Critical: Gear 3 >= Gear 2
  };

  const result = analyzeTune(supercar.profile, brokenTune, supercar.stockTune);
  const ids = new Set(result.alerts.map((a) => a.id));

  assert.ok(ids.has('crit-rebound-lt-bump'), 'Should detect Rebound < Bump');
  assert.ok(ids.has('crit-inverted-gear'), 'Should detect inverted gear');
  assert.ok(ids.has('crit-rear-brake-bias'), 'Should detect extreme rear brake bias');
  assert.ok(ids.has('warn-arb-split'), 'Should detect extreme FH5 ARB split');
});

test('baseline generator respects locked parts and handles 2-speed EV cleanly', () => {
  const garage = createStarterGarage();
  const touge = garage[0]; // Has aeroRear locked = false
  const ev = garage[5]; // 2-speed EV Hypercar

  const tougeStock = { ...touge.stockTune, aeroRear: 123 };
  const tougeBase = generateBaselineTune(touge.profile, tougeStock);
  assert.equal(
    tougeBase.tune.aeroRear,
    123,
    'Locked rear aero must remain untouched by Baseline Generator'
  );
  assert.ok(tougeBase.notes.length >= 1, 'Should produce driving style notes');

  const evBase = generateBaselineTune(ev.profile, ev.stockTune);
  assert.equal(evBase.tune.gears.length, 2, 'EV should preserve 2-speed gearing');
  assert.ok(
    evBase.notes.some((n) => n.title.toLowerCase().includes('ev')),
    'EV baseline should include EV torque driving note'
  );

  // Baseline tune should have zero critical alerts across all 6 starter presets
  for (const entry of garage) {
    const gen = generateBaselineTune(entry.profile, entry.stockTune);
    const analysis = analyzeTune(entry.profile, gen.tune, entry.stockTune);
    const criticals = analysis.alerts.filter((a) => a.severity === 'critical');
    assert.equal(
      criticals.length,
      0,
      `Baseline for ${entry.profile.name} produced critical alerts: ${criticals.map((c) => c.id).join(', ')}`
    );
  }
});

test('symptom troubleshooter respects locked parts and applies patches cleanly', () => {
  const garage = createStarterGarage();
  const touge = garage[0]; // aeroRear is locked

  const fixes = diagnoseSymptoms(
    ['mid_oversteer', 'exit_oversteer'],
    touge.profile,
    touge.currentTune
  );

  assert.ok(fixes.length >= 2, 'Should produce ranked fixes');
  // Must NOT recommend changing aeroRear since it is locked
  assert.ok(
    !fixes.some((f) => f.patches.some((p) => p.field === 'aeroRear')),
    'Troubleshooter must skip locked rear aero'
  );

  const patched = applyTunePatches(touge.currentTune, fixes[0].patches);
  const firstPatch = fixes[0].patches[0];
  assert.equal(
    (patched as unknown as Record<string, number>)[firstPatch.field],
    firstPatch.toValue
  );
});

test('garage JSON export and import validates and preserves cars', () => {
  const starter = createStarterGarage();
  const json = exportGarageJson(starter);
  const parsed = parseImportedGarageJson(json);
  assert.equal(parsed.ok, true);
  if (parsed.ok) {
    assert.equal(parsed.cars.length, 6);
    assert.equal(parsed.cars[5].profile.gearCount, 2);
  }

  const bad = parseImportedGarageJson('{"invalid": true}');
  assert.equal(bad.ok, false);
});
