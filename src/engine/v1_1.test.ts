import test from 'node:test';
import assert from 'node:assert/strict';
import dgram from 'node:dgram';
import fs from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import http from 'node:http';
import crypto from 'node:crypto';
import { spawn } from 'node:child_process';
import { createStarterGarage } from '../data/presets';
import {
  BLUEPRINT_REGISTRY,
  VALID_BLUEPRINT_IDS,
  projectFrontBlueprint,
  projectSideBlueprint,
  projectTopBlueprint,
  resolveBlueprintPack,
  sanitizeBlueprintId,
} from './blueprintRegistry';
import { VERIFIED_FH6_CAR_CATALOG } from '../data/fh6CarCatalog';
import { mapUdpCarClass, parseForzaUdpPacket, isValidForzaPacketSize } from './udpParser';
import {
  MAX_SAVED_SESSION_POINTS,
  buildDynoSummary,
  buildSavedDrivingSession,
  detectInefficiencies,
  extractAutofillProfilePatch,
  generateDemoTelemetryRun,
} from './telemetryAnalyzer';
import {
  decodeTuneShareCode,
  encodeTuneShareCode,
  buildTuneShareUrl,
  sanitizeCarProfile,
} from './tuneShareCode';
import {
  MAX_CATALOG_PACK_BYTES,
  catalogEntryToGarageCar,
  exportCatalogPackJson,
  filterCatalogEntries,
  garageCarToPersonalTemplate,
  parseCatalogPackJson,
} from './catalogEngine';
import { inferBodyStyle } from './bounds';
import {
  buildAllowedOriginsList,
  generateBridgeScriptSource,
  sanitizeAllowedOrigin,
} from './bridgeScriptGenerator';
import {
  DEFAULT_BRIDGE_WS_PORT,
  DEFAULT_FH6_UDP_PORT,
  buildSafeLoopbackWsUrl,
  isAllowedLoopbackWsUrl,
  isForzaReservedPort,
} from './telemetryBridge';
import {
  MAX_CHANGE_LOG,
  MAX_IMPORT_JSON_BYTES,
  MAX_SAVED_DYNO_RUNS,
  MAX_SAVED_SESSIONS,
  exportGarageJson,
  mergeImportedCars,
  normalizeBridgeSettings,
  parseImportedGarageJson,
  sanitizeChangeLog,
  sanitizeDynoHistory,
  sanitizeSavedSessions,
} from '../storage/garageStorage';
import { computeTuneBounds } from './bounds';
import { generateBaselineTune } from './baselineGenerator';
import { buildFh6TuningSheet, formatFh6SheetAsText } from './fh6SheetFormatter';
import { getEffectivePartUnlocks, inferUpgradeTiers } from './upgradeTiers';
import { computeTuneDiffs } from './tuneDiff';
import { diagnoseSymptoms } from './troubleshooter';
import { SUPPORTED_LANGUAGES, TRANSLATIONS } from '../i18n/translations';

test('parseForzaUdpPacket decodes exact 324-byte FH6 Horizon Dash binary layout', () => {
  const buf = new ArrayBuffer(324);
  const view = new DataView(buf);
  view.setInt32(0, 1, true); // IsRaceOn = 1
  view.setUint32(4, 15000, true); // TimestampMS
  view.setFloat32(8, 8400, true); // MaxRpm
  view.setFloat32(12, 950, true); // IdleRpm
  view.setFloat32(16, 7200, true); // CurrentRpm
  view.setFloat32(68, 0.97, true); // NormalizedSuspensionTravelFL
  view.setInt32(216, 4, true); // CarClass = S1
  view.setInt32(220, 900, true); // PI
  view.setInt32(224, 2, true); // Drivetrain = AWD
  view.setInt32(228, 6, true); // NumCylinders = 6 (ICE)
  // Horizon +12 byte offset
  view.setFloat32(256, 44.704, true); // Speed = 44.704 m/s (~100 MPH)
  view.setFloat32(260, 447420, true); // Power = ~600 HP in Watts
  view.setFloat32(264, 677.9, true); // Torque = ~500 lb-ft in Nm
  view.setFloat32(268, 205, true); // TireTempFL (°F)
  view.setUint8(315, 255); // Accel = 100%
  view.setUint8(316, 0); // Brake = 0%
  view.setUint8(319, 4); // Gear = 4
  view.setInt8(320, 64); // Steer ~50% right

  const sample = parseForzaUdpPacket(buf, 10000);
  assert.ok(sample);
  assert.equal(sample.isRaceOn, true);
  assert.equal(sample.elapsedSec, 5);
  assert.equal(Math.round(sample.speedMph), 100);
  assert.equal(Math.round(sample.powerHp), 600);
  assert.equal(Math.round(sample.torqueLbFt), 500);
  assert.equal(sample.gear, 4);
  assert.equal(Math.round(sample.throttlePct), 100);
  assert.equal(sample.carClassIndex, 4);
  assert.equal(sample.drivetrainIndex, 2);
  assert.equal(Math.round(sample.tireTempF.fl), 205);

  // Rejects arbitrary/invalid packet sizes
  assert.equal(isValidForzaPacketSize(128), false);
  assert.equal(parseForzaUdpPacket(new ArrayBuffer(128)), null);
});

test('Demo run builds dyno curve, extracts UDP autofill patch, and detects handling inefficiencies', () => {
  const starter = createStarterGarage();
  const car = starter[0];
  const samples = generateDemoTelemetryRun(car.profile);
  assert.ok(samples.length >= 300);

  const dyno = buildDynoSummary(samples);
  assert.ok(dyno.curve.length >= 5);
  assert.ok(dyno.peakHp > 200);
  assert.ok(dyno.observedRedlineRpm >= 6000);

  const patch = extractAutofillProfilePatch(samples);
  assert.equal(patch.carClass, car.profile.carClass);
  assert.equal(patch.drivetrain, car.profile.drivetrain);
  assert.equal(patch.powertrain, car.profile.powertrain);
  assert.ok(typeof patch.horsepower === 'number' && patch.horsepower > 100);
  assert.ok(typeof patch.gearCount === 'number' && patch.gearCount >= 1);
  // Ensure manual-only fields are NOT present on autofill patch
  assert.equal('weightLbs' in patch, false);
  assert.equal('name' in patch, false);

  const events = detectInefficiencies(samples);
  const types = new Set(events.map((e) => e.type));
  assert.ok(types.has('understeer'));
  assert.ok(types.has('wheelspin'));
  assert.ok(types.has('brake_lockup'));
  assert.ok(types.has('bottoming_out'));
});

test('WML1- Tune Share Code round-trips accurately and rejects tampered/malicious codes', () => {
  const starter = createStarterGarage();
  const car = starter[0];
  const code = encodeTuneShareCode(car.profile, car.currentTune);
  assert.ok(code.startsWith('WML1-'));

  const url = buildTuneShareUrl('https://wheelmanlab.com', code);
  const decodedFromUrl = decodeTuneShareCode(url);
  assert.equal(decodedFromUrl.ok, true);
  if (decodedFromUrl.ok) {
    assert.equal(decodedFromUrl.entry.profile.name, car.profile.name);
    assert.equal(decodedFromUrl.entry.profile.drivetrain, car.profile.drivetrain);
    assert.equal(
      decodedFromUrl.entry.currentTune.tirePressureFront,
      car.currentTune.tirePressureFront
    );
    assert.equal(
      decodedFromUrl.entry.currentTune.brakeBalance,
      car.currentTune.brakeBalance
    );
  }

  // Reject malformed & invalid inputs
  assert.equal(decodeTuneShareCode('javascript:alert(1)').ok, false);
  assert.equal(decodeTuneShareCode('WML1-!!!invalid!!!').ok, false);
  assert.equal(decodeTuneShareCode('WML1-' + 'A'.repeat(10000)).ok, false);
});

test('Loopback WebSocket guard, Forza reserved port check, and legacy 5300/5301 migration', () => {
  assert.equal(DEFAULT_FH6_UDP_PORT, 9995);
  assert.equal(DEFAULT_BRIDGE_WS_PORT, 9996);
  assert.equal(isForzaReservedPort(5200), true);
  assert.equal(isForzaReservedPort(5300), true);
  assert.equal(isForzaReservedPort(9995), false);

  assert.deepEqual(normalizeBridgeSettings({ udpPort: 5300, wsPort: 5301 }), {
    udpPort: 9995,
    wsPort: 9996,
  });
  assert.deepEqual(normalizeBridgeSettings({ udpPort: 12000, wsPort: 12001 }), {
    udpPort: 12000,
    wsPort: 12001,
  });

  assert.equal(buildSafeLoopbackWsUrl(9996), 'ws://127.0.0.1:9996');
  assert.equal(buildSafeLoopbackWsUrl(80), null);
  assert.equal(buildSafeLoopbackWsUrl(70000), null);

  assert.equal(isAllowedLoopbackWsUrl('ws://127.0.0.1:9996'), true);
  assert.equal(isAllowedLoopbackWsUrl('ws://localhost:9996'), true);
  assert.equal(isAllowedLoopbackWsUrl('ws://192.168.1.5:9996'), false);
  assert.equal(isAllowedLoopbackWsUrl('wss://evil.example.com:443'), false);
  assert.equal(isAllowedLoopbackWsUrl('ws://user:pass@127.0.0.1:9996'), false);
});

test('Bridge script generator sanitizes origins and emits zero-dependency 127.0.0.1 bridge', () => {
  assert.equal(sanitizeAllowedOrigin('https://wheelmanlab.com'), 'https://wheelmanlab.com');
  assert.equal(sanitizeAllowedOrigin('http://localhost:3000'), 'http://localhost:3000');
  assert.equal(sanitizeAllowedOrigin('http://evil.com'), null);
  assert.equal(sanitizeAllowedOrigin('https://evil.com/"; process.exit(1);//'), null);

  const origins = buildAllowedOriginsList('https://wheelmanlab.com');
  assert.ok(origins.includes('https://wheelmanlab.com'));
  assert.ok(origins.includes('http://localhost:3000'));

  const script = generateBridgeScriptSource({ udpPort: 9995, wsPort: 9996 }, 'https://wheelmanlab.com');
  assert.ok(script.includes("const HOST = '127.0.0.1';"));
  assert.ok(script.includes('const UDP_PORT = 9995;'));
  assert.ok(script.includes('const WS_PORT = 9996;'));
  assert.ok(script.includes('https://wheelmanlab.com'));
  assert.ok(script.includes("import dgram from 'node:dgram';"));
  assert.equal(script.includes('0.0.0.0'), false);
});

test('Live generated bridge streams 324-byte FH6 UDP packets to authorized origin and rejects unauthorized origins', async () => {
  const udpPort = 49152 + Math.floor(Math.random() * 5000);
  const wsPort = udpPort + 1;
  const origin = 'https://wheelmanlab.com';
  const script = generateBridgeScriptSource({ udpPort, wsPort }, origin);
  const tmpFile = path.join(os.tmpdir(), `wheelman-bridge-test-${process.pid}-${Date.now()}.mjs`);
  await fs.writeFile(tmpFile, script, 'utf8');

  const child = spawn(process.execPath, [tmpFile], { stdio: ['ignore', 'pipe', 'pipe'] });
  try {
    await new Promise<void>((resolve, reject) => {
      let stdout = '';
      const timer = setTimeout(() => reject(new Error(`Bridge startup timeout: ${stdout}`)), 5000);
      child.stdout.on('data', (chunk) => {
        stdout += chunk.toString();
        if (stdout.includes(`ws://127.0.0.1:${wsPort}`)) {
          clearTimeout(timer);
          resolve();
        }
      });
      child.on('exit', (code) => {
        clearTimeout(timer);
        reject(new Error(`Bridge exited early with code ${code}`));
      });
    });

    // 1. Verify unauthorized origin is rejected with 403 Forbidden
    const rejectedStatus = await new Promise<number>((resolve, reject) => {
      const req = http.request({
        host: '127.0.0.1',
        port: wsPort,
        headers: {
          Connection: 'Upgrade',
          Upgrade: 'websocket',
          'Sec-WebSocket-Version': '13',
          'Sec-WebSocket-Key': crypto.randomBytes(16).toString('base64'),
          Origin: 'https://evil.example.com',
        },
      });
      req.on('response', (res) => resolve(res.statusCode ?? 0));
      req.on('error', reject);
      req.end();
    });
    assert.equal(rejectedStatus, 403);

    // 2. Connect with authorized Origin, send a real 324-byte FH6 UDP packet, and decode the binary WS frame
    const receivedPayload = await new Promise<Buffer>((resolve, reject) => {
      const timer = setTimeout(() => reject(new Error('Did not receive UDP binary frame over WS')), 5000);
      const req = http.request({
        host: '127.0.0.1',
        port: wsPort,
        headers: {
          Connection: 'Upgrade',
          Upgrade: 'websocket',
          'Sec-WebSocket-Version': '13',
          'Sec-WebSocket-Key': crypto.randomBytes(16).toString('base64'),
          Origin: origin,
        },
      });

      req.on('upgrade', (_res, socket) => {
        const chunks: Buffer[] = [];
        socket.on('data', (chunk) => {
          chunks.push(Buffer.isBuffer(chunk) ? chunk : Buffer.from(chunk));
          const all = Buffer.concat(chunks);
          if (all.length >= 4 && all[0] === 0x82 && all[1] === 126) {
            const payloadLen = all.readUInt16BE(2);
            if (all.length >= 4 + payloadLen) {
              clearTimeout(timer);
              socket.destroy();
              resolve(all.subarray(4, 4 + payloadLen));
            }
          }
        });

        // Build and send a valid 324-byte FH6 UDP packet over 127.0.0.1
        const pkt = Buffer.alloc(324);
        pkt.writeInt32LE(1, 0); // IsRaceOn = 1
        pkt.writeUInt32LE(25000, 4); // TimestampMS
        pkt.writeFloatLE(8500, 8); // MaxRpm
        pkt.writeFloatLE(900, 12); // IdleRpm
        pkt.writeFloatLE(7100, 16); // CurrentRpm
        pkt.writeFloatLE(53.6448, 256); // Speed = 120 MPH in m/s
        pkt.writeFloatLE(372850, 260); // Power = ~500 HP in Watts
        pkt.writeFloatLE(542.3, 264); // Torque = ~400 lb-ft in Nm
        pkt.writeUInt8(255, 315); // Accel = 100%
        pkt.writeUInt8(4, 319); // Gear = 4

        const sender = dgram.createSocket('udp4');
        sender.send(pkt, udpPort, '127.0.0.1', () => {
          sender.close();
        });
      });

      req.on('error', (err) => {
        clearTimeout(timer);
        reject(err);
      });
      req.end();
    });

    assert.equal(receivedPayload.length, 324);
    const decoded = parseForzaUdpPacket(receivedPayload);
    assert.ok(decoded);
    assert.equal(decoded.isRaceOn, true);
    assert.equal(Math.round(decoded.speedMph), 120);
    assert.equal(Math.round(decoded.powerHp), 500);
    assert.equal(decoded.gear, 4);
  } finally {
    child.kill('SIGTERM');
    await fs.unlink(tmpFile).catch(() => {});
  }
});

test('Hardened JSON garage import blocks oversized payloads, prototype pollution, and supports Merge deduplication', () => {
  const starter = createStarterGarage();
  const exported = exportGarageJson(starter);
  const parsed = parseImportedGarageJson(exported);
  assert.equal(parsed.ok, true);
  if (parsed.ok) {
    const merged = mergeImportedCars(starter, parsed.cars);
    assert.equal(merged.length, starter.length * 2);
    const uniqueIds = new Set(merged.map((c) => c.profile.id));
    assert.equal(uniqueIds.size, merged.length);
  }

  // Size cap rejection
  const oversized = ' '.repeat(MAX_IMPORT_JSON_BYTES + 10);
  assert.equal(parseImportedGarageJson(oversized).ok, false);

  // Prototype pollution stripping safety
  const polluted = exported.replace('"app": "WheelMan Lab"', '"__proto__": {"polluted": true}, "app": "WheelMan Lab"');
  const pollutedRes = parseImportedGarageJson(polluted);
  assert.equal(pollutedRes.ok, true);
  assert.equal(({} as Record<string, unknown>).polluted, undefined);
});

test('FH6 Quick-Copy Sheet covers all 9 tabs and honors metric conversion', () => {
  const starter = createStarterGarage();
  const car = starter[0];
  const sheet = buildFh6TuningSheet(car.profile, car.currentTune, 'metric');
  assert.equal(sheet.length, 9);
  const text = formatFh6SheetAsText(car.profile, car.currentTune, 'metric', 'WML1-TEST');
  assert.ok(text.includes('BAR'));
  assert.ok(text.includes('N/mm'));
  assert.ok(text.includes('WML1-TEST'));
});

test('All 6 supported languages have 100% key completeness and non-empty strings', () => {
  assert.equal(SUPPORTED_LANGUAGES.length, 6);
  const enKeys = Object.keys(TRANSLATIONS.en).sort();
  for (const lang of SUPPORTED_LANGUAGES) {
    const dict = TRANSLATIONS[lang.code];
    assert.ok(dict, `Missing dictionary for ${lang.code}`);
    const keys = Object.keys(dict).sort();
    assert.deepEqual(keys, enKeys);
    for (const k of enKeys) {
      const val = (dict as unknown as Record<string, string>)[k];
      assert.ok(typeof val === 'string' && val.trim().length > 0, `Empty key ${k} in ${lang.code}`);
    }
  }
});

test('v1.2: parseForzaUdpPacket rounds float32 RPM fields to clean whole integers', () => {
  const buf = new ArrayBuffer(324);
  const view = new DataView(buf);
  view.setInt32(0, 1, true);
  view.setUint32(4, 12000, true);
  view.setFloat32(8, 8999.72, true); // MaxRpm
  view.setFloat32(12, 949.61, true); // IdleRpm
  view.setFloat32(16, 7423.48, true); // CurrentRpm

  const sample = parseForzaUdpPacket(buf, 10000);
  assert.ok(sample);
  assert.equal(Number.isInteger(sample.rpm), true);
  assert.equal(Number.isInteger(sample.maxRpm), true);
  assert.equal(Number.isInteger(sample.idleRpm), true);
  assert.equal(sample.rpm, 7423);
  assert.equal(sample.maxRpm, 9000);
  assert.equal(sample.idleRpm, 950);
});

test('v1.2: Compact FWD chassis (e.g. 2001 Acura Integra Type R) receives realistic ride height & aero defaults and honors 6-pair custom bounds', () => {
  const starter = createStarterGarage();
  const integraProfile = {
    ...starter[0].profile,
    id: 'integra-type-r',
    name: '2001 Acura Integra Type R',
    carClass: 'S1' as const,
    discipline: 'road' as const,
    weightLbs: 2640,
    frontWeightPct: 62,
    drivetrain: 'FWD' as const,
    suspensionType: 'Race' as const,
    customBoundsEnabled: false,
  };

  const bounds = computeTuneBounds(integraProfile);
  assert.ok(bounds.rideHeightFront.min >= 4.7, `Expected FWD rideHeightFront.min >= 4.7, got ${bounds.rideHeightFront.min}`);
  assert.ok(bounds.aeroFront.max <= 240, `Expected FWD aeroFront.max <= 240, got ${bounds.aeroFront.max}`);
  assert.ok(bounds.aeroRear.max <= 330, `Expected FWD aeroRear.max <= 330, got ${bounds.aeroRear.max}`);

  const baseline = generateBaselineTune(integraProfile, starter[0].currentTune, 'controller');
  assert.ok(baseline.tune.rideHeightFront >= 4.8, `Expected Integra ride height >= 4.8", got ${baseline.tune.rideHeightFront}`);
  assert.ok(baseline.tune.aeroFront <= 235, `Expected Integra front aero <= 235 lb, got ${baseline.tune.aeroFront}`);
  assert.ok(baseline.tune.aeroRear <= 325, `Expected Integra rear aero <= 325 lb, got ${baseline.tune.aeroRear}`);

  // Verify full 6-pair custom bounds override
  const customProfile = {
    ...integraProfile,
    customBoundsEnabled: true,
    customBounds: {
      springFront: { min: 280, max: 920 },
      springRear: { min: 240, max: 850 },
      rideHeightFront: { min: 5.1, max: 7.4 },
      rideHeightRear: { min: 5.2, max: 7.6 },
      aeroFront: { min: 75, max: 233 },
      aeroRear: { min: 100, max: 325 },
    },
  };
  const customBounds = computeTuneBounds(customProfile);
  assert.equal(customBounds.rideHeightFront.min, 5.1);
  assert.equal(customBounds.rideHeightRear.max, 7.6);
  assert.equal(customBounds.aeroFront.max, 233);
  assert.equal(customBounds.aeroRear.max, 325);
});

test('v1.2: Baseline driving strategy notes adapt cleanly between Controller and Wheel & Pedals', () => {
  const starter = createStarterGarage();
  const car = starter[0];
  const controllerRes = generateBaselineTune(car.profile, car.currentTune, 'controller');
  const wheelRes = generateBaselineTune(car.profile, car.currentTune, 'wheel');

  assert.ok(controllerRes.notes[0].title.includes('Controller'));
  assert.ok(wheelRes.notes[0].title.includes('Wheel & Pedals'));
  assert.notEqual(controllerRes.notes[0].detail, wheelRes.notes[0].detail);
});

test('v1.2: FH6 Quick-Copy Sheet shows slider % hints when custom bounds are off and hides them when calibrated', () => {
  const starter = createStarterGarage();
  const car = starter[0];
  const uncalibrated = {
    ...car.profile,
    customBoundsEnabled: false,
    adjustableParts: { ...car.profile.adjustableParts, aeroFront: true, aeroRear: true },
  };
  const calibrated = {
    ...car.profile,
    customBoundsEnabled: true,
    adjustableParts: { ...car.profile.adjustableParts, aeroFront: true, aeroRear: true },
  };

  const sheetWithHints = buildFh6TuningSheet(uncalibrated, car.currentTune, 'imperial');
  const springsSec = sheetWithHints.find((s) => s.id === 'springs');
  const aeroSec = sheetWithHints.find((s) => s.id === 'aero');
  assert.ok(springsSec?.rows.every((r) => typeof r.hint === 'string' && r.hint.includes('% slider')));
  assert.ok(aeroSec?.rows.every((r) => typeof r.hint === 'string' && r.hint.includes('% slider')));

  const lockedAeroProfile = {
    ...uncalibrated,
    adjustableParts: { ...uncalibrated.adjustableParts, aeroFront: false, aeroRear: false },
  };
  const lockedAeroSec = buildFh6TuningSheet(lockedAeroProfile, car.currentTune, 'imperial').find(
    (s) => s.id === 'aero'
  );
  assert.ok(lockedAeroSec?.rows.every((r) => r.hint === undefined));

  const textWithHints = formatFh6SheetAsText(uncalibrated, car.currentTune, 'imperial');
  assert.ok(textWithHints.includes('% slider'));

  const sheetCalibrated = buildFh6TuningSheet(calibrated, car.currentTune, 'imperial');
  const calibratedSprings = sheetCalibrated.find((s) => s.id === 'springs');
  assert.ok(calibratedSprings?.rows.every((r) => r.hint === undefined));
});

test('v1.2: sanitizeDynoHistory enforces 5-run cap and clamps out-of-range fields safely', () => {
  const noisyRuns = Array.from({ length: 8 }, (_, idx) => ({
    id: `run-${idx}`,
    label: `Pull #${idx + 1}`,
    savedAt: 1700000000000 + idx,
    peakHp: 999999,
    peakTorqueLbFt: -50,
    peakPowerRpm: 7250.8,
    redlineRpm: 8400.3,
    gearCount: 99,
    inefficiencyCount: 3,
    curve: [{ rpm: 4000.4, hp: 310.7, torqueLbFt: 405.2 }],
  }));

  const cleaned = sanitizeDynoHistory(noisyRuns);
  assert.equal(cleaned.length, MAX_SAVED_DYNO_RUNS);
  assert.equal(cleaned[0].peakHp, 5000);
  assert.equal(cleaned[0].peakTorqueLbFt, 0);
  assert.equal(cleaned[0].peakPowerRpm, 7251);
  assert.equal(cleaned[0].gearCount, 10);
  assert.equal(cleaned[0].curve[0].rpm, 4000);
});

test('v1.3: Granular Forza Upgrade Tiers enforce Sport Transmission (Final Drive only) and Sport Diff (no AWD Center Balance)', () => {
  const starter = createStarterGarage();
  const awdCar = starter.find((c) => c.profile.drivetrain === 'AWD') ?? starter[0];
  const baseTiers = inferUpgradeTiers(awdCar.profile);

  const sportProfile = {
    ...awdCar.profile,
    drivetrain: 'AWD' as const,
    upgradeTiers: {
      ...baseTiers,
      transmission: 'Sport' as const,
      diff: 'Sport' as const,
    },
  };

  const unlocks = getEffectivePartUnlocks(sportProfile);
  assert.equal(unlocks.finalDrive, true);
  assert.equal(unlocks.individualGears, false);
  assert.equal(unlocks.diffAxles, true);
  assert.equal(unlocks.diffCenter, false);

  // Baseline generator must adjust Final Drive while keeping individual gears & AWD Center Balance untouched
  const customTune = {
    ...awdCar.currentTune,
    gears: [3.11, 2.22, 1.66, 1.33, 1.11, 0.91],
    diffCenterBalance: 64,
  };
  const res = generateBaselineTune(sportProfile, customTune, 'controller');
  assert.deepEqual(res.tune.gears, customTune.gears);
  assert.equal(res.tune.diffCenterBalance, 64);

  // FH6 Sheet must mark Final Drive unlocked, Gear 1 locked, and Center Balance locked
  const sheet = buildFh6TuningSheet(sportProfile, customTune, 'imperial');
  const gearTab = sheet.find((s) => s.id === 'gearing');
  assert.ok(gearTab);
  assert.equal(gearTab.rows[0].locked, false);
  assert.equal(gearTab.rows[1].locked, true);

  const diffTab = sheet.find((s) => s.id === 'differential');
  const centerRow = diffTab?.rows.find((r) => r.label.includes('Center'));
  assert.ok(centerRow);
  assert.equal(centerRow.locked, true);

  // Troubleshooter must NOT propose diffCenterBalance patches when Sport Diff is installed
  const fixes = diagnoseSymptoms(['mid_understeer', 'exit_oversteer'], sportProfile, customTune, 'imperial');
  for (const fix of fixes) {
    assert.equal(
      fix.patches.some((p) => p.field === 'diffCenterBalance'),
      false
    );
  }
});

test('v1.3: Track Length (short vs long) shifts baseline gearing & aero directionally and supports dyno-matched gearing', () => {
  const starter = createStarterGarage();
  const roadCar = starter[0];
  const shortProfile = { ...roadCar.profile, trackLength: 'short' as const };
  const longProfile = { ...roadCar.profile, trackLength: 'long' as const };

  const shortBase = generateBaselineTune(shortProfile, roadCar.currentTune, 'controller');
  const longBase = generateBaselineTune(longProfile, roadCar.currentTune, 'controller');

  // Short track -> numerically higher (shorter) final drive & higher rear aero than Long track
  assert.ok(
    shortBase.tune.finalDrive > longBase.tune.finalDrive,
    `Expected short finalDrive (${shortBase.tune.finalDrive}) > long (${longBase.tune.finalDrive})`
  );
  assert.ok(
    shortBase.tune.aeroRear >= longBase.tune.aeroRear,
    `Expected short aeroRear (${shortBase.tune.aeroRear}) >= long (${longBase.tune.aeroRear})`
  );

  // Dyno-matched gearing produces strictly descending monotonic gear ratios
  const demoSamples = generateDemoTelemetryRun(roadCar.profile);
  const dyno = buildDynoSummary(demoSamples);
  const savedDyno = {
    id: 'dyno-test',
    label: 'Test Pull',
    savedAt: Date.now(),
    peakHp: Math.round(dyno.peakHp),
    peakTorqueLbFt: Math.round(dyno.peakTorqueLbFt),
    peakPowerRpm: Math.round(dyno.peakPowerRpm),
    redlineRpm: Math.round(dyno.observedRedlineRpm),
    gearCount: roadCar.profile.gearCount,
    inefficiencyCount: 0,
    curve: dyno.curve,
  };
  const dynoBase = generateBaselineTune(roadCar.profile, roadCar.currentTune, 'controller', savedDyno);
  for (let i = 1; i < dynoBase.tune.gears.length; i++) {
    assert.ok(
      dynoBase.tune.gears[i] < dynoBase.tune.gears[i - 1],
      `Expected gear ${i + 1} (${dynoBase.tune.gears[i]}) < gear ${i} (${dynoBase.tune.gears[i - 1]})`
    );
  }
});

test('v1.3: buildSavedDrivingSession downsamples long sessions to <=160 points normalized from 0s', () => {
  const starter = createStarterGarage();
  const car = starter[0];
  const samples = generateDemoTelemetryRun(car.profile);
  // Simulate a post-Clear-Log offset where timestamps start at 120s
  const shifted = samples.map((s) => ({ ...s, elapsedSec: s.elapsedSec + 120 }));
  const ineffs = detectInefficiencies(shifted);

  const saved = buildSavedDrivingSession(shifted, ineffs, car.currentTune, 'Session #1');
  assert.ok(saved);
  assert.ok(saved.points.length <= MAX_SAVED_SESSION_POINTS);
  assert.equal(saved.points[0].elapsedSec, 0);
  assert.ok(saved.durationSec > 5 && saved.durationSec < 40);
  assert.ok(saved.peakSpeedMph > 60);
  assert.equal(saved.tuneSnapshot.tirePressureFront, car.currentTune.tirePressureFront);
});

test('v1.3: computeTuneDiffs detects exact scalar and gear differences between two tunes', () => {
  const starter = createStarterGarage();
  const car = starter[0];
  const modified = {
    ...car.currentTune,
    tirePressureFront: Number((car.currentTune.tirePressureFront - 1.5).toFixed(1)),
    finalDrive: Number((car.currentTune.finalDrive + 0.25).toFixed(2)),
    gears: car.currentTune.gears.map((g, idx) => (idx === 0 ? Number((g + 0.15).toFixed(2)) : g)),
  };

  const diffs = computeTuneDiffs(car.currentTune, modified, car.profile, 'imperial');
  const keys = diffs.map((d) => d.key);
  assert.ok(keys.includes('tirePressureFront'));
  assert.ok(keys.includes('finalDrive'));
  assert.ok(keys.includes('gear-0'));
  assert.equal(diffs.length, 3);
});

test('v1.3: sanitizeSavedSessions (cap 5) and sanitizeChangeLog (cap 10) clamp malformed entries safely', () => {
  const starter = createStarterGarage();
  const car = starter[0];

  const noisySessions = Array.from({ length: 8 }, (_, idx) => ({
    id: `sess-${idx}`,
    label: `Session #${idx + 1}`,
    savedAt: 1700000000000 + idx,
    durationSec: 22.5,
    peakSpeedMph: 155,
    avgTireTempF: 198,
    inefficiencyCounts: { understeer: 2, wheelspin: 1, brake_lockup: 0, bottoming_out: 1, shift_timing: 0 },
    points: [
      { elapsedSec: 0, speedMph: 0, frontSlip: 0.1, rearSlip: 0.1, maxSuspTravel: 0.4 },
      { elapsedSec: 22.5, speedMph: 155, frontSlip: 0.5, rearSlip: 0.6, maxSuspTravel: 0.7 },
    ],
    tuneSnapshot: car.currentTune,
  }));
  const cleanedSessions = sanitizeSavedSessions(noisySessions, car.profile, car.stockTune);
  assert.equal(cleanedSessions.length, MAX_SAVED_SESSIONS);

  const noisyLogs = Array.from({ length: 14 }, (_, idx) => ({
    id: `chg-${idx}`,
    timestamp: 1700000000000 + idx,
    source: idx % 2 === 0 ? 'baseline' : 'troubleshooter',
    label: `Change #${idx + 1}`,
    previousTune: car.stockTune,
    appliedTune: car.currentTune,
  }));
  const cleanedLogs = sanitizeChangeLog(noisyLogs, car.profile);
  assert.equal(cleanedLogs.length, MAX_CHANGE_LOG);
});

test('Security hardening: sanitizeCarProfile clamps malformed customBounds and bridge script enforces key/flood/loopback checks', () => {
  const clean = sanitizeCarProfile(
    {
      name: '  <script>alert(1)</script>\u0000  ',
      weightLbs: 2800,
      customBoundsEnabled: true,
      customBounds: {
        springFront: { min: 900, max: 100 }, // inverted min > max
        rideHeightFront: { min: -5, max: 99 }, // out of bounds
        aeroRear: { min: Number.NaN, max: 300 }, // invalid NaN
      },
    },
    'test-id'
  );
  assert.ok(clean);
  assert.equal(clean.customBoundsEnabled, true);
  assert.ok(clean.customBounds?.springFront);
  assert.ok(clean.customBounds.springFront.max > clean.customBounds.springFront.min);
  assert.ok(clean.customBounds?.rideHeightFront);
  assert.equal(clean.customBounds.rideHeightFront.min, 1);
  assert.equal(clean.customBounds.rideHeightFront.max, 25);
  assert.equal(clean.customBounds?.aeroRear, undefined);

  const script = generateBridgeScriptSource({ udpPort: 9995, wsPort: 9996 }, 'https://wheelmanlab.com');
  assert.ok(script.includes('WS_KEY_RE'));
  assert.ok(script.includes('MAX_INBOUND_WS_BYTES'));
  assert.ok(script.includes("rinfo.address !== '127.0.0.1'"));
  assert.ok(script.includes('server.headersTimeout'));
});

test('v1.4: Verified FH6 Car Catalog contains >= 85 unique cars covering all 8 FH6 classes (incl. R) and all 4 body styles', () => {
  assert.ok(
    VERIFIED_FH6_CAR_CATALOG.length >= 85,
    `Expected >= 85 cars, got ${VERIFIED_FH6_CAR_CATALOG.length}`
  );
  const ids = new Set<string>();
  const classes = new Set<string>();
  const bodyStyles = new Set<string>();

  for (const car of VERIFIED_FH6_CAR_CATALOG) {
    assert.ok(!ids.has(car.id), `Duplicate catalog ID: ${car.id}`);
    ids.add(car.id);
    classes.add(car.carClass);
    bodyStyles.add(car.bodyStyle);
    assert.ok(car.year >= 1900 && car.year <= 2600);
    assert.ok(car.weightLbs >= 250 && car.weightLbs <= 18000);
    assert.ok(car.horsepower >= 3 && car.horsepower <= 3500);
    assert.ok(car.redlineRpm >= 2000 && car.redlineRpm <= 25000);
    assert.ok(car.peakPowerRpm <= car.redlineRpm);
    assert.ok(car.gearCount >= 1 && car.gearCount <= 10);
  }

  for (const cls of ['D', 'C', 'B', 'A', 'S1', 'S2', 'R']) {
    assert.ok(classes.has(cls), `Missing FH6 class ${cls} in catalog`);
  }
  for (const style of ['coupe', 'hatchback', 'supercar', 'truck']) {
    assert.ok(bodyStyles.has(style), `Missing bodyStyle ${style} in catalog`);
  }

  const integra = VERIFIED_FH6_CAR_CATALOG.find(
    (c) => c.make === 'Acura' && /Integra Type R/i.test(c.model)
  );
  assert.ok(integra, 'Expected 2001 Acura Integra Type R in verified catalog');
  assert.equal(integra.drivetrain, 'FWD');
});

test('v1.4: FH6 R-Class UDP mapping, bounds, and backward-compatible WML1 share codes', () => {
  assert.equal(mapUdpCarClass(5), 'S2');
  assert.equal(mapUdpCarClass(6, 945), 'R');
  assert.equal(mapUdpCarClass(6, 999), 'X'); // Legacy FH5 X-class fallback
  assert.equal(mapUdpCarClass(7, 999), 'X');

  const rCarEntry = VERIFIED_FH6_CAR_CATALOG.find((c) => c.carClass === 'R');
  assert.ok(rCarEntry, 'Expected at least one R-Class car');
  const rGarageCar = catalogEntryToGarageCar(rCarEntry);
  assert.equal(rGarageCar.profile.carClass, 'R');
  const rBounds = computeTuneBounds(rGarageCar.profile);
  assert.ok(rBounds.rideHeightFront.min <= 2.5);
  assert.ok(rBounds.aeroRear.max >= 900);

  // Round-trip WML1 share code for R-Class car
  const rCode = encodeTuneShareCode(rGarageCar.profile, rGarageCar.currentTune);
  const decodedR = decodeTuneShareCode(rCode);
  assert.equal(decodedR.ok, true);
  if (decodedR.ok) {
    assert.equal(decodedR.entry.profile.carClass, 'R');
  }

  // Round-trip WML1 share code for X-Class car (index 6 preserved)
  const xGarageCar = {
    ...rGarageCar,
    profile: { ...rGarageCar.profile, carClass: 'X' as const },
  };
  const xCode = encodeTuneShareCode(xGarageCar.profile, xGarageCar.currentTune);
  const decodedX = decodeTuneShareCode(xCode);
  assert.equal(decodedX.ok, true);
  if (decodedX.ok) {
    assert.equal(decodedX.entry.profile.carClass, 'X');
  }
});

test('v1.4: Personal Templates, filterCatalogEntries, hardened JSON Catalog Pack import, and inferBodyStyle', () => {
  const starter = createStarterGarage();
  const car = starter[0];
  const tpl = garageCarToPersonalTemplate(car);
  assert.equal(tpl.source, 'template');
  assert.equal(tpl.carClass, car.profile.carClass);

  // Export & import catalog pack round-trip + prototype pollution protection
  const packJson = exportCatalogPackJson([tpl], 'My Test Pack');
  const pollutedPack = packJson.replace(
    '"schemaVersion": 1',
    '"__proto__": {"packPolluted": true}, "schemaVersion": 1'
  );
  const parsed = parseCatalogPackJson(pollutedPack);
  assert.equal(parsed.ok, true);
  assert.equal(({} as Record<string, unknown>).packPolluted, undefined);
  if (parsed.ok) {
    assert.equal(parsed.cars.length, 1);
    assert.equal(parsed.cars[0].source, 'pack');
  }

  // Size limit enforcement
  assert.equal(parseCatalogPackJson(' '.repeat(MAX_CATALOG_PACK_BYTES + 16)).ok, false);

  // Search & R-Class filter (finds both 2023 Aston Martin Valkyrie & 2022 Valkyrie AMR Pro)
  const rResults = filterCatalogEntries(VERIFIED_FH6_CAR_CATALOG, {
    query: 'valkyrie',
    carClass: 'R',
    drivetrain: 'all',
    bodyStyle: 'all',
    source: 'verified',
  });
  assert.equal(rResults.length, 2);
  assert.equal(rResults[0].carClass, 'R');

  // BodyStyle inference fallback when bodyStyle is omitted
  const inferredTruck = inferBodyStyle({ ...car.profile, bodyStyle: undefined, discipline: 'cross_country', weightLbs: 4800 });
  assert.equal(inferredTruck, 'truck');
  const inferredSupercar = inferBodyStyle({ ...car.profile, bodyStyle: undefined, carClass: 'R', discipline: 'road' });
  assert.equal(inferredSupercar, 'supercar');
});

test('v1.5: Blueprint registry sanitizes blueprintId against path traversal/XSS and resolves per-car & bodyStyle fallbacks', () => {
  // Security whitelist enforcement
  for (const id of VALID_BLUEPRINT_IDS) {
    assert.equal(sanitizeBlueprintId(id), id);
  }
  assert.equal(sanitizeBlueprintId('../etc/passwd'), undefined);
  assert.equal(sanitizeBlueprintId('https://evil.example/car.png'), undefined);
  assert.equal(sanitizeBlueprintId('<script>alert(1)</script>'), undefined);
  assert.equal(sanitizeBlueprintId('unknown-car-id'), undefined);
  assert.equal(sanitizeBlueprintId(null), undefined);

  const starter = createStarterGarage();
  const baseCar = starter[0].profile;

  // Priority 1: explicit whitelisted blueprintId overrides bodyStyle
  const explicitOverride = resolveBlueprintPack({
    ...baseCar,
    bodyStyle: 'truck',
    blueprintId: 'toyota-gt86',
  });
  assert.equal(explicitOverride.id, 'toyota-gt86');

  // Priority 2: untrusted blueprintId is rejected and safely falls back to bodyStyle
  const tamperedPack = resolveBlueprintPack({
    ...baseCar,
    bodyStyle: 'supercar',
    blueprintId: '../../evil.svg',
  });
  assert.equal(tamperedPack.id, 'mid-supercar');

  // Priority 3: verify all 4 packs have local offline /assets/blueprints paths & valid projections
  for (const id of VALID_BLUEPRINT_IDS) {
    const pack = BLUEPRINT_REGISTRY[id];
    for (const url of Object.values(pack.assets)) {
      assert.ok(url.startsWith('/assets/blueprints/'), `Expected local offline blueprint path, got ${url}`);
      assert.ok(!url.includes('..') && !url.startsWith('http'));
    }
    assert.ok(pack.side.wheelR > 0 && pack.side.wheelR < 0.5);
    assert.ok(pack.side.frontHub[0] < pack.side.rearHub[0], 'Expected left-facing side blueprint (front hub < rear hub)');

    const sideLayout = projectSideBlueprint(pack, 320, 224, 388, 146);
    assert.ok(Number.isFinite(sideLayout.frontHub.x) && sideLayout.frontHub.x < sideLayout.rearHub.x);
    assert.equal(sideLayout.roadY, 224);

    const frontLayout = projectFrontBlueprint(pack, 320, 228, 250, 176);
    assert.ok(frontLayout.leftTireX < frontLayout.rightTireX);
    assert.equal(frontLayout.roadY, 228);

    const topLayout = projectTopBlueprint(pack, 320, 144, 376, 176);
    assert.ok(topLayout.frontAxleX < topLayout.rearAxleX);
    assert.ok(topLayout.topTrackY < topLayout.bottomTrackY);
  }

  // Catalog GR86 maps to toyota-gt86 explicitly
  const gr86 = VERIFIED_FH6_CAR_CATALOG.find(
    (c) => c.make === 'Toyota' && /\bGR86\b/i.test(c.model)
  );
  assert.ok(gr86);
  assert.equal(gr86.blueprintId, 'toyota-gt86');
});





