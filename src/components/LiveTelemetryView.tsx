import React, { useMemo, useState } from 'react';
import {
  Activity,
  AlertTriangle,
  ArrowRight,
  ArrowUpRight,
  BookmarkPlus,
  Check,
  ChevronDown,
  ChevronRight,
  Copy,
  Download,
  ExternalLink,
  Gauge,
  GitCompare,
  History,
  Info,
  Layers,
  Play,
  Plug,
  RotateCcw,
  ShieldCheck,
  Sparkles,
  Terminal,
  Trash2,
  Unplug,
} from 'lucide-react';
import {
  BridgeSettings,
  CarProfile,
  InefficiencyEvent,
  InefficiencyType,
  LanguageCode,
  SavedDrivingSession,
  SavedDynoRun,
  TelemetryAutofillPatch,
  TelemetryCalibrationRecord,
  TuneSettings,
  UnitSystem,
} from '../types/tuning';
import { getDict } from '../i18n/translations';
import { formatQuantity, getUnitLabel, toDisplayValue } from '../engine/units';
import { formatTireTemp } from '../engine/udpParser';
import {
  buildDynoSummary,
  buildSavedDrivingSession,
  detectInefficiencies,
  extractAutofillProfilePatch,
} from '../engine/telemetryAnalyzer';
import { computeTuneDiffs } from '../engine/tuneDiff';
import { isForzaReservedPort } from '../engine/telemetryBridge';
import { generateBridgeScriptSource } from '../engine/bridgeScriptGenerator';
import { LiveTelemetrySession } from '../hooks/useLiveTelemetry';
import { MAX_SAVED_DYNO_RUNS, MAX_SAVED_SESSIONS } from '../storage/garageStorage';
import { ActionTooltip } from './ActionTooltip';

const BRIDGE_RUN_CMD = 'node wheelman-udp-bridge.mjs';
const NODEJS_DOWNLOAD_URL = 'https://nodejs.org/en/download';
const XBOX_LOOPBACK_CMD =
  "Get-AppxPackage | Where-Object { $_.Name -match 'Forza|Horizon|Sunrise|Woodstock|Forte' } | ForEach-Object { CheckNetIsolation LoopbackExempt -a -n=\"$($_.PackageFamilyName)\" }";

interface Props {
  profile: CarProfile;
  currentTune: TuneSettings;
  units: UnitSystem;
  language: LanguageCode;
  bridgeSettings: BridgeSettings;
  session: LiveTelemetrySession;
  dynoHistory: SavedDynoRun[];
  savedSessions: SavedDrivingSession[];
  autofillNeedsReview?: boolean;
  savedCalibration?: TelemetryCalibrationRecord | null;
  onSaveTelemetryCalibration: (record: TelemetryCalibrationRecord) => void;
  onResetTelemetryCalibration: () => void;
  onApplyAutofill: (patch: TelemetryAutofillPatch) => void;
  onSaveDynoRun: (run: SavedDynoRun) => void;
  onDeleteDynoRun: (runId: string) => void;
  onSaveDrivingSession: (saved: SavedDrivingSession) => void;
  onDeleteDrivingSession: (sessionId: string) => void;
  onGoToGarage: () => void;
  onSendToTroubleshooter: (symptomIds: string[]) => void;
}

const INEFFICIENCY_COLOR: Record<InefficiencyType, string> = {
  understeer: '#F59E0B', // Amber
  wheelspin: '#F43F5E', // Rose
  brake_lockup: '#EF4444', // Red
  bottoming_out: '#A855F7', // Purple
  shift_timing: '#06B6D4', // Cyan
};

function getTempColorClass(tempF: number): string {
  if (tempF < 165) return 'text-sky-400';
  if (tempF <= 225) return 'text-emerald-400';
  return 'text-rose-400';
}

export const LiveTelemetryView: React.FC<Props> = ({
  profile,
  currentTune,
  units,
  language,
  bridgeSettings,
  session,
  dynoHistory,
  savedSessions,
  autofillNeedsReview = false,
  savedCalibration = null,
  onSaveTelemetryCalibration,
  onResetTelemetryCalibration,
  onApplyAutofill,
  onSaveDynoRun,
  onDeleteDynoRun,
  onSaveDrivingSession,
  onDeleteDrivingSession,
  onGoToGarage,
  onSendToTroubleshooter,
}) => {
  const dict = getDict(language);
  const {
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
  } = session;

  const [autofillFlash, setAutofillFlash] = useState(false);
  const [justAutofilled, setJustAutofilled] = useState(false);
  const [calibrationFlash, setCalibrationFlash] = useState(false);
  const [runSavedFlash, setRunSavedFlash] = useState(false);
  const [sessionSavedFlash, setSessionSavedFlash] = useState(false);
  const [compareRunId, setCompareRunId] = useState<string | null>(null);
  const [sessionAId, setSessionAId] = useState<string>('');
  const [sessionBId, setSessionBId] = useState<string>('');
  const [setupOpen, setSetupOpen] = useState(
    samples.length === 0 && connState === 'disconnected'
  );
  const [copiedKey, setCopiedKey] = useState<'run' | 'xbox' | null>(null);

  const handleCopyCommand = async (key: 'run' | 'xbox', text: string) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedKey(key);
      setTimeout(() => setCopiedKey((curr) => (curr === key ? null : curr)), 2000);
    } catch {
      // Fallback ignored gracefully in restricted iframes
    }
  };

  const handleLoadDemo = () => {
    loadDemo(profile);
    setSetupOpen(false);
  };

  const handleDownloadBridge = () => {
    const origin = typeof window !== 'undefined' ? window.location.origin : undefined;
    const source = generateBridgeScriptSource(bridgeSettings, origin);
    const blob = new Blob([source], { type: 'text/javascript;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'wheelman-udp-bridge.mjs';
    a.click();
    URL.revokeObjectURL(url);
  };

  const dyno = useMemo(() => buildDynoSummary(samples), [samples]);
  const inefficiencies = useMemo(() => detectInefficiencies(samples), [samples]);
  const autofillPatch = useMemo(() => extractAutofillProfilePatch(samples), [samples]);
  const hasAutofillData = Object.keys(autofillPatch).length > 0;

  const compareRun = useMemo(
    () => dynoHistory.find((r) => r.id === compareRunId) ?? null,
    [dynoHistory, compareRunId]
  );

  const selectedEvent: InefficiencyEvent | null = useMemo(() => {
    if (!selectedEventId) return inefficiencies[0] ?? null;
    return inefficiencies.find((e) => e.id === selectedEventId) ?? inefficiencies[0] ?? null;
  }, [inefficiencies, selectedEventId]);

  const activeFrame = useMemo(() => {
    if (selectedEvent && samples.length > 0 && connState === 'demo') {
      const match = samples.find((s) => Math.abs(s.elapsedSec - selectedEvent.elapsedSec) < 0.12);
      if (match) return match;
    }
    return liveFrame;
  }, [selectedEvent, samples, connState, liveFrame]);

  const inefficiencyLabel = (type: InefficiencyType): string => {
    switch (type) {
      case 'understeer':
        return dict.ineffUndersteer;
      case 'wheelspin':
        return dict.ineffWheelspin;
      case 'brake_lockup':
        return dict.ineffBrakeLockup;
      case 'bottoming_out':
        return dict.ineffBottomingOut;
      case 'shift_timing':
        return dict.ineffShiftTiming;
    }
  };

  const handleAutofillClick = () => {
    if (!hasAutofillData) return;
    onApplyAutofill(autofillPatch);
    setAutofillFlash(true);
    setJustAutofilled(true);
    setTimeout(() => setAutofillFlash(false), 2000);
  };

  const canSaveCalibration =
    (dyno.observedRedlineRpm > 0 || (liveFrame?.maxRpm ?? 0) >= 3000) &&
    (dyno.observedMaxGear > 0 || (liveFrame && liveFrame.gear >= 1 && liveFrame.gear <= 10));

  const detectedCalibrationRedline = Math.round(
    dyno.observedRedlineRpm > 0 ? dyno.observedRedlineRpm : liveFrame?.maxRpm ?? profile.redlineRpm
  );
  const detectedCalibrationPeak = Math.round(
    dyno.peakPowerRpm >= 2000
      ? Math.min(detectedCalibrationRedline, dyno.peakPowerRpm)
      : Math.round(detectedCalibrationRedline * 0.88)
  );
  const detectedCalibrationGears =
    dyno.observedMaxGear > 0
      ? dyno.observedMaxGear
      : liveFrame && liveFrame.gear >= 1 && liveFrame.gear <= 10
      ? liveFrame.gear
      : profile.gearCount;

  const handleSaveCalibration = () => {
    if (!canSaveCalibration) return;
    onSaveTelemetryCalibration({
      redlineRpm: detectedCalibrationRedline,
      peakPowerRpm: detectedCalibrationPeak,
      gearCount: detectedCalibrationGears,
      updatedAt: Date.now(),
    });
    setCalibrationFlash(true);
    setTimeout(() => setCalibrationFlash(false), 2200);
  };

  const handleSaveRun = () => {
    if (dyno.curve.length < 2) return;
    const now = Date.now();
    const runNum = dynoHistory.length + 1;
    const run: SavedDynoRun = {
      id: `dyno-${now}`,
      label: `Pull #${runNum} · ${formatQuantity(dyno.peakHp, 'power', units)}`,
      savedAt: now,
      peakHp: Math.round(dyno.peakHp),
      peakTorqueLbFt: Math.round(dyno.peakTorqueLbFt),
      peakPowerRpm: Math.round(dyno.peakPowerRpm),
      redlineRpm: Math.round(dyno.observedRedlineRpm || profile.redlineRpm),
      gearCount: dyno.observedMaxGear || profile.gearCount,
      inefficiencyCount: inefficiencies.length,
      curve: dyno.curve.slice(0, 80),
    };
    onSaveDynoRun(run);
    setRunSavedFlash(true);
    setTimeout(() => setRunSavedFlash(false), 2000);
  };

  const handleSaveDrivingSession = () => {
    if (samples.length < 2) return;
    const label = `Session #${savedSessions.length + 1}`;
    const saved = buildSavedDrivingSession(samples, inefficiencies, currentTune, label);
    if (!saved) return;
    onSaveDrivingSession(saved);
    // Auto-select for comparison when saving a 2nd session
    if (savedSessions.length === 1) {
      setSessionAId(savedSessions[0].id);
      setSessionBId(saved.id);
    } else if (!sessionAId) {
      setSessionAId(saved.id);
    }
    setSessionSavedFlash(true);
    setTimeout(() => setSessionSavedFlash(false), 2200);
  };

  const resolvedSessionA = useMemo(() => {
    if (savedSessions.length === 0) return null;
    return savedSessions.find((s) => s.id === sessionAId) ?? savedSessions[savedSessions.length - 1] ?? null;
  }, [savedSessions, sessionAId]);

  const resolvedSessionB = useMemo(() => {
    if (savedSessions.length < 2) return null;
    const explicit = savedSessions.find((s) => s.id === sessionBId && s.id !== resolvedSessionA?.id);
    if (explicit) return explicit;
    return savedSessions.find((s) => s.id !== resolvedSessionA?.id) ?? null;
  }, [savedSessions, sessionBId, resolvedSessionA]);

  const sessionCompareSvg = useMemo(() => {
    if (!resolvedSessionA || !resolvedSessionB) return null;
    const ptsA = resolvedSessionA.points;
    const ptsB = resolvedSessionB.points;
    if (ptsA.length < 2 || ptsB.length < 2) return null;

    const W = 860;
    const H = 185;
    const padL = 40;
    const padR = 16;
    const padT = 14;
    const padB = 24;
    const plotW = W - padL - padR;
    const plotH = H - padT - padB;

    const maxDur = Math.max(1, resolvedSessionA.durationSec, resolvedSessionB.durationSec);
    const maxSpd = Math.max(
      120,
      resolvedSessionA.peakSpeedMph,
      resolvedSessionB.peakSpeedMph
    );

    const xOf = (t: number) => padL + Math.min(1, Math.max(0, t / maxDur)) * plotW;
    const yNorm = (v: number) => padT + plotH - Math.max(0, Math.min(1, v)) * plotH;

    const speedPathA = ptsA
      .map((p, i) => `${i === 0 ? 'M' : 'L'} ${xOf(p.elapsedSec).toFixed(1)} ${yNorm(p.speedMph / maxSpd).toFixed(1)}`)
      .join(' ');
    const speedPathB = ptsB
      .map((p, i) => `${i === 0 ? 'M' : 'L'} ${xOf(p.elapsedSec).toFixed(1)} ${yNorm(p.speedMph / maxSpd).toFixed(1)}`)
      .join(' ');
    const slipPathA = ptsA
      .map((p, i) => `${i === 0 ? 'M' : 'L'} ${xOf(p.elapsedSec).toFixed(1)} ${yNorm(Math.max(p.frontSlip, p.rearSlip) / 1.5).toFixed(1)}`)
      .join(' ');
    const slipPathB = ptsB
      .map((p, i) => `${i === 0 ? 'M' : 'L'} ${xOf(p.elapsedSec).toFixed(1)} ${yNorm(Math.max(p.frontSlip, p.rearSlip) / 1.5).toFixed(1)}`)
      .join(' ');

    return { W, H, padL, padT, padB, plotW, plotH, maxDur, speedPathA, speedPathB, slipPathA, slipPathB };
  }, [resolvedSessionA, resolvedSessionB]);

  const sessionTuneDiffs = useMemo(() => {
    if (!resolvedSessionA || !resolvedSessionB) return [];
    return computeTuneDiffs(
      resolvedSessionA.tuneSnapshot,
      resolvedSessionB.tuneSnapshot,
      profile,
      units
    );
  }, [resolvedSessionA, resolvedSessionB, profile, units]);

  const handleHandoff = () => {
    const uniqueSymptoms = Array.from(new Set(inefficiencies.map((e) => e.mappedSymptomId)));
    if (uniqueSymptoms.length === 0) return;
    onSendToTroubleshooter(uniqueSymptoms);
  };

  // SVG Dyno Chart Geometry (supports live pull + optional saved reference run overlay)
  const dynoSvg = useMemo(() => {
    const hasCurrent = dyno.curve.length >= 2;
    const hasCompare = Boolean(compareRun && compareRun.curve.length >= 2);
    if (!hasCurrent && !hasCompare) return null;

    const W = 560;
    const H = 220;
    const padL = 46;
    const padR = 46;
    const padT = 18;
    const padB = 28;
    const plotW = W - padL - padR;
    const plotH = H - padT - padB;

    const allPoints = [
      ...(hasCurrent ? dyno.curve : []),
      ...(hasCompare && compareRun ? compareRun.curve : []),
    ];
    const minRpm = Math.min(...allPoints.map((p) => p.rpm));
    const maxRpm = Math.max(minRpm + 1000, ...allPoints.map((p) => p.rpm));

    const maxPeakRaw = Math.max(
      hasCurrent ? Math.max(dyno.peakHp, dyno.peakTorqueLbFt) : 0,
      hasCompare && compareRun ? Math.max(compareRun.peakHp, compareRun.peakTorqueLbFt) : 0
    );
    const maxPowerDisp = Math.max(
      100,
      toDisplayValue(maxPeakRaw * 1.12, 'power', units),
      toDisplayValue(maxPeakRaw * 1.12, 'torque', units)
    );

    const xOf = (rpm: number) => padL + ((rpm - minRpm) / (maxRpm - minRpm)) * plotW;
    const yPowerOf = (hp: number) =>
      padT + plotH - (toDisplayValue(hp, 'power', units) / maxPowerDisp) * plotH;
    const yTorqueOf = (tq: number) =>
      padT + plotH - (toDisplayValue(tq, 'torque', units) / maxPowerDisp) * plotH;

    const buildPowerPath = (pts: typeof dyno.curve) =>
      pts
        .map((pt, i) => `${i === 0 ? 'M' : 'L'} ${xOf(pt.rpm).toFixed(1)} ${yPowerOf(pt.hp).toFixed(1)}`)
        .join(' ');
    const buildTorquePath = (pts: typeof dyno.curve) =>
      pts
        .map(
          (pt, i) =>
            `${i === 0 ? 'M' : 'L'} ${xOf(pt.rpm).toFixed(1)} ${yTorqueOf(pt.torqueLbFt).toFixed(1)}`
        )
        .join(' ');

    return {
      W,
      H,
      padL,
      padR,
      padT,
      padB,
      plotW,
      plotH,
      minRpm,
      maxRpm,
      maxPowerDisp,
      hasCurrent,
      powerPath: hasCurrent ? buildPowerPath(dyno.curve) : '',
      torquePath: hasCurrent ? buildTorquePath(dyno.curve) : '',
      comparePowerPath: hasCompare && compareRun ? buildPowerPath(compareRun.curve) : '',
      compareTorquePath: hasCompare && compareRun ? buildTorquePath(compareRun.curve) : '',
      xOf,
      yPowerOf,
    };
  }, [dyno, compareRun, units]);

  // SVG Timeline Geometry (normalized from minT..maxT so Clear Log always restarts cleanly at 0.0s)
  const timelineSvg = useMemo(() => {
    if (samples.length < 2) return null;
    const W = 900;
    const H = 200;
    const padL = 42;
    const padR = 16;
    const padT = 14;
    const padB = 24;
    const plotW = W - padL - padR;
    const plotH = H - padT - padB;

    const minT = samples[0].elapsedSec;
    const maxT = samples[samples.length - 1].elapsedSec;
    const spanT = Math.max(1, maxT - minT);
    const maxSpd = Math.max(120, ...samples.map((s) => s.speedMph));

    // Downsample to at most 240 SVG vertices for crisp 60fps rendering
    const step = Math.max(1, Math.floor(samples.length / 240));
    const sampled = samples.filter((_, i) => i % step === 0 || i === samples.length - 1);

    const xOf = (t: number) => padL + Math.max(0, Math.min(1, (t - minT) / spanT)) * plotW;
    const yNorm = (v: number) => padT + plotH - Math.max(0, Math.min(1, v)) * plotH;

    const speedPath = sampled
      .map((s, i) => `${i === 0 ? 'M' : 'L'} ${xOf(s.elapsedSec).toFixed(1)} ${yNorm(s.speedMph / maxSpd).toFixed(1)}`)
      .join(' ');
    const frontSlipPath = sampled
      .map((s, i) => {
        const slip = (s.tireSlipCombined.fl + s.tireSlipCombined.fr) / 2;
        return `${i === 0 ? 'M' : 'L'} ${xOf(s.elapsedSec).toFixed(1)} ${yNorm(slip / 1.5).toFixed(1)}`;
      })
      .join(' ');
    const rearSlipPath = sampled
      .map((s, i) => {
        const slip = (s.tireSlipCombined.rl + s.tireSlipCombined.rr) / 2;
        return `${i === 0 ? 'M' : 'L'} ${xOf(s.elapsedSec).toFixed(1)} ${yNorm(slip / 1.5).toFixed(1)}`;
      })
      .join(' ');
    const suspPath = sampled
      .map((s, i) => {
        const maxS = Math.max(
          s.suspensionTravelNorm.fl,
          s.suspensionTravelNorm.fr,
          s.suspensionTravelNorm.rl,
          s.suspensionTravelNorm.rr
        );
        return `${i === 0 ? 'M' : 'L'} ${xOf(s.elapsedSec).toFixed(1)} ${yNorm(maxS).toFixed(1)}`;
      })
      .join(' ');

    return { W, H, padL, padT, padB, plotW, plotH, minT, spanT, xOf, speedPath, frontSlipPath, rearSlipPath, suspPath };
  }, [samples]);

  const statusText =
    connState === 'connected'
      ? dict.statusConnected
      : connState === 'connecting'
      ? dict.statusConnecting
      : connState === 'demo'
      ? dict.statusDemo
      : dict.statusDisconnected;

  const statusTone =
    connState === 'connected'
      ? 'text-emerald-400'
      : connState === 'demo'
      ? 'text-cyan-300'
      : connState === 'connecting'
      ? 'text-amber-300'
      : 'text-slate-400';

  const gearDisplay = (g: number) => (g === 0 ? 'R' : g >= 11 ? 'N' : String(g));

  return (
    <div className="max-w-7xl mx-auto p-4 lg:p-6 flex flex-col gap-5">
      {/* Header & Stream Controls */}
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <div className="flex items-center gap-3">
            <h1 className="font-display text-xl font-bold text-slate-100">
              {dict.telemetryTitle}
            </h1>
            <span className={`inline-flex items-center gap-1.5 text-xs font-mono-tabular font-semibold ${statusTone}`}>
              <span
                className={`w-2 h-2 rounded-full ${
                  connState === 'connected'
                    ? 'bg-emerald-400'
                    : connState === 'demo'
                    ? 'bg-cyan-400'
                    : connState === 'connecting'
                    ? 'bg-amber-400'
                    : 'bg-slate-600'
                }`}
                aria-hidden="true"
              />
              {statusText}
            </span>
          </div>
          <p className="text-[13px] text-slate-300 mt-1 max-w-2xl leading-relaxed">
            {dict.telemetrySubtitle}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {connState === 'connected' || connState === 'connecting' ? (
            <ActionTooltip text={dict.tipConnectBridge}>
              <button
                type="button"
                onClick={disconnect}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-md border border-rose-500/40 bg-rose-500/10 text-rose-300 hover:bg-rose-500/20 text-xs font-semibold transition-colors whitespace-nowrap"
              >
                <Unplug className="w-3.5 h-3.5" aria-hidden="true" />
                <span>{dict.disconnect}</span>
              </button>
            </ActionTooltip>
          ) : (
            <ActionTooltip text={dict.tipConnectBridge}>
              <button
                type="button"
                onClick={connect}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-md bg-cyan-500 hover:bg-cyan-400 text-[#0A0D12] text-xs font-bold transition-colors whitespace-nowrap"
              >
                <Plug className="w-3.5 h-3.5" aria-hidden="true" />
                <span>{dict.connectBridge}</span>
              </button>
            </ActionTooltip>
          )}

          <ActionTooltip text={dict.tipLoadDemo}>
            <button
              type="button"
              onClick={handleLoadDemo}
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-md border border-cyan-500/40 bg-cyan-500/10 text-cyan-300 hover:bg-cyan-500/20 text-xs font-semibold transition-colors whitespace-nowrap"
            >
              <Play className="w-3.5 h-3.5" aria-hidden="true" />
              <span>{dict.loadDemoRun}</span>
            </button>
          </ActionTooltip>

          <ActionTooltip text={dict.tipRecording}>
            <button
              type="button"
              aria-pressed={loggingEnabled}
              onClick={() => setLoggingEnabled((v) => !v)}
              className={`inline-flex items-center gap-1.5 px-3 py-2 rounded-md border text-xs font-medium transition-colors whitespace-nowrap ${
                loggingEnabled
                  ? 'border-emerald-500/40 bg-emerald-500/10 text-emerald-300'
                  : 'border-[#273244] bg-[#121721] text-slate-300 hover:text-slate-100'
              }`}
            >
              <Activity className="w-3.5 h-3.5" aria-hidden="true" />
              <span>{loggingEnabled ? dict.recordingOn : dict.recordingOff}</span>
            </button>
          </ActionTooltip>

          {samples.length > 0 && (
            <ActionTooltip text={dict.tipClearSession}>
              <button
                type="button"
                onClick={clearSession}
                className="inline-flex items-center gap-1.5 px-3 py-2 rounded-md border border-[#273244] bg-[#121721] text-slate-300 hover:text-rose-300 text-xs font-medium transition-colors whitespace-nowrap"
              >
                <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                <span>{dict.clearSession}</span>
              </button>
            </ActionTooltip>
          )}
        </div>
      </div>

      {/* Prominent Node.js 18+ & Local Bridge Disclaimer Banner */}
      <div className="rounded-lg border border-cyan-500/35 bg-[#121A26] px-4 py-3.5 flex flex-col md:flex-row md:items-center justify-between gap-3">
        <div className="flex items-start gap-2.5 max-w-3xl">
          <Info className="w-4 h-4 text-cyan-400 shrink-0 mt-0.5" aria-hidden="true" />
          <div className="text-xs leading-relaxed">
            <div className="font-semibold text-slate-100">{dict.nodeDisclaimerTitle}</div>
            <p className="text-slate-300 mt-0.5">{dict.nodeDisclaimerBody}</p>
          </div>
        </div>
        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <a
            href={NODEJS_DOWNLOAD_URL}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-md border border-emerald-500/45 bg-emerald-500/12 text-emerald-200 hover:bg-emerald-500/20 text-xs font-semibold transition-colors whitespace-nowrap"
          >
            <span>{dict.downloadNodeBtn}</span>
            <ExternalLink className="w-3.5 h-3.5" aria-hidden="true" />
          </a>
          <button
            type="button"
            onClick={handleDownloadBridge}
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-md border border-cyan-500/45 bg-cyan-500/12 text-cyan-200 hover:bg-cyan-500/20 text-xs font-semibold transition-colors whitespace-nowrap"
          >
            <Download className="w-3.5 h-3.5" aria-hidden="true" />
            <span>{dict.downloadBridgeBtn}</span>
          </button>
        </div>
      </div>

      {isForzaReservedPort(bridgeSettings.udpPort) && (
        <div
          role="alert"
          className="rounded-md border border-amber-500/40 bg-amber-500/10 px-3.5 py-2.5 flex items-start gap-2 text-xs text-amber-200"
        >
          <AlertTriangle className="w-4 h-4 text-amber-400 shrink-0 mt-0.5" aria-hidden="true" />
          <span>{dict.reservedPortWarning}</span>
        </div>
      )}

      {connError && (
        <div
          role="alert"
          className="rounded-md border border-amber-500/40 bg-amber-500/10 px-3.5 py-2.5 text-xs text-amber-200"
        >
          {connError}
        </div>
      )}

      {connState === 'connected' && packetsReceived === 0 && (
        <div
          role="status"
          className="rounded-md border border-cyan-500/35 bg-cyan-500/[0.08] px-3.5 py-2.5 flex items-start gap-2.5 text-xs text-cyan-200"
        >
          <Activity className="w-4 h-4 text-cyan-400 shrink-0 mt-0.5 animate-pulse" aria-hidden="true" />
          <span>
            {dict.waitingForPacketsBanner.replaceAll('{port}', String(bridgeSettings.udpPort))}
          </span>
        </div>
      )}

      {connState === 'connected' && packetsReceived > 0 && liveFrame && !liveFrame.isRaceOn && (
        <div
          role="status"
          className="rounded-md border border-amber-500/35 bg-amber-500/[0.08] px-3.5 py-2.5 flex items-start gap-2.5 text-xs text-amber-200"
        >
          <AlertTriangle className="w-4 h-4 text-amber-400 shrink-0 mt-0.5" aria-hidden="true" />
          <span>
            {dict.pausedInMenuBanner.replace('{bytes}', String(lastPacketBytes ?? 324))}
          </span>
        </div>
      )}

      {/* Top Grid: 4-Corner Telemetry HUD + Autofill (Left) | Live Dyno Pull Chart (Right) */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-stretch">
        {/* Left: Live 4-Corner HUD & Autofill */}
        <section className="lg:col-span-5 bg-[#121721] border border-[#1F2937] rounded-lg p-4 flex flex-col justify-between gap-4">
          <div className="flex flex-col gap-3">
            <div className="flex items-center justify-between border-b border-[#1F2937] pb-2.5">
              <h2 className="font-display text-sm font-semibold text-slate-100">
                {dict.liveCornersTitle}
              </h2>
              <span className="text-xs font-mono-tabular text-slate-400">
                {connState === 'connected' && packetsReceived > 0
                  ? `${packetsReceived} pkts · ${lastPacketBytes ?? 324}B`
                  : `${samples.length} pts`}
              </span>
            </div>

            {/* Primary Digital Cluster */}
            <div className="grid grid-cols-4 gap-2 bg-[#0E131B] border border-[#1F2937] rounded-md p-3 font-mono-tabular">
              <div>
                <div className="text-[10px] text-slate-400">
                  {getUnitLabel('speed', units)}
                </div>
                <div className="text-lg font-bold text-slate-100">
                  {activeFrame ? Math.round(toDisplayValue(activeFrame.speedMph, 'speed', units)) : '—'}
                </div>
              </div>
              <div>
                <div className="text-[10px] text-slate-400">RPM</div>
                <div className="text-lg font-bold text-cyan-300">
                  {activeFrame ? Math.round(activeFrame.rpm) : '—'}
                </div>
              </div>
              <div>
                <div className="text-[10px] text-slate-400">GEAR</div>
                <div className="text-lg font-bold text-amber-300">
                  {activeFrame ? gearDisplay(activeFrame.gear) : '—'}
                </div>
              </div>
              <div>
                <div className="text-[10px] text-slate-400">LAT G</div>
                <div className="text-lg font-bold text-slate-200">
                  {activeFrame ? activeFrame.lateralG.toFixed(2) : '—'}
                </div>
              </div>
            </div>

            {/* Throttle & Brake Bars */}
            <div className="grid grid-cols-2 gap-3 text-[11px] font-mono-tabular">
              <div>
                <div className="flex justify-between text-slate-400 mb-1">
                  <span>THR</span>
                  <span>{activeFrame ? `${Math.round(activeFrame.throttlePct)}%` : '0%'}</span>
                </div>
                <div className="h-2 rounded bg-[#0E131B] overflow-hidden border border-[#1F2937]">
                  <div
                    className="h-full bg-emerald-400 transition-transform origin-left"
                    style={{ width: `${Math.round(activeFrame?.throttlePct ?? 0)}%` }}
                  />
                </div>
              </div>
              <div>
                <div className="flex justify-between text-slate-400 mb-1">
                  <span>BRK</span>
                  <span>{activeFrame ? `${Math.round(activeFrame.brakePct)}%` : '0%'}</span>
                </div>
                <div className="h-2 rounded bg-[#0E131B] overflow-hidden border border-[#1F2937]">
                  <div
                    className="h-full bg-rose-400 transition-transform origin-left"
                    style={{ width: `${Math.round(activeFrame?.brakePct ?? 0)}%` }}
                  />
                </div>
              </div>
            </div>

            {/* 4-Corner Grid (FL / FR / RL / RR) */}
            <div className="grid grid-cols-2 gap-2.5">
              {(
                [
                  ['FL', 'fl'],
                  ['FR', 'fr'],
                  ['RL', 'rl'],
                  ['RR', 'rr'],
                ] as const
              ).map(([label, key]) => {
                const tempF = activeFrame?.tireTempF[key] ?? 0;
                const slip = activeFrame?.tireSlipCombined[key] ?? 0;
                const susp = activeFrame?.suspensionTravelNorm[key] ?? 0;
                return (
                  <div
                    key={key}
                    className="rounded-md border border-[#1F2937] bg-[#0E131B] p-2.5 font-mono-tabular"
                  >
                    <div className="flex items-center justify-between text-xs mb-1.5">
                      <span className="font-semibold text-slate-200">{label}</span>
                      <span className={`font-semibold ${activeFrame ? getTempColorClass(tempF) : 'text-slate-500'}`}>
                        {activeFrame ? formatTireTemp(tempF, units) : '—'}
                      </span>
                    </div>
                    <div className="space-y-1 text-[11px]">
                      <div className="flex items-center justify-between text-slate-400">
                        <span>{dict.tireSlipLabel}</span>
                        <span className={slip >= 1.0 ? 'text-rose-400 font-semibold' : 'text-slate-300'}>
                          {activeFrame ? slip.toFixed(2) : '—'}
                        </span>
                      </div>
                      <div className="flex items-center justify-between text-slate-400">
                        <span>{dict.suspTravelLabel}</span>
                        <span className={susp >= 0.95 ? 'text-purple-400 font-semibold' : 'text-slate-300'}>
                          {activeFrame ? `${Math.round(Math.min(1, susp) * 100)}%` : '—'}
                        </span>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Autofill Active Car Box */}
          <div className="pt-3 border-t border-[#1F2937] flex flex-col gap-2.5">
            <div className="flex items-center justify-between gap-2">
              <span className="text-xs font-semibold text-slate-200 truncate">
                {profile.name}
              </span>
              <ActionTooltip text={dict.tipAutofillCar}>
                <button
                  type="button"
                  disabled={!hasAutofillData}
                  onClick={handleAutofillClick}
                  className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md text-xs font-semibold transition-colors whitespace-nowrap disabled:opacity-40 ${
                    autofillFlash
                      ? 'bg-emerald-500/20 border border-emerald-500/40 text-emerald-300'
                      : 'bg-cyan-500/15 border border-cyan-500/40 text-cyan-300 hover:bg-cyan-500/25'
                  }`}
                >
                  {autofillFlash ? (
                    <Check className="w-3.5 h-3.5" aria-hidden="true" />
                  ) : (
                    <Sparkles className="w-3.5 h-3.5" aria-hidden="true" />
                  )}
                  <span>{autofillFlash ? dict.autofillDone : dict.autofillCar}</span>
                </button>
              </ActionTooltip>
            </div>

            <p className="text-[11px] text-slate-400 leading-relaxed">
              {dict.autofillHint}
            </p>

            {/* Prominent Manual-Fields Notice */}
            <div className="rounded-md border border-amber-500/35 bg-amber-500/[0.07] px-3 py-2 flex flex-col gap-2">
              <div className="flex items-start gap-2 text-[11px] text-amber-200/95 leading-relaxed">
                <AlertTriangle className="w-3.5 h-3.5 text-amber-400 shrink-0 mt-0.5" aria-hidden="true" />
                <span>{dict.autofillManualNote}</span>
              </div>

              {(justAutofilled || autofillNeedsReview) && (
                <div className="flex flex-wrap items-center justify-between gap-2 pt-1.5 border-t border-amber-500/25">
                  <span className="text-[11px] font-medium text-amber-100">
                    {dict.autofillReviewBannerTitle}
                  </span>
                  <button
                    type="button"
                    onClick={onGoToGarage}
                    className="inline-flex items-center gap-1 px-2.5 py-1 rounded bg-amber-500/20 border border-amber-400/45 text-amber-200 hover:bg-amber-500/30 text-[11px] font-semibold transition-colors whitespace-nowrap"
                  >
                    <span>{dict.autofillReviewGarageBtn}</span>
                    <ArrowRight className="w-3 h-3" aria-hidden="true" />
                  </button>
                </div>
              )}
            </div>
          </div>
        </section>

        {/* Right: Live Dyno Pull Curve SVG + Saved Dyno History */}
        <section className="lg:col-span-7 bg-[#121721] border border-[#1F2937] rounded-lg p-4 flex flex-col justify-between gap-4">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#1F2937] pb-2.5">
            <h2 className="font-display text-sm font-semibold text-slate-100">
              {dict.dynoCurveTitle}
            </h2>
            <div className="flex items-center gap-3">
              <div className="flex items-center gap-3 text-[11px] font-mono-tabular">
                <span className="text-cyan-400">
                  — {getUnitLabel('power', units)}
                </span>
                <span className="text-amber-400">
                  - - {getUnitLabel('torque', units)}
                </span>
                {compareRun && (
                  <span className="text-slate-400">
                    ·· Ref
                  </span>
                )}
              </div>

              <ActionTooltip text={dict.tipSaveDynoRun}>
                <button
                  type="button"
                  disabled={dyno.curve.length < 2}
                  onClick={handleSaveRun}
                  className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md border text-[11px] font-semibold transition-colors whitespace-nowrap disabled:opacity-40 ${
                    runSavedFlash
                      ? 'border-emerald-500/45 bg-emerald-500/15 text-emerald-300'
                      : 'border-[#273244] bg-[#0E131B] text-slate-200 hover:border-cyan-500/50 hover:text-cyan-300'
                  }`}
                >
                  {runSavedFlash ? (
                    <Check className="w-3 h-3" aria-hidden="true" />
                  ) : (
                    <BookmarkPlus className="w-3 h-3" aria-hidden="true" />
                  )}
                  <span>{runSavedFlash ? dict.dynoRunSaved : dict.saveDynoRun}</span>
                </button>
              </ActionTooltip>
            </div>
          </div>

          {dynoSvg ? (
            <div className="w-full overflow-x-auto">
              <svg
                viewBox={`0 0 ${dynoSvg.W} ${dynoSvg.H}`}
                className="w-full h-auto min-w-[320px]"
                role="img"
                aria-label={dict.dynoCurveTitle}
              >
                {/* Gridlines */}
                {[0.25, 0.5, 0.75, 1].map((frac) => {
                  const y = dynoSvg.padT + dynoSvg.plotH * (1 - frac);
                  return (
                    <g key={frac}>
                      <line
                        x1={dynoSvg.padL}
                        y1={y}
                        x2={dynoSvg.W - dynoSvg.padR}
                        y2={y}
                        stroke="#1E293B"
                        strokeDasharray="3 3"
                      />
                      <text
                        x={dynoSvg.padL - 6}
                        y={y + 3}
                        textAnchor="end"
                        fill="#64748B"
                        fontSize="10"
                        fontFamily="JetBrains Mono, monospace"
                      >
                        {Math.round(dynoSvg.maxPowerDisp * frac)}
                      </text>
                    </g>
                  );
                })}

                {/* X-Axis RPM Labels */}
                {[0, 0.33, 0.66, 1].map((frac) => {
                  const rpm = Math.round(dynoSvg.minRpm + (dynoSvg.maxRpm - dynoSvg.minRpm) * frac);
                  const x = dynoSvg.padL + dynoSvg.plotW * frac;
                  return (
                    <text
                      key={frac}
                      x={x}
                      y={dynoSvg.H - 6}
                      textAnchor="middle"
                      fill="#64748B"
                      fontSize="10"
                      fontFamily="JetBrains Mono, monospace"
                    >
                      {(rpm / 1000).toFixed(1)}k
                    </text>
                  );
                })}

                {/* Optional Saved Reference Overlay Curves */}
                {dynoSvg.compareTorquePath && (
                  <path
                    d={dynoSvg.compareTorquePath}
                    fill="none"
                    stroke="#B45309"
                    strokeWidth="1.4"
                    strokeDasharray="2 3"
                    opacity="0.7"
                  />
                )}
                {dynoSvg.comparePowerPath && (
                  <path
                    d={dynoSvg.comparePowerPath}
                    fill="none"
                    stroke="#94A3B8"
                    strokeWidth="1.8"
                    strokeDasharray="4 4"
                    opacity="0.85"
                  />
                )}

                {/* Torque Curve (Amber Dashed) */}
                {dynoSvg.torquePath && (
                  <path
                    d={dynoSvg.torquePath}
                    fill="none"
                    stroke="#F59E0B"
                    strokeWidth="2"
                    strokeDasharray="6 4"
                  />
                )}
                {/* Power Curve (Cyan Solid) */}
                {dynoSvg.powerPath && (
                  <path
                    d={dynoSvg.powerPath}
                    fill="none"
                    stroke="#06B6D4"
                    strokeWidth="2.5"
                  />
                )}

                {/* Peak Power Marker */}
                {dynoSvg.hasCurrent && dyno.peakPowerRpm >= dynoSvg.minRpm && (() => {
                  const peakX = dynoSvg.xOf(dyno.peakPowerRpm);
                  const peakY = dynoSvg.yPowerOf(dyno.peakHp);
                  const flipLeft = peakX > dynoSvg.W - dynoSvg.padR - 145;
                  return (
                    <g>
                      <circle
                        cx={peakX}
                        cy={peakY}
                        r="4.5"
                        fill="#06B6D4"
                        stroke="#0A0D12"
                        strokeWidth="2"
                      />
                      <text
                        x={flipLeft ? peakX - 8 : peakX + 8}
                        y={Math.max(dynoSvg.padT + 12, peakY - 8)}
                        textAnchor={flipLeft ? 'end' : 'start'}
                        fill="#22D3EE"
                        fontSize="10"
                        fontFamily="JetBrains Mono, monospace"
                      >
                        {formatQuantity(dyno.peakHp, 'power', units)} @ {Math.round(dyno.peakPowerRpm)}
                      </text>
                    </g>
                  );
                })()}
              </svg>
            </div>
          ) : (
            <div className="py-12 px-4 text-center text-xs text-slate-400 border border-dashed border-[#243042] rounded-md bg-[#0E131B]">
              {dict.dynoCurveEmpty}
            </div>
          )}

          {/* Reference Comparison Delta Strip */}
          {compareRun && dyno.curve.length >= 2 && (() => {
            const hpDelta = Math.round(
              toDisplayValue(dyno.peakHp, 'power', units) -
                toDisplayValue(compareRun.peakHp, 'power', units)
            );
            const tqDelta = Math.round(
              toDisplayValue(dyno.peakTorqueLbFt, 'torque', units) -
                toDisplayValue(compareRun.peakTorqueLbFt, 'torque', units)
            );
            return (
              <div className="rounded-md border border-[#243042] bg-[#0E131B] px-3 py-2 flex flex-wrap items-center justify-between gap-2 text-[11px] font-mono-tabular">
                <div className="flex items-center gap-3">
                  <span className="text-slate-400">vs. {compareRun.label}:</span>
                  <span className={hpDelta >= 0 ? 'text-emerald-400 font-semibold' : 'text-rose-400 font-semibold'}>
                    {hpDelta >= 0 ? `+${hpDelta}` : hpDelta} {getUnitLabel('power', units)}
                  </span>
                  <span className={tqDelta >= 0 ? 'text-emerald-400 font-semibold' : 'text-rose-400 font-semibold'}>
                    {tqDelta >= 0 ? `+${tqDelta}` : tqDelta} {getUnitLabel('torque', units)}
                  </span>
                </div>
                <button
                  type="button"
                  onClick={() => setCompareRunId(null)}
                  className="text-slate-400 hover:text-slate-200 underline-offset-2 hover:underline"
                >
                  {dict.dynoClearOverlay}
                </button>
              </div>
            );
          })()}

          {/* 4-Column Dyno Peak Readout Strip */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 pt-2 border-t border-[#1F2937] font-mono-tabular">
            <div>
              <div className="text-[11px] text-slate-400">{dict.peakPower}</div>
              <div className="text-sm font-bold text-cyan-300 mt-0.5">
                {dyno.peakHp > 0 ? formatQuantity(dyno.peakHp, 'power', units) : '—'}
              </div>
              {dyno.peakPowerRpm > 0 && (
                <div className="text-[10px] text-slate-500">@ {Math.round(dyno.peakPowerRpm)} RPM</div>
              )}
            </div>
            <div>
              <div className="text-[11px] text-slate-400">{dict.peakTorque}</div>
              <div className="text-sm font-bold text-amber-300 mt-0.5">
                {dyno.peakTorqueLbFt > 0 ? formatQuantity(dyno.peakTorqueLbFt, 'torque', units) : '—'}
              </div>
              {dyno.peakTorqueRpm > 0 && (
                <div className="text-[10px] text-slate-500">@ {Math.round(dyno.peakTorqueRpm)} RPM</div>
              )}
            </div>
            <div>
              <div className="text-[11px] text-slate-400">{dict.observedRedline}</div>
              <div className="text-sm font-bold text-slate-100 mt-0.5">
                {dyno.observedRedlineRpm > 0 ? `${Math.round(dyno.observedRedlineRpm)}` : '—'}
              </div>
            </div>
            <div>
              <div className="text-[11px] text-slate-400">{dict.observedGears}</div>
              <div className="text-sm font-bold text-slate-100 mt-0.5">
                {dyno.observedMaxGear > 0 ? `${dyno.observedMaxGear}-Spd` : '—'}
              </div>
            </div>
          </div>

          {/* Permanent Telemetry Calibration Strip for Redline RPM, Peak Power RPM & Gears */}
          <div className="rounded-md border border-[#1F2937] bg-[#0E131B] px-3 py-2.5 flex flex-wrap items-center justify-between gap-2.5">
            <div className="min-w-0 flex-1">
              <div className="flex items-center gap-1.5 text-xs font-semibold text-slate-200">
                <Gauge className="w-3.5 h-3.5 text-cyan-400 shrink-0" aria-hidden="true" />
                <span>Permanent RPM &amp; Gear Calibration</span>
              </div>
              <div className="text-[11px] text-slate-400 font-mono-tabular mt-0.5">
                {savedCalibration ? (
                  <span className="text-emerald-300">
                    Saved for this car: {savedCalibration.redlineRpm} RPM redline ·{' '}
                    {savedCalibration.peakPowerRpm} peak · {savedCalibration.gearCount}-Spd
                  </span>
                ) : canSaveCalibration ? (
                  <span>
                    Observed: {detectedCalibrationRedline} RPM redline ·{' '}
                    {detectedCalibrationPeak} peak · {detectedCalibrationGears}-Spd
                  </span>
                ) : (
                  <span>
                    Run a full-throttle pull through top gear to permanently calibrate this car’s redline &amp; gear count.
                  </span>
                )}
              </div>
            </div>
            <div className="flex items-center gap-2 shrink-0">
              {savedCalibration && (
                <button
                  type="button"
                  onClick={onResetTelemetryCalibration}
                  className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-md border border-[#273244] bg-[#121721] text-slate-300 hover:text-slate-100 text-[11px] font-medium transition-colors whitespace-nowrap"
                >
                  <RotateCcw className="w-3 h-3" aria-hidden="true" />
                  <span>Reset</span>
                </button>
              )}
              <button
                type="button"
                disabled={!canSaveCalibration}
                onClick={handleSaveCalibration}
                className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md border text-[11px] font-semibold transition-colors whitespace-nowrap disabled:opacity-40 ${
                  calibrationFlash
                    ? 'border-emerald-500/45 bg-emerald-500/20 text-emerald-200'
                    : 'border-cyan-500/45 bg-cyan-500/15 text-cyan-200 hover:bg-cyan-500/25'
                }`}
              >
                {calibrationFlash ? (
                  <Check className="w-3.5 h-3.5" aria-hidden="true" />
                ) : (
                  <Gauge className="w-3.5 h-3.5" aria-hidden="true" />
                )}
                <span>{calibrationFlash ? 'Calibrated & Saved' : 'Save RPM & Gears to Car'}</span>
              </button>
            </div>
          </div>

          {/* Saved Per-Car Dyno Run History (Max 5) */}
          <div className="pt-2.5 border-t border-[#1F2937] flex flex-col gap-2">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-1.5 text-xs font-semibold text-slate-200">
                <History className="w-3.5 h-3.5 text-cyan-400" aria-hidden="true" />
                <span>
                  {dict.dynoHistoryTitle} ({dynoHistory.length}/{MAX_SAVED_DYNO_RUNS})
                </span>
              </div>
            </div>

            {dynoHistory.length === 0 ? (
              <p className="text-[11px] text-slate-500">{dict.dynoHistoryEmpty}</p>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                {dynoHistory.map((run) => {
                  const isOverlay = compareRunId === run.id;
                  return (
                    <div
                      key={run.id}
                      className={`rounded-md border px-2.5 py-2 flex items-center justify-between gap-2 text-[11px] ${
                        isOverlay
                          ? 'border-cyan-500/50 bg-cyan-500/[0.08]'
                          : 'border-[#1F2937] bg-[#0E131B]'
                      }`}
                    >
                      <div className="min-w-0">
                        <div className="font-semibold text-slate-200 truncate">
                          {run.label}
                        </div>
                        <div className="text-[10px] font-mono-tabular text-slate-400 mt-0.5">
                          {formatQuantity(run.peakHp, 'power', units)} ·{' '}
                          {formatQuantity(run.peakTorqueLbFt, 'torque', units)} ·{' '}
                          {Math.round(run.redlineRpm)} RPM
                        </div>
                      </div>
                      <div className="flex items-center gap-1 shrink-0">
                        <button
                          type="button"
                          onClick={() =>
                            setCompareRunId((curr) => (curr === run.id ? null : run.id))
                          }
                          className={`inline-flex items-center gap-1 px-2 py-1 rounded text-[10px] font-semibold transition-colors ${
                            isOverlay
                              ? 'bg-cyan-500/20 text-cyan-300 border border-cyan-500/40'
                              : 'bg-[#161D29] text-slate-300 hover:text-cyan-300 border border-[#273244]'
                          }`}
                        >
                          <Layers className="w-3 h-3" aria-hidden="true" />
                          <span>{isOverlay ? dict.dynoOverlayActive : dict.dynoCompareAction}</span>
                        </button>
                        <button
                          type="button"
                          aria-label={`Delete ${run.label}`}
                          onClick={() => {
                            if (compareRunId === run.id) setCompareRunId(null);
                            onDeleteDynoRun(run.id);
                          }}
                          className="p-1 rounded text-slate-500 hover:text-rose-400 transition-colors"
                        >
                          <Trash2 className="w-3 h-3" aria-hidden="true" />
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </section>
      </div>

      {/* Session Timeline Chart & Highlighted Inefficiency Events */}
      <section className="bg-[#121721] border border-[#1F2937] rounded-lg p-4 flex flex-col gap-4">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#1F2937] pb-2.5">
          <h2 className="font-display text-sm font-semibold text-slate-100">
            {dict.timelineTitle}
          </h2>
          <div className="flex flex-wrap items-center gap-3">
            <div className="flex flex-wrap items-center gap-3 text-xs font-mono-tabular text-slate-300">
              <span className="text-cyan-400">— Speed</span>
              <span className="text-amber-400">— Front Slip</span>
              <span className="text-rose-400">— Rear Slip</span>
              <span className="text-purple-400">— Susp Travel</span>
            </div>
            <ActionTooltip text={dict.tipSaveSession}>
              <button
                type="button"
                disabled={samples.length < 2}
                onClick={handleSaveDrivingSession}
                className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-md border text-xs font-semibold transition-colors whitespace-nowrap disabled:opacity-40 ${
                  sessionSavedFlash
                    ? 'border-emerald-500/45 bg-emerald-500/15 text-emerald-300'
                    : 'border-[#273244] bg-[#0E131B] text-slate-200 hover:border-cyan-500/50 hover:text-cyan-300'
                }`}
              >
                {sessionSavedFlash ? (
                  <Check className="w-3.5 h-3.5" aria-hidden="true" />
                ) : (
                  <BookmarkPlus className="w-3.5 h-3.5" aria-hidden="true" />
                )}
                <span>{sessionSavedFlash ? dict.sessionSaved : dict.saveSessionBtn}</span>
              </button>
            </ActionTooltip>
          </div>
        </div>

        {timelineSvg ? (
          <div className="w-full overflow-x-auto">
            <svg
              viewBox={`0 0 ${timelineSvg.W} ${timelineSvg.H}`}
              className="w-full h-auto min-w-[520px]"
              role="img"
              aria-label={dict.timelineTitle}
            >
              {/* Horizontal Reference Lines */}
              {[0.25, 0.5, 0.75, 1].map((frac) => {
                const y = timelineSvg.padT + timelineSvg.plotH * (1 - frac);
                return (
                  <line
                    key={frac}
                    x1={timelineSvg.padL}
                    y1={y}
                    x2={timelineSvg.W - 16}
                    y2={y}
                    stroke="#1E293B"
                    strokeDasharray="2 3"
                  />
                );
              })}

              {/* Traces */}
              <path d={timelineSvg.suspPath} fill="none" stroke="#A855F7" strokeWidth="1.4" opacity="0.7" />
              <path d={timelineSvg.frontSlipPath} fill="none" stroke="#F59E0B" strokeWidth="1.6" />
              <path d={timelineSvg.rearSlipPath} fill="none" stroke="#F43F5E" strokeWidth="1.6" />
              <path d={timelineSvg.speedPath} fill="none" stroke="#06B6D4" strokeWidth="2.1" />

              {/* Highlighted Inefficiency Markers */}
              {inefficiencies.map((ev) => {
                const x = timelineSvg.xOf(ev.elapsedSec);
                const color = INEFFICIENCY_COLOR[ev.type];
                const isSelected = selectedEvent?.id === ev.id;
                return (
                  <g
                    key={ev.id}
                    className="cursor-pointer"
                    onClick={() => setSelectedEventId(ev.id)}
                  >
                    <line
                      x1={x}
                      y1={timelineSvg.padT}
                      x2={x}
                      y2={timelineSvg.padT + timelineSvg.plotH}
                      stroke={color}
                      strokeWidth={isSelected ? '2.2' : '1.2'}
                      strokeDasharray={isSelected ? undefined : '4 3'}
                    />
                    <circle
                      cx={x}
                      cy={timelineSvg.padT + 8}
                      r={isSelected ? '6' : '4.5'}
                      fill={color}
                      stroke="#0A0D12"
                      strokeWidth="1.5"
                    />
                  </g>
                );
              })}

              {/* Normalized Time Axis (0.0s .. spanT) */}
              {[0, 0.25, 0.5, 0.75, 1].map((frac) => {
                const sec = timelineSvg.spanT * frac;
                const x = timelineSvg.padL + timelineSvg.plotW * frac;
                return (
                  <text
                    key={frac}
                    x={x}
                    y={timelineSvg.H - 6}
                    textAnchor="middle"
                    fill="#94A3B8"
                    fontSize="10"
                    fontFamily="JetBrains Mono, monospace"
                  >
                    {sec.toFixed(1)}s
                  </text>
                );
              })}
            </svg>
          </div>
        ) : (
          <div className="py-10 px-4 text-center text-[13px] text-slate-300 border border-dashed border-[#243042] rounded-md bg-[#0E131B]">
            {dict.timelineEmpty}
          </div>
        )}

        {/* Detected Handling Inefficiencies List + Send to Troubleshooter */}
        <div className="pt-3 border-t border-[#1F2937] flex flex-col gap-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <AlertTriangle className="w-4 h-4 text-amber-400" aria-hidden="true" />
              <h3 className="text-xs font-semibold text-slate-100">
                {dict.inefficienciesTitle} ({inefficiencies.length})
              </h3>
            </div>

            {inefficiencies.length > 0 && (
              <ActionTooltip text={dict.tipSendTroubleshooter}>
                <button
                  type="button"
                  onClick={handleHandoff}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-md bg-cyan-500 hover:bg-cyan-400 text-[#0A0D12] text-xs font-bold transition-colors whitespace-nowrap"
                >
                  <span>{dict.sendToTroubleshooter}</span>
                  <ArrowUpRight className="w-3.5 h-3.5" aria-hidden="true" />
                </button>
              </ActionTooltip>
            )}
          </div>

          {inefficiencies.length === 0 ? (
            <p className="text-xs text-slate-300">{dict.noInefficiencies}</p>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5">
              {inefficiencies.map((ev) => {
                const selected = selectedEvent?.id === ev.id;
                const color = INEFFICIENCY_COLOR[ev.type];
                const relSec = Math.max(0, ev.elapsedSec - (timelineSvg?.minT ?? 0));
                return (
                  <button
                    key={ev.id}
                    type="button"
                    aria-pressed={selected}
                    onClick={() => setSelectedEventId(ev.id)}
                    className={`text-left rounded-md border p-3 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-500 ${
                      selected
                        ? 'border-cyan-400 bg-cyan-500/[0.09]'
                        : 'border-[#1F2937] bg-[#0E131B] hover:border-slate-600'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-xs font-semibold text-slate-100" style={{ color }}>
                        {inefficiencyLabel(ev.type)}
                      </span>
                      <span className="text-xs font-mono-tabular text-slate-300">
                        T+{relSec.toFixed(1)}s
                      </span>
                    </div>
                    <div className="text-xs font-mono-tabular text-slate-200 mt-1">
                      {ev.metricValue}
                    </div>
                    <div className="text-xs font-mono-tabular text-slate-400 mt-1">
                      {formatQuantity(ev.speedMph, 'speed', units)} · {Math.round(ev.rpm)} RPM · G{gearDisplay(ev.gear)}
                    </div>
                  </button>
                );
              })}
            </div>
          )}
        </div>

        {/* Saved Driving Sessions (Max 5) & Side-by-Side A vs. B Comparison */}
        <div className="pt-4 border-t border-[#1F2937] flex flex-col gap-3.5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <GitCompare className="w-4 h-4 text-cyan-400" aria-hidden="true" />
              <h3 className="text-sm font-semibold text-slate-100">
                {dict.savedSessionsTitle} ({savedSessions.length}/{MAX_SAVED_SESSIONS})
              </h3>
            </div>
          </div>

          {savedSessions.length === 0 ? (
            <p className="text-xs text-slate-300">{dict.savedSessionsEmpty}</p>
          ) : (
            <>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5">
                {savedSessions.map((s) => {
                  const isA = resolvedSessionA?.id === s.id;
                  const isB = resolvedSessionB?.id === s.id;
                  const totalIneff =
                    s.inefficiencyCounts.understeer +
                    s.inefficiencyCounts.wheelspin +
                    s.inefficiencyCounts.brake_lockup +
                    s.inefficiencyCounts.bottoming_out +
                    s.inefficiencyCounts.shift_timing;
                  return (
                    <div
                      key={s.id}
                      className={`rounded-md border px-3 py-2.5 flex items-center justify-between gap-2 text-xs ${
                        isA
                          ? 'border-cyan-500/55 bg-cyan-500/[0.08]'
                          : isB
                          ? 'border-amber-500/55 bg-amber-500/[0.08]'
                          : 'border-[#1F2937] bg-[#0E131B]'
                      }`}
                    >
                      <div className="min-w-0">
                        <div className="font-semibold text-slate-100 truncate">
                          {s.label}
                        </div>
                        <div className="text-[11px] font-mono-tabular text-slate-300 mt-0.5">
                          {s.durationSec.toFixed(1)}s · Peak {formatQuantity(s.peakSpeedMph, 'speed', units)} · {totalIneff} alert{totalIneff === 1 ? '' : 's'}
                        </div>
                      </div>
                      <div className="flex items-center gap-1 shrink-0">
                        <button
                          type="button"
                          onClick={() => setSessionAId(s.id)}
                          className={`px-2 py-1 rounded text-[11px] font-mono-tabular font-bold border transition-colors ${
                            isA
                              ? 'border-cyan-400 bg-cyan-500/25 text-cyan-200'
                              : 'border-[#273244] bg-[#161D29] text-slate-300 hover:text-cyan-300'
                          }`}
                        >
                          A
                        </button>
                        <button
                          type="button"
                          onClick={() => setSessionBId(s.id)}
                          className={`px-2 py-1 rounded text-[11px] font-mono-tabular font-bold border transition-colors ${
                            isB
                              ? 'border-amber-400 bg-amber-500/25 text-amber-200'
                              : 'border-[#273244] bg-[#161D29] text-slate-300 hover:text-amber-300'
                          }`}
                        >
                          B
                        </button>
                        <button
                          type="button"
                          aria-label={`Delete ${s.label}`}
                          onClick={() => onDeleteDrivingSession(s.id)}
                          className="p-1 rounded text-slate-400 hover:text-rose-400 transition-colors"
                        >
                          <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>

              {/* Session A vs. Session B Comparison Panel */}
              {resolvedSessionA && resolvedSessionB && sessionCompareSvg && (
                <div className="rounded-lg border border-[#243042] bg-[#0E131B] p-4 flex flex-col gap-4">
                  <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#1F2937] pb-2.5">
                    <div className="text-xs font-semibold text-slate-100">
                      {dict.compareSessionsTitle}
                    </div>
                    <div className="flex flex-wrap items-center gap-4 text-xs font-mono-tabular">
                      <span className="text-cyan-300 font-semibold">
                        — A: {resolvedSessionA.label}
                      </span>
                      <span className="text-amber-300 font-semibold">
                        - - B: {resolvedSessionB.label}
                      </span>
                    </div>
                  </div>

                  {/* Overlaid Speed & Slip Traces */}
                  <div className="w-full overflow-x-auto">
                    <svg
                      viewBox={`0 0 ${sessionCompareSvg.W} ${sessionCompareSvg.H}`}
                      className="w-full h-auto min-w-[480px]"
                      role="img"
                      aria-label={dict.compareSessionsTitle}
                    >
                      {[0.25, 0.5, 0.75, 1].map((frac) => {
                        const y = sessionCompareSvg.padT + sessionCompareSvg.plotH * (1 - frac);
                        return (
                          <line
                            key={frac}
                            x1={sessionCompareSvg.padL}
                            y1={y}
                            x2={sessionCompareSvg.W - 16}
                            y2={y}
                            stroke="#1E293B"
                            strokeDasharray="2 3"
                          />
                        );
                      })}
                      <path
                        d={sessionCompareSvg.slipPathA}
                        fill="none"
                        stroke="#38BDF8"
                        strokeWidth="1.2"
                        strokeDasharray="2 3"
                        opacity="0.65"
                      />
                      <path
                        d={sessionCompareSvg.slipPathB}
                        fill="none"
                        stroke="#FB7185"
                        strokeWidth="1.2"
                        strokeDasharray="2 3"
                        opacity="0.75"
                      />
                      <path
                        d={sessionCompareSvg.speedPathA}
                        fill="none"
                        stroke="#06B6D4"
                        strokeWidth="2.2"
                      />
                      <path
                        d={sessionCompareSvg.speedPathB}
                        fill="none"
                        stroke="#F59E0B"
                        strokeWidth="2.2"
                        strokeDasharray="6 4"
                      />
                      {[0, 0.25, 0.5, 0.75, 1].map((frac) => {
                        const sec = sessionCompareSvg.maxDur * frac;
                        const x = sessionCompareSvg.padL + sessionCompareSvg.plotW * frac;
                        return (
                          <text
                            key={frac}
                            x={x}
                            y={sessionCompareSvg.H - 6}
                            textAnchor="middle"
                            fill="#94A3B8"
                            fontSize="10"
                            fontFamily="JetBrains Mono, monospace"
                          >
                            {sec.toFixed(1)}s
                          </text>
                        );
                      })}
                    </svg>
                  </div>

                  {/* Handling Inefficiency Delta Strip */}
                  <div className="grid grid-cols-2 sm:grid-cols-5 gap-2 font-mono-tabular">
                    {(
                      [
                        ['understeer', dict.ineffUndersteer],
                        ['wheelspin', dict.ineffWheelspin],
                        ['brake_lockup', dict.ineffBrakeLockup],
                        ['bottoming_out', dict.ineffBottomingOut],
                        ['shift_timing', dict.ineffShiftTiming],
                      ] as const
                    ).map(([key, label]) => {
                      const aVal = resolvedSessionA.inefficiencyCounts[key];
                      const bVal = resolvedSessionB.inefficiencyCounts[key];
                      const delta = bVal - aVal;
                      const deltaTone =
                        delta < 0
                          ? 'text-emerald-400'
                          : delta > 0
                          ? 'text-rose-400'
                          : 'text-slate-400';
                      return (
                        <div
                          key={key}
                          className="rounded border border-[#1F2937] bg-[#121721] px-2.5 py-2"
                        >
                          <div className="text-[11px] text-slate-300 truncate">{label}</div>
                          <div className="flex items-baseline justify-between gap-1 mt-1">
                            <span className="text-xs text-slate-100 font-semibold">
                              {aVal} → {bVal}
                            </span>
                            <span className={`text-[11px] font-bold ${deltaTone}`}>
                              {delta > 0 ? `+${delta}` : delta}
                            </span>
                          </div>
                        </div>
                      );
                    })}
                  </div>

                  {/* Exact Tune Changes Between Session A & Session B */}
                  <div className="pt-2 border-t border-[#1F2937]">
                    <div className="text-xs font-semibold text-slate-200 mb-2">
                      {dict.tuneDiffBetweenRuns} ({sessionTuneDiffs.length})
                    </div>
                    {sessionTuneDiffs.length === 0 ? (
                      <p className="text-xs text-slate-300">{dict.tuneIdenticalNote}</p>
                    ) : (
                      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2">
                        {sessionTuneDiffs.map((d) => (
                          <div
                            key={d.key}
                            className="rounded border border-[#1F2937] bg-[#121721] px-2.5 py-1.5 flex items-center justify-between gap-2 text-xs"
                          >
                            <span className="text-slate-300 truncate">{d.label}</span>
                            <span className="font-mono-tabular whitespace-nowrap">
                              <span className="text-cyan-300">{d.fromFormatted}</span>
                              <span className="text-slate-500 mx-1">→</span>
                              <span className="text-amber-300 font-semibold">{d.toFormatted}</span>
                            </span>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                </div>
              )}
            </>
          )}
        </div>
      </section>

      {/* Collapsible Plain-Language Local UDP Bridge Setup Guide & One-Click Download */}
      <section className="bg-[#121721] border border-[#1F2937] rounded-lg overflow-hidden">
        <div className="px-4 py-3 flex flex-wrap items-center justify-between gap-3 border-b border-[#1F2937]">
          <button
            type="button"
            aria-expanded={setupOpen}
            onClick={() => setSetupOpen((o) => !o)}
            className="flex items-center gap-2 text-sm font-semibold text-slate-100 hover:text-cyan-300 transition-colors"
          >
            {setupOpen ? (
              <ChevronDown className="w-4 h-4" aria-hidden="true" />
            ) : (
              <ChevronRight className="w-4 h-4" aria-hidden="true" />
            )}
            <span>{dict.setupGuideTitle}</span>
          </button>

          <button
            type="button"
            onClick={handleDownloadBridge}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-md border border-cyan-500/40 bg-cyan-500/15 text-cyan-300 hover:bg-cyan-500/25 text-xs font-semibold transition-colors whitespace-nowrap"
          >
            <Download className="w-3.5 h-3.5" aria-hidden="true" />
            <span>{dict.downloadBridgeBtn}</span>
          </button>
        </div>

        {setupOpen && (
          <div className="p-4 flex flex-col gap-4">
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
              {[
                {
                  title: dict.setupStep1Title,
                  body: dict.setupStep1Body.replaceAll('{port}', String(bridgeSettings.udpPort)),
                  showRunCmd: false,
                },
                { title: dict.setupStep2Title, body: dict.setupStep2Body, showRunCmd: false },
                { title: dict.setupStep3Title, body: dict.setupStep3Body, showRunCmd: true },
                { title: dict.setupStep4Title, body: dict.setupStep4Body, showRunCmd: false },
              ].map((step) => (
                <div
                  key={step.title}
                  className="rounded-md border border-[#1F2937] bg-[#0E131B] p-3 flex flex-col justify-between gap-2"
                >
                  <div className="flex flex-col gap-1.5">
                    <h3 className="text-xs font-semibold text-slate-100">{step.title}</h3>
                    <p className="text-xs text-slate-400 leading-relaxed">{step.body}</p>
                  </div>
                  {step.showRunCmd && (
                    <div className="flex flex-col gap-1.5 rounded border border-[#243042] bg-[#0A0D12] px-2.5 py-2">
                      <code className="text-[11px] font-mono-tabular text-cyan-300 break-words">
                        {BRIDGE_RUN_CMD}
                      </code>
                      <button
                        type="button"
                        onClick={() => handleCopyCommand('run', BRIDGE_RUN_CMD)}
                        className="self-start inline-flex items-center gap-1 px-2 py-1 rounded bg-[#161D29] hover:bg-[#1F2937] text-[10px] font-semibold text-slate-200 transition-colors"
                      >
                        {copiedKey === 'run' ? (
                          <Check className="w-3 h-3 text-emerald-400" aria-hidden="true" />
                        ) : (
                          <Copy className="w-3 h-3" aria-hidden="true" />
                        )}
                        <span>{copiedKey === 'run' ? dict.copied : dict.copyCommandBtn}</span>
                      </button>
                    </div>
                  )}
                </div>
              ))}
            </div>

            {/* Xbox App / Microsoft Store (PC) Built-In Windows Loopback Fix */}
            <div className="rounded-md border border-cyan-500/25 bg-[#0E131B] p-3.5 flex flex-col gap-2.5">
              <div className="flex items-start gap-2.5">
                <Terminal className="w-4 h-4 text-cyan-400 shrink-0 mt-0.5" aria-hidden="true" />
                <div className="text-xs">
                  <div className="font-semibold text-slate-100">{dict.xboxLoopbackTitle}</div>
                  <p className="text-slate-400 mt-0.5 leading-relaxed">{dict.xboxLoopbackBody}</p>
                </div>
              </div>
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 rounded border border-[#243042] bg-[#0A0D12] px-3 py-2">
                <code className="text-[11px] font-mono-tabular text-cyan-300 break-words leading-relaxed">
                  {XBOX_LOOPBACK_CMD}
                </code>
                <button
                  type="button"
                  onClick={() => handleCopyCommand('xbox', XBOX_LOOPBACK_CMD)}
                  className="self-start sm:self-center inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded border border-[#273244] bg-[#161D29] hover:border-cyan-500/50 text-[11px] font-semibold text-slate-200 transition-colors shrink-0"
                >
                  {copiedKey === 'xbox' ? (
                    <Check className="w-3.5 h-3.5 text-emerald-400" aria-hidden="true" />
                  ) : (
                    <Copy className="w-3.5 h-3.5" aria-hidden="true" />
                  )}
                  <span>{copiedKey === 'xbox' ? dict.copied : dict.copyCommandBtn}</span>
                </button>
              </div>
            </div>

            <div className="rounded-md border border-emerald-500/30 bg-emerald-500/[0.06] px-3.5 py-2.5 flex items-start gap-2.5">
              <ShieldCheck className="w-4 h-4 text-emerald-400 shrink-0 mt-0.5" aria-hidden="true" />
              <div className="text-xs">
                <div className="font-semibold text-emerald-300">{dict.bridgeSecurityTitle}</div>
                <p className="text-slate-300 mt-0.5 leading-relaxed">{dict.bridgeSecurityBullets}</p>
              </div>
            </div>
          </div>
        )}
      </section>
    </div>
  );
};
