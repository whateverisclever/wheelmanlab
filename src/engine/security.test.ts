import test from 'node:test';
import assert from 'node:assert/strict';
import { clamp, computeTuneBounds, createStockTune, normalizeTuneForProfile } from './bounds';
import {
  applyTelemetryCalibrationToEntry,
  getTelemetryCalibration,
  parseCatalogPackJson,
  sanitizeCatalogEntry,
  sanitizeTelemetryCalibrationMap,
} from './catalogEngine';
import {
  generateBridgeScriptSource,
  sanitizeAllowedOrigin,
} from './bridgeScriptGenerator';
import { isAllowedLoopbackWsUrl } from './telemetryBridge';
import { buildTuneShareUrl, decodeTuneShareCode } from './tuneShareCode';
import {
  parseImportedGarageJson,
  sanitizeChangeLog,
  sanitizeDynoHistory,
  sanitizeSavedSessions,
} from '../storage/garageStorage';
import { createStarterGarage } from '../data/presets';
import { CatalogCarEntry, TuneSettings } from '../types/tuning';

test('Security PoC 1: clamp and normalizeTuneForProfile block non-finite strings and strip smuggled properties', () => {
  const starter = createStarterGarage()[0];

  assert.equal(clamp(undefined as unknown as number, 15, 55), 15);
  assert.equal(clamp('malicious' as unknown as number, 15, 55), 15);
  assert.equal(clamp(NaN, 15, 55), 15);
  assert.equal(clamp(Infinity, 15, 55), 55);
  assert.equal(clamp(-Infinity, 15, 55), 15);

  const maliciousBackup = JSON.stringify({
    cars: [
      {
        profile: {
          ...starter.profile,
          id: '__proto__',
          catalogId: 'constructor',
          name: 'Crafted\u0000\u001FCar',
        },
        stockTune: starter.stockTune,
        currentTune: {
          ...starter.currentTune,
          tirePressureFront: 'hacked',
          springFront: null,
          gears: ['oops', NaN, 2.5, Infinity],
          evilSmuggledPayload: 'should-not-persist',
        },
      },
    ],
  });

  const res = parseImportedGarageJson(maliciousBackup);
  assert.equal(res.ok, true);
  if (!res.ok) return;

  const imported = res.cars[0];
  assert.notEqual(imported.profile.id, '__proto__');
  assert.equal(imported.profile.catalogId, undefined);
  assert.equal(imported.profile.name, 'CraftedCar');
  assert.ok(Number.isFinite(imported.currentTune.tirePressureFront));
  assert.ok(Number.isFinite(imported.currentTune.springFront));
  assert.ok(imported.currentTune.gears.every((g) => Number.isFinite(g)));
  assert.equal('evilSmuggledPayload' in imported.currentTune, false);

  const rebuilt = normalizeTuneForProfile(
    { ...(starter.currentTune as TuneSettings), extraHiddenKey: 123 } as unknown as TuneSettings,
    starter.profile
  );
  assert.equal('extraHiddenKey' in rebuilt, false);
});

test('Security PoC 2: catalog and calibration lookups block Object.prototype property collisions', () => {
  const craftedPack = JSON.stringify({
    cars: [
      {
        id: 'toString',
        year: 2024,
        make: 'Test',
        model: 'ProtoCollision',
        weightLbs: 3000,
      },
      {
        id: 'constructor',
        year: 2024,
        make: 'Test',
        model: 'CtorCollision',
        weightLbs: 3100,
      },
    ],
  });

  const parsed = parseCatalogPackJson(craftedPack);
  assert.equal(parsed.ok, true);
  if (!parsed.ok) return;

  assert.notEqual(parsed.cars[0].id, 'toString');
  assert.notEqual(parsed.cars[1].id, 'constructor');

  const sanitizedDirect = sanitizeCatalogEntry(
    { id: 'valueOf', year: 2024, make: 'Test', model: 'Direct', weightLbs: 2900 },
    'pack',
    'fallback-safe-id'
  );
  assert.ok(sanitizedDirect);
  assert.equal(sanitizedDirect.id, 'fallback-safe-id');

  const calMap = sanitizeTelemetryCalibrationMap({
    toString: { redlineRpm: 9000, peakPowerRpm: 8000, gearCount: 6, updatedAt: 1 },
    constructor: { redlineRpm: 9000, peakPowerRpm: 8000, gearCount: 6, updatedAt: 1 },
    'valid-car-1': { redlineRpm: 8400, peakPowerRpm: 7600, gearCount: 6, updatedAt: 123 },
  });

  assert.equal(getTelemetryCalibration(calMap, 'toString'), null);
  assert.equal(getTelemetryCalibration(calMap, 'constructor'), null);
  assert.equal(getTelemetryCalibration(calMap, 'hasOwnProperty'), null);
  assert.equal(getTelemetryCalibration(calMap, 'valid-car-1')?.redlineRpm, 8400);

  const fakeProtoEntry: CatalogCarEntry = {
    ...parsed.cars[0],
    id: 'toString',
  };
  const applied = applyTelemetryCalibrationToEntry(fakeProtoEntry, calMap);
  assert.equal(applied.isTelemetryCalibrated, false);
  assert.ok(Number.isFinite(applied.redlineRpm));
});

test('Security PoC 3: local bridge rejects malformed origins and includes DNS-rebinding & backpressure guards', () => {
  assert.equal(sanitizeAllowedOrigin('https://wheelmanlab.com'), 'https://wheelmanlab.com');
  assert.equal(sanitizeAllowedOrigin('http://localhost:3000'), 'http://localhost:3000');
  assert.equal(sanitizeAllowedOrigin('https://example.com:99999'), null);
  assert.equal(sanitizeAllowedOrigin('https://..'), null);
  assert.equal(sanitizeAllowedOrigin('https://evil.com/path'), null);
  assert.equal(sanitizeAllowedOrigin('https://user:pass@evil.com'), null);
  assert.equal(sanitizeAllowedOrigin('http://evil.com:3000'), null);
  assert.equal(sanitizeAllowedOrigin("https://evil.com');process.exit(1);//"), null);

  const src = generateBridgeScriptSource({ udpPort: 9995, wsPort: 9996 }, 'https://wheelmanlab.com');
  assert.ok(src.includes('ALLOWED_HOSTS'));
  assert.ok(src.includes('isLoopbackRemote(socket.remoteAddress)'));
  assert.ok(src.includes("wsVersion !== '13'"));
  assert.ok(src.includes('server.maxConnections = 8'));
  assert.ok(src.includes('MAX_OUTBOUND_BUFFER_BYTES'));
  assert.ok(src.includes("socket.on('error'"));
});

test('Security PoC 4: loopback WebSocket URLs and share URLs block unsafe schemes, queries, and inverted bounds', () => {
  assert.equal(isAllowedLoopbackWsUrl('ws://127.0.0.1:9996'), true);
  assert.equal(isAllowedLoopbackWsUrl('ws://127.0.0.1:9996/?token=1'), false);
  assert.equal(isAllowedLoopbackWsUrl('ws://127.0.0.1:9996/#hash'), false);
  assert.equal(isAllowedLoopbackWsUrl('ws://evil.com:9996'), false);
  assert.equal(isAllowedLoopbackWsUrl('wss://127.0.0.1:9996'), false);

  assert.ok(
    buildTuneShareUrl('javascript:alert(1)', 'WML1-abc').startsWith('https://wheelmanlab.com/?tune=')
  );
  assert.ok(
    buildTuneShareUrl('null', 'WML1-abc').startsWith('https://wheelmanlab.com/?tune=')
  );
  assert.equal(
    buildTuneShareUrl('https://wheelmanlab.com/', 'WML1-abc'),
    'https://wheelmanlab.com/?tune=WML1-abc'
  );

  // Oversized array payload inside WML1- code is rejected cleanly
  const oversized =
    'WML1-' +
    Buffer.from(
      JSON.stringify({ v: 1, n: 'Test', p: Array(25).fill(1), t: Array(27).fill(1), g: [2.5] })
    ).toString('base64url');
  assert.equal(decodeTuneShareCode(oversized).ok, false);

  // Storage sanitizers strip control chars and dangerous prototype IDs
  const starter = createStarterGarage()[0];
  const dyno = sanitizeDynoHistory([{ id: '__proto__', label: 'Pull\u0007#1', curve: [] }]);
  assert.notEqual(dyno[0].id, '__proto__');
  assert.equal(dyno[0].label, 'Pull#1');

  const sess = sanitizeSavedSessions(
    [{ id: 'constructor', label: 'Run\u0000A', points: [] }],
    starter.profile,
    starter.currentTune
  );
  assert.notEqual(sess[0].id, 'constructor');
  assert.equal(sess[0].label, 'RunA');

  const chg = sanitizeChangeLog(
    [
      {
        id: 'toString',
        summary: 'Fix\u001FOversteer',
        previousTune: starter.stockTune,
        appliedTune: starter.currentTune,
      },
    ],
    starter.profile
  );
  assert.notEqual(chg[0].id, 'toString');
  assert.equal(chg[0].summary, 'FixOversteer');

  // Inverted custom bounds recover safely with min < max
  const invertedProfile = {
    ...starter.profile,
    customBoundsEnabled: true,
    customBounds: {
      springFront: { min: 900, max: 200 },
      rideHeightFront: { min: 7.0, max: 4.0 },
    },
  };
  const safeBounds = computeTuneBounds(invertedProfile);
  assert.ok(safeBounds.springFront.max > safeBounds.springFront.min);
  assert.ok(safeBounds.rideHeightFront.max > safeBounds.rideHeightFront.min);
  const safeStock = createStockTune(invertedProfile);
  assert.ok(Number.isFinite(safeStock.springFront));
});
