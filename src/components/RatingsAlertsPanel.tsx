import React from 'react';
import {
  AlertTriangle,
  ArrowRight,
  CheckCircle2,
  Info,
  OctagonAlert,
} from 'lucide-react';
import {
  ConflictAlert,
  DISCIPLINE_META,
  Discipline,
  PerformanceRatings,
  PhysicsAnalysis,
  ViewMode,
} from '../types/tuning';

interface Props {
  discipline: Discipline;
  analysis: PhysicsAnalysis;
  viewMode: ViewMode;
  onJumpToAlert: (alert: ConflictAlert) => void;
}

const RATING_KEYS: { key: keyof PerformanceRatings; label: string }[] = [
  { key: 'speed', label: 'Speed' },
  { key: 'handling', label: 'Handling' },
  { key: 'acceleration', label: 'Acceleration' },
  { key: 'launch', label: 'Launch' },
  { key: 'braking', label: 'Braking' },
  { key: 'offroad', label: 'Offroad' },
];

export const RatingsAlertsPanel: React.FC<Props> = ({
  discipline,
  analysis,
  viewMode,
  onJumpToAlert,
}) => {
  const {
    ratings,
    stockRatings,
    overallScore,
    stockOverallScore,
    grade,
    categoryScores,
    alerts,
  } = analysis;

  const overallDelta = overallScore - stockOverallScore;
  const criticalCount = alerts.filter((a) => a.severity === 'critical').length;
  const warningCount = alerts.filter((a) => a.severity === 'warning').length;
  const tipCount = alerts.filter((a) => a.severity === 'tip').length;

  const gradeColor =
    grade === 'S' || grade === 'A'
      ? 'text-emerald-400'
      : grade === 'B'
      ? 'text-cyan-400'
      : grade === 'C'
      ? 'text-amber-400'
      : 'text-red-400';

  return (
    <aside
      aria-label="Performance Ratings and Telemetry Alerts"
      className="flex flex-col gap-3"
    >
      {/* Overall Discipline Suitability Score Card */}
      <section className="bg-[#121721] border border-[#1F2937] rounded-lg p-3.5">
        <div className="flex items-start justify-between gap-2">
          <div>
            <h2 className="text-xs font-semibold text-slate-100">
              Discipline Suitability
            </h2>
            <p className="text-xs text-slate-300 mt-0.5">
              {DISCIPLINE_META[discipline].label} · vs. Stock ({stockOverallScore})
            </p>
          </div>
          <div className="text-right">
            <div className="flex items-baseline justify-end gap-1.5">
              <span className="font-mono-tabular text-2xl font-bold text-slate-100">
                {overallScore}
              </span>
              <span className={`font-display text-lg font-bold ${gradeColor}`}>
                {grade}
              </span>
            </div>
            <div
              className={`font-mono-tabular text-[11px] font-medium ${
                overallDelta > 0
                  ? 'text-emerald-400'
                  : overallDelta < 0
                  ? 'text-red-400'
                  : 'text-slate-500'
              }`}
            >
              {overallDelta > 0 ? `+${overallDelta}` : overallDelta === 0 ? '0' : overallDelta} pts
            </div>
          </div>
        </div>

        {/* Expanded Category Breakdown in Overall Rating Audit Mode */}
        {viewMode === 'rating' && (
          <div className="mt-3 pt-3 border-t border-[#1F2937] flex flex-col gap-2.5">
            {categoryScores.map((cat) => {
              const delta = cat.score - cat.stockScore;
              return (
                <div key={cat.id} className="flex flex-col gap-1">
                  <div className="flex items-center justify-between text-xs">
                    <span className="text-slate-200 font-medium">{cat.label}</span>
                    <span className="font-mono-tabular">
                      <strong className="text-slate-100">{cat.score}</strong>
                      <span
                        className={`ml-1.5 text-[11px] ${
                          delta > 0
                            ? 'text-emerald-400'
                            : delta < 0
                            ? 'text-red-400'
                            : 'text-slate-500'
                        }`}
                      >
                        {delta > 0 ? `+${delta}` : delta < 0 ? `${delta}` : '0'}
                      </span>
                    </span>
                  </div>
                  <div className="h-1.5 rounded-full bg-[#1A2230] overflow-hidden">
                    <div
                      className="h-full rounded-full transition-all duration-150"
                      style={{
                        width: `${cat.score}%`,
                        backgroundColor:
                          cat.score >= 82
                            ? '#10B981'
                            : cat.score >= 65
                            ? '#06B6D4'
                            : '#F59E0B',
                      }}
                    />
                  </div>
                  <p className="text-[11px] text-slate-400 leading-snug">{cat.summary}</p>
                </div>
              );
            })}
          </div>
        )}
      </section>

      {/* FH6-Style Estimated Tuning Ratings (1.0 - 10.0) */}
      <section className="bg-[#121721] border border-[#1F2937] rounded-lg p-3.5">
        <div className="flex items-center justify-between mb-2.5">
          <h2 className="text-xs font-semibold text-slate-100">
            Estimated Tuning Ratings
          </h2>
          <span className="text-[11px] text-slate-300 font-mono-tabular">1.0–10.0</span>
        </div>

        <div className="flex flex-col gap-2">
          {RATING_KEYS.map(({ key, label }) => {
            const val = ratings[key];
            const stock = stockRatings[key];
            const delta = Number((val - stock).toFixed(1));
            const pct = (val / 10) * 100;
            const stockPct = (stock / 10) * 100;

            return (
              <div key={key} className="flex flex-col gap-1">
                <div className="flex items-center justify-between text-xs">
                  <span className="text-slate-300">{label}</span>
                  <div className="flex items-center gap-2 font-mono-tabular">
                    {delta !== 0 && (
                      <span
                        className={`text-[11px] font-medium ${
                          delta > 0 ? 'text-emerald-400' : 'text-red-400'
                        }`}
                      >
                        {delta > 0 ? `+${delta.toFixed(1)}` : delta.toFixed(1)}
                      </span>
                    )}
                    <span className="text-slate-100 font-semibold w-7 text-right">
                      {val.toFixed(1)}
                    </span>
                  </div>
                </div>
                <div className="relative h-2 rounded-full bg-[#1A2230] overflow-hidden">
                  {/* Stock baseline reference line */}
                  <div
                    className="absolute top-0 bottom-0 w-0.5 bg-slate-500/80 z-10"
                    style={{ left: `${stockPct}%` }}
                  />
                  <div
                    className="h-full rounded-full transition-all duration-150"
                    style={{
                      width: `${pct}%`,
                      backgroundColor:
                        delta > 0
                          ? '#10B981'
                          : delta < 0
                          ? '#EF4444'
                          : '#06B6D4',
                    }}
                  />
                </div>
              </div>
            );
          })}
        </div>
        <p className="text-[11px] text-slate-400 mt-2.5 leading-snug">
          Physics-modeled directional tuning ratings relative to stock setup (not official FH6 PI class points).
        </p>
      </section>

      {/* Live Cross-Category Conflict & Sanity Alerts */}
      <section
        aria-label="Conflict and Sanity Alerts"
        className="bg-[#121721] border border-[#1F2937] rounded-lg p-3.5"
      >
        <div className="flex items-center justify-between gap-2 mb-2.5">
          <h2 className="text-xs font-semibold text-slate-200">
            Telemetry Alerts
          </h2>
          <div className="flex items-center gap-2 text-[11px] font-mono-tabular text-slate-400">
            <span className={criticalCount > 0 ? 'text-red-400 font-semibold' : ''}>
              {criticalCount} Crit
            </span>
            <span aria-hidden="true">·</span>
            <span className={warningCount > 0 ? 'text-amber-400 font-semibold' : ''}>
              {warningCount} Warn
            </span>
            <span aria-hidden="true">·</span>
            <span className={tipCount > 0 ? 'text-cyan-400' : ''}>
              {tipCount} Tip
            </span>
          </div>
        </div>

        {alerts.length === 0 ? (
          <div className="flex items-start gap-2 rounded-md border border-emerald-500/25 bg-emerald-500/[0.06] px-3 py-2.5 text-xs text-emerald-300">
            <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5" aria-hidden="true" />
            <div>
              <div className="font-medium">No Conflicts Detected</div>
              <div className="text-[11px] text-emerald-300/80 mt-0.5">
                All cross-category physics parameters are within healthy FH6 windows.
              </div>
            </div>
          </div>
        ) : (
          <div className="flex flex-col gap-2 max-h-[270px] overflow-y-auto pr-0.5">
            {alerts.map((alert) => {
              const styles =
                alert.severity === 'critical'
                  ? {
                      box: 'border-red-500/40 bg-red-500/[0.07] hover:bg-red-500/[0.12]',
                      text: 'text-red-300',
                      label: 'Critical',
                      Icon: OctagonAlert,
                    }
                  : alert.severity === 'warning'
                  ? {
                      box: 'border-amber-500/35 bg-amber-500/[0.07] hover:bg-amber-500/[0.12]',
                      text: 'text-amber-300',
                      label: 'Warning',
                      Icon: AlertTriangle,
                    }
                  : {
                      box: 'border-cyan-500/30 bg-cyan-500/[0.06] hover:bg-cyan-500/[0.11]',
                      text: 'text-cyan-300',
                      label: 'Tip',
                      Icon: Info,
                    };
              const Icon = styles.Icon;

              return (
                <button
                  key={alert.id}
                  type="button"
                  onClick={() => onJumpToAlert(alert)}
                  className={`w-full text-left rounded-md border px-3 py-2 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-500 ${styles.box}`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <div className={`inline-flex items-center gap-1.5 text-xs font-semibold ${styles.text}`}>
                      <Icon className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                      <span>{styles.label}: {alert.title}</span>
                    </div>
                    <ArrowRight className="w-3.5 h-3.5 text-slate-400 shrink-0" aria-hidden="true" />
                  </div>
                  <p className="text-xs text-slate-200 mt-1 leading-snug">
                    {alert.description}
                  </p>
                </button>
              );
            })}
          </div>
        )}
      </section>
    </aside>
  );
};
