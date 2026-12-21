# AGENTS.md — Automated Reviewer & Codex Instructions for WheelMan Lab

This file defines the ground truth, verification commands, review rules, and intentional architectural invariants for **WheelMan Lab** (`https://wheelmanlab.com`). Read this file and [`ARCHITECTURE.md`](./ARCHITECTURE.md) before analyzing or proposing changes.

---

## 1. Project Identity & Deployment Pipeline

- **What this app is:** A 100% client-side, offline-capable visual tuning studio, 690-car Forza Horizon 6 catalog, physics baseline generator, handling troubleshooter, and optional Live UDP Telemetry workbench.
- **Stack:** Vite 8 + React 19 + TypeScript + Tailwind CSS v4 + Lucide icons. Zero runtime backend, zero databases, zero external API calls, zero analytics, zero environment variables.
- **Production Hosting:** Cloudflare Pages (`wheelmanlab.com`), auto-deploying directly from GitHub `main` via `npm run build` → `dist/`. No Cloudflare Pages Functions or bindings are configured.
- **License Posture:** Source-Available (**All Rights Reserved — Public View & Audit Only**). Copyright © 2026 `whateverisclever`.

---

## 2. Mandatory Review & Branch Guardrails

1. **NEVER push directly to `main`.** Every push to `main` triggers an immediate production deployment to `https://wheelmanlab.com`.
2. **Default to read-only audit & reporting:** When asked to review the codebase, report concrete, verified findings with exact file paths, line numbers, impact, and minimal reproduction steps. Only open edits on an isolated branch/PR if explicitly instructed.
3. **Verify before reporting:** Run the local check commands below and inspect the actual code paths before filing any finding—do not speculate about runtime behavior or hosting headers without reading `public/_headers`, `public/404.html`, and the relevant `src/engine/*` modules.

---

## 3. Build, Lint & Test Commands

Run these commands from the repository root (Node.js 18+):

```bash
npm run lint    # Strict TypeScript check: tsc --noEmit
npm test        # Runs all unit & security suites: tsx --test src/engine/*.test.ts
npm run build   # Builds static Cloudflare Pages bundle into dist/
```

All tests in `src/engine/engine.test.ts`, `src/engine/v1_1.test.ts`, `src/engine/v1_6.test.ts`, and `src/engine/security.test.ts` must pass with zero failures.

---

## 4. Intentional Quirks & Non-Negotiable Invariants (DO NOT FLAG AS BUGS)

The items below are **intentional production design decisions** that have already been verified against live Cloudflare Pages traffic and security requirements. Do **not** flag them as accidental bugs or suggest removing them:

1. **KEEP `ws://127.0.0.1:* ws://localhost:*` in `public/_headers` `connect-src`:**
   - These are **NOT** leftover Vite dev/HMR entries.
   - They are **required in production** so `https://wheelmanlab.com` can connect to the user's local Node.js FH6 UDP-to-WebSocket telemetry bridge (`ws://127.0.0.1:9996` default, configurable loopback port `1024–65535`). Removing them breaks Live Telemetry for all production users.
2. **KEEP `'unsafe-inline'` in `public/_headers` `style-src`:**
   - Required by the React SPA for dynamic inline gauge/meter widths and colors (`style={{ width: ... }}`).
   - `script-src` remains strictly `'self'` (zero inline scripts anywhere).
   - `public/404.html` intentionally uses an external stylesheet (`public/404.css`) with zero inline `<style>` or `<script>` blocks.
3. **NO React Router & NO `_redirects` SPA catch-all:**
   - `public/404.html` intentionally disables Cloudflare Pages' default SPA fallback so scanner probes (`/.env`, `/wp-admin`, brand-impersonation paths, `/ads.txt`) return genuine HTTP `404` (`cache-control: no-store`) instead of `200 OK`.
   - All workspaces render at `/` via React client state, and tune share URLs resolve via `/?tune=WML1-...`.
   - **Never** add a `/* /index.html 200` rule to `public/_redirects`.
4. **Zero Backend / Zero Server Endpoints:**
   - Do not suggest adding server-side APIs, databases, user auth, analytics, or Cloudflare Pages Functions. Cloudflare's edge handles WAF rules (`.env`, `.git`, WordPress probes, spoofed `early hints` UA) and IP burst rate limiting before requests reach Pages.
5. **Share-Code (`WML1-`) Backward Compatibility:**
   - In `src/engine/tuneShareCode.ts`, `VALID_CLASSES` intentionally keeps `'X'` at index `6` and `'R'` at index `7` so existing `WML1-` tune codes continue decoding identically. Never reorder enum lookup arrays used by the share-code codec.
6. **Canonical Internal Units Are Imperial:**
   - All stored tunes, physics formulas, and catalog entries use canonical Imperial units (`PSI`, `lbs`, `lb/in`, `in`, `hp`, `lb-ft`, `mph`, `°F`). Metric conversion happens strictly at UI display/input boundaries via `src/engine/units.ts`.
7. **FH6 Slider Step Snapping:**
   - Every tune value generated or normalized must snap to real Forza Horizon 6 in-game slider increments defined in `FH6_TUNE_STEPS` (`src/engine/bounds.ts`).
8. **Vite Config Environment Hook:**
   - `vite.config.ts` intentionally preserves `hmr: process.env.DISABLE_HMR !== 'true'` and the `copy-unbundled-src-assets` build hook for container preview tooling. Do not remove them.

---

## 5. High-Value Audit Focus Areas

When auditing this codebase, focus effort on real defects with user impact:

1. **Security & Input Hardening:**
   - Prototype pollution, property smuggling, ReDoS, or unbounded allocations in `src/engine/tuneShareCode.ts`, `src/engine/catalogEngine.ts`, `src/storage/garageStorage.ts`, and `src/engine/udpParser.ts`.
   - Origin/Host/loopback bypasses, frame parsing bugs, or socket leak paths in `src/engine/bridgeScriptGenerator.ts` and `src/engine/telemetryBridge.ts`.
   - XSS, unsafe `href`/URL handling, or CSP violations across `src/components/**` and `public/**`.
2. **Physics, Math & Unit Integrity:**
   - `NaN` / `Infinity` / divide-by-zero edge cases across extreme car profiles (e.g., 1-speed EVs, 10-speed transmissions, ultra-light 300 lb cars, 15,000 lb trucks, custom bounds).
   - Imperial ↔ Metric round-trip drift or slider clamping bugs in `src/engine/units.ts`, `src/engine/bounds.ts`, `src/components/NumericInput.tsx`, and `src/components/SliderControl.tsx`.
   - Consistency between `src/engine/upgradeTiers.ts`, `src/engine/baselineGenerator.ts`, `src/engine/physicsEngine.ts`, and `src/engine/troubleshooter.ts`.
3. **State Integrity & Persistence:**
   - Race conditions, stale closures, or data loss when switching cars, importing garage JSON (`merge` vs `replace`), loading `/?tune=WML1-...`, or clearing/saving telemetry sessions and calibrations.
   - `localStorage` quota overflow handling in `src/storage/garageStorage.ts`.
4. **UI, Accessibility & Performance:**
   - Keyboard navigation, ARIA semantics, focus traps in modals, responsive mobile layout clipping, and unnecessary high-frequency React re-renders during live 60Hz UDP telemetry (`src/hooks/useLiveTelemetry.ts`).

---

## 6. Reference Documents

- [`ARCHITECTURE.md`](./ARCHITECTURE.md) — Complete Master Architecture, Subsystem Reference, Threat Model & Audit Runbook.
- [`SECURITY.md`](./SECURITY.md) — Public Security Policy, CSP/Bridge Guarantees & Private Disclosure Process.
- [`README.md`](./README.md) — User-Facing Overview & Local Verification Steps.
- [`LICENSE`](./LICENSE) — Source-Available All Rights Reserved (View & Audit Only) Terms.
