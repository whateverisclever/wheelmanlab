import React from 'react';
import { BookmarkCheck, BookmarkPlus, ClipboardList, Share2 } from 'lucide-react';
import {
  DISCIPLINE_META,
  Discipline,
  GarageCarEntry,
  LanguageCode,
  UnitSystem,
  ViewMode,
  WorkspaceTab,
} from '../types/tuning';
import { getDict } from '../i18n/translations';
import { formatQuantity } from '../engine/units';
import { ActionTooltip } from './ActionTooltip';

interface HeaderProps {
  cars: GarageCarEntry[];
  activeCar: GarageCarEntry;
  activeWorkspace: WorkspaceTab;
  units: UnitSystem;
  viewMode: ViewMode;
  language: LanguageCode;
  checkpointSavedFlash: boolean;
  onSelectCar: (id: string) => void;
  onChangeDiscipline: (discipline: Discipline) => void;
  onSelectWorkspace: (tab: WorkspaceTab) => void;
  onChangeUnits: (units: UnitSystem) => void;
  onChangeViewMode: (mode: ViewMode) => void;
  onSaveCheckpoint: () => void;
  onOpenQuickSheet: () => void;
  onOpenShareModal: (tab: 'export' | 'import') => void;
}

export const Header: React.FC<HeaderProps> = ({
  cars,
  activeCar,
  activeWorkspace,
  units,
  viewMode,
  language,
  checkpointSavedFlash,
  onSelectCar,
  onChangeDiscipline,
  onSelectWorkspace,
  onChangeUnits,
  onChangeViewMode,
  onSaveCheckpoint,
  onOpenQuickSheet,
  onOpenShareModal,
}) => {
  const { profile } = activeCar;
  const dict = getDict(language);

  const workspaceLinks: { id: WorkspaceTab; label: string }[] = [
    { id: 'studio', label: dict.navStudio },
    { id: 'baseline', label: dict.navBaseline },
    { id: 'troubleshooter', label: dict.navTroubleshooter },
    { id: 'telemetry', label: dict.navTelemetry },
    { id: 'comparison', label: dict.navComparison },
    { id: 'garage', label: dict.navGarage },
    { id: 'settings', label: dict.navSettings },
  ];

  return (
    <div className="bg-[#0A0D12] border-b border-[#1F2937] print:hidden">
      {/* Top Bar — 3-zone contract */}
      <header className="h-14 px-4 lg:px-6 flex items-center justify-between gap-6">
        {/* Zone 1: Single-line Brand Wordmark */}
        <button
          type="button"
          onClick={() => onSelectWorkspace('studio')}
          className="font-display text-lg font-bold tracking-tight text-slate-100 hover:text-cyan-300 transition-colors whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-500 rounded"
        >
          WheelMan Lab
        </button>

        {/* Zone 2: Primary Workspace Navigation */}
        <nav
          aria-label="Primary Workspace"
          className="hidden md:flex items-center gap-4 lg:gap-5 h-full overflow-x-auto"
        >
          {workspaceLinks.map((link) => {
            const active = activeWorkspace === link.id;
            return (
              <button
                key={link.id}
                type="button"
                onClick={() => onSelectWorkspace(link.id)}
                aria-current={active ? 'page' : undefined}
                className={`h-full inline-flex items-center text-[13px] font-medium border-b-2 transition-colors whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:text-cyan-300 ${
                  active
                    ? 'border-cyan-400 text-slate-100'
                    : 'border-transparent text-slate-300 hover:text-slate-100 hover:border-slate-600'
                }`}
              >
                {link.label}
              </button>
            );
          })}
        </nav>

        {/* Zone 3: Single Primary Action */}
        <div className="flex items-center shrink-0">
          <ActionTooltip text={dict.tipSaveCheckpoint}>
            <button
              type="button"
              onClick={onSaveCheckpoint}
              className={`inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold rounded-md border transition-colors whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-500 ${
                checkpointSavedFlash
                  ? 'bg-emerald-500/15 border-emerald-500/50 text-emerald-300'
                  : 'bg-cyan-500/15 border-cyan-500/40 text-cyan-300 hover:bg-cyan-500/25'
              }`}
            >
              {checkpointSavedFlash ? (
                <BookmarkCheck className="w-3.5 h-3.5" aria-hidden="true" />
              ) : (
                <BookmarkPlus className="w-3.5 h-3.5" aria-hidden="true" />
              )}
              <span>{checkpointSavedFlash ? dict.checkpointSaved : dict.saveCheckpoint}</span>
            </button>
          </ActionTooltip>
        </div>
      </header>

      {/* Mobile Workspace Navigation Row */}
      <nav
        aria-label="Mobile Workspace"
        className="flex md:hidden items-center gap-1 px-3 pb-2 overflow-x-auto border-b border-[#1F2937]"
      >
        {workspaceLinks.map((link) => {
          const active = activeWorkspace === link.id;
          return (
            <button
              key={link.id}
              type="button"
              onClick={() => onSelectWorkspace(link.id)}
              aria-current={active ? 'page' : undefined}
              className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 ${
                active
                  ? 'bg-cyan-500/15 text-cyan-300'
                  : 'text-slate-300 hover:text-slate-100'
              }`}
            >
              {link.label}
            </button>
          );
        })}
      </nav>

      {/* Workspace Instrument Toolbar: Active Car, Discipline, Sheet, Share, View Mode, Units */}
      <div
        role="region"
        aria-label="Vehicle and Display Controls"
        className="bg-[#0E131B] px-4 lg:px-6 py-2.5 flex flex-wrap items-center justify-between gap-3 border-t border-[#161E2B]"
      >
        <div className="flex flex-wrap items-center gap-3 min-w-0">
          {/* Active Car Dropdown */}
          <div className="flex items-center gap-2">
            <label htmlFor="active-car-select" className="text-xs text-slate-300 whitespace-nowrap">
              {dict.vehicle}
            </label>
            <select
              id="active-car-select"
              value={profile.id}
              onChange={(e) => onSelectCar(e.target.value)}
              className="bg-[#121721] text-slate-100 text-xs font-medium border border-[#273244] rounded-md px-2.5 py-1.5 max-w-[220px] sm:max-w-[260px] truncate focus:outline-none focus:border-cyan-500"
            >
              {cars.map((entry) => (
                <option key={entry.profile.id} value={entry.profile.id}>
                  [{entry.profile.carClass}] {entry.profile.name}
                </option>
              ))}
            </select>
          </div>

          {/* Discipline Dropdown */}
          <div className="flex items-center gap-2">
            <label htmlFor="active-discipline-select" className="text-xs text-slate-300 whitespace-nowrap">
              {dict.discipline}
            </label>
            <select
              id="active-discipline-select"
              value={profile.discipline}
              onChange={(e) => onChangeDiscipline(e.target.value as Discipline)}
              className="bg-[#121721] text-cyan-300 text-xs font-medium border border-[#273244] rounded-md px-2.5 py-1.5 focus:outline-none focus:border-cyan-500"
            >
              {(Object.keys(DISCIPLINE_META) as Discipline[]).map((key) => (
                <option key={key} value={key}>
                  {DISCIPLINE_META[key].label}
                </option>
              ))}
            </select>
          </div>

          {/* Unboxed Car Telemetry Specs Summary */}
          <div className="hidden 2xl:flex items-center gap-1.5 text-xs text-slate-300 font-mono-tabular pl-1">
            <span>{formatQuantity(profile.weightLbs, 'weight', units)}</span>
            <span aria-hidden="true">·</span>
            <span>{profile.frontWeightPct}% F</span>
            <span aria-hidden="true">·</span>
            <span>{profile.drivetrain}</span>
            <span aria-hidden="true">·</span>
            <span>{formatQuantity(profile.horsepower, 'power', units)}</span>
          </div>
        </div>

        {/* Right Utility Controls: Quick Sheet, Share Code, Display Mode, Units */}
        <div className="flex flex-wrap items-center gap-2.5">
          <ActionTooltip text={dict.tipQuickSheet}>
            <button
              type="button"
              onClick={onOpenQuickSheet}
              className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-md border border-[#273244] bg-[#121721] text-slate-200 hover:border-cyan-500/50 hover:text-cyan-300 text-xs font-medium transition-colors whitespace-nowrap shrink-0"
            >
              <ClipboardList className="w-3.5 h-3.5" aria-hidden="true" />
              <span>{dict.quickCopySheet}</span>
            </button>
          </ActionTooltip>

          <ActionTooltip text={dict.tipShareCode}>
            <button
              type="button"
              onClick={() => onOpenShareModal('export')}
              className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-md border border-[#273244] bg-[#121721] text-slate-200 hover:border-cyan-500/50 hover:text-cyan-300 text-xs font-medium transition-colors whitespace-nowrap shrink-0"
            >
              <Share2 className="w-3.5 h-3.5" aria-hidden="true" />
              <span>{dict.shareTuneCode}</span>
            </button>
          </ActionTooltip>

          {/* 3-Mode View Segmented Toggle */}
          <ActionTooltip text={dict.tipViewMode}>
            <div
              className="inline-flex items-center p-0.5 rounded-md bg-[#121721] border border-[#243042]"
              role="group"
              aria-label="Display Detail Mode"
            >
              {(
                [
                  ['simple', dict.modeSimple],
                  ['pro', dict.modePro],
                  ['rating', dict.modeRating],
                ] as const
              ).map(([mode, label]) => (
                <button
                  key={mode}
                  type="button"
                  onClick={() => onChangeViewMode(mode)}
                  aria-pressed={viewMode === mode}
                  className={`px-2.5 py-1 text-xs font-medium rounded transition-colors whitespace-nowrap shrink-0 ${
                    viewMode === mode
                      ? 'bg-cyan-500/20 text-cyan-300'
                      : 'text-slate-300 hover:text-slate-100'
                  }`}
                >
                  {label}
                </button>
              ))}
            </div>
          </ActionTooltip>

          {/* Prominent Units Toggle (IMP | MET) */}
          <ActionTooltip text={dict.tipUnits}>
            <div
              className="inline-flex items-center p-0.5 rounded-md bg-[#121721] border border-[#243042]"
              role="group"
              aria-label="Measurement Units"
            >
              <button
                type="button"
                onClick={() => onChangeUnits('imperial')}
                aria-pressed={units === 'imperial'}
                className={`px-2.5 py-1 text-xs font-mono-tabular font-semibold rounded transition-colors whitespace-nowrap shrink-0 ${
                  units === 'imperial'
                    ? 'bg-cyan-500 text-[#0A0D12]'
                    : 'text-slate-300 hover:text-slate-100'
                }`}
              >
                IMP
              </button>
              <button
                type="button"
                onClick={() => onChangeUnits('metric')}
                aria-pressed={units === 'metric'}
                className={`px-2.5 py-1 text-xs font-mono-tabular font-semibold rounded transition-colors whitespace-nowrap shrink-0 ${
                  units === 'metric'
                    ? 'bg-cyan-500 text-[#0A0D12]'
                    : 'text-slate-300 hover:text-slate-100'
                }`}
              >
                MET
              </button>
            </div>
          </ActionTooltip>
        </div>
      </div>
    </div>
  );
};

