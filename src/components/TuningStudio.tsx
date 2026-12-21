import React from 'react';
import { Eye, EyeOff, Lock, RotateCcw } from 'lucide-react';
import {
  CarProfile,
  ConflictAlert,
  PhysicsAnalysis,
  TUNING_TABS,
  TuneSettings,
  TuningCategory,
  UnitSystem,
  ViewMode,
} from '../types/tuning';
import { computeTuneBounds } from '../engine/bounds';
import { getEffectivePartUnlocks } from '../engine/upgradeTiers';
import { SliderControl } from './SliderControl';
import { CorneringBalanceStrip } from './CorneringBalanceStrip';
import { RatingsAlertsPanel } from './RatingsAlertsPanel';
import { TiresSchematic } from './schematics/TiresSchematic';
import { GearingSchematic } from './schematics/GearingSchematic';
import { AlignmentSchematic } from './schematics/AlignmentSchematic';
import { ArbsSchematic } from './schematics/ArbsSchematic';
import { SpringsSchematic } from './schematics/SpringsSchematic';
import { DampingSchematic } from './schematics/DampingSchematic';
import { AeroSchematic } from './schematics/AeroSchematic';
import { BrakeSchematic } from './schematics/BrakeSchematic';
import { DifferentialSchematic } from './schematics/DifferentialSchematic';

interface Props {
  profile: CarProfile;
  currentTune: TuneSettings;
  stockTune: TuneSettings;
  analysis: PhysicsAnalysis;
  activeCategory: TuningCategory;
  highlightedFields: string[];
  units: UnitSystem;
  viewMode: ViewMode;
  showBlueprintCallouts: boolean;
  onToggleBlueprintCallouts: () => void;
  onSelectCategory: (cat: TuningCategory) => void;
  onUpdateTune: (updater: (prev: TuneSettings) => TuneSettings) => void;
  onResetCategory: (cat: TuningCategory) => void;
  onJumpToAlert: (alert: ConflictAlert) => void;
}

export const TuningStudio: React.FC<Props> = ({
  profile,
  currentTune,
  stockTune,
  analysis,
  activeCategory,
  highlightedFields,
  units,
  viewMode,
  showBlueprintCallouts,
  onToggleBlueprintCallouts,
  onSelectCategory,
  onUpdateTune,
  onResetCategory,
  onJumpToAlert,
}) => {
  const bounds = computeTuneBounds(profile);
  const unlocks = getEffectivePartUnlocks(profile);
  const parts = {
    suspension: unlocks.springs,
    arbs: unlocks.arbs,
    gearing: unlocks.finalDrive,
    aeroFront: unlocks.aeroFront,
    aeroRear: unlocks.aeroRear,
    brakes: unlocks.brakes,
    diff: unlocks.diffAxles,
  };

  const setField = (field: keyof TuneSettings, val: number) => {
    onUpdateTune((prev) => ({ ...prev, [field]: val }));
  };

  const setGear = (index: number, val: number) => {
    onUpdateTune((prev) => {
      const gears = [...prev.gears];
      gears[index] = val;
      return { ...prev, gears };
    });
  };

  const isHighlighted = (key: string) => highlightedFields.includes(key);

  const isCategoryLocked = (cat: TuningCategory): boolean => {
    switch (cat) {
      case 'tires':
        return false;
      case 'gearing':
        return !unlocks.finalDrive;
      case 'alignment':
      case 'springs':
      case 'damping':
        return !unlocks.springs;
      case 'arbs':
        return !unlocks.arbs;
      case 'aero':
        return !unlocks.aeroFront && !unlocks.aeroRear;
      case 'brake':
        return !unlocks.brakes;
      case 'differential':
        return !unlocks.diffAxles;
    }
  };

  const renderCategorySliders = () => {
    switch (activeCategory) {
      case 'tires':
        return (
          <>
            <SliderControl
              id="tirePressureFront"
              label="Front Tire Pressure"
              value={currentTune.tirePressureFront}
              stockValue={stockTune.tirePressureFront}
              min={15}
              max={55}
              step={0.5}
              quantity="pressure"
              units={units}
              highlighted={isHighlighted('tirePressureFront')}
              leftHint="Softer / Grip"
              rightHint="Firmer / Crisp"
              onChange={(v) => setField('tirePressureFront', v)}
            />
            <SliderControl
              id="tirePressureRear"
              label="Rear Tire Pressure"
              value={currentTune.tirePressureRear}
              stockValue={stockTune.tirePressureRear}
              min={15}
              max={55}
              step={0.5}
              quantity="pressure"
              units={units}
              highlighted={isHighlighted('tirePressureRear')}
              leftHint="Softer / Traction"
              rightHint="Firmer / Loose"
              onChange={(v) => setField('tirePressureRear', v)}
            />
          </>
        );

      case 'gearing':
        return (
          <>
            <SliderControl
              id="finalDrive"
              label="Final Drive"
              value={currentTune.finalDrive}
              stockValue={stockTune.finalDrive}
              min={2.2}
              max={6.1}
              step={0.01}
              quantity="ratio"
              units={units}
              locked={!unlocks.finalDrive}
              lockReason="Install Sport or Race Transmission in Garage to unlock Final Drive."
              highlighted={isHighlighted('finalDrive')}
              leftHint="Speed (Tall)"
              rightHint="Accel (Short)"
              onChange={(v) => setField('finalDrive', v)}
            />
            {currentTune.gears.slice(0, profile.gearCount).map((ratio, idx) => (
              <SliderControl
                key={`gear-${idx}`}
                id={`gear-${idx}`}
                label={`Gear ${idx + 1}`}
                value={ratio}
                stockValue={stockTune.gears[idx] ?? ratio}
                min={0.48}
                max={6.0}
                step={0.01}
                quantity="ratio"
                units={units}
                locked={!unlocks.individualGears}
                lockReason="Install Race Transmission in Garage to unlock individual gears (Sport unlocks Final Drive only)."
                highlighted={isHighlighted(`gear-${idx}`)}
                leftHint="Speed"
                rightHint="Acceleration"
                onChange={(v) => setGear(idx, v)}
              />
            ))}
          </>
        );

      case 'alignment':
        return (
          <>
            <SliderControl
              id="camberFront"
              label="Front Camber"
              value={currentTune.camberFront}
              stockValue={stockTune.camberFront}
              min={-5.0}
              max={5.0}
              step={0.1}
              quantity="angle"
              units={units}
              locked={!parts.suspension}
              highlighted={isHighlighted('camberFront')}
              leftHint="-5.0° (Neg)"
              rightHint="+5.0° (Pos)"
              onChange={(v) => setField('camberFront', v)}
            />
            <SliderControl
              id="camberRear"
              label="Rear Camber"
              value={currentTune.camberRear}
              stockValue={stockTune.camberRear}
              min={-5.0}
              max={5.0}
              step={0.1}
              quantity="angle"
              units={units}
              locked={!parts.suspension}
              highlighted={isHighlighted('camberRear')}
              leftHint="-5.0° (Neg)"
              rightHint="+5.0° (Pos)"
              onChange={(v) => setField('camberRear', v)}
            />
            <SliderControl
              id="toeFront"
              label="Front Toe"
              value={currentTune.toeFront}
              stockValue={stockTune.toeFront}
              min={-5.0}
              max={5.0}
              step={0.1}
              quantity="angle"
              units={units}
              locked={!parts.suspension}
              highlighted={isHighlighted('toeFront')}
              leftHint="Toe-In (Stable)"
              rightHint="Toe-Out (Sharp)"
              onChange={(v) => setField('toeFront', v)}
            />
            <SliderControl
              id="toeRear"
              label="Rear Toe"
              value={currentTune.toeRear}
              stockValue={stockTune.toeRear}
              min={-5.0}
              max={5.0}
              step={0.1}
              quantity="angle"
              units={units}
              locked={!parts.suspension}
              highlighted={isHighlighted('toeRear')}
              leftHint="Toe-In (Planted)"
              rightHint="Toe-Out (Loose)"
              onChange={(v) => setField('toeRear', v)}
            />
            <SliderControl
              id="casterFront"
              label="Front Caster Angle"
              value={currentTune.casterFront}
              stockValue={stockTune.casterFront}
              min={1.0}
              max={7.0}
              step={0.1}
              quantity="angle"
              units={units}
              locked={!parts.suspension}
              highlighted={isHighlighted('casterFront')}
              leftHint="1.0° Light"
              rightHint="7.0° High Gain"
              onChange={(v) => setField('casterFront', v)}
            />
          </>
        );

      case 'arbs':
        return (
          <>
            <SliderControl
              id="arbFront"
              label="Front Antiroll Bar"
              value={currentTune.arbFront}
              stockValue={stockTune.arbFront}
              min={1.0}
              max={65.0}
              step={0.1}
              quantity="stiffness"
              units={units}
              locked={!parts.arbs}
              highlighted={isHighlighted('arbFront')}
              leftHint="1.0 Soft (Grip)"
              rightHint="65.0 Stiff (Flat)"
              onChange={(v) => setField('arbFront', v)}
            />
            <SliderControl
              id="arbRear"
              label="Rear Antiroll Bar"
              value={currentTune.arbRear}
              stockValue={stockTune.arbRear}
              min={1.0}
              max={65.0}
              step={0.1}
              quantity="stiffness"
              units={units}
              locked={!parts.arbs}
              highlighted={isHighlighted('arbRear')}
              leftHint="1.0 Soft (Planted)"
              rightHint="65.0 Stiff (Rotate)"
              onChange={(v) => setField('arbRear', v)}
            />
          </>
        );

      case 'springs':
        return (
          <>
            <SliderControl
              id="springFront"
              label="Front Springs"
              value={currentTune.springFront}
              stockValue={stockTune.springFront}
              min={bounds.springFront.min}
              max={bounds.springFront.max}
              step={1}
              quantity="spring"
              units={units}
              locked={!parts.suspension}
              highlighted={isHighlighted('springFront')}
              onChange={(v) => setField('springFront', v)}
            />
            <SliderControl
              id="springRear"
              label="Rear Springs"
              value={currentTune.springRear}
              stockValue={stockTune.springRear}
              min={bounds.springRear.min}
              max={bounds.springRear.max}
              step={1}
              quantity="spring"
              units={units}
              locked={!parts.suspension}
              highlighted={isHighlighted('springRear')}
              onChange={(v) => setField('springRear', v)}
            />
            <SliderControl
              id="rideHeightFront"
              label="Front Ride Height"
              value={currentTune.rideHeightFront}
              stockValue={stockTune.rideHeightFront}
              min={bounds.rideHeightFront.min}
              max={bounds.rideHeightFront.max}
              step={0.1}
              quantity="rideHeight"
              units={units}
              locked={!parts.suspension}
              highlighted={isHighlighted('rideHeightFront')}
              onChange={(v) => setField('rideHeightFront', v)}
            />
            <SliderControl
              id="rideHeightRear"
              label="Rear Ride Height"
              value={currentTune.rideHeightRear}
              stockValue={stockTune.rideHeightRear}
              min={bounds.rideHeightRear.min}
              max={bounds.rideHeightRear.max}
              step={0.1}
              quantity="rideHeight"
              units={units}
              locked={!parts.suspension}
              highlighted={isHighlighted('rideHeightRear')}
              onChange={(v) => setField('rideHeightRear', v)}
            />
          </>
        );

      case 'damping':
        return (
          <>
            <SliderControl
              id="reboundFront"
              label="Front Rebound Stiffness"
              value={currentTune.reboundFront}
              stockValue={stockTune.reboundFront}
              min={1.0}
              max={20.0}
              step={0.1}
              quantity="stiffness"
              units={units}
              locked={!parts.suspension}
              highlighted={isHighlighted('reboundFront')}
              leftHint="1.0 Soft"
              rightHint="20.0 Stiff"
              onChange={(v) => setField('reboundFront', v)}
            />
            <SliderControl
              id="reboundRear"
              label="Rear Rebound Stiffness"
              value={currentTune.reboundRear}
              stockValue={stockTune.reboundRear}
              min={1.0}
              max={20.0}
              step={0.1}
              quantity="stiffness"
              units={units}
              locked={!parts.suspension}
              highlighted={isHighlighted('reboundRear')}
              leftHint="1.0 Soft"
              rightHint="20.0 Stiff"
              onChange={(v) => setField('reboundRear', v)}
            />
            <SliderControl
              id="bumpFront"
              label="Front Bump Stiffness"
              value={currentTune.bumpFront}
              stockValue={stockTune.bumpFront}
              min={1.0}
              max={20.0}
              step={0.1}
              quantity="stiffness"
              units={units}
              locked={!parts.suspension}
              highlighted={isHighlighted('bumpFront')}
              leftHint="1.0 Plush"
              rightHint="20.0 Firm"
              onChange={(v) => setField('bumpFront', v)}
            />
            <SliderControl
              id="bumpRear"
              label="Rear Bump Stiffness"
              value={currentTune.bumpRear}
              stockValue={stockTune.bumpRear}
              min={1.0}
              max={20.0}
              step={0.1}
              quantity="stiffness"
              units={units}
              locked={!parts.suspension}
              highlighted={isHighlighted('bumpRear')}
              leftHint="1.0 Plush"
              rightHint="20.0 Firm"
              onChange={(v) => setField('bumpRear', v)}
            />
          </>
        );

      case 'aero':
        return (
          <>
            <SliderControl
              id="aeroFront"
              label="Front Downforce"
              value={currentTune.aeroFront}
              stockValue={stockTune.aeroFront}
              min={bounds.aeroFront.min}
              max={bounds.aeroFront.max}
              step={1}
              quantity="aero"
              units={units}
              locked={!parts.aeroFront}
              lockReason="Enable Adjustable Front Aero in Car Setup to unlock."
              highlighted={isHighlighted('aeroFront')}
              leftHint="Speed"
              rightHint="Cornering"
              onChange={(v) => setField('aeroFront', v)}
            />
            <SliderControl
              id="aeroRear"
              label="Rear Downforce"
              value={currentTune.aeroRear}
              stockValue={stockTune.aeroRear}
              min={bounds.aeroRear.min}
              max={bounds.aeroRear.max}
              step={1}
              quantity="aero"
              units={units}
              locked={!parts.aeroRear}
              lockReason="Enable Adjustable Rear Aero in Car Setup to unlock."
              highlighted={isHighlighted('aeroRear')}
              leftHint="Speed"
              rightHint="Cornering"
              onChange={(v) => setField('aeroRear', v)}
            />
          </>
        );

      case 'brake':
        return (
          <>
            <SliderControl
              id="brakeBalance"
              label="Braking Force Balance"
              value={currentTune.brakeBalance}
              stockValue={stockTune.brakeBalance}
              min={0}
              max={100}
              step={1}
              quantity="percent"
              units={units}
              locked={!parts.brakes}
              highlighted={isHighlighted('brakeBalance')}
              leftHint="0% Rear"
              rightHint="100% Front (FH6)"
              onChange={(v) => setField('brakeBalance', v)}
            />
            <SliderControl
              id="brakePressure"
              label="Braking Force Pressure"
              value={currentTune.brakePressure}
              stockValue={stockTune.brakePressure}
              min={0}
              max={200}
              step={1}
              quantity="percent"
              units={units}
              locked={!parts.brakes}
              highlighted={isHighlighted('brakePressure')}
              leftHint="0% Soft"
              rightHint="200% Max Lock"
              onChange={(v) => setField('brakePressure', v)}
            />
          </>
        );

      case 'differential':
        return (
          <>
            {(profile.drivetrain === 'FWD' || profile.drivetrain === 'AWD') && (
              <>
                <SliderControl
                  id="diffFrontAccel"
                  label="Front Acceleration"
                  value={currentTune.diffFrontAccel}
                  stockValue={stockTune.diffFrontAccel}
                  min={0}
                  max={100}
                  step={1}
                  quantity="percent"
                  units={units}
                  locked={!parts.diff}
                  highlighted={isHighlighted('diffFrontAccel')}
                  leftHint="0% Open"
                  rightHint="100% Locked"
                  onChange={(v) => setField('diffFrontAccel', v)}
                />
                <SliderControl
                  id="diffFrontDecel"
                  label="Front Deceleration"
                  value={currentTune.diffFrontDecel}
                  stockValue={stockTune.diffFrontDecel}
                  min={0}
                  max={100}
                  step={1}
                  quantity="percent"
                  units={units}
                  locked={!parts.diff}
                  highlighted={isHighlighted('diffFrontDecel')}
                  leftHint="0% Free Turn-In"
                  rightHint="100% Stable"
                  onChange={(v) => setField('diffFrontDecel', v)}
                />
              </>
            )}

            {(profile.drivetrain === 'RWD' || profile.drivetrain === 'AWD') && (
              <>
                <SliderControl
                  id="diffRearAccel"
                  label="Rear Acceleration"
                  value={currentTune.diffRearAccel}
                  stockValue={stockTune.diffRearAccel}
                  min={0}
                  max={100}
                  step={1}
                  quantity="percent"
                  units={units}
                  locked={!parts.diff}
                  highlighted={isHighlighted('diffRearAccel')}
                  leftHint="0% Smooth"
                  rightHint="100% Locked"
                  onChange={(v) => setField('diffRearAccel', v)}
                />
                <SliderControl
                  id="diffRearDecel"
                  label="Rear Deceleration"
                  value={currentTune.diffRearDecel}
                  stockValue={stockTune.diffRearDecel}
                  min={0}
                  max={100}
                  step={1}
                  quantity="percent"
                  units={units}
                  locked={!parts.diff}
                  highlighted={isHighlighted('diffRearDecel')}
                  leftHint="0% Agile Entry"
                  rightHint="100% Planted"
                  onChange={(v) => setField('diffRearDecel', v)}
                />
              </>
            )}

            {profile.drivetrain === 'AWD' && (
              <SliderControl
                id="diffCenterBalance"
                label="Center Torque Balance"
                value={currentTune.diffCenterBalance}
                stockValue={stockTune.diffCenterBalance}
                min={0}
                max={100}
                step={1}
                quantity="percent"
                units={units}
                locked={!unlocks.diffCenter}
                lockReason="Install Race, Rally, Drift, or Offroad Diff in Garage to unlock AWD Center Balance."
                highlighted={isHighlighted('diffCenterBalance')}
                leftHint="0% Front"
                rightHint="100% Rear"
                onChange={(v) => setField('diffCenterBalance', v)}
              />
            )}
          </>
        );
    }
  };

  const renderSchematic = () => {
    switch (activeCategory) {
      case 'tires':
        return (
          <TiresSchematic
            profile={profile}
            tune={currentTune}
            analysis={analysis}
            units={units}
            showCallouts={showBlueprintCallouts}
          />
        );
      case 'gearing':
        return (
          <GearingSchematic
            profile={profile}
            tune={currentTune}
            analysis={analysis}
            units={units}
          />
        );
      case 'alignment':
        return (
          <AlignmentSchematic
            profile={profile}
            tune={currentTune}
            showCallouts={showBlueprintCallouts}
          />
        );
      case 'arbs':
        return (
          <ArbsSchematic
            profile={profile}
            tune={currentTune}
            analysis={analysis}
            showCallouts={showBlueprintCallouts}
          />
        );
      case 'springs':
        return (
          <SpringsSchematic
            profile={profile}
            tune={currentTune}
            analysis={analysis}
            units={units}
            showCallouts={showBlueprintCallouts}
          />
        );
      case 'damping':
        return (
          <DampingSchematic
            tune={currentTune}
            analysis={analysis}
            showCallouts={showBlueprintCallouts}
          />
        );
      case 'aero':
        return (
          <AeroSchematic
            profile={profile}
            tune={currentTune}
            analysis={analysis}
            units={units}
            showCallouts={showBlueprintCallouts}
          />
        );
      case 'brake':
        return (
          <BrakeSchematic
            profile={profile}
            tune={currentTune}
            showCallouts={showBlueprintCallouts}
          />
        );
      case 'differential':
        return (
          <DifferentialSchematic
            profile={profile}
            tune={currentTune}
            showCallouts={showBlueprintCallouts}
          />
        );
    }
  };

  const activeTabMeta = TUNING_TABS.find((t) => t.id === activeCategory)!;

  return (
    <div className="grid grid-cols-1 lg:grid-cols-[345px_minmax(0,1fr)] xl:grid-cols-[345px_minmax(0,1fr)_335px] gap-4 p-4 lg:p-5 items-start">
      {/* LEFT COLUMN: FH6 9-Tab Selector + Active Category Sliders */}
      <section
        aria-label="Forza Horizon 6 Tuning Sliders"
        className="bg-[#121721] border border-[#1F2937] rounded-lg overflow-hidden flex flex-col"
      >
        {/* 9-Tab FH6 Grid Selector */}
        <div
          role="tablist"
          aria-label="FH6 Tuning Categories"
          className="grid grid-cols-3 border-b border-[#1F2937] bg-[#0E131B]"
        >
          {TUNING_TABS.map((tab) => {
            const active = activeCategory === tab.id;
            const locked = isCategoryLocked(tab.id);
            const hasAlert = analysis.alerts.some(
              (a) => a.category === tab.id && a.severity !== 'tip'
            );
            return (
              <button
                key={tab.id}
                role="tab"
                type="button"
                aria-selected={active}
                onClick={() => onSelectCategory(tab.id)}
                className={`relative px-2 py-2.5 text-xs font-medium border-r border-b border-[#1A2230] transition-colors flex items-center justify-center gap-1 whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-cyan-500 ${
                  active
                    ? 'bg-cyan-500/15 text-cyan-300 font-semibold'
                    : locked
                    ? 'text-slate-500 hover:text-slate-400'
                    : 'text-slate-300 hover:bg-[#151D2B] hover:text-slate-100'
                }`}
              >
                <span>{tab.shortLabel}</span>
                {locked && <Lock className="w-2.5 h-2.5 text-slate-500" aria-hidden="true" />}
                {hasAlert && !locked && (
                  <span className="text-[10px] font-bold text-amber-400" aria-label="Has alert">
                    !
                  </span>
                )}
              </button>
            );
          })}
        </div>

        {/* Category Header & Reset */}
        <div className="px-3.5 py-2.5 flex items-center justify-between border-b border-[#1F2937]">
          <h2 className="font-display text-sm font-semibold text-slate-100">
            {activeTabMeta.label}
          </h2>
          <button
            type="button"
            onClick={() => onResetCategory(activeCategory)}
            className="inline-flex items-center gap-1 text-[11px] text-slate-400 hover:text-cyan-300 transition-colors"
          >
            <RotateCcw className="w-3 h-3" aria-hidden="true" />
            <span>Reset Tab</span>
          </button>
        </div>

        {/* Sliders Stack */}
        <div className="p-3 flex flex-col gap-2.5 max-h-[540px] lg:max-h-[calc(100vh-295px)] overflow-y-auto">
          {renderCategorySliders()}
        </div>
      </section>

      {/* CENTER COLUMN: Live 2D Engineering Schematic + Persistent Cornering Balance Strip */}
      <div className="flex flex-col gap-4 min-w-0">
        <section
          aria-label={`${activeTabMeta.label} Visual Schematic`}
          className="bg-[#121721] border border-[#1F2937] rounded-lg p-4"
        >
          <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
            <h1 className="font-display text-base font-semibold text-slate-100">
              {activeTabMeta.label} Dynamics
            </h1>
            <div className="flex items-center gap-3">
              {activeCategory !== 'gearing' && (
                <button
                  type="button"
                  aria-pressed={showBlueprintCallouts}
                  onClick={onToggleBlueprintCallouts}
                  className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md border text-[11px] font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-500 ${
                    showBlueprintCallouts
                      ? 'bg-cyan-500/12 border-cyan-500/40 text-cyan-300 hover:bg-cyan-500/20'
                      : 'bg-[#0E131B] border-[#273244] text-slate-400 hover:text-slate-200'
                  }`}
                >
                  {showBlueprintCallouts ? (
                    <Eye className="w-3.5 h-3.5" aria-hidden="true" />
                  ) : (
                    <EyeOff className="w-3.5 h-3.5" aria-hidden="true" />
                  )}
                  <span>{showBlueprintCallouts ? 'Callouts: On' : 'Callouts: Clean'}</span>
                </button>
              )}
              <span className="text-xs text-slate-400 hidden sm:inline">
                Interactive Motorsport Blueprint
              </span>
            </div>
          </div>
          {renderSchematic()}
        </section>

        <CorneringBalanceStrip
          analysis={analysis}
          viewMode={viewMode}
          units={units}
        />
      </div>

      {/* RIGHT COLUMN: Performance Ratings & Conflict Alerts */}
      <div className="lg:col-span-2 xl:col-span-1">
        <RatingsAlertsPanel
          discipline={profile.discipline}
          analysis={analysis}
          viewMode={viewMode}
          onJumpToAlert={onJumpToAlert}
        />
      </div>
    </div>
  );
};
