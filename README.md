# WheelMan Lab

**Interactive Visual Tuning Studio, 690-Car Catalog & Live UDP Telemetry Workbench for Forza Horizon 6**

Live App: **[https://wheelmanlab.com](https://wheelmanlab.com)**
Repository Posture: **Source-Available (All Rights Reserved — Public View & Audit Only)**

> WheelMan Lab is 100% free, 100% client-side, and requires no accounts, no logins, no analytics, and no external API calls. This repository is published so any player or security researcher can independently inspect every line of code—including the optional local UDP telemetry bridge—and verify its privacy and safety.

---

## Core Capabilities

- **Interactive Tuning Studio** — Real-time physics evaluation and live 2D motorsport engineering schematics across all 9 Forza Horizon 6 tuning categories (*Tires, Gearing, Alignment, ARBs, Springs, Damping, Aero, Brake, Differential*), snapped strictly to FH6 in-game slider increments.
- **690-Car Offline FH6 Catalog** — Instant local search and filtering across 690 Forza Horizon 6 vehicles (621 with verified stock tires, suspension specs, redline RPM, peak power RPM, and gear counts, plus 69 vehicles flagged as estimated and calibratable via Live Telemetry).
- **Physics v2 Baseline Generator** — Generates discipline-aware, track-length-aware, and input-device-aware (Controller vs. Wheel) baseline tunes with side-by-side diffs, 1-click Undo, and printable/copyable FH6 Quick-Copy Sheets.
- **Handling Troubleshooter** — Plain-English symptom diagnosis (entry understeer, exit wheelspin, brake lockup, bottoming out, top-speed gearing, drift angle recovery) mapped directly to targeted slider fixes.
- **Optional Live FH6 UDP Dyno & Telemetry** — Streams Forza Horizon 6's built-in `Data Out` UDP feed into your browser via a tiny, zero-dependency local Node.js bridge (`wheelman-udp-bridge.mjs`) to plot live dyno curves, 4-corner tire temps/slip/suspension travel, session comparisons, and automatic handling inefficiency detection.
- **Portable Offline Sharing & Backups** — Compact `WML1-...` tune share codes, shareable `/?tune=WML1-...` URLs, local JSON garage backups, and 6-language UI support (*English, Simplified Chinese, Japanese, Spanish, German, French*) with Imperial/Metric toggling.

---

## Privacy & Zero-Backend Guarantee

- **No backend server, no database, no user accounts, no cookies, no trackers, and no analytics.**
- **Zero API keys or secrets:** See `.env.example`—no environment variables are required to build or run WheelMan Lab.
- **Local-only persistence:** Your garage, tunes, dyno runs, and preferences live exclusively in your browser's `localStorage` (`wheelman_lab_v1_state`).
- **Offline-first Live Telemetry:** The optional `wheelman-udp-bridge.mjs` script uses only built-in Node.js modules (`node:dgram`, `node:http`, `node:crypto`), binds strictly to `127.0.0.1`, performs zero file I/O or shell execution, and makes zero outbound network requests.

For the full threat model, Content Security Policy details, and vulnerability reporting instructions, read **[`SECURITY.md`](./SECURITY.md)**.
For technical reviewers and automated auditors, read **[`ARCHITECTURE.md`](./ARCHITECTURE.md)** and **[`AGENTS.md`](./AGENTS.md)**.

---

## Independent Local Verification

Anyone auditing this repository can verify the build, TypeScript types, and automated unit + security tests locally (requires Node.js 18+):

```bash
# 1. Install dependencies
npm install

# 2. TypeScript strict type-check
npm run lint

# 3. Run all unit & security regression tests
npm test

# 4. Build the exact static bundle deployed to Cloudflare Pages (dist/)
npm run build
```

---

## License & Disclaimer

- **License:** Copyright © 2026 `whateverisclever`. **All Rights Reserved — Public View & Audit Only.** See [`LICENSE`](./LICENSE) for full terms. You may view, inspect, and locally verify this code, but you may not copy, modify, redistribute, host, or use it commercially without written permission.
- **Unofficial Community Tool:** WheelMan Lab is an independent fan-built tool for Forza Horizon 6 players and is not affiliated with, endorsed by, or sponsored by Microsoft Corporation, Xbox Game Studios, or Playground Games.
