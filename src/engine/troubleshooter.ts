import {
  CarProfile,
  RankedFix,
  SymptomDefinition,
  TunePatch,
  TuneSettings,
  UnitSystem,
} from '../types/tuning';
import { clamp, computeTuneBounds, roundTo, snapFieldToFh6Step } from './bounds';
import { getEffectivePartUnlocks } from './upgradeTiers';
import { formatQuantity } from './units';

export const SYMPTOM_CATALOG: SymptomDefinition[] = [
  // Corner Entry
  {
    id: 'entry_understeer',
    phase: 'entry',
    label: 'Understeers on turn-in (won’t bite)',
    description: 'Front tires wash wide immediately when turning into a corner.',
  },
  {
    id: 'entry_oversteer',
    phase: 'entry',
    label: 'Oversteers / tail slides under braking',
    description: 'Rear end steps out during braking or initial turn-in.',
  },
  {
    id: 'entry_sluggish',
    phase: 'entry',
    label: 'Sluggish / lazy steering response',
    description: 'Car feels delayed or hesitant when changing direction.',
  },
  {
    id: 'entry_lockup',
    phase: 'entry',
    label: 'Front wheels lock up easily',
    description: 'Brakes grab too sharply or nose skids straight under heavy braking.',
  },

  // Mid-Corner
  {
    id: 'mid_understeer',
    phase: 'mid',
    label: 'Pushes wide mid-corner',
    description: 'Car steadily drifts outward around sustained sweeping turns.',
  },
  {
    id: 'mid_oversteer',
    phase: 'mid',
    label: 'Rear washes out smoothly mid-corner',
    description: 'Tail gradually loses grip while holding steady throttle mid-turn.',
  },
  {
    id: 'mid_body_roll',
    phase: 'mid',
    label: 'Excessive body roll / feels boaty',
    description: 'Chassis leans heavily and feels floaty through transitions.',
  },
  {
    id: 'mid_skittish',
    phase: 'mid',
    label: 'Skittish / skips over mid-corner bumps',
    description: 'Wheels chatter or hop off line over curbs and bumpy pavement.',
  },

  // Corner Exit
  {
    id: 'exit_oversteer',
    phase: 'exit',
    label: 'Wheelspin / snap oversteer on throttle',
    description: 'Rear breaks traction violently when applying power out of apex.',
  },
  {
    id: 'exit_understeer',
    phase: 'exit',
    label: 'Understeers wide when accelerating out',
    description: 'Nose pushes toward the outside wall as you get back on power.',
  },
  {
    id: 'exit_sluggish',
    phase: 'exit',
    label: 'Sluggish acceleration out of slow hairpins',
    description: 'Engine bogs down or feels sleepy accelerating out of tight corners.',
  },

  // Jumps, Bumps & Offroad
  {
    id: 'bumps_bottom_out',
    phase: 'bumps',
    label: 'Bottoms out hard on jumps or dips',
    description: 'Chassis slams the ground on landings or deep compressions.',
  },
  {
    id: 'bumps_pogo',
    phase: 'bumps',
    label: 'Pogo-bounces after landing',
    description: 'Car oscillates repeatedly up and down after hitting bumps.',
  },
  {
    id: 'bumps_unstable',
    phase: 'bumps',
    label: 'Unstable on gravel / rough terrain',
    description: 'Car darts unpredictably over dirt, ruts, or uneven surfaces.',
  },

  // Straight Line & Gearing
  {
    id: 'straight_rev_limit',
    phase: 'straight',
    label: 'Hits rev limiter way too early',
    description: 'Car tops out on straights well before reaching its true speed potential.',
  },
  {
    id: 'straight_tall_gears',
    phase: 'straight',
    label: 'Never reaches top gear / feels sluggish',
    description: 'Gears feel overly tall and acceleration drags across every shift.',
  },
  {
    id: 'straight_twitchy',
    phase: 'straight',
    label: 'Twitchy / wanders at high speed',
    description: 'Steering feels nervous or darting above 130 MPH on highways.',
  },
];

function makePatch(
  tune: TuneSettings,
  field: keyof TuneSettings,
  nextVal: number,
  _decimals = 1
): TunePatch {
  const fromVal = Number(tune[field]);
  return {
    field,
    fromValue: fromVal,
    toValue: snapFieldToFh6Step(field, nextVal),
  };
}

export function diagnoseSymptoms(
  symptomIds: string[],
  profile: CarProfile,
  tune: TuneSettings,
  units: UnitSystem = 'imperial'
): RankedFix[] {
  if (symptomIds.length === 0) return [];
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
  const fixes: RankedFix[] = [];

  const pushFix = (fix: RankedFix) => {
    // Only include fixes that actually change at least one value
    const meaningful = fix.patches.some((p) => Math.abs(p.toValue - p.fromValue) > 0.005);
    if (!meaningful) return;
    if (!fixes.some((f) => f.id === fix.id)) {
      fixes.push(fix);
    }
  };

  for (const id of symptomIds) {
    switch (id) {
      case 'entry_understeer': {
        if (parts.arbs) {
          const nextF = clamp(tune.arbFront - 4.0, 2, 65);
          pushFix({
            id: 'fix-entry-us-arb',
            category: 'arbs',
            title: 'Soften Front Antiroll Bar',
            recommendation: `Lower Front ARB by ${(tune.arbFront - nextF).toFixed(1)} (to ${nextF.toFixed(1)})`,
            impact: 'High',
            tradeOff: 'Increases front mechanical grip on turn-in; slightly slows initial steering snap.',
            patches: [makePatch(tune, 'arbFront', nextF, 1)],
          });
        }
        if (parts.brakes) {
          // FH6 convention: lower % shifts bias slightly rearward for sharper trail-brake rotation
          const nextBias = clamp(tune.brakeBalance - 3, 44, 65);
          pushFix({
            id: 'fix-entry-us-brake',
            category: 'brake',
            title: 'Shift Brake Bias Slightly Rearward',
            recommendation: `Adjust Brake Balance to ${nextBias}% Front (from ${tune.brakeBalance}%)`,
            impact: 'Medium',
            tradeOff: 'Helps rotate the nose under trail-braking; watch for rear lock-up if pushed below 47%.',
            patches: [makePatch(tune, 'brakeBalance', nextBias, 0)],
          });
        }
        if (parts.diff && profile.drivetrain !== 'FWD') {
          const nextDecel = clamp(tune.diffRearDecel - 10, 0, 100);
          pushFix({
            id: 'fix-entry-us-diff',
            category: 'differential',
            title: 'Open Rear Deceleration Diff',
            recommendation: `Lower Rear Decel Diff to ${nextDecel}%`,
            impact: 'Medium',
            tradeOff: 'Lets the car rotate freely off-throttle; reduces coasting stability slightly.',
            patches: [makePatch(tune, 'diffRearDecel', nextDecel, 0)],
          });
        }
        if (parts.suspension) {
          const nextToe = clamp(tune.toeFront + 0.2, -5, 5);
          pushFix({
            id: 'fix-entry-us-toe',
            category: 'alignment',
            title: 'Add Slight Front Toe-Out',
            recommendation: `Set Front Toe to +${nextToe.toFixed(1)}°`,
            impact: 'Fine-Tune',
            tradeOff: 'Sharpens initial turn-in bite; slightly increases high-speed straight-line sensitivity.',
            patches: [makePatch(tune, 'toeFront', nextToe, 1)],
          });
        }
        break;
      }

      case 'entry_oversteer': {
        if (parts.brakes) {
          const nextBias = clamp(tune.brakeBalance + 4, 42, 70);
          pushFix({
            id: 'fix-entry-os-brake',
            category: 'brake',
            title: 'Shift Brake Bias Forward',
            recommendation: `Raise Brake Balance to ${nextBias}% Front`,
            impact: 'High',
            tradeOff: 'Stabilizes the rear axle under heavy braking; slightly lengthens turn-in arc.',
            patches: [makePatch(tune, 'brakeBalance', nextBias, 0)],
          });
        }
        if (parts.diff && profile.drivetrain !== 'FWD') {
          const nextDecel = clamp(tune.diffRearDecel + 12, 0, 100);
          pushFix({
            id: 'fix-entry-os-diff',
            category: 'differential',
            title: 'Increase Rear Deceleration Lock',
            recommendation: `Raise Rear Decel Diff to ${nextDecel}%`,
            impact: 'High',
            tradeOff: 'Calms off-throttle tail slide; may feel slightly tighter entering slow hairpins.',
            patches: [makePatch(tune, 'diffRearDecel', nextDecel, 0)],
          });
        }
        if (parts.suspension) {
          const nextRearToe = clamp(tune.toeRear - 0.2, -5, 5);
          pushFix({
            id: 'fix-entry-os-toe',
            category: 'alignment',
            title: 'Add Rear Toe-In Stability',
            recommendation: `Set Rear Toe to ${nextRearToe.toFixed(1)}°`,
            impact: 'Medium',
            tradeOff: 'Plants the rear end under braking and turn-in; minor drag increase on straights.',
            patches: [makePatch(tune, 'toeRear', nextRearToe, 1)],
          });
        }
        break;
      }

      case 'entry_sluggish': {
        if (parts.suspension) {
          const nextCaster = clamp(tune.casterFront + 0.7, 1, 7);
          const nextToe = clamp(tune.toeFront + 0.2, -5, 5);
          pushFix({
            id: 'fix-sluggish-align',
            category: 'alignment',
            title: 'Increase Front Caster & Toe-Out',
            recommendation: `Raise Caster to ${nextCaster.toFixed(1)}° and Front Toe to ${nextToe.toFixed(1)}°`,
            impact: 'High',
            tradeOff: 'Snappier turn-in and dynamic cornering camber; slightly heavier steering feel.',
            patches: [
              makePatch(tune, 'casterFront', nextCaster, 1),
              makePatch(tune, 'toeFront', nextToe, 1),
            ],
          });
        }
        const nextPsiF = clamp(tune.tirePressureFront + 1.5, 15, 55);
        pushFix({
          id: 'fix-sluggish-psi',
          category: 'tires',
          title: 'Firm Up Front Tire Pressure',
          recommendation: `Raise Front Tire Pressure to ${formatQuantity(nextPsiF, 'pressure', units)}`,
          impact: 'Fine-Tune',
          tradeOff: 'Reduces sidewall flex for crisper steering; can trim peak lateral grip if above optimal PSI.',
          patches: [makePatch(tune, 'tirePressureFront', nextPsiF, 1)],
        });
        break;
      }

      case 'entry_lockup': {
        if (parts.brakes) {
          const nextPress = clamp(tune.brakePressure - 15, 65, 200);
          pushFix({
            id: 'fix-lockup-pressure',
            category: 'brake',
            title: 'Reduce Brake Pressure',
            recommendation: `Lower Brake Pressure to ${nextPress}%`,
            impact: 'High',
            tradeOff: 'Widens threshold modulation window before wheels lock; requires slightly firmer trigger pull.',
            patches: [makePatch(tune, 'brakePressure', nextPress, 0)],
          });
          if (tune.brakeBalance > 54) {
            const nextBias = clamp(tune.brakeBalance - 3, 48, 65);
            pushFix({
              id: 'fix-lockup-bias',
              category: 'brake',
              title: 'Balance Brake Force Away From Front',
              recommendation: `Lower Brake Balance to ${nextBias}% Front`,
              impact: 'Medium',
              tradeOff: 'Shares stopping work with rear tires so fronts don’t overload first.',
              patches: [makePatch(tune, 'brakeBalance', nextBias, 0)],
            });
          }
        }
        break;
      }

      case 'mid_understeer': {
        if (parts.arbs) {
          const nextF = clamp(tune.arbFront - 3.5, 2, 65);
          const nextR = clamp(tune.arbRear + 3.0, 2, 65);
          pushFix({
            id: 'fix-mid-us-arb',
            category: 'arbs',
            title: 'Shift ARB Balance Rearward',
            recommendation: `Soften Front ARB to ${nextF.toFixed(1)} and Stiffen Rear ARB to ${nextR.toFixed(1)}`,
            impact: 'High',
            tradeOff: 'Frees up mid-corner front grip and adds rotation; watch for oversteer over rough curbs.',
            patches: [
              makePatch(tune, 'arbFront', nextF, 1),
              makePatch(tune, 'arbRear', nextR, 1),
            ],
          });
        }
        if (parts.aeroFront) {
          const step = Math.round((bounds.aeroFront.max - bounds.aeroFront.min) * 0.18);
          const nextAeroF = clamp(tune.aeroFront + step, bounds.aeroFront.min, bounds.aeroFront.max);
          pushFix({
            id: 'fix-mid-us-aero',
            category: 'aero',
            title: 'Add Front Downforce',
            recommendation: `Raise Front Aero to ${formatQuantity(nextAeroF, 'aero', units)}`,
            impact: 'High',
            tradeOff: 'Plants the front end through medium and high-speed sweepers; small top-speed drag cost.',
            patches: [makePatch(tune, 'aeroFront', nextAeroF, 0)],
          });
        }
        if (parts.suspension) {
          const nextCamberF = clamp(tune.camberFront - 0.4, -4.5, 0);
          pushFix({
            id: 'fix-mid-us-camber',
            category: 'alignment',
            title: 'Add Front Negative Camber',
            recommendation: `Set Front Camber to ${nextCamberF.toFixed(1)}°`,
            impact: 'Medium',
            tradeOff: 'Maximizes outside front contact patch under cornering load; tiny loss in straight-line braking.',
            patches: [makePatch(tune, 'camberFront', nextCamberF, 1)],
          });
        }
        break;
      }

      case 'mid_oversteer': {
        if (parts.arbs) {
          const nextR = clamp(tune.arbRear - 4.0, 2, 65);
          const nextF = clamp(tune.arbFront + 2.5, 2, 65);
          pushFix({
            id: 'fix-mid-os-arb',
            category: 'arbs',
            title: 'Soften Rear Antiroll Bar',
            recommendation: `Lower Rear ARB to ${nextR.toFixed(1)} and Raise Front ARB to ${nextF.toFixed(1)}`,
            impact: 'High',
            tradeOff: 'Increases rear lateral grip through steady corners; slightly calms initial turn-in.',
            patches: [
              makePatch(tune, 'arbRear', nextR, 1),
              makePatch(tune, 'arbFront', nextF, 1),
            ],
          });
        }
        if (parts.aeroRear) {
          const step = Math.round((bounds.aeroRear.max - bounds.aeroRear.min) * 0.2);
          const nextAeroR = clamp(tune.aeroRear + step, bounds.aeroRear.min, bounds.aeroRear.max);
          pushFix({
            id: 'fix-mid-os-aero',
            category: 'aero',
            title: 'Increase Rear Downforce',
            recommendation: `Raise Rear Aero to ${formatQuantity(nextAeroR, 'aero', units)}`,
            impact: 'High',
            tradeOff: 'Locks down the rear axle in fast sweepers; trims a few MPH off peak straight-line speed.',
            patches: [makePatch(tune, 'aeroRear', nextAeroR, 0)],
          });
        }
        break;
      }

      case 'mid_body_roll': {
        if (parts.arbs) {
          const nextF = clamp(tune.arbFront + 5.0, 2, 65);
          const nextR = clamp(tune.arbRear + 5.0, 2, 65);
          pushFix({
            id: 'fix-roll-arbs',
            category: 'arbs',
            title: 'Stiffen Both Antiroll Bars',
            recommendation: `Raise Front ARB to ${nextF.toFixed(1)} and Rear ARB to ${nextR.toFixed(1)}`,
            impact: 'High',
            tradeOff: 'Flattens cornering lean while preserving balance; reduces independent wheel compliance on bumps.',
            patches: [
              makePatch(tune, 'arbFront', nextF, 1),
              makePatch(tune, 'arbRear', nextR, 1),
            ],
          });
        }
        if (parts.suspension) {
          const sfStep = Math.round((bounds.springFront.max - bounds.springFront.min) * 0.12);
          const srStep = Math.round((bounds.springRear.max - bounds.springRear.min) * 0.12);
          const nextSF = clamp(tune.springFront + sfStep, bounds.springFront.min, bounds.springFront.max);
          const nextSR = clamp(tune.springRear + srStep, bounds.springRear.min, bounds.springRear.max);
          pushFix({
            id: 'fix-roll-springs',
            category: 'springs',
            title: 'Stiffen Front & Rear Springs',
            recommendation: `Increase Springs to ${formatQuantity(nextSF, 'spring', units)} F / ${formatQuantity(nextSR, 'spring', units)} R`,
            impact: 'Medium',
            tradeOff: 'Tightens pitch and roll response; harsher over rough roads and curbs.',
            patches: [
              makePatch(tune, 'springFront', nextSF, 0),
              makePatch(tune, 'springRear', nextSR, 0),
            ],
          });
        }
        break;
      }

      case 'mid_skittish': {
        if (parts.suspension) {
          const nextBF = clamp(tune.bumpFront - 1.4, 1, 20);
          const nextBR = clamp(tune.bumpRear - 1.4, 1, 20);
          pushFix({
            id: 'fix-skittish-bump',
            category: 'damping',
            title: 'Soften Bump Damping',
            recommendation: `Lower Bump Stiffness to ${nextBF.toFixed(1)} F / ${nextBR.toFixed(1)} R`,
            impact: 'High',
            tradeOff: 'Allows wheels to absorb curbs without skipping; slightly softer weight transfer feel.',
            patches: [
              makePatch(tune, 'bumpFront', nextBF, 1),
              makePatch(tune, 'bumpRear', nextBR, 1),
            ],
          });
          const sfStep = Math.round((bounds.springFront.max - bounds.springFront.min) * 0.12);
          const srStep = Math.round((bounds.springRear.max - bounds.springRear.min) * 0.12);
          const nextSF = clamp(tune.springFront - sfStep, bounds.springFront.min, bounds.springFront.max);
          const nextSR = clamp(tune.springRear - srStep, bounds.springRear.min, bounds.springRear.max);
          pushFix({
            id: 'fix-skittish-springs',
            category: 'springs',
            title: 'Soften Springs for Curb Compliance',
            recommendation: `Lower Springs to ${formatQuantity(nextSF, 'spring', units)} F / ${formatQuantity(nextSR, 'spring', units)} R`,
            impact: 'Medium',
            tradeOff: 'Keeps tires planted on bumpy roads; adds a touch more body roll.',
            patches: [
              makePatch(tune, 'springFront', nextSF, 0),
              makePatch(tune, 'springRear', nextSR, 0),
            ],
          });
        }
        break;
      }

      case 'exit_oversteer': {
        if (parts.diff && profile.drivetrain !== 'FWD') {
          const nextAccel = clamp(tune.diffRearAccel - 14, 15, 100);
          const patches: TunePatch[] = [makePatch(tune, 'diffRearAccel', nextAccel, 0)];
          let rec = `Lower Rear Accel Diff to ${nextAccel}%`;
          if (profile.drivetrain === 'AWD' && unlocks.diffCenter && tune.diffCenterBalance > 58) {
            const nextCenter = clamp(tune.diffCenterBalance - 6, 45, 85);
            patches.push(makePatch(tune, 'diffCenterBalance', nextCenter, 0));
            rec += ` and Shift AWD Center to ${nextCenter}% Rear`;
          }
          pushFix({
            id: 'fix-exit-os-diff',
            category: 'differential',
            title: 'Calm Rear Throttle Lock',
            recommendation: rec,
            impact: 'High',
            tradeOff: 'Prevents both rear tires from breaking loose simultaneously; slightly softer corner-exit push.',
            patches,
          });
        }
        const nextPsiR = clamp(tune.tirePressureRear - 2.0, 16, 55);
        pushFix({
          id: 'fix-exit-os-psi',
          category: 'tires',
          title: 'Lower Rear Tire Pressure',
          recommendation: `Drop Rear Tire Pressure to ${formatQuantity(nextPsiR, 'pressure', units)}`,
          impact: 'Medium',
          tradeOff: 'Widens rear traction patch under throttle; marginally softer rear responsiveness.',
          patches: [makePatch(tune, 'tirePressureRear', nextPsiR, 1)],
        });
        if (parts.suspension) {
          const srStep = Math.round((bounds.springRear.max - bounds.springRear.min) * 0.1);
          const nextSR = clamp(tune.springRear - srStep, bounds.springRear.min, bounds.springRear.max);
          pushFix({
            id: 'fix-exit-os-spring',
            category: 'springs',
            title: 'Soften Rear Springs for Exit Squat',
            recommendation: `Lower Rear Springs to ${formatQuantity(nextSR, 'spring', units)}`,
            impact: 'Medium',
            tradeOff: 'Improves rear mechanical traction on throttle; increases acceleration squat slightly.',
            patches: [makePatch(tune, 'springRear', nextSR, 0)],
          });
        }
        break;
      }

      case 'exit_understeer': {
        if (parts.diff) {
          if (profile.drivetrain === 'AWD') {
            const nextFAccel = clamp(tune.diffFrontAccel - 10, 5, 100);
            const patches: TunePatch[] = [makePatch(tune, 'diffFrontAccel', nextFAccel, 0)];
            let rec = `Lower Front Accel Diff to ${nextFAccel}%`;
            if (unlocks.diffCenter) {
              const nextCenter = clamp(tune.diffCenterBalance + 8, 50, 85);
              patches.unshift(makePatch(tune, 'diffCenterBalance', nextCenter, 0));
              rec = `Set Center Balance to ${nextCenter}% Rear and Front Accel to ${nextFAccel}%`;
            }
            pushFix({
              id: 'fix-exit-us-awd',
              category: 'differential',
              title: unlocks.diffCenter
                ? 'Send More Power Rearward & Open Front Diff'
                : 'Open Front Acceleration Diff',
              recommendation: rec,
              impact: 'High',
              tradeOff: 'Eliminates AWD power-on push; rear end will feel livelier exiting tight turns.',
              patches,
            });
          } else if (profile.drivetrain === 'FWD') {
            const nextFAccel = clamp(tune.diffFrontAccel - 12, 10, 100);
            pushFix({
              id: 'fix-exit-us-fwd',
              category: 'differential',
              title: 'Reduce Front Accel Diff Lock',
              recommendation: `Lower Front Accel Diff to ${nextFAccel}%`,
              impact: 'High',
              tradeOff: 'Lets front tires steer under throttle instead of pulling straight; slight inside wheelspin risk.',
              patches: [makePatch(tune, 'diffFrontAccel', nextFAccel, 0)],
            });
          } else {
            const nextRAccel = clamp(tune.diffRearAccel + 10, 15, 100);
            pushFix({
              id: 'fix-exit-us-rwd',
              category: 'differential',
              title: 'Increase Rear Accel Diff',
              recommendation: `Raise Rear Accel Diff to ${nextRAccel}%`,
              impact: 'Medium',
              tradeOff: 'Helps throttle rotate the car off the apex; avoid over-applying power mid-corner.',
              patches: [makePatch(tune, 'diffRearAccel', nextRAccel, 0)],
            });
          }
        }
        break;
      }

      case 'exit_sluggish': {
        if (parts.gearing) {
          const nextFd = clamp(tune.finalDrive + 0.25, 2.2, 6.1);
          pushFix({
            id: 'fix-exit-sluggish-fd',
            category: 'gearing',
            title: 'Shorten Final Drive Ratio',
            recommendation: `Increase Final Drive to ${nextFd.toFixed(2)}`,
            impact: 'High',
            tradeOff: 'Stronger torque multiplication exiting hairpins; lowers theoretical top speed.',
            patches: [makePatch(tune, 'finalDrive', nextFd, 2)],
          });
        }
        break;
      }

      case 'bumps_bottom_out': {
        if (parts.suspension) {
          const nextRhF = clamp(tune.rideHeightFront + 1.0, bounds.rideHeightFront.min, bounds.rideHeightFront.max);
          const nextRhR = clamp(tune.rideHeightRear + 1.0, bounds.rideHeightRear.min, bounds.rideHeightRear.max);
          pushFix({
            id: 'fix-bottom-rh',
            category: 'springs',
            title: 'Raise Ride Height for Travel Clearance',
            recommendation: `Raise Ride Height to ${formatQuantity(nextRhF, 'rideHeight', units)} F / ${formatQuantity(nextRhR, 'rideHeight', units)} R`,
            impact: 'High',
            tradeOff: 'Adds vital suspension stroke before bump stops; slightly raises center of gravity.',
            patches: [
              makePatch(tune, 'rideHeightFront', nextRhF, 1),
              makePatch(tune, 'rideHeightRear', nextRhR, 1),
            ],
          });
          const nextBF = clamp(tune.bumpFront + 1.5, 1, Math.min(20, tune.reboundFront - 0.5));
          const nextBR = clamp(tune.bumpRear + 1.5, 1, Math.min(20, tune.reboundRear - 0.5));
          pushFix({
            id: 'fix-bottom-bump',
            category: 'damping',
            title: 'Increase Bump Damping Support',
            recommendation: `Raise Bump Stiffness to ${nextBF.toFixed(1)} F / ${nextBR.toFixed(1)} R`,
            impact: 'Medium',
            tradeOff: 'Slows rapid compression on jump landings; slightly firmer over small chatter.',
            patches: [
              makePatch(tune, 'bumpFront', nextBF, 1),
              makePatch(tune, 'bumpRear', nextBR, 1),
            ],
          });
        }
        break;
      }

      case 'bumps_pogo': {
        if (parts.suspension) {
          const nextRebF = clamp(Math.max(tune.reboundFront + 1.8, tune.bumpFront * 1.65), 2, 20);
          const nextRebR = clamp(Math.max(tune.reboundRear + 1.8, tune.bumpRear * 1.65), 2, 20);
          pushFix({
            id: 'fix-pogo-rebound',
            category: 'damping',
            title: 'Increase Rebound Damping Control',
            recommendation: `Raise Rebound Stiffness to ${nextRebF.toFixed(1)} F / ${nextRebR.toFixed(1)} R`,
            impact: 'High',
            tradeOff: 'Stops springs from catapulting the chassis back upward after landings.',
            patches: [
              makePatch(tune, 'reboundFront', nextRebF, 1),
              makePatch(tune, 'reboundRear', nextRebR, 1),
            ],
          });
        }
        break;
      }

      case 'bumps_unstable': {
        const nextPsiF = clamp(tune.tirePressureFront - 2.5, 18, 55);
        const nextPsiR = clamp(tune.tirePressureRear - 2.5, 18, 55);
        pushFix({
          id: 'fix-rough-psi',
          category: 'tires',
          title: 'Drop Pressures for Gravel Conformity',
          recommendation: `Lower Tire Pressures to ${formatQuantity(nextPsiF, 'pressure', units)} F / ${formatQuantity(nextPsiR, 'pressure', units)} R`,
          impact: 'High',
          tradeOff: 'Sidewalls mold around dirt ruts for steadier grip; slightly softer steering on tarmac.',
          patches: [
            makePatch(tune, 'tirePressureFront', nextPsiF, 1),
            makePatch(tune, 'tirePressureRear', nextPsiR, 1),
          ],
        });
        if (parts.arbs) {
          const nextF = clamp(tune.arbFront - 4.0, 2, 65);
          const nextR = clamp(tune.arbRear - 4.0, 2, 65);
          pushFix({
            id: 'fix-rough-arbs',
            category: 'arbs',
            title: 'Soften Both ARBs for Independent Wheel Travel',
            recommendation: `Lower ARBs to ${nextF.toFixed(1)} F / ${nextR.toFixed(1)} R`,
            impact: 'Medium',
            tradeOff: 'Prevents one wheel hitting a rut from upsetting the opposite tire; slightly more body roll.',
            patches: [
              makePatch(tune, 'arbFront', nextF, 1),
              makePatch(tune, 'arbRear', nextR, 1),
            ],
          });
        }
        break;
      }

      case 'straight_rev_limit': {
        if (parts.gearing) {
          const nextFd = clamp(tune.finalDrive - 0.3, 2.2, 6.1);
          pushFix({
            id: 'fix-revlimit-fd',
            category: 'gearing',
            title: 'Lengthen Final Drive Ratio',
            recommendation: `Lower Final Drive to ${nextFd.toFixed(2)}`,
            impact: 'High',
            tradeOff: 'Raises top speed across every gear so you stop bouncing off the limiter; slightly calmer launch.',
            patches: [makePatch(tune, 'finalDrive', nextFd, 2)],
          });
        }
        break;
      }

      case 'straight_tall_gears': {
        if (parts.gearing) {
          const nextFd = clamp(tune.finalDrive + 0.3, 2.2, 6.1);
          pushFix({
            id: 'fix-tall-fd',
            category: 'gearing',
            title: 'Shorten Final Drive for Faster Pull',
            recommendation: `Raise Final Drive to ${nextFd.toFixed(2)}`,
            impact: 'High',
            tradeOff: 'Keeps engine in peak powerband and brings top gear into play; reduces excess top-speed headroom.',
            patches: [makePatch(tune, 'finalDrive', nextFd, 2)],
          });
        }
        break;
      }

      case 'straight_twitchy': {
        if (parts.suspension) {
          const nextToeF = clamp(Math.min(tune.toeFront, 0.0), -0.3, 0.0);
          const nextToeR = clamp(Math.min(tune.toeRear - 0.2, -0.2), -1.0, 0.0);
          const nextCaster = clamp(tune.casterFront + 0.6, 1, 7);
          pushFix({
            id: 'fix-twitchy-align',
            category: 'alignment',
            title: 'Calm Toe & Add Self-Centering Caster',
            recommendation: `Set Front Toe ${nextToeF.toFixed(1)}°, Rear Toe ${nextToeR.toFixed(1)}°, Caster ${nextCaster.toFixed(1)}°`,
            impact: 'High',
            tradeOff: 'Locks straight-line tracking at 160+ MPH; slightly less aggressive low-speed turn-in snap.',
            patches: [
              makePatch(tune, 'toeFront', nextToeF, 1),
              makePatch(tune, 'toeRear', nextToeR, 1),
              makePatch(tune, 'casterFront', nextCaster, 1),
            ],
          });
        }
        if (parts.aeroRear) {
          const step = Math.round((bounds.aeroRear.max - bounds.aeroRear.min) * 0.15);
          const nextAeroR = clamp(tune.aeroRear + step, bounds.aeroRear.min, bounds.aeroRear.max);
          pushFix({
            id: 'fix-twitchy-aero',
            category: 'aero',
            title: 'Add Rear High-Speed Aero Stability',
            recommendation: `Raise Rear Aero to ${formatQuantity(nextAeroR, 'aero', units)}`,
            impact: 'Medium',
            tradeOff: 'Stabilizes the tail above 140 MPH; modest drag increase.',
            patches: [makePatch(tune, 'aeroRear', nextAeroR, 0)],
          });
        }
        break;
      }
    }
  }

  const impactOrder: Record<RankedFix['impact'], number> = {
    High: 0,
    Medium: 1,
    'Fine-Tune': 2,
  };

  return fixes.sort((a, b) => impactOrder[a.impact] - impactOrder[b.impact]).slice(0, 6);
}

export function applyTunePatches(
  tune: TuneSettings,
  patches: TunePatch[]
): TuneSettings {
  const next: TuneSettings = { ...tune, gears: [...tune.gears] };
  for (const patch of patches) {
    if (patch.field === 'gears' && patch.gearIndex !== undefined) {
      next.gears[patch.gearIndex] = patch.toValue;
    } else if (patch.field !== 'gears') {
      (next as unknown as Record<string, number>)[patch.field] = patch.toValue;
    }
  }
  return next;
}
