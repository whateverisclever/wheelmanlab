import {
  CarProfile,
  TelemetryFrame,
  TelemetryMode,
  TelemetrySourceAdapter,
  TuneSettings,
} from '../types/tuning';
import { analyzeTune } from './physicsEngine';

/**
 * V1 deterministic client-side adapter.
 * V2 can implement a LiveUdpWebSocketAdapter conforming to TelemetrySourceAdapter
 * to merge real-time FH6 Data Out UDP streams without changing UI components.
 */
export class SimulatedTelemetryAdapter implements TelemetrySourceAdapter {
  public readonly mode: TelemetryMode = 'simulated';

  evaluate(
    profile: CarProfile,
    currentTune: TuneSettings,
    stockTune: TuneSettings
  ): TelemetryFrame {
    return {
      mode: this.mode,
      connected: true,
      timestamp: Date.now(),
      analysis: analyzeTune(profile, currentTune, stockTune),
    };
  }
}

export const defaultTelemetryAdapter: TelemetrySourceAdapter =
  new SimulatedTelemetryAdapter();
