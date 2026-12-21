import React, { useEffect, useMemo, useState } from 'react';
import { Check, Copy, Eye, Info, Lock, Printer, X } from 'lucide-react';
import { CarProfile, DISCIPLINE_META, LanguageCode, TuneSettings, UnitSystem } from '../types/tuning';
import { getDict } from '../i18n/translations';
import { buildFh6TuningSheet, formatFh6SheetAsText } from '../engine/fh6SheetFormatter';
import { encodeTuneShareCode } from '../engine/tuneShareCode';
import { formatQuantity } from '../engine/units';
import { ActionTooltip } from './ActionTooltip';

interface Props {
  profile: CarProfile;
  tune: TuneSettings;
  units: UnitSystem;
  language: LanguageCode;
  previewMode?: boolean;
  onClose: () => void;
}

export const QuickCopySheetModal: React.FC<Props> = ({
  profile,
  tune,
  units,
  language,
  previewMode = false,
  onClose,
}) => {
  const dict = getDict(language);
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        onClose();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [onClose]);

  const sections = useMemo(
    () => buildFh6TuningSheet(profile, tune, units),
    [profile, tune, units]
  );

  const shareCode = useMemo(
    () => encodeTuneShareCode(profile, tune),
    [profile, tune]
  );

  const handleCopyText = async () => {
    const text = formatFh6SheetAsText(profile, tune, units, shareCode);
    try {
      await navigator.clipboard.writeText(text);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      const ta = document.createElement('textarea');
      ta.value = text;
      document.body.appendChild(ta);
      ta.select();
      document.execCommand('copy');
      document.body.removeChild(ta);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    }
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={dict.sheetTitle}
      className="fixed inset-0 z-50 bg-black/75 flex items-center justify-center p-4 overflow-y-auto"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="w-full max-w-5xl bg-[#0E131B] border border-[#243042] rounded-lg overflow-hidden my-auto">
        {/* Modal Header */}
        <div className="px-5 py-4 bg-[#121721] border-b border-[#1F2937] flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="font-display text-base font-bold text-slate-100">
              {dict.sheetTitle}
            </h2>
            <p className="text-xs text-slate-400 mt-0.5 font-mono-tabular">
              [{profile.carClass}] {profile.name} · {DISCIPLINE_META[profile.discipline].label} ·{' '}
              {profile.drivetrain} · {formatQuantity(profile.weightLbs, 'weight', units)} ·{' '}
              {units === 'imperial' ? 'IMP' : 'MET'}
            </p>
          </div>

          <div className="flex items-center gap-2 print:hidden">
            <ActionTooltip text={dict.tipCopySheetText}>
              <button
                type="button"
                onClick={handleCopyText}
                className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md text-xs font-semibold transition-colors whitespace-nowrap ${
                  copied
                    ? 'bg-emerald-500/20 border border-emerald-500/40 text-emerald-300'
                    : 'bg-cyan-500 hover:bg-cyan-400 text-[#0A0D12]'
                }`}
              >
                {copied ? (
                  <Check className="w-3.5 h-3.5" aria-hidden="true" />
                ) : (
                  <Copy className="w-3.5 h-3.5" aria-hidden="true" />
                )}
                <span>{copied ? dict.copied : dict.copyPlainText}</span>
              </button>
            </ActionTooltip>

            <ActionTooltip text={dict.tipPrintSheet}>
              <button
                type="button"
                onClick={() => window.print()}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md border border-[#273244] bg-[#0E131B] text-slate-200 hover:border-cyan-500/50 text-xs font-medium transition-colors whitespace-nowrap"
              >
                <Printer className="w-3.5 h-3.5" aria-hidden="true" />
                <span>{dict.printSheet}</span>
              </button>
            </ActionTooltip>

            <button
              type="button"
              onClick={onClose}
              aria-label={dict.close}
              className="p-1.5 rounded-md text-slate-400 hover:text-slate-100 hover:bg-[#1A2230] transition-colors"
            >
              <X className="w-4 h-4" aria-hidden="true" />
            </button>
          </div>
        </div>

        {previewMode && (
          <div
            role="status"
            className="px-5 py-2.5 bg-amber-500/[0.09] border-b border-amber-500/35 flex items-center gap-2 text-xs text-amber-200"
          >
            <Eye className="w-3.5 h-3.5 text-amber-400 shrink-0" aria-hidden="true" />
            <span>{dict.unsavedPreviewBanner}</span>
          </div>
        )}

        {!profile.customBoundsEnabled && (
          <div className="px-5 py-2 bg-[#0B0F16] border-b border-[#1A2230] flex items-center gap-2 text-[11px] text-slate-400">
            <Info className="w-3.5 h-3.5 text-cyan-400 shrink-0" aria-hidden="true" />
            <span>{dict.sheetBoundsHintNote}</span>
          </div>
        )}

        {/* 9-Tab FH6 Grid */}
        <div className="p-5 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3.5 max-h-[72vh] overflow-y-auto">
          {sections.map((sec) => (
            <section
              key={sec.id}
              className={`rounded-md border p-3.5 ${
                sec.locked
                  ? 'border-[#1B2230] bg-[#0B0F16] opacity-70'
                  : 'border-[#1F2937] bg-[#121721]'
              }`}
            >
              <div className="flex items-center justify-between gap-2 pb-2 mb-2 border-b border-[#1F2937]">
                <h3 className="font-display text-xs font-bold text-slate-100">
                  {sec.title}
                </h3>
                {sec.locked && (
                  <span className="inline-flex items-center gap-1 text-[10px] text-slate-500">
                    <Lock className="w-3 h-3" aria-hidden="true" />
                    {dict.stockPartLocked}
                  </span>
                )}
              </div>

              <dl className="space-y-1.5 text-xs">
                {sec.rows.map((row) => (
                  <div key={row.label} className="flex items-baseline justify-between gap-2">
                    <dt className="text-slate-400 shrink-0">{row.label}</dt>
                    <dd
                      className={`font-mono-tabular font-semibold text-right ${
                        row.locked ? 'text-slate-500' : 'text-cyan-300'
                      }`}
                    >
                      {row.locked ? (
                        dict.stockPartLocked
                      ) : (
                        <>
                          <span>{row.value}</span>
                          {row.hint && (
                            <span className="ml-1.5 text-[10px] font-normal text-slate-400">
                              {row.hint}
                            </span>
                          )}
                        </>
                      )}
                    </dd>
                  </div>
                ))}
              </dl>
            </section>
          ))}
        </div>
      </div>
    </div>
  );
};
