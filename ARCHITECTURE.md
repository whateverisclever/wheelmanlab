# WheelMan Lab — Master Architecture, Context & Audit Guide

> **Audience:** Security researchers, human code auditors, and automated AI reviewers (including OpenAI Codex).
> **Purpose:** Complete, authoritative technical blueprint of WheelMan Lab as deployed to `https://wheelmanlab.com`, documenting every subsystem, data contract, security boundary, intentional hosting/CSP decision, and prioritized audit checklist.

---

## 1. Executive Summary & Architectural Philosophy

**WheelMan Lab** is a 100% client-side, offline-first Forza Horizon 6 tuning workbench, 690-car catalog, physics analyzer, and optional live UDP telemetry analyzer.

Its core engineering principles are:
1. **Zero Backend, Zero Telemetry Exfiltration:** No servers, no APIs, no databases, no cookies, no user accounts, and no analytics. Every calculation, car spec, and saved garage stays inside the user's browser.
2. **Minimum Attack Surface:** Deployed as pure static assets on Cloudflare Pages (`dist/`) behind strict HTTP security headers (`public/_headers`) and Cloudflare edge WAF/rate-limiting rules.
3. **Verifiable Local Hardware Bridge:** Because web browsers cannot bind raw UDP sockets, Live FH6 Telemetry uses a small, human-readable, zero-dependency Node.js ES module (`wheelman-udp-bridge.mjs`) generated directly from `src/engine/bridgeScriptGenerator.ts` and locked strictly to `127.0.0.1`.
4. **In-Game Fidelity:** All physics outputs, baseline tunes, and slider edits snap to canonical Forza Horizon 6 in-game increments (`FH6_TUNE_STEPS`), respect installed upgrade tier unlocks (`upgradeTiers.ts`), and maintain exact backward compatibility for `WML1-` tune share codes.

---

## 2. Deployment, Edge & Runtime Topology

```
┌────────────────────────────────────────────────────────────────────────────┐
│                   GITHUB REPOSITORY (main — Source-Available)              │
│   Push to main -> Cloudflare Pages builds `npm run build` -> serves `dist/`│
└────────────────────────────────────┬───────────────────────────────────────┘
                                     ▼
┌────────────────────────────────────────────────────────────────────────────┐
│                    CLOUDFLARE EDGE (wheelmanlab.com)                       │
│  1. Custom WAF Rule: blocks probe paths (/.env, /.git, wp-admin, xmlrpc)   │
│  2. Custom WAF Rule: blocks spoofed `early hints` scanner User-Agents      │
│  3. Burst Rate Limit: 25 req / 10s per IP (10s block)                      │
│  4. Pages Static Hosting:                                                  │
│     - `/` & `/?tune=WML1-...`  -> 200 text/html (index.html)               │
│     - `/robots.txt`            -> 200 text/plain                           │
│     - `/sitemap.xml`           -> 200 application/xml                      │
│     - `/favicon.ico`, `.svg`   -> 200 image/*                              │
│     - `/404.css`               -> 200 text/css                             │
│     - Any unknown path         -> 404 text/html (404.html, no-store)       │
│  5. Response Headers (`public/_headers`): CSP, HSTS, COOP, CORP, XFO, etc. │
└────────────────────────────────────┬───────────────────────────────────────┘
                                     │ HTTPS Static Assets Only
                                     ▼
┌────────────────────────────────────────────────────────────────────────────┐
│                        USER BROWSER (React 19 SPA)                         │
│                                                                            │
│  App Shell (`src/App.tsx`)                                                 │
│   ├── Header & Instrument Toolbar (`src/components/Header.tsx`)            │
│   ├── 7 Workspaces (switched via React state at `/`, NO React Router):     │
│   │    1. Studio          (`TuningStudio.tsx` + 9 live SVG schematics)     │
│   │    2. Baseline        (`BaselineGeneratorView.tsx`)                    │
│   │    3. Troubleshooter  (`TroubleshooterView.tsx`)                       │
│   │    4. Live Dyno       (`LiveTelemetryView.tsx`)                        │
│   │    5. Before / After  (`BeforeAfterView.tsx`)                          │
│   │    6. Garage          (`GarageView.tsx` + `CarCatalogModal.tsx`)       │
│   │    7. Settings        (`SettingsView.tsx`)                             │
│   ├── Modals (`QuickCopySheetModal`, `ShareTuneModal`, `ImportModeModal`)  │
│   └── Local Persistence (`src/storage/garageStorage.ts` -> localStorage)   │
└────────────────────────────────────┬───────────────────────────────────────┘
                                     │ Optional ws://127.0.0.1:9996
                                     │ (Loopback + Host + Origin locked,
                                     │  512B frame cap, 30Hz UI throttle)
                                     ▼
┌────────────────────────────────────────────────────────────────────────────┐
│            LOCAL GAMING PC (Optional Live Telemetry Only)                  │
│  ┌────────────────────────────────────┐   UDP 127.0.0.1:9995 (311/324-384B)│
│  │ wheelman-udp-bridge.mjs (v1.2.0)   │◄───────────────────────────────────┤
│  │ Node.js 18+ built-ins only         │     Forza Horizon 6 "Data Out"     │
│  │ (node:dgram, node:http, crypto)    │     (127.0.0.1, Port 9995 default) │
│  └────────────────────────────────────┘                                    │
└────────────────────────────────────────────────────────────────────────────┘
```

---

## 3. Complete Codebase Map & Module Responsibilities

### Root & Static Edge Configuration (`/` and `/public`)
- `index.html` — Single HTML entry point. Sets `<meta name="referrer" content="no-referrer" />`, SEO/OpenGraph metadata, canonical URL (`https://wheelmanlab.com/`), favicon links, and Google Fonts (`Space Grotesk`, `Inter`, `JetBrains Mono`).
- `public/_headers` — Cloudflare Pages HTTP security header policy applied to `/*`.
- `public/404.html` & `public/404.css` — Standalone, zero-inline-script, zero-inline-style dark-themed 404 page (`noindex, nofollow`). Presence of top-level `404.html` intentionally disables Cloudflare Pages SPA fallback.
- `public/robots.txt` & `public/sitemap.xml` — Search engine allow rules, AI training crawler opt-outs (`GPTBot`, `CCBot`, `ClaudeBot`, `Google-Extended`, etc.), and sitemap pointer.
- `public/assets/blueprints/<archetype>/` — Local transparent blueprint PNG layers (`side`, `side-body`, `side-wheels`, `front`, `front-body`, `front-wheels`, `top`) for 4 archetypes (`toyota-gt86`, `rally-hatch`, `mid-supercar`, `baja-truck`).
- `vite.config.ts` — Vite + React + Tailwind v4 configuration. Contains `DISABLE_HMR` toggle and `copy-unbundled-src-assets` build hook.

### Core Pure-Logic Engine (`src/engine/`)
All business logic, math, parsing, and sanitization are decoupled from React components and unit-tested with Node's built-in test runner via `tsx`:

| Module | Responsibility & Key Invariants |
| :--- | :--- |
| `bounds.ts` | Canonical `FH6_TUNE_STEPS`, `clamp`/`roundTo` (`Number.isFinite` hardened), `snapToStep`, `inferBodyStyle`, `computeTuneBounds` (with inverted custom-bounds guard), `createStockTune`, and `normalizeTuneForProfile` (explicit 28-field rebuild stripping any unknown/smuggled JSON properties). |
| `upgradeTiers.ts` | Models real FH6 upgrade tiers (`Stock`, `Street`, `Sport`, `Race`, `Rally`, `Drift`, `Offroad`) across Suspension, ARBs, Transmission (Sport unlocks Final Drive only; Race unlocks individual gears), Brakes, Differential (AWD center lock requires Race/Rally/Drift/Offroad), and Front/Rear Aero. |
| `physicsEngine.ts` | Evaluates any `(profile, tune, stockTune)` into `PhysicsAnalysis`: cornering balance across Entry/Mid/Exit, mechanical balance (`0.55–0.65` FH6 sweet spot), aero balance (`0.40–0.50` sweet spot), ride frequency, damping ratio, estimated top speed & gear shift speeds, 0–100 rating bars, and prioritized `ConflictAlert[]` with target field jump links. |
| `baselineGenerator.ts` | Physics v2 tune generator accounting for discipline (`road`, `street_touge`, `high_speed`, `dirt_rally`, `cross_country`, `drift`, `drag`), track length (`short`, `balanced`, `long`), input device (`controller` vs `wheel`), upgrade tier locks (locked parts remain untouched), and optional saved live dyno curve for gearing optimization. |
| `troubleshooter.ts` | Maps multi-select handling symptoms (entry understeer, mid-corner push, exit wheelspin, oversteer on lift, brake lockup, bottoming out, gearing/top speed, drift stability) into safe, upgrade-aware, FH6-step-snapped delta patches. |
| `catalogEngine.ts` | Sanitizes and merges built-in, user-imported JSON catalog packs (2 MB / 1,000-car cap), personal templates (max 50), and per-car telemetry calibrations (`TelemetryCalibrationMap`, max 1,000, own-property lookup helper `getTelemetryCalibration` immune to prototype keys). Converts catalog entries to `GarageCarEntry`. |
| `tuneShareCode.ts` | Compact `WML1-` base64url encoder/decoder and URL builder. Includes `isDangerousObjectKey`, `sanitizeIdentifier`, `safeJsonParse` (reviver stripping `__proto__`/`constructor`/`prototype`), strict `http(s)` URL validation, 8 KB max length cap, array length caps, and full `sanitizeCarProfile`. |
| `telemetryBridge.ts` | Loopback port constants (`9995` UDP, `9996` WS), Forza reserved port warning (`5200–5300`), strict `validateLoopbackPort` (`1024–65535`), and `isAllowedLoopbackWsUrl` (rejects non-`ws:`, non-loopback hosts, credentials, subpaths, query strings, and hashes). |
| `bridgeScriptGenerator.ts` | Generates `wheelman-udp-bridge.mjs` (v1.2.0) with strict `URL`-parsed `sanitizeAllowedOrigin` and `buildAllowedOriginsList` so embedded origins cannot inject JS or allow wildcard hosts. |
| `udpParser.ts` | Binary Little-Endian `DataView` parser for Forza Motorsport (311B) and Forza Horizon 4/5/6 Dash (324–384B) packets. Validates byte length and clamps every float/int with `Number.isFinite` guards. |
| `telemetryAnalyzer.ts` | Builds smoothed live dyno curves (HP/Torque vs. RPM), detects handling inefficiencies (`understeer`, `wheelspin`, `brake_lockup`, `bottoming_out`, `shift_timing`), extracts profile autofill patches, and summarizes driving sessions (capped at `MAX_SAVED_SESSION_POINTS`). |
| `telemetryAdapter.ts` | Thin adapter boundary wrapping `analyzeTune` for clean evaluation decoupling. |
| `units.ts` | Canonical Imperial ↔ Metric conversion (`PSI`/`bar`, `lbs`/`kg`, `lb/in`/`N/mm`, `in`/`cm`, `hp`/`kW`, `lb-ft`/`N·m`, `mph`/`km/h`, `°F`/`°C`) and display formatting. |
| `tuneDiff.ts` & `fh6SheetFormatter.ts` | Computes field-by-field before/after tune diffs and formats clean plain-text/printable FH6 Quick-Copy Sheets grouped by FH6's 9 in-game tabs. |
| `blueprintRegistry.ts` | Whitelisted `BlueprintId` registry (`sanitizeBlueprintId`), normalized anchor coordinates (wheel hubs, roll center, ARB bar, splitter tip, wing mount), and SVG projection math for Side, Front, and Top views. |

### Static Data, Persistence, Hooks & i18n
- `src/data/fh6CarCatalog.ts` — 690 verified Forza Horizon 6 vehicles stored in compact tuple format (`CompactFh6CarSpec`) and hydrated into `VERIFIED_FH6_CAR_CATALOG`. Composed of 621 fully verified CSV entries (including stock tire labels, front/rear tire sizes, stock suspension labels, rounded Peak Power RPM, Redline RPM, and gear counts) + 69 ManteoMax-only entries flagged `rpmGearsDerived: true`. Known Hennessey VelociRaptor 6X6 weight-split typo fixed (`97% → 57%`).
- `src/data/presets.ts` — Starter garage profiles (`createStarterGarage()`).
- `src/storage/garageStorage.ts` — `localStorage` persistence under `wheelman_lab_v1_state` with full load-time re-sanitization, JSON backup export/import (`2 MB` / `200 cars` cap), dyno run history cap (`5`), driving session history cap (`5`), and change log cap (`10`).
- `src/hooks/useLiveTelemetry.ts` — Persistent WebSocket client hook across workspace tab switches. Validates loopback URL, enforces `512`-byte inbound frame cap, throttles React UI state commits (~30Hz) while logging samples, and provides an offline Demo Run generator.
- `src/i18n/translations.ts` — Complete UI dictionary for 6 locales (`en`, `zh-CN`, `ja`, `es`, `de`, `fr`).
- `src/types/tuning.ts` — Central TypeScript domain types and metadata maps.

### UI Components (`src/components/`)
- `Header.tsx` — Top navigation bar, active vehicle/discipline switcher, Quick Copy Sheet, Share Tune Code, Simple/Pro/Rating detail toggle, and Imperial/Metric toggle.
- `TuningStudio.tsx` & `schematics/*.tsx` — 9-tab tuning interface (`Tires`, `Gearing`, `Alignment`, `ARBs`, `Springs`, `Damping`, `Aero`, `Brake`, `Differential`), `SliderControl`, `NumericInput`, `CorneringBalanceStrip`, `RatingsAlertsPanel`, and 9 interactive SVG schematic components built on `BlueprintCanvas.tsx` & `CadPrimitives.tsx`.
- `BaselineGeneratorView.tsx`, `TroubleshooterView.tsx`, `BeforeAfterView.tsx`, `LiveTelemetryView.tsx`, `GarageView.tsx`, `SettingsView.tsx`.
- Modals: `CarCatalogModal.tsx`, `QuickCopySheetModal.tsx`, `ShareTuneModal.tsx`, `ImportModeModal.tsx`, `ActionTooltip.tsx`.

---

## 4. Data Contracts & State Invariants

1. **Canonical Imperial Storage:** All `CarProfile` weights/power/torque and all `TuneSettings` values are stored in Imperial units regardless of the user's `units` preference. Switching `IMP ↔ MET` never mutates stored tune numbers—only display and input parsing convert them.
2. **Explicit 28-Field Normalization:** `normalizeTuneForProfile()` constructs a brand-new `TuneSettings` object containing only the 28 canonical fields (including bounded `gears` array) clamped to `computeTuneBounds(profile)` and snapped to `FH6_TUNE_STEPS`. Extra keys from external JSON or share codes are discarded.
3. **Factory Suspension Display vs. Upgrade Tier:** Catalog cars whose factory stock dampers are labeled Street/Sport/Race/Rally/Drift load with `upgradeTiers.suspension = 'Stock'` (unless factory-spec `rally`/`offroad`/`drift`/`track_race` justifies tunable coilovers) while preserving `stockSuspensionLabel` for accurate Garage display.
4. **Rounded Peak Power RPM:** Shift-point and gearing calculations use FH6's rounded specification Peak Power RPM rather than noisy single-point dyno spikes unless the user explicitly applies a saved Live Dyno curve or calibration.
5. **Non-Destructive Arrival Links:** Opening `https://wheelmanlab.com/?tune=WML1-...` decodes and sanitizes the share code, removes `?tune=...` from the URL via `history.replaceState`, and opens a confirmation modal (`Import` into garage) instead of silently modifying existing cars.

---

## 5. Complete Threat Model & Security Boundary Matrix

| Attack Vector / Untrusted Input | Potential Risk | Implemented Mitigation | Primary Code & Tests |
| :--- | :--- | :--- | :--- |
| **Malicious `WML1-` share code / URL** | Prototype pollution, XSS via car name, `NaN` physics crash, oversized DoS payload | 8 KB max length, strict base64url regex, `safeJsonParse` reviver, `DANGEROUS_KEYS` blocklist, control-char stripping, `maxLength=80`, explicit 28-field rebuild, React text-only rendering (zero `dangerouslySetInnerHTML`) | `src/engine/tuneShareCode.ts`, `src/engine/bounds.ts`, `src/engine/security.test.ts` |
| **Tampered Garage JSON or Catalog Pack import** | Memory exhaustion, prototype pollution, path traversal via `blueprintId`, inverted slider bounds | 2 MB file cap, 200-car garage / 1,000-car catalog cap, `sanitizeBlueprintId` strict whitelist, `sanitizeIdentifier` reserved-key rejection, `computeTuneBounds` inverted-pair guard, `try/catch` file reading | `src/storage/garageStorage.ts`, `src/engine/catalogEngine.ts`, `src/engine/blueprintRegistry.ts`, `src/engine/security.test.ts` |
| **Cross-Site WebSocket Hijacking (CSWSH) or DNS Rebinding against local bridge** | Malicious website silently connecting to user's `127.0.0.1:9996` bridge | Bridge enforces exact `ALLOWED_HOSTS` (`127.0.0.1:<port>`, `localhost:<port>`), exact `ALLOWED_ORIGINS` (`URL`-parsed), loopback `remoteAddress` check, `Sec-WebSocket-Version: 13`, 16-byte `Sec-WebSocket-Key`, max 2 WS clients, `server.maxConnections = 8` | `src/engine/bridgeScriptGenerator.ts`, `src/engine/security.test.ts` |
| **Bridge script code injection via crafted origin** | Arbitrary JS emitted into downloaded `wheelman-udp-bridge.mjs` | `sanitizeAllowedOrigin` uses `new URL()`, rejects credentials/paths/queries/hashes/wildcards, allows only `http://localhost|127.0.0.1` or valid `https://` hostnames, serialized with `JSON.stringify` | `src/engine/bridgeScriptGenerator.ts`, `src/engine/security.test.ts` |
| **Malformed / flooding UDP packets or slow WS client** | Memory bloat, `NaN` corruption, UI freeze | Bridge validates size (`311` or `324–384` bytes), ignores inbound WS client data, drops slow clients exceeding `65,536` bytes buffered; browser drops WS frames `> 512` bytes, clamps all `DataView` values, throttles React commits (~30Hz) | `src/engine/bridgeScriptGenerator.ts`, `src/engine/udpParser.ts`, `src/hooks/useLiveTelemetry.ts` |
| **Clickjacking, MIME sniffing, Referrer leakage, Script injection** | Framing attacks, query-string `?tune=` leak via `Referer`, XSS escalation | `public/_headers` sets `CSP` (`script-src 'self'`, `frame-ancestors 'none'`, `object-src 'none'`, `base-uri 'self'`, `form-action 'self'`), `X-Frame-Options: DENY`, `X-Content-Type-Options: nosniff`, `Referrer-Policy: no-referrer`, HSTS, COOP, CORP + `<meta name="referrer" content="no-referrer">` | `public/_headers`, `index.html`, `public/404.html` |
| **Scanner / brand-impersonation false positives on static hosting** | Automated scanners logging `200 OK` on `/.env` or brand slugs | Top-level `public/404.html` + `public/404.css` disables Cloudflare Pages SPA fallback; unknown paths return `404` + `cache-control: no-store` + `noindex, nofollow` | `public/404.html`, `public/404.css`, `public/robots.txt`, `public/sitemap.xml` |

---

## 6. Intentional Design Decisions & Non-Issues

Reviewers should **not** treat the following as defects:
- **`connect-src 'self' ws://127.0.0.1:* ws://localhost:*`** in `public/_headers` — Required in production for Live FH6 Telemetry.
- **`style-src 'self' 'unsafe-inline' https://fonts.googleapis.com`** in `public/_headers` — Required for React's dynamic inline progress/gauge styles; `404.html` already avoids inline styles via `/404.css`.
- **No `_redirects` catch-all & no URL routing** — Intentional so only `/` and static assets return `200`.
- **No server-side PUT/POST handlers** — Cloudflare Pages returns `204` for unsupported static methods.
- **No user authentication or cloud sync** — Local-only privacy architecture by design.
- **Google Fonts stylesheet in `index.html`** — Permitted explicitly by `style-src` and `font-src`; app gracefully falls back to system fonts when completely offline.

---

## 7. Auditor & Codex Verification Runbook

### Step 1: Run Automated Baseline Verification
```bash
npm run lint     # Must exit 0 with zero TypeScript errors
npm test         # Must pass all unit & security suites in src/engine/*.test.ts
npm run build    # Must emit clean dist/ with 404.html, 404.css, _headers, robots.txt, sitemap.xml
```

### Step 2: Structured Audit Checklist
When performing a full pre-launch review, verify each area and report only reproducible, high-signal findings (with file path, line number, severity, and concrete fix):

1. **Security & Privacy Audit**
   - Verify zero `dangerouslySetInnerHTML`, `innerHTML`, `eval`, `new Function`, or unvalidated `href`/`window.open` sinks exist in `src/`.
   - Verify no external `fetch()`, `XMLHttpRequest`, beacon, or remote WebSocket calls exist anywhere in `src/`.
   - Audit `src/engine/bridgeScriptGenerator.ts` for RFC 6455 handshake edge cases, socket error cleanup, or CLI `--origin=` validation gaps.
   - Audit `src/engine/tuneShareCode.ts`, `src/engine/catalogEngine.ts`, and `src/storage/garageStorage.ts` for unhandled exceptions on adversarial inputs (deeply nested JSON, `null` fields, negative/huge numbers, sparse arrays, reserved prototype keys).
   - Verify `dist/` contains zero leftover development files, source maps with secrets, or broken asset paths.

2. **Physics, Units & Catalog Correctness**
   - Test extreme edge cases in `physicsEngine.ts` and `baselineGenerator.ts`: 1-speed EV, 10-speed ICE, 300 lb microcar, 15,000 lb truck, AWD/FWD/RWD, all 7 disciplines, all locked parts (`Stock` across the board).
   - Check `units.ts` + `NumericInput.tsx` + `SliderControl.tsx` for Metric↔Imperial conversion drift when nudging sliders or editing numeric inputs directly.
   - Spot-check `src/data/fh6CarCatalog.ts` for impossible specs (e.g., `peakPowerRpm > redlineRpm`, `frontWeightPct` outside `30–70`, `gearCount` outside `1–10`, duplicate IDs).

3. **State, Storage & Live Telemetry Reliability**
   - Check `src/App.tsx` and `src/storage/garageStorage.ts` for `localStorage` quota-exceeded safety, state migration edge cases, and car deletion when only 1 car remains.
   - Inspect `src/hooks/useLiveTelemetry.ts` for WebSocket cleanup on unmount/port change, memory growth on long driving sessions, and timer leaks.

4. **UI, Accessibility & Build Hygiene**
   - Check modal keyboard escape/focus behavior, form `<label htmlFor>` associations, and mobile viewport overflow.
   - Verify `public/_headers`, `public/404.html`, `public/404.css`, `public/robots.txt`, and `public/sitemap.xml` are copied cleanly into `dist/`.
