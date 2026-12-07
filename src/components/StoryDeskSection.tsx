import React from 'react';
import { BookOpen, CheckCircle2, Download, ShieldCheck } from 'lucide-react';
import { DashboardAnalytics, FilterState } from '../types/hr';

interface StoryDeskSectionProps {
  analytics: DashboardAnalytics;
  filters: FilterState;
  onDownloadStory: () => void;
}

export const StoryDeskSection: React.FC<StoryDeskSectionProps> = ({
  analytics,
  filters,
  onDownloadStory,
}) => {
  const { story, retentionActions } = analytics;
  const activeFilterSummary = [
    filters.department === 'All' ? 'All Departments' : filters.department,
    filters.jobLevel === 'All' ? 'All Levels' : filters.jobLevel,
    filters.location === 'All' ? 'All Locations' : filters.location,
  ].join(' · ');

  return (
    <section
      id="story-desk"
      aria-label="Business Story Desk & Retention Actions"
      className="space-y-6"
    >
      {/* Context · Insight · Recommended Action Story Panel */}
      <div className="glass-panel relative overflow-hidden rounded-xl p-6 md:p-7 border border-teal-500/20">
        <div
          className="pointer-events-none absolute inset-0 bg-gradient-to-br from-teal-500/10 via-sky-500/5 to-violet-500/10"
          aria-hidden="true"
        />
        <div className="relative">
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 pb-5 border-b border-slate-700/70">
            <div>
              <div className="flex flex-wrap items-center gap-2 text-xs text-teal-300 font-medium">
                <BookOpen className="w-4 h-4" />
                <span>Dynamic Business Storytelling Panel</span>
                <span aria-hidden="true">·</span>
                <span className="text-slate-300">{activeFilterSummary}</span>
              </div>
              <h2 className="mt-1.5 text-xl md:text-2xl font-bold font-display tracking-tight text-white">
                Executive Attrition Story: Context, Insight &amp; Recommended Action
              </h2>
            </div>

            <button
              type="button"
              onClick={onDownloadStory}
              className="inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-lg bg-gradient-to-r from-teal-500 to-sky-500 hover:from-teal-400 hover:to-sky-400 text-slate-950 text-xs font-bold transition-all whitespace-nowrap shrink-0 cursor-pointer shadow-lg shadow-teal-500/20"
            >
              <Download className="w-4 h-4" />
              Download Business Story
            </button>
          </div>

          <div className="mt-6 grid grid-cols-1 lg:grid-cols-3 gap-5">
            {/* Context */}
            <div className="bg-slate-950/55 border border-slate-800/90 rounded-xl p-5">
              <div className="text-xs font-semibold text-teal-300 tracking-wide">
                01. Context
              </div>
              <p className="mt-2.5 text-sm leading-relaxed text-slate-200">
                {story.context}
              </p>
            </div>

            {/* Insight */}
            <div className="bg-slate-950/55 border border-slate-800/90 rounded-xl p-5">
              <div className="text-xs font-semibold text-violet-300 tracking-wide">
                02. Insight
              </div>
              <p className="mt-2.5 text-sm leading-relaxed text-slate-200">
                {story.insight}
              </p>
            </div>

            {/* Recommended Action */}
            <div className="bg-slate-950/55 border border-slate-800/90 rounded-xl p-5">
              <div className="text-xs font-semibold text-sky-300 tracking-wide">
                03. Recommended Action
              </div>
              <p className="mt-2.5 text-sm leading-relaxed text-slate-200">
                {story.recommendedAction}
              </p>
            </div>
          </div>

          <div className="mt-5 pt-4 border-t border-slate-800/80 flex items-start gap-2.5 text-xs text-slate-400">
            <ShieldCheck className="w-4 h-4 text-teal-300 shrink-0 mt-0.5" />
            <p className="leading-relaxed">{story.methodologyNote}</p>
          </div>
        </div>
      </div>

      {/* Three Practical HR Retention Actions with Measurable Success Indicators */}
      <div className="space-y-3">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-2">
          <div>
            <h3 className="text-lg font-bold font-display text-white">
              Three Practical HR Retention Actions &amp; Measurable Success Indicators
            </h3>
            <p className="text-xs text-slate-400 mt-0.5">
              Operational interventions grounded in the active selection&apos;s empirical metrics
            </p>
          </div>
          <span className="text-xs text-slate-400 whitespace-nowrap">
            Updated live with active filters
          </span>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
          {retentionActions.map((action, index) => (
            <article
              key={action.id}
              className="glass-panel glass-panel-hover rounded-xl p-5 flex flex-col justify-between"
            >
              <div>
                <div className="flex items-center justify-between gap-2 text-xs">
                  <span
                    className={`font-semibold ${
                      index === 0
                        ? 'text-teal-300'
                        : index === 1
                        ? 'text-violet-300'
                        : 'text-sky-300'
                    }`}
                  >
                    {action.priority}
                  </span>
                  <span className="font-mono-tabular text-slate-400 truncate max-w-[200px]">
                    {action.baselineMetric}
                  </span>
                </div>

                <h4 className="mt-2 text-base font-bold font-display text-white">
                  {action.title}
                </h4>
                <p className="mt-1 text-xs font-medium text-slate-300">
                  Target: {action.targetGroup}
                </p>

                <p className="mt-3 text-xs leading-relaxed text-slate-400">
                  {action.evidenceBasis}
                </p>

                <ul className="mt-4 space-y-2 border-t border-slate-800 pt-3">
                  {action.actionSteps.map((step, sIdx) => (
                    <li
                      key={sIdx}
                      className="flex items-start gap-2 text-xs text-slate-300 leading-relaxed"
                    >
                      <CheckCircle2
                        className="w-3.5 h-3.5 text-teal-400 shrink-0 mt-0.5"
                        aria-hidden="true"
                      />
                      <span>{step}</span>
                    </li>
                  ))}
                </ul>
              </div>

              <div className="mt-5 pt-3.5 border-t border-slate-800 bg-slate-950/60 -mx-5 -mb-5 px-5 py-3.5 rounded-b-xl">
                <div className="text-[11px] font-semibold text-teal-300">
                  Measurable Success Indicator
                </div>
                <p className="mt-1 text-xs text-slate-200 leading-relaxed">
                  {action.measurableIndicator}
                </p>
              </div>
            </article>
          ))}
        </div>
      </div>
    </section>
  );
};
