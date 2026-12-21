import React, { useState } from 'react';
import { Upload, X } from 'lucide-react';
import { GarageCarEntry, ImportMode, LanguageCode } from '../types/tuning';
import { getDict } from '../i18n/translations';

interface Props {
  pendingCars: GarageCarEntry[];
  language: LanguageCode;
  onConfirm: (mode: ImportMode) => void;
  onCancel: () => void;
}

export const ImportModeModal: React.FC<Props> = ({
  pendingCars,
  language,
  onConfirm,
  onCancel,
}) => {
  const dict = getDict(language);
  const [mode, setMode] = useState<ImportMode>('merge');

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={dict.importModeTitle}
      className="fixed inset-0 z-50 bg-black/75 flex items-center justify-center p-4"
      onClick={(e) => {
        if (e.target === e.currentTarget) onCancel();
      }}
    >
      <div className="w-full max-w-md bg-[#0E131B] border border-[#243042] rounded-lg overflow-hidden">
        <div className="px-5 py-4 bg-[#121721] border-b border-[#1F2937] flex items-start justify-between gap-3">
          <div>
            <h2 className="font-display text-base font-bold text-slate-100">
              {dict.importModeTitle}
            </h2>
            <p className="text-xs text-slate-400 mt-0.5">
              {pendingCars.length} vehicle{pendingCars.length === 1 ? '' : 's'} ready · {dict.importModeSubtitle}
            </p>
          </div>
          <button
            type="button"
            onClick={onCancel}
            aria-label={dict.close}
            className="p-1.5 rounded-md text-slate-400 hover:text-slate-100 hover:bg-[#1A2230]"
          >
            <X className="w-4 h-4" aria-hidden="true" />
          </button>
        </div>

        <div className="p-5 flex flex-col gap-3" role="radiogroup" aria-label={dict.importModeTitle}>
          <button
            type="button"
            role="radio"
            aria-checked={mode === 'merge'}
            onClick={() => setMode('merge')}
            className={`text-left rounded-md border p-3.5 transition-colors ${
              mode === 'merge'
                ? 'border-cyan-400 bg-cyan-500/12 text-slate-100'
                : 'border-[#1F2937] bg-[#121721] text-slate-300 hover:border-slate-600'
            }`}
          >
            <div className="text-xs font-semibold">{dict.importMergeLabel}</div>
            <p className="text-[11px] text-slate-400 mt-1 leading-relaxed">
              {dict.importMergeDesc}
            </p>
          </button>

          <button
            type="button"
            role="radio"
            aria-checked={mode === 'replace'}
            onClick={() => setMode('replace')}
            className={`text-left rounded-md border p-3.5 transition-colors ${
              mode === 'replace'
                ? 'border-amber-400 bg-amber-500/12 text-slate-100'
                : 'border-[#1F2937] bg-[#121721] text-slate-300 hover:border-slate-600'
            }`}
          >
            <div className="text-xs font-semibold">{dict.importReplaceLabel}</div>
            <p className="text-[11px] text-slate-400 mt-1 leading-relaxed">
              {dict.importReplaceDesc}
            </p>
          </button>

          <div className="flex items-center justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={onCancel}
              className="px-3.5 py-2 rounded-md border border-[#273244] bg-[#121721] text-slate-300 hover:text-slate-100 text-xs font-medium transition-colors"
            >
              {dict.cancel}
            </button>
            <button
              type="button"
              onClick={() => onConfirm(mode)}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-md bg-cyan-500 hover:bg-cyan-400 text-[#0A0D12] text-xs font-bold transition-colors"
            >
              <Upload className="w-3.5 h-3.5" aria-hidden="true" />
              <span>{dict.confirmImport}</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
