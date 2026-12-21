import { useCallback, useEffect, useRef, useState } from 'react';
import { BridgeSettings, CarProfile, LiveTelemetrySample } from '../types/tuning';
import { parseForzaUdpPacket } from '../engine/udpParser';
import {
  MAX_SESSION_SAMPLES,
  detectInefficiencies,
  generateDemoTelemetryRun,
} from '../engine/telemetryAnalyzer';
import {
  buildSafeLoopbackWsUrl,
  isAllowedLoopbackWsUrl,
} from '../engine/telemetryBridge';

export type TelemetryConnectionState =
  | 'disconnected'
  | 'connecting'
  | 'connected'
  | 'demo';

export interface LiveTelemetrySession {
  connState: TelemetryConnectionState;
  connError: string | null;
  loggingEnabled: boolean;
  setLoggingEnabled: React.Dispatch<React.SetStateAction<boolean>>;
  samples: LiveTelemetrySample[];
  liveFrame: LiveTelemetrySample | null;
  selectedEventId: string | null;
  setSelectedEventId: React.Dispatch<React.SetStateAction<string | null>>;
  packetsReceived: number;
  lastPacketBytes: number | null;
  connect: () => void;
  disconnect: () => void;
  loadDemo: (profile: CarProfile) => void;
  clearSession: () => void;
}

export function useLiveTelemetry(
  bridgeSettings: BridgeSettings
): LiveTelemetrySession {
  const [connState, setConnState] =
    useState<TelemetryConnectionState>('disconnected');
  const [connError, setConnError] = useState<string | null>(null);
  const [loggingEnabled, setLoggingEnabled] = useState<boolean>(true);
  const [samples, setSamples] = useState<LiveTelemetrySample[]>([]);
  const [liveFrame, setLiveFrame] = useState<LiveTelemetrySample | null>(null);
  const [selectedEventId, setSelectedEventId] = useState<string | null>(null);
  const [packetsReceived, setPacketsReceived] = useState<number>(0);
  const [lastPacketBytes, setLastPacketBytes] = useState<number | null>(null);

  const wsRef = useRef<WebSocket | null>(null);
  const sessionStartRef = useRef<number | undefined>(undefined);
  const lastFrameMsRef = useRef<number>(0);
  const loggingRef = useRef(loggingEnabled);
  loggingRef.current = loggingEnabled;

  useEffect(() => {
    return () => {
      if (wsRef.current) {
        wsRef.current.close();
        wsRef.current = null;
      }
    };
  }, []);

  const disconnect = useCallback(() => {
    if (wsRef.current) {
      wsRef.current.close();
      wsRef.current = null;
    }
    setConnState('disconnected');
    setConnError(null);
  }, []);

  const connect = useCallback(() => {
    if (wsRef.current) {
      wsRef.current.close();
      wsRef.current = null;
    }

    const url = buildSafeLoopbackWsUrl(bridgeSettings.wsPort);
    if (!url || !isAllowedLoopbackWsUrl(url)) {
      setConnState('disconnected');
      setConnError('Invalid loopback port. Check Settings.');
      return;
    }

    setConnState('connecting');
    setConnError(null);
    setPacketsReceived(0);
    setLastPacketBytes(null);
    sessionStartRef.current = undefined;
    lastFrameMsRef.current = 0;

    try {
      const ws = new WebSocket(url);
      ws.binaryType = 'arraybuffer';
      wsRef.current = ws;

      ws.onopen = () => {
        setConnState('connected');
      };

      ws.onmessage = (event) => {
        if (!(event.data instanceof ArrayBuffer)) return;
        if (event.data.byteLength > 512) return;
        const now = Date.now();
        if (now - lastFrameMsRef.current < 30) return;
        lastFrameMsRef.current = now;
        const parsed = parseForzaUdpPacket(event.data, sessionStartRef.current);
        if (!parsed) return;
        setPacketsReceived((c) => c + 1);
        setLastPacketBytes(event.data.byteLength);
        if (sessionStartRef.current === undefined && parsed.isRaceOn) {
          sessionStartRef.current = parsed.timestampMs;
          parsed.elapsedSec = 0;
        }
        setLiveFrame(parsed);
        if (loggingRef.current && parsed.isRaceOn) {
          setSamples((prev) => {
            const next = [...prev, parsed];
            return next.length > MAX_SESSION_SAMPLES
              ? next.slice(next.length - MAX_SESSION_SAMPLES)
              : next;
          });
        }
      };

      ws.onerror = () => {
        setConnError(
          `Could not reach local bridge at ${url}. Start wheelman-udp-bridge.mjs first, or click Load Demo Run.`
        );
      };

      ws.onclose = () => {
        setConnState((curr) => (curr === 'demo' ? 'demo' : 'disconnected'));
        wsRef.current = null;
      };
    } catch {
      setConnState('disconnected');
      setConnError('Failed to open local WebSocket connection.');
    }
  }, [bridgeSettings.wsPort]);

  const loadDemo = useCallback((profile: CarProfile) => {
    if (wsRef.current) {
      wsRef.current.close();
      wsRef.current = null;
    }
    const demoSamples = generateDemoTelemetryRun(profile);
    setSamples(demoSamples);
    setLiveFrame(demoSamples[Math.floor(demoSamples.length * 0.68)] ?? null);
    setConnState('demo');
    setConnError(null);
    const detected = detectInefficiencies(demoSamples);
    setSelectedEventId(detected[0]?.id ?? null);
  }, []);

  const clearSession = useCallback(() => {
    sessionStartRef.current = undefined;
    setSamples([]);
    setSelectedEventId(null);
    setPacketsReceived(0);
    setLastPacketBytes(null);
    setConnState((curr) => {
      if (curr === 'demo') {
        setLiveFrame(null);
        return 'disconnected';
      }
      return curr;
    });
  }, []);

  return {
    connState,
    connError,
    loggingEnabled,
    setLoggingEnabled,
    samples,
    liveFrame,
    selectedEventId,
    setSelectedEventId,
    packetsReceived,
    lastPacketBytes,
    connect,
    disconnect,
    loadDemo,
    clearSession,
  };
}
