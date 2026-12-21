# Security & Transparency Policy — WheelMan Lab

WheelMan Lab (`https://wheelmanlab.com`) is designed from the ground up for **minimum attack surface, strict client-side isolation, and verifiable user safety**. Because players may choose to run an optional local telemetry bridge script alongside Forza Horizon 6 on their gaming PC, every security boundary in this application is documented below so users and researchers can inspect and verify it directly.

---

## Reporting a Vulnerability (Private Disclosure)

Please **do not** open a public GitHub Issue for security vulnerabilities.

Instead, report vulnerabilities confidentially using **GitHub Private Vulnerability Reporting**:

1. Navigate to this repository's **Security** tab on GitHub.
2. Select **Advisories** → **Report a vulnerability**.
3. Include a clear description of the issue, reproduction steps or proof-of-concept input, and potential impact.

This keeps disclosures encrypted and private until a fix is verified and deployed.

---

## Architecture & Security Posture

WheelMan Lab is deployed as a **100% static Vite + React Single-Page Application** on Cloudflare Pages (`dist/`):

- **Zero backend code:** No Cloudflare Pages Functions, no server endpoints, no databases, no authentication tokens, and no third-party analytics or ad scripts.
- **Zero environment secrets:** No API keys or runtime credentials exist in the repository or hosting environment.
- **Strict HTTP security headers (`public/_headers`):**
  - `Content-Security-Policy` locks script execution strictly to `'self'`, blocks framing (`frame-ancestors 'none'`), disables `<object>`/`<embed>` (`object-src 'none'`), restricts `<base>` and `<form>` targets to `'self'`, and allows WebSocket connections **only** to local loopback (`ws://127.0.0.1:* ws://localhost:*`) for Live FH6 Telemetry.
  - `Strict-Transport-Security: max-age=31536000; includeSubDomains`
  - `Cross-Origin-Opener-Policy: same-origin` and `Cross-Origin-Resource-Policy: same-origin`
  - `X-Content-Type-Options: nosniff`, `X-Frame-Options: DENY`, `Referrer-Policy: no-referrer`
  - `Permissions-Policy: camera=(), microphone=(), geolocation=(), payment=(), usb=()`
- **No SPA catch-all fallback (`public/404.html`):** Unknown URL paths return genuine HTTP `404` responses (`cache-control: no-store`, `noindex, nofollow`) with zero inline scripts or inline styles (`public/404.css`).

---

## Hardened Input & Data Boundaries

Every untrusted data surface is validated, length-capped, and clamped before touching application state:

| Untrusted Surface | Active Defenses |
| :--- | :--- |
| **Shared Tune Codes & URLs (`/?tune=WML1-...`)** | 8 KB max code length, strict base64url regex validation, `safeJsonParse` prototype-key reviver (`__proto__`, `constructor`, `prototype`), array length caps, strict `http(s)` origin checks, explicit 28-field tune rebuild, and confirmation modal before importing (never auto-overwrites user garage). |
| **Garage JSON Backups & Catalog Packs** | 2 MB file-size cap, max 200 garage vehicles / 1,000 catalog cars, control-character stripping, identifier reserved-key filtering, numeric clamping with `Number.isFinite` guards, and whitelist validation on `blueprintId`. |
| **Browser `localStorage` (`wheelman_lab_v1_state`)** | Full schema re-sanitization and bounds normalization on every load; safe fallback to defaults on corrupt or tampered storage. |
| **Live Telemetry WebSocket Client** | Client URL validator (`src/engine/telemetryBridge.ts`) enforces `ws://` protocol, `127.0.0.1` / `localhost` hostname only, rejects credentials/query/hash/subpaths, enforces port range `1024–65535`, caps inbound frames at 512 bytes, and throttles UI state commits. |
| **Raw Forza UDP Binary Packets** | `src/engine/udpParser.ts` accepts only valid Forza Dash packet lengths (`311` or `324–384` bytes) and clamps every `DataView` float/int with `Number.isFinite` protection against `NaN`/`Infinity`. |

---

## Optional Local UDP Bridge (`wheelman-udp-bridge.mjs`) Safety

Browsers cannot listen directly on raw UDP ports, so Live Dyno uses a small, human-readable Node.js script generated from `src/engine/bridgeScriptGenerator.ts` (v1.2.0):

- **Zero third-party dependencies:** Uses only Node.js built-ins (`node:dgram`, `node:http`, `node:crypto`). No `npm install` and no compiled binaries.
- **Strictly local loopback:** Binds only to `127.0.0.1` (unreachable from LAN, Wi-Fi, or the internet) and verifies `socket.remoteAddress` is loopback.
- **DNS-rebinding & Cross-Site WebSocket Hijacking protection:** Enforces exact `Host` allowlist (`127.0.0.1:<port>`, `localhost:<port>`), exact `Origin` allowlist (validated via strict `URL` parser), `Sec-WebSocket-Version: 13`, and 16-byte `Sec-WebSocket-Key`.
- **Read-only one-way stream:** Inbound client frames are ignored/dropped; outbound socket buffering is capped at `65,536` bytes (`MAX_OUTBOUND_BUFFER_BYTES`); max `2` concurrent WebSocket clients and `8` total TCP sockets.
- **Zero OS access:** No filesystem reads/writes, no child-process execution, and no outbound network connections.

---

## Independent Verification

Run the automated security and engine regression suite locally:

```bash
npm install
npm run lint
npm test
npm run build
```

The test suite includes dedicated security regression tests in `src/engine/security.test.ts` covering prototype-pollution resistance, smuggled JSON properties, malformed share codes, loopback WebSocket enforcement, and bridge script origin/host validation.
