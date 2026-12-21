import { BridgeSettings } from '../types/tuning';

const VALID_HOSTNAME_RE =
  /^(?:[a-zA-Z0-9](?:[a-zA-Z0-9-]{0,61}[a-zA-Z0-9])?\.)+[a-zA-Z]{2,63}$/;

/**
 * Strictly validates an origin before embedding it into the downloadable bridge script,
 * preventing code injection, malformed ports, degenerate hostnames, or wildcard origins.
 */
export function sanitizeAllowedOrigin(origin: string | undefined | null): string | null {
  if (!origin || typeof origin !== 'string') return null;
  const trimmed = origin.trim();
  if (trimmed.length === 0 || trimmed.length > 160) return null;

  try {
    const parsed = new URL(trimmed);
    if (parsed.origin !== trimmed) return null;
    if (parsed.username || parsed.password) return null;
    if (parsed.pathname !== '/' || parsed.search || parsed.hash) return null;

    if (parsed.port) {
      const portNum = Number.parseInt(parsed.port, 10);
      if (!Number.isInteger(portNum) || portNum < 1 || portNum > 65535) return null;
    }

    if (parsed.protocol === 'http:') {
      if (parsed.hostname !== 'localhost' && parsed.hostname !== '127.0.0.1') return null;
      return parsed.origin;
    }

    if (parsed.protocol === 'https:') {
      if (
        parsed.hostname !== 'localhost' &&
        parsed.hostname !== '127.0.0.1' &&
        !VALID_HOSTNAME_RE.test(parsed.hostname)
      ) {
        return null;
      }
      return parsed.origin;
    }

    return null;
  } catch {
    return null;
  }
}

export function buildAllowedOriginsList(currentOrigin?: string): string[] {
  const defaults = new Set<string>([
    'http://localhost:3000',
    'http://127.0.0.1:3000',
  ]);
  const safe = sanitizeAllowedOrigin(currentOrigin);
  if (safe) defaults.add(safe);
  return Array.from(defaults);
}

/**
 * Generates a self-contained, zero-dependency Node.js ES module (wheelman-udp-bridge.mjs)
 * that listens ONLY on 127.0.0.1 for Forza Horizon 6 Data Out UDP packets and forwards
 * valid binary frames one-way over a strict Origin- and Host-checked local WebSocket.
 */
export function generateBridgeScriptSource(
  settings: BridgeSettings,
  currentOrigin?: string
): string {
  const udpPort = Math.max(1024, Math.min(65535, Math.round(settings.udpPort || 9995)));
  const wsPort = Math.max(1024, Math.min(65535, Math.round(settings.wsPort || 9996)));
  const origins = buildAllowedOriginsList(currentOrigin);

  return `#!/usr/bin/env node
/**
 * WheelMan Lab — Hardened Local FH6 UDP Telemetry Bridge (v1.2.0)
 * Zero third-party dependencies (uses ONLY built-in Node.js modules).
 *
 * Security Guarantees:
 *  - Binds strictly to 127.0.0.1 (unreachable from Wi-Fi, LAN, or internet)
 *  - Enforces exact browser Origin allowlist, loopback remoteAddress, and Host header (blocks DNS rebinding)
 *  - Requires RFC 6455 Sec-WebSocket-Version: 13 and valid 16-byte Sec-WebSocket-Key
 *  - Strictly read-only one-way stream (drops inbound payloads & enforces outbound backpressure caps)
 *  - Zero file I/O, zero shell execution, zero outbound network calls
 *  - Validates Forza UDP packet size (311 or 324–384 bytes) & caps clients (max 2)
 *
 * Usage:
 *   node wheelman-udp-bridge.mjs
 *   (Optional custom origin: node wheelman-udp-bridge.mjs --origin=https://yourdomain.com)
 */

import dgram from 'node:dgram';
import http from 'node:http';
import crypto from 'node:crypto';

const HOST = '127.0.0.1';
const UDP_PORT = ${udpPort};
const WS_PORT = ${wsPort};
const MAX_CLIENTS = 2;
const MAX_OUTBOUND_BUFFER_BYTES = 65536;
const WS_MAGIC_GUID = '258EAFA5-E914-47DA-95CA-C5AB0DC85B11';
const VALID_HOSTNAME_RE = /^(?:[a-zA-Z0-9](?:[a-zA-Z0-9-]{0,61}[a-zA-Z0-9])?\\.)+[a-zA-Z]{2,63}$/;
const ALLOWED_HOSTS = new Set([\`127.0.0.1:\${WS_PORT}\`, \`localhost:\${WS_PORT}\`]);

const ALLOWED_ORIGINS = new Set(${JSON.stringify(origins, null, 2)});

function parseSafeCliOrigin(raw) {
  const trimmed = String(raw || '').trim();
  if (!trimmed || trimmed.length > 160) return null;
  try {
    const parsed = new URL(trimmed);
    if (parsed.origin !== trimmed || parsed.username || parsed.password) return null;
    if (parsed.pathname !== '/' || parsed.search || parsed.hash) return null;
    if (parsed.port) {
      const p = Number.parseInt(parsed.port, 10);
      if (!Number.isInteger(p) || p < 1 || p > 65535) return null;
    }
    if (parsed.protocol === 'http:') {
      return parsed.hostname === 'localhost' || parsed.hostname === '127.0.0.1' ? parsed.origin : null;
    }
    if (parsed.protocol === 'https:') {
      return parsed.hostname === 'localhost' || parsed.hostname === '127.0.0.1' || VALID_HOSTNAME_RE.test(parsed.hostname)
        ? parsed.origin
        : null;
    }
    return null;
  } catch {
    return null;
  }
}

for (const arg of process.argv.slice(2)) {
  if (arg.startsWith('--origin=')) {
    const safeOrigin = parseSafeCliOrigin(arg.slice('--origin='.length));
    if (safeOrigin) {
      ALLOWED_ORIGINS.add(safeOrigin);
    }
  }
}

function isValidForzaPacketSize(len) {
  return len === 311 || (len >= 324 && len <= 384);
}

function isLoopbackRemote(addr) {
  return addr === '127.0.0.1' || addr === '::ffff:127.0.0.1' || addr === '::1';
}

function safeLogText(str) {
  return String(str || '').replace(/[\\r\\n\\t\\x00-\\x1f\\x7f]/g, '').slice(0, 120);
}

/** @type {Set<import('node:net').Socket>} */
const clients = new Set();

function encodeWsBinaryFrame(payload) {
  const len = payload.length;
  let header;
  if (len < 126) {
    header = Buffer.from([0x82, len]);
  } else {
    header = Buffer.alloc(4);
    header[0] = 0x82;
    header[1] = 126;
    header.writeUInt16BE(len, 2);
  }
  return Buffer.concat([header, payload]);
}

const WS_KEY_RE = /^[A-Za-z0-9+/]{22}==$/;
const MAX_INBOUND_WS_BYTES = 4096;

const server = http.createServer((_req, res) => {
  res.writeHead(404, { 'Content-Type': 'text/plain', 'X-Content-Type-Options': 'nosniff' });
  res.end('WheelMan Lab local WebSocket bridge only.');
});
server.maxConnections = 8;
server.headersTimeout = 5000;
server.requestTimeout = 5000;

server.on('error', (err) => {
  console.error('[WheelMan Bridge] Local WebSocket server error:', safeLogText(err.message));
});

server.on('upgrade', (req, socket) => {
  // Attach early error handler so abrupt disconnects during handshake never crash Node.js
  socket.on('error', () => {
    clients.delete(socket);
  });

  const host = typeof req.headers.host === 'string' ? req.headers.host.trim().toLowerCase() : '';
  const origin = typeof req.headers.origin === 'string' ? req.headers.origin : '';
  const wsKey = typeof req.headers['sec-websocket-key'] === 'string' ? req.headers['sec-websocket-key'].trim() : '';
  const wsVersion = typeof req.headers['sec-websocket-version'] === 'string' ? req.headers['sec-websocket-version'].trim() : '';
  const upgrade = typeof req.headers.upgrade === 'string' ? req.headers.upgrade.toLowerCase() : '';

  if (
    !isLoopbackRemote(socket.remoteAddress) ||
    !ALLOWED_HOSTS.has(host) ||
    upgrade !== 'websocket' ||
    wsVersion !== '13' ||
    !WS_KEY_RE.test(wsKey) ||
    !ALLOWED_ORIGINS.has(origin)
  ) {
    if (origin && !ALLOWED_ORIGINS.has(origin)) {
      console.warn(\`[WheelMan Bridge] Rejected unauthorized browser origin: \${safeLogText(origin)}\`);
      console.warn(\`[WheelMan Bridge] If this is your WheelMan Lab URL, restart with: node wheelman-udp-bridge.mjs --origin=\${safeLogText(origin)}\`);
    }
    socket.write('HTTP/1.1 403 Forbidden\\r\\nConnection: close\\r\\n\\r\\n');
    socket.destroy();
    return;
  }

  if (clients.size >= MAX_CLIENTS) {
    socket.write('HTTP/1.1 503 Service Unavailable\\r\\nConnection: close\\r\\n\\r\\n');
    socket.destroy();
    return;
  }

  const acceptKey = crypto
    .createHash('sha1')
    .update(wsKey + WS_MAGIC_GUID)
    .digest('base64');

  socket.write(
    [
      'HTTP/1.1 101 Switching Protocols',
      'Upgrade: websocket',
      'Connection: Upgrade',
      \`Sec-WebSocket-Accept: \${acceptKey}\`,
      '',
      '',
    ].join('\\r\\n')
  );

  clients.add(socket);
  console.log(\`[WheelMan Bridge] Browser connected (\${safeLogText(origin)}) — active tabs: \${clients.size}\`);

  // Read-only stream: drop any inbound payloads except close frames, and disconnect floods
  let inboundBytes = 0;
  socket.on('data', (chunk) => {
    inboundBytes += chunk.length;
    if (inboundBytes > MAX_INBOUND_WS_BYTES) {
      socket.destroy();
      return;
    }
    if (chunk.length > 0 && (chunk[0] & 0x0f) === 0x08) {
      socket.end();
    }
  });

  const cleanup = () => {
    if (clients.delete(socket)) {
      console.log(\`[WheelMan Bridge] Browser disconnected — active tabs: \${clients.size}\`);
    }
  };
  socket.on('close', cleanup);
});

const udp = dgram.createSocket('udp4');
let lastBroadcastMs = 0;
let lastInvalidWarnMs = 0;
let sawAnyPacket = false;
let sawActiveRacePacket = false;

udp.on('message', (msg, rinfo) => {
  if (rinfo.address !== '127.0.0.1') return;
  if (msg.length > 512) return;

  if (!isValidForzaPacketSize(msg.length)) {
    const nowWarn = Date.now();
    if (nowWarn - lastInvalidWarnMs > 10000) {
      lastInvalidWarnMs = nowWarn;
      console.warn(\`[WheelMan Bridge] Ignored UDP packet with unexpected size (\${msg.length} bytes; expected 311 or 324–384).\`);
    }
    return;
  }

  const isRaceOn = msg.length >= 4 && msg.readInt32LE(0) === 1;
  if (!sawAnyPacket) {
    sawAnyPacket = true;
    console.log(\`[WheelMan Bridge] First FH6 UDP packet received (\${msg.length} bytes, isRaceOn=\${isRaceOn ? 1 : 0})!\`);
    if (!isRaceOn) {
      console.log('[WheelMan Bridge] Game is paused or in a menu — unpause and drive on the road to stream live telemetry.');
    }
  }
  if (isRaceOn && !sawActiveRacePacket) {
    sawActiveRacePacket = true;
    console.log('[WheelMan Bridge] Live driving telemetry active — streaming to WheelMan Lab!');
  }

  if (clients.size === 0) return;

  // Throttle to ~30Hz for crisp browser charts with minimal CPU overhead
  const now = Date.now();
  if (now - lastBroadcastMs < 33) return;
  lastBroadcastMs = now;

  const frame = encodeWsBinaryFrame(msg);
  for (const sock of clients) {
    if (sock.destroyed || !sock.writable) {
      clients.delete(sock);
      continue;
    }
    if (sock.writableLength > MAX_OUTBOUND_BUFFER_BYTES) {
      sock.destroy();
      clients.delete(sock);
      continue;
    }
    sock.write(frame);
  }
});

udp.on('error', (err) => {
  console.error('[WheelMan Bridge] UDP socket error:', safeLogText(err.message));
});

udp.bind(UDP_PORT, HOST, () => {
  console.log(\`[WheelMan Bridge] Listening for FH6 Data Out UDP on \${HOST}:\${UDP_PORT}\`);
  if (UDP_PORT >= 5200 && UDP_PORT <= 5300) {
    console.warn('[WheelMan Bridge] WARNING: Ports 5200–5300 conflict with Forza internal sockets! Switch to port 9995 in Settings & FH6.');
  }
  console.log(\`[WheelMan Bridge] In FH6 -> Settings -> HUD & Gameplay -> Data Out: ON | IP: \${HOST} | Port: \${UDP_PORT}\`);
});

server.listen(WS_PORT, HOST, () => {
  console.log(\`[WheelMan Bridge] Local WebSocket ready on ws://\${HOST}:\${WS_PORT}\`);
  console.log('[WheelMan Bridge] Allowed origins:', Array.from(ALLOWED_ORIGINS).join(', '));
  console.log('[WheelMan Bridge] Waiting for browser & active FH6 driving...');
});
`;
}
