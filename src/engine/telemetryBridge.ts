export const DEFAULT_FH6_UDP_PORT = 9995;
export const DEFAULT_BRIDGE_WS_PORT = 9996;
export const FORZA_RESERVED_PORT_MIN = 5200;
export const FORZA_RESERVED_PORT_MAX = 5300;

/**
 * Forza Horizon / Motorsport internally binds outgoing telemetry sockets inside
 * ports 5200–5300, so listening on that range can silently conflict with FH6.
 */
export function isForzaReservedPort(port: number): boolean {
  return Number.isInteger(port) && port >= FORZA_RESERVED_PORT_MIN && port <= FORZA_RESERVED_PORT_MAX;
}

/**
 * Enforces strict loopback-only WebSocket connections so WheelMan Lab can NEVER
 * open a telemetry socket to an external or remote host.
 */
export function validateLoopbackPort(port: number): number | null {
  if (!Number.isInteger(port)) return null;
  if (port < 1024 || port > 65535) return null;
  return port;
}

export function buildSafeLoopbackWsUrl(wsPort: number): string | null {
  const validPort = validateLoopbackPort(wsPort);
  if (validPort === null) return null;
  return `ws://127.0.0.1:${validPort}`;
}

export function isAllowedLoopbackWsUrl(rawUrl: string): boolean {
  try {
    const parsed = new URL(rawUrl);
    if (parsed.protocol !== 'ws:') return false;
    if (parsed.hostname !== '127.0.0.1' && parsed.hostname !== 'localhost') return false;
    if (parsed.username || parsed.password) return false;
    if (parsed.pathname !== '/' && parsed.pathname !== '') return false;
    if (parsed.search || parsed.hash) return false;
    const portNum = Number.parseInt(parsed.port, 10);
    return validateLoopbackPort(portNum) !== null;
  } catch {
    return false;
  }
}
