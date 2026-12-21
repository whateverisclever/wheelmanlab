import React, { useMemo, useState } from 'react';
import { Check, Copy, Link2, ShieldCheck, Upload, X } from 'lucide-react';
import {
  CarProfile,
  DISCIPLINE_META,
  GarageCarEntry,
  LanguageCode,
  TuneSettings,
  UnitSystem,
} from '../types/tuning';
import { getDict } from '../i18n/translations';
import {
  buildTuneShareUrl,
  decodeTuneShareCode,
  encodeTuneShareCode,
} from '../engine/tuneShareCode';
import { formatQuantity } from '../engine/units';

interface Props {
  profile: CarProfile;
  tune: TuneSettings;
  units: UnitSystem;
  language: LanguageCode;
  initialTab?: 'export' | 'import';
  onImportCar: (entry: GarageCarEntry) => void;
  onClose: () => void;
}

export const ShareTuneModal: React.FC<Props> = ({
  profile,
  tune,
  units,
  language,
  initialTab = 'export',
  onImportCar,
  onClose,
}) => {
  const dict = getDict(language);
  const [tab, setTab] = useState<'export' | 'import'>(initialTab);
  const [copiedMode, setCopiedMode] = useState<'code' | 'link' | null>(null);
  const [rawCodeInput, setRawCodeInput] = useState('');
  const [importError, setImportError] = useState<string | null>(null);

  const shareCode = useMemo(() => encodeTuneShareCode(profile, tune), [profile, tune]);
  const shareUrl = useMemo(() => {
    const origin =
      typeof window !== 'undefined' ? window.location.origin : 'https://wheelmanlab.com';
    return buildTuneShareUrl(origin, shareCode);
  }, [shareCode]);

  const previewResult = useMemo(() => {
    if (!rawCodeInput.trim()) return null;
    return decodeTuneShareCode(rawCodeInput);
  }, [rawCodeInput]);

  const copyText = async (text: string, mode: 'code' | 'link') => {
    try {
      await navigator.clipboard.writeText(text);
    } catch {
      const ta = document.createElement('textarea');
      ta.value = text;
      document.body.appendChild(ta);
      ta.select();
      document.execCommand('copy');
      document.body.removeChild(ta);
    }
    setCopiedMode(mode);
    setTimeout(() => setCopiedMode(null), 2000);
  };

  const handleConfirmImport = () => {
    const res = decodeTuneShareCode(rawCodeInput);
    if (!res.ok) {
      setImportError(res.error);
      return;
    }
    onImportCar(res.entry);
    onClose();
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={dict.shareTitle}
      className="fixed inset-0 z-50 bg-black/75 flex items-center justify-center p-4"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="w-full max-w-xl bg-[#0E131B] border border-[#243042] rounded-lg overflow-hidden">
        {/* Header */}
        <div className="px-5 py-4 bg-[#121721] border-b border-[#1F2937] flex items-start justify-between gap-3">
          <div>
            <h2 className="font-display text-base font-bold text-slate-100">
              {dict.shareTitle}
            </h2>
            <p className="text-xs text-slate-400 mt-0.5">{dict.shareSubtitle}</p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label={dict.close}
            className="p-1.5 rounded-md text-slate-400 hover:text-slate-100 hover:bg-[#1A2230]"
          >
            <X className="w-4 h-4" aria-hidden="true" />
          </button>
        </div>

        {/* Mode Switcher */}
        <div className="px-5 pt-4 flex items-center gap-2">
          <button
            type="button"
            onClick={() => setTab('export')}
            className={`px-3 py-1.5 rounded-md text-xs font-semibold transition-colors ${
              tab === 'export'
                ? 'bg-cyan-500/20 text-cyan-300 border border-cyan-500/40'
                : 'text-slate-400 hover:text-slate-200 border border-transparent'
            }`}
          >
            {dict.exportCodeTab}
          </button>
          <button
            type="button"
            onClick={() => setTab('import')}
            className={`px-3 py-1.5 rounded-md text-xs font-semibold transition-colors ${
              tab === 'import'
                ? 'bg-cyan-500/20 text-cyan-300 border border-cyan-500/40'
                : 'text-slate-400 hover:text-slate-200 border border-transparent'
            }`}
          >
            {dict.importCodeTab}
          </button>
        </div>

        {/* Body */}
        <div className="p-5 flex flex-col gap-4">
          {tab === 'export' ? (
            <>
              <div className="text-xs text-slate-300 font-mono-tabular">
                [{profile.carClass}] {profile.name} · {DISCIPLINE_META[profile.discipline].shortLabel} ·{' '}
                {profile.drivetrain}
              </div>

              <div>
                <label htmlFor="wml1-export-code" className="sr-only">
                  WheelMan Tune Code
                </label>
                <textarea
                  id="wml1-export-code"
                  readOnly
                  rows={3}
                  value={shareCode}
                  onFocus={(e) => e.currentTarget.select()}
                  className="w-full rounded-md bg-[#121721] border border-[#273244] p-3 text-xs font-mono-tabular text-cyan-300 break-all focus:outline-none focus:border-cyan-500"
                />
              </div>

              <div className="flex flex-wrap items-center gap-2.5">
                <button
                  type="button"
                  onClick={() => copyText(shareCode, 'code')}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-md bg-cyan-500 hover:bg-cyan-400 text-[#0A0D12] text-xs font-bold transition-colors"
                >
                  {copiedMode === 'code' ? (
                    <Check className="w-3.5 h-3.5" aria-hidden="true" />
                  ) : (
                    <Copy className="w-3.5 h-3.5" aria-hidden="true" />
                  )}
                  <span>{copiedMode === 'code' ? dict.codeCopied : dict.copyCode}</span>
                </button>

                <button
                  type="button"
                  onClick={() => copyText(shareUrl, 'link')}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-md border border-cyan-500/40 bg-cyan-500/10 text-cyan-300 hover:bg-cyan-500/20 text-xs font-semibold transition-colors"
                >
                  {copiedMode === 'link' ? (
                    <Check className="w-3.5 h-3.5" aria-hidden="true" />
                  ) : (
                    <Link2 className="w-3.5 h-3.5" aria-hidden="true" />
                  )}
                  <span>{copiedMode === 'link' ? dict.linkCopied : dict.copyShareLink}</span>
                </button>
              </div>
            </>
          ) : (
            <>
              <div>
                <label htmlFor="wml1-import-input" className="block text-xs text-slate-300 mb-1.5">
                  {dict.pasteCodeLabel}
                </label>
                <textarea
                  id="wml1-import-input"
                  rows={3}
                  value={rawCodeInput}
                  placeholder={dict.pasteCodePlaceholder}
                  onChange={(e) => {
                    setRawCodeInput(e.target.value);
                    setImportError(null);
                  }}
                  className="w-full rounded-md bg-[#121721] border border-[#273244] p-3 text-xs font-mono-tabular text-slate-100 placeholder:text-slate-500 focus:outline-none focus:border-cyan-500"
                />
              </div>

              {previewResult && previewResult.ok && (
                <div className="rounded-md border border-emerald-500/40 bg-emerald-500/10 p-3 text-xs">
                  <div className="font-semibold text-emerald-300">
                    [{previewResult.entry.profile.carClass}] {previewResult.entry.profile.name}
                  </div>
                  <div className="text-slate-300 font-mono-tabular mt-1">
                    {DISCIPLINE_META[previewResult.entry.profile.discipline].label} ·{' '}
                    {previewResult.entry.profile.drivetrain} ·{' '}
                    {formatQuantity(previewResult.entry.profile.weightLbs, 'weight', units)} ·{' '}
                    {formatQuantity(previewResult.entry.profile.horsepower, 'power', units)}
                  </div>
                </div>
              )}

              {(importError || (previewResult && !previewResult.ok)) && (
                <div className="rounded-md border border-rose-500/40 bg-rose-500/10 px-3 py-2 text-xs text-rose-300">
                  {importError ?? (!previewResult?.ok ? previewResult?.error : '')}
                </div>
              )}

              <div className="flex justify-end">
                <button
                  type="button"
                  disabled={!previewResult?.ok}
                  onClick={handleConfirmImport}
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-md bg-cyan-500 hover:bg-cyan-400 disabled:opacity-40 text-[#0A0D12] text-xs font-bold transition-colors"
                >
                  <Upload className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>{dict.importIntoGarage}</span>
                </button>
              </div>
            </>
          )}

          <div className="rounded-md border border-[#1F2937] bg-[#121721] p-3 flex items-start gap-2 text-[11px] text-slate-400">
            <ShieldCheck className="w-4 h-4 text-emerald-400 shrink-0 mt-0.5" aria-hidden="true" />
            <span className="leading-relaxed">{dict.shareSecurityNote}</span>
          </div>
        </div>
      </div>
    </div>
  );
};
