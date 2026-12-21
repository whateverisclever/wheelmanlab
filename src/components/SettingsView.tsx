import React, { useState } from 'react';
import { AlertTriangle, Download, Gamepad2, Globe, RotateCcw, ShieldCheck, SlidersHorizontal, Upload } from 'lucide-react';
import {
  BridgeSettings,
  GarageCarEntry,
  InputDevice,
  LanguageCode,
  UnitSystem,
} from '../types/tuning';
import { SUPPORTED_LANGUAGES, getDict } from '../i18n/translations';
import {
  DEFAULT_BRIDGE_WS_PORT,
  DEFAULT_FH6_UDP_PORT,
  isForzaReservedPort,
  validateLoopbackPort,
} from '../engine/telemetryBridge';
import { exportGarageJson } from '../storage/garageStorage';
import { NumericInput } from './NumericInput';

interface Props {
  cars: GarageCarEntry[];
  language: LanguageCode;
  units: UnitSystem;
  inputDevice: InputDevice;
  bridgeSettings: BridgeSettings;
  onChangeLanguage: (lang: LanguageCode) => void;
  onChangeUnits: (units: UnitSystem) => void;
  onChangeInputDevice: (device: InputDevice) => void;
  onChangeBridgeSettings: (settings: BridgeSettings) => void;
  onOpenJsonImport: () => void;
  onResetDefaults: () => void;
}

export const SettingsView: React.FC<Props> = ({
  cars,
  language,
  units,
  inputDevice,
  bridgeSettings,
  onChangeLanguage,
  onChangeUnits,
  onChangeInputDevice,
  onChangeBridgeSettings,
  onOpenJsonImport,
  onResetDefaults,
}) => {
  const dict = getDict(language);
  const [confirmReset, setConfirmReset] = useState(false);

  const handleExport = () => {
    const json = exportGarageJson(cars);
    const blob = new Blob([json], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `wheelman-lab-garage-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const handlePortCommit = (key: 'udpPort' | 'wsPort', value: number) => {
    const valid = validateLoopbackPort(Math.round(value));
    if (valid !== null) {
      onChangeBridgeSettings({ ...bridgeSettings, [key]: valid });
    }
  };

  return (
    <div className="max-w-5xl mx-auto p-4 lg:p-6 flex flex-col gap-5">
      <div>
        <h1 className="font-display text-xl font-bold text-slate-100">
          {dict.settingsTitle}
        </h1>
        <p className="text-[13px] text-slate-300 mt-0.5">{dict.settingsSubtitle}</p>
      </div>

      {/* 1. Display Language (Top 6 FH6 Languages) */}
      <section className="bg-[#121721] border border-[#1F2937] rounded-lg p-5 flex flex-col gap-3.5">
        <div className="flex items-center gap-2 border-b border-[#1F2937] pb-3">
          <Globe className="w-4 h-4 text-cyan-400" aria-hidden="true" />
          <div>
            <h2 className="font-display text-sm font-semibold text-slate-100">
              {dict.languageSectionTitle}
            </h2>
            <p className="text-xs text-slate-300 mt-0.5">{dict.languageSectionDesc}</p>
          </div>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5" role="radiogroup" aria-label={dict.languageSectionTitle}>
          {SUPPORTED_LANGUAGES.map((lang) => {
            const active = language === lang.code;
            return (
              <button
                key={lang.code}
                type="button"
                role="radio"
                aria-checked={active}
                onClick={() => onChangeLanguage(lang.code)}
                className={`text-left rounded-md border px-3.5 py-3 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-500 ${
                  active
                    ? 'border-cyan-400 bg-cyan-500/12 text-slate-100'
                    : 'border-[#1F2937] bg-[#0E131B] text-slate-300 hover:border-slate-600'
                }`}
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="text-sm font-semibold">{lang.nativeName}</span>
                  <span className="text-[11px] font-mono-tabular text-slate-300">
                    {lang.code}
                  </span>
                </div>
                <div className="text-xs text-slate-300 mt-1">
                  {lang.englishName} · {lang.regionHint}
                </div>
              </button>
            );
          })}
        </div>
      </section>

      {/* 2. Measurement Units (Synced with Header Toolbar) */}
      <section className="bg-[#121721] border border-[#1F2937] rounded-lg p-5 flex flex-col gap-3.5">
        <div className="flex items-center gap-2 border-b border-[#1F2937] pb-3">
          <SlidersHorizontal className="w-4 h-4 text-cyan-400" aria-hidden="true" />
          <div>
            <h2 className="font-display text-sm font-semibold text-slate-100">
              {dict.unitsSectionTitle}
            </h2>
            <p className="text-xs text-slate-300 mt-0.5">{dict.unitsSectionDesc}</p>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3" role="radiogroup" aria-label={dict.unitsSectionTitle}>
          <button
            type="button"
            role="radio"
            aria-checked={units === 'imperial'}
            onClick={() => onChangeUnits('imperial')}
            className={`text-left rounded-md border px-4 py-3 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-500 ${
              units === 'imperial'
                ? 'border-cyan-400 bg-cyan-500/12 text-slate-100'
                : 'border-[#1F2937] bg-[#0E131B] text-slate-300 hover:border-slate-600'
            }`}
          >
            <div className="text-sm font-semibold">{dict.imperialLabel}</div>
            <div className="text-xs font-mono-tabular text-slate-300 mt-1">
              {dict.imperialDesc}
            </div>
          </button>

          <button
            type="button"
            role="radio"
            aria-checked={units === 'metric'}
            onClick={() => onChangeUnits('metric')}
            className={`text-left rounded-md border px-4 py-3 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-500 ${
              units === 'metric'
                ? 'border-cyan-400 bg-cyan-500/12 text-slate-100'
                : 'border-[#1F2937] bg-[#0E131B] text-slate-300 hover:border-slate-600'
            }`}
          >
            <div className="text-sm font-semibold">{dict.metricLabel}</div>
            <div className="text-xs font-mono-tabular text-slate-300 mt-1">
              {dict.metricDesc}
            </div>
          </button>
        </div>
      </section>

      {/* 2b. Driving Input Device (Synced with Baseline Driving Strategy) */}
      <section className="bg-[#121721] border border-[#1F2937] rounded-lg p-5 flex flex-col gap-3.5">
        <div className="flex items-center gap-2 border-b border-[#1F2937] pb-3">
          <Gamepad2 className="w-4 h-4 text-cyan-400" aria-hidden="true" />
          <div>
            <h2 className="font-display text-sm font-semibold text-slate-100">
              {dict.inputDeviceSectionTitle}
            </h2>
            <p className="text-xs text-slate-300 mt-0.5">{dict.inputDeviceSectionDesc}</p>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3" role="radiogroup" aria-label={dict.inputDeviceSectionTitle}>
          <button
            type="button"
            role="radio"
            aria-checked={inputDevice === 'controller'}
            onClick={() => onChangeInputDevice('controller')}
            className={`text-left rounded-md border px-4 py-3 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-500 ${
              inputDevice === 'controller'
                ? 'border-cyan-400 bg-cyan-500/12 text-slate-100'
                : 'border-[#1F2937] bg-[#0E131B] text-slate-300 hover:border-slate-600'
            }`}
          >
            <div className="text-sm font-semibold">{dict.inputControllerLabel}</div>
            <div className="text-xs text-slate-300 mt-1">{dict.inputControllerDesc}</div>
          </button>

          <button
            type="button"
            role="radio"
            aria-checked={inputDevice === 'wheel'}
            onClick={() => onChangeInputDevice('wheel')}
            className={`text-left rounded-md border px-4 py-3 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-500 ${
              inputDevice === 'wheel'
                ? 'border-cyan-400 bg-cyan-500/12 text-slate-100'
                : 'border-[#1F2937] bg-[#0E131B] text-slate-300 hover:border-slate-600'
            }`}
          >
            <div className="text-sm font-semibold">{dict.inputWheelLabel}</div>
            <div className="text-xs text-slate-300 mt-1">{dict.inputWheelDesc}</div>
          </button>
        </div>
      </section>

      {/* 3. Local Telemetry Bridge Ports (Loopback-Locked) */}
      <section className="bg-[#121721] border border-[#1F2937] rounded-lg p-5 flex flex-col gap-3.5">
        <div className="border-b border-[#1F2937] pb-3">
          <h2 className="font-display text-sm font-semibold text-slate-100">
            {dict.bridgeSectionTitle}
          </h2>
          <p className="text-xs text-slate-300 mt-0.5">{dict.bridgeSectionDesc}</p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label htmlFor="settings-udp-port" className="block text-xs text-slate-200 mb-1.5">
              {dict.udpPortLabel}
            </label>
            <NumericInput
              id="settings-udp-port"
              min={1024}
              max={65535}
              decimals={0}
              value={bridgeSettings.udpPort}
              onCommit={(v) => handlePortCommit('udpPort', v)}
              className="w-full px-3 py-2 rounded-md bg-[#0E131B] border border-[#273244] text-[13px] font-mono-tabular text-slate-100 focus:outline-none focus:border-cyan-500"
            />
          </div>
          <div>
            <label htmlFor="settings-ws-port" className="block text-xs text-slate-200 mb-1.5">
              {dict.wsPortLabel}
            </label>
            <NumericInput
              id="settings-ws-port"
              min={1024}
              max={65535}
              decimals={0}
              value={bridgeSettings.wsPort}
              onCommit={(v) => handlePortCommit('wsPort', v)}
              className="w-full px-3 py-2 rounded-md bg-[#0E131B] border border-[#273244] text-[13px] font-mono-tabular text-slate-100 focus:outline-none focus:border-cyan-500"
            />
          </div>
        </div>

        {isForzaReservedPort(bridgeSettings.udpPort) && (
          <div
            role="alert"
            className="rounded-md border border-amber-500/40 bg-amber-500/10 px-3.5 py-2.5 flex flex-wrap items-center justify-between gap-2 text-xs text-amber-200"
          >
            <div className="flex items-start gap-2">
              <AlertTriangle className="w-4 h-4 text-amber-400 shrink-0 mt-0.5" aria-hidden="true" />
              <span>{dict.reservedPortWarning}</span>
            </div>
            <button
              type="button"
              onClick={() =>
                onChangeBridgeSettings({
                  udpPort: DEFAULT_FH6_UDP_PORT,
                  wsPort: DEFAULT_BRIDGE_WS_PORT,
                })
              }
              className="px-2.5 py-1.5 rounded border border-amber-400/50 bg-amber-500/20 text-amber-100 hover:bg-amber-500/30 text-[11px] font-semibold transition-colors whitespace-nowrap"
            >
              {dict.useSafePortsBtn}
            </button>
          </div>
        )}

        <p className="text-xs text-emerald-300/90 font-mono-tabular">
          ws://127.0.0.1:{bridgeSettings.wsPort} · {dict.loopbackNotice}
        </p>
      </section>

      {/* 4. Garage Data & Security Overview */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        <section className="bg-[#121721] border border-[#1F2937] rounded-lg p-5 flex flex-col justify-between gap-4">
          <div>
            <h2 className="font-display text-sm font-semibold text-slate-100">
              {dict.backupSectionTitle}
            </h2>
            <p className="text-xs text-slate-400 mt-1 leading-relaxed">
              {dict.backupSectionDesc}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <button
              type="button"
              onClick={handleExport}
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-md border border-[#273244] bg-[#0E131B] text-slate-200 hover:border-cyan-500/50 text-xs font-medium transition-colors"
            >
              <Download className="w-3.5 h-3.5" aria-hidden="true" />
              <span>{dict.exportGarageJson}</span>
            </button>

            <button
              type="button"
              onClick={onOpenJsonImport}
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-md border border-[#273244] bg-[#0E131B] text-slate-200 hover:border-cyan-500/50 text-xs font-medium transition-colors"
            >
              <Upload className="w-3.5 h-3.5" aria-hidden="true" />
              <span>{dict.importJson}</span>
            </button>

            <button
              type="button"
              onClick={() => {
                if (!confirmReset) {
                  setConfirmReset(true);
                  return;
                }
                onResetDefaults();
                setConfirmReset(false);
              }}
              onBlur={() => setConfirmReset(false)}
              className={`inline-flex items-center gap-1.5 px-3 py-2 rounded-md border text-xs font-medium transition-colors ${
                confirmReset
                  ? 'border-rose-500 bg-rose-500/20 text-rose-200'
                  : 'border-[#273244] bg-[#0E131B] text-slate-300 hover:border-rose-500/50 hover:text-rose-300'
              }`}
            >
              <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
              <span>{confirmReset ? dict.resetDefaultsConfirm : dict.resetDefaultsBtn}</span>
            </button>
          </div>
        </section>

        <section className="bg-[#121721] border border-[#1F2937] rounded-lg p-5 flex flex-col gap-2.5">
          <div className="flex items-center gap-2">
            <ShieldCheck className="w-4 h-4 text-emerald-400" aria-hidden="true" />
            <h2 className="font-display text-sm font-semibold text-slate-100">
              {dict.securityOverviewTitle}
            </h2>
          </div>
          <p className="text-xs text-slate-400 leading-relaxed">
            {dict.securityOverviewBody}
          </p>
        </section>
      </div>
    </div>
  );
};
