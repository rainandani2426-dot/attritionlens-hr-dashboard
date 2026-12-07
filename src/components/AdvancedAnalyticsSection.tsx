import React, { useMemo, useState } from 'react';
import { Bar, Doughnut } from 'react-chartjs-2';
import { ChartOptions } from 'chart.js';
import {
  Award,
  BarChart3,
  Box,
  Clock3,
  Grid2X2,
  Layers,
  MapPin,
  TrendingUp,
} from 'lucide-react';
import { DashboardAnalytics } from '../types/hr';
import { fmtNum, fmtPct, safePct } from '../utils/analytics';
import { Plotly3DVisuals } from './Plotly3DVisuals';
import { barValueLabelPlugin } from './AttritionCharts';

interface AdvancedAnalyticsSectionProps {
  analytics: DashboardAnalytics;
}

type AnalyticsTab = '3d' | 'org' | 'drivers' | 'talent' | 'all';

function heatmapCellStyle(rate: number, headcount: number): string {
  if (headcount === 0) {
    return 'bg-slate-900/40 border-slate-800/60 text-slate-600';
  }
  if (rate >= 40) {
    return 'bg-violet-500/35 border-violet-400/50 text-violet-100';
  }
  if (rate >= 30) {
    return 'bg-indigo-500/30 border-indigo-400/45 text-indigo-100';
  }
  if (rate >= 22) {
    return 'bg-sky-500/25 border-sky-400/40 text-sky-100';
  }
  if (rate > 0) {
    return 'bg-teal-500/22 border-teal-400/35 text-teal-100';
  }
  return 'bg-emerald-500/15 border-emerald-400/30 text-emerald-200';
}

export const AdvancedAnalyticsSection: React.FC<AdvancedAnalyticsSectionProps> = ({
  analytics,
}) => {
  const [activeTab, setActiveTab] = useState<AnalyticsTab>('3d');
  const [heatmapDimension, setHeatmapDimension] = useState<'department' | 'jobLevel'>(
    'department'
  );

  const {
    departmentStats,
    locationHeatmap,
    voluntaryExits,
    involuntaryExits,
    totalExits,
    overtimeSplit,
    ratingDistributions,
    promotionBuckets,
    highPerformerStats,
    factorComparisons,
    attritionRate,
  } = analytics;

  // #3 Department Attrition Comparison (Grouped Exits vs Retained + Attrition Rate)
  const deptCompareData = useMemo(() => {
    return {
      labels: departmentStats.map((d) => d.department),
      datasets: [
        {
          label: 'Retained Staff',
          data: departmentStats.map((d) => d.retained),
          backgroundColor: 'rgba(20, 184, 166, 0.72)',
          borderRadius: 4,
        },
        {
          label: 'Exited Staff',
          data: departmentStats.map((d) => d.exits),
          backgroundColor: 'rgba(168, 85, 247, 0.85)',
          borderRadius: 4,
        },
      ],
    };
  }, [departmentStats]);

  const deptCompareOptions: ChartOptions<'bar'> = useMemo(
    () => ({
      responsive: true,
      maintainAspectRatio: false,
      plugins: {
        legend: {
          position: 'top',
          align: 'end',
          labels: { color: '#cbd5e1', boxWidth: 12, font: { family: 'DM Sans', size: 11 } },
        },
        tooltip: {
          backgroundColor: '#091022',
          borderColor: 'rgba(148, 163, 184, 0.25)',
          borderWidth: 1,
          titleColor: '#f8fafc',
          bodyColor: '#cbd5e1',
          callbacks: {
            afterBody: (items) => {
              const idx = items[0]?.dataIndex;
              if (idx === undefined) return '';
              const d = departmentStats[idx];
              if (!d) return '';
              return `Attrition Rate: ${d.attritionRate.toFixed(1)}% (Overall: ${attritionRate.toFixed(1)}%)`;
            },
          },
        },
      },
      scales: {
        x: {
          stacked: true,
          grid: { display: false },
          ticks: { color: '#e2e8f0', font: { family: 'DM Sans', size: 11 } },
        },
        y: {
          stacked: true,
          beginAtZero: true,
          grid: { color: 'rgba(148, 163, 184, 0.1)' },
          ticks: { color: '#94a3b8', font: { family: 'JetBrains Mono', size: 11 } },
        },
      },
    }),
    [departmentStats, attritionRate]
  );

  // #5 Voluntary vs Involuntary Exits Doughnut Chart
  const exitTypeData = useMemo(
    () => ({
      labels: ['Voluntary Exits', 'Involuntary Exits'],
      datasets: [
        {
          data: [voluntaryExits, involuntaryExits],
          backgroundColor: ['#14b8a6', '#8b5cf6'],
          borderColor: '#0b1326',
          borderWidth: 2,
          hoverOffset: 6,
        },
      ],
    }),
    [voluntaryExits, involuntaryExits]
  );

  const exitTypeOptions: ChartOptions<'doughnut'> = useMemo(
    () => ({
      responsive: true,
      maintainAspectRatio: false,
      cutout: '66%',
      plugins: {
        legend: { display: false },
        tooltip: {
          backgroundColor: '#091022',
          borderColor: 'rgba(148, 163, 184, 0.25)',
          borderWidth: 1,
          titleColor: '#f8fafc',
          bodyColor: '#cbd5e1',
          callbacks: {
            label: (ctx) => {
              const count = Number(ctx.raw ?? 0);
              return ` ${count} exits (${safePct(count, totalExits).toFixed(1)}%)`;
            },
          },
        },
      },
    }),
    [totalExits]
  );

  // #6 Overtime vs Non-Overtime Chart
  const overtimeChartData = useMemo(
    () => ({
      labels: ['Overtime: Yes', 'Overtime: No'],
      datasets: [
        {
          label: 'Attrition Rate (%)',
          data: [
            Number(overtimeSplit.overtimeYesRate.toFixed(2)),
            Number(overtimeSplit.overtimeNoRate.toFixed(2)),
          ],
          backgroundColor: ['#a855f7', '#14b8a6'],
          borderRadius: 6,
          maxBarThickness: 64,
        },
      ],
    }),
    [overtimeSplit]
  );

  const overtimeChartOptions: ChartOptions<'bar'> = useMemo(() => {
    const maxVal = Math.max(40, overtimeSplit.overtimeYesRate, overtimeSplit.overtimeNoRate);
    return {
      responsive: true,
      maintainAspectRatio: false,
      layout: { padding: { top: 24 } },
      plugins: {
        legend: { display: false },
        tooltip: {
          backgroundColor: '#091022',
          borderColor: 'rgba(148, 163, 184, 0.25)',
          borderWidth: 1,
          callbacks: {
            label: (ctx) => {
              const isOt = ctx.dataIndex === 0;
              return isOt
                ? `${overtimeSplit.overtimeYesRate.toFixed(1)}% (${overtimeSplit.overtimeYesExits}/${overtimeSplit.overtimeYesCount} staff)`
                : `${overtimeSplit.overtimeNoRate.toFixed(1)}% (${overtimeSplit.overtimeNoExits}/${overtimeSplit.overtimeNoCount} staff)`;
            },
          },
        },
      },
      scales: {
        x: {
          grid: { display: false },
          ticks: { color: '#e2e8f0', font: { family: 'DM Sans', size: 12, weight: 500 } },
        },
        y: {
          beginAtZero: true,
          suggestedMax: Math.ceil((maxVal + 10) / 10) * 10,
          grid: { color: 'rgba(148, 163, 184, 0.1)' },
          ticks: {
            color: '#94a3b8',
            font: { family: 'JetBrains Mono', size: 11 },
            callback: (v) => `${v}%`,
          },
        },
      },
    };
  }, [overtimeSplit]);

  // #7 Satisfaction & Work-Life Balance Comparison Charts
  const satWlbData = useMemo(
    () => ({
      labels: ['1 (Low)', '2', '3', '4', '5 (High)'],
      datasets: [
        {
          label: 'Job Satisfaction Attrition %',
          data: ratingDistributions.jobSatisfaction.map((b) =>
            Number(b.attritionRate.toFixed(2))
          ),
          backgroundColor: '#3b82f6',
          borderRadius: 5,
        },
        {
          label: 'Work-Life Balance Attrition %',
          data: ratingDistributions.workLifeBalance.map((b) =>
            Number(b.attritionRate.toFixed(2))
          ),
          backgroundColor: '#14b8a6',
          borderRadius: 5,
        },
      ],
    }),
    [ratingDistributions]
  );

  const ratingChartOptions = (
    seriesA: typeof ratingDistributions.jobSatisfaction,
    seriesB: typeof ratingDistributions.workLifeBalance,
    labelA: string,
    labelB: string
  ): ChartOptions<'bar'> => ({
    responsive: true,
    maintainAspectRatio: false,
    plugins: {
      legend: {
        position: 'top',
        align: 'end',
        labels: { color: '#cbd5e1', boxWidth: 12, font: { family: 'DM Sans', size: 11 } },
      },
      tooltip: {
        backgroundColor: '#091022',
        borderColor: 'rgba(148, 163, 184, 0.25)',
        borderWidth: 1,
        callbacks: {
          label: (ctx) => {
            const item = ctx.datasetIndex === 0 ? seriesA[ctx.dataIndex] : seriesB[ctx.dataIndex];
            const name = ctx.datasetIndex === 0 ? labelA : labelB;
            if (!item) return '';
            return `${name}: ${item.attritionRate.toFixed(1)}% (${item.exits}/${item.headcount})`;
          },
        },
      },
    },
    scales: {
      x: {
        grid: { display: false },
        ticks: { color: '#e2e8f0', font: { family: 'DM Sans', size: 11 } },
      },
      y: {
        beginAtZero: true,
        suggestedMax: 45,
        grid: { color: 'rgba(148, 163, 184, 0.1)' },
        ticks: {
          color: '#94a3b8',
          font: { family: 'JetBrains Mono', size: 11 },
          callback: (v) => `${v}%`,
        },
      },
    },
  });

  // #8 Manager Rating & Performance Rating Analysis
  const mgrPerfData = useMemo(
    () => ({
      labels: ['Rating 1', 'Rating 2', 'Rating 3', 'Rating 4', 'Rating 5'],
      datasets: [
        {
          label: 'Manager Rating Attrition %',
          data: ratingDistributions.managerRating.map((b) =>
            Number(b.attritionRate.toFixed(2))
          ),
          backgroundColor: '#a855f7',
          borderRadius: 5,
        },
        {
          label: 'Performance Rating Attrition %',
          data: ratingDistributions.performanceRating.map((b) =>
            Number(b.attritionRate.toFixed(2))
          ),
          backgroundColor: '#38bdf8',
          borderRadius: 5,
        },
      ],
    }),
    [ratingDistributions]
  );

  // #9 Years-Since-Promotion vs Attrition Visualization
  const promoData = useMemo(
    () => ({
      labels: promotionBuckets.map((p) => p.bucket),
      datasets: [
        {
          label: 'Attrition Rate (%)',
          data: promotionBuckets.map((p) => Number(p.attritionRate.toFixed(2))),
          backgroundColor: promotionBuckets.map((p) =>
            p.attritionRate >= attritionRate ? '#a855f7' : '#3b82f6'
          ),
          borderRadius: 6,
          maxBarThickness: 50,
        },
      ],
    }),
    [promotionBuckets, attritionRate]
  );

  const promoOptions: ChartOptions<'bar'> = useMemo(() => {
    const maxVal = Math.max(35, ...promotionBuckets.map((p) => p.attritionRate));
    return {
      responsive: true,
      maintainAspectRatio: false,
      layout: { padding: { top: 24 } },
      plugins: {
        legend: { display: false },
        tooltip: {
          backgroundColor: '#091022',
          borderColor: 'rgba(148, 163, 184, 0.25)',
          borderWidth: 1,
          callbacks: {
            label: (ctx) => {
              const p = promotionBuckets[ctx.dataIndex];
              if (!p) return '';
              return [
                `Attrition Rate: ${p.attritionRate.toFixed(1)}%`,
                `Exits: ${p.exits} of ${p.headcount} employees`,
                `Avg CTC: ${p.avgCTC !== null ? `₹${p.avgCTC.toFixed(2)} Lakh` : 'N/A'}`,
              ];
            },
          },
        },
      },
      scales: {
        x: {
          grid: { display: false },
          ticks: { color: '#e2e8f0', font: { family: 'DM Sans', size: 11 } },
        },
        y: {
          beginAtZero: true,
          suggestedMax: Math.ceil((maxVal + 10) / 10) * 10,
          grid: { color: 'rgba(148, 163, 184, 0.1)' },
          ticks: {
            color: '#94a3b8',
            font: { family: 'JetBrains Mono', size: 11 },
            callback: (v) => `${v}%`,
          },
        },
      },
    };
  }, [promotionBuckets]);

  // #10 High Performer Attrition Comparison Chart
  const hpChartData = useMemo(
    () => ({
      labels: [
        'High Performers (4–5)',
        'Standard Performers (1–3)',
        'HP + Overtime Yes',
        'HP + Overtime No',
      ],
      datasets: [
        {
          label: 'Attrition Rate (%)',
          data: [
            Number(highPerformerStats.highPerformerRate.toFixed(2)),
            Number(highPerformerStats.otherPerformersRate.toFixed(2)),
            Number((highPerformerStats.overtimeYesRate ?? 0).toFixed(2)),
            Number((highPerformerStats.overtimeNoRate ?? 0).toFixed(2)),
          ],
          backgroundColor: ['#a855f7', '#3b82f6', '#ec4899', '#14b8a6'],
          borderRadius: 6,
          maxBarThickness: 48,
        },
      ],
    }),
    [highPerformerStats]
  );

  const hpChartOptions: ChartOptions<'bar'> = useMemo(() => {
    const vals = [
      highPerformerStats.highPerformerRate,
      highPerformerStats.otherPerformersRate,
      highPerformerStats.overtimeYesRate ?? 0,
      highPerformerStats.overtimeNoRate ?? 0,
    ];
    const maxVal = Math.max(40, ...vals);
    return {
      responsive: true,
      maintainAspectRatio: false,
      layout: { padding: { top: 24 } },
      plugins: {
        legend: { display: false },
        tooltip: {
          backgroundColor: '#091022',
          borderColor: 'rgba(148, 163, 184, 0.25)',
          borderWidth: 1,
          callbacks: {
            label: (ctx) => `Attrition Rate: ${Number(ctx.raw).toFixed(1)}%`,
          },
        },
      },
      scales: {
        x: {
          grid: { display: false },
          ticks: { color: '#e2e8f0', font: { family: 'DM Sans', size: 11 } },
        },
        y: {
          beginAtZero: true,
          suggestedMax: Math.ceil((maxVal + 10) / 10) * 10,
          grid: { color: 'rgba(148, 163, 184, 0.1)' },
          ticks: {
            color: '#94a3b8',
            font: { family: 'JetBrains Mono', size: 11 },
            callback: (v) => `${v}%`,
          },
        },
      },
    };
  }, [highPerformerStats]);

  const heatmapCategories =
    heatmapDimension === 'department'
      ? locationHeatmap.departments
      : locationHeatmap.jobLevels;
  const heatmapCells =
    heatmapDimension === 'department'
      ? locationHeatmap.deptCells
      : locationHeatmap.levelCells;

  const tabs: Array<{ id: AnalyticsTab; label: string; icon: React.ElementType }> = [
    { id: '3d', label: '3D Spatial Explorer', icon: Box },
    { id: 'org', label: 'Org & Geo Matrix', icon: MapPin },
    { id: 'drivers', label: 'Workload & Drivers', icon: Clock3 },
    { id: 'talent', label: 'Talent & Performance', icon: Award },
    { id: 'all', label: 'All 10 Visuals', icon: Layers },
  ];

  const show3D = activeTab === '3d' || activeTab === 'all';
  const showOrg = activeTab === 'org' || activeTab === 'all';
  const showDrivers = activeTab === 'drivers' || activeTab === 'all';
  const showTalent = activeTab === 'talent' || activeTab === 'all';

  return (
    <section
      id="advanced-analytics"
      aria-label="Advanced HR Analytics Suite"
      className="space-y-5"
    >
      {/* Section Header & Clean Tab Navigation */}
      <div className="glass-panel rounded-xl p-4 sm:p-5 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2 text-xs font-medium text-teal-300">
            <TrendingUp className="w-4 h-4" />
            <span>Interactive Analytics Workbench</span>
            <span aria-hidden="true">·</span>
            <span className="text-slate-400">10 Multi-Dimensional Views</span>
          </div>
          <h2 className="mt-1 text-xl font-bold font-display text-white tracking-tight">
            Advanced Attrition &amp; 3D Workforce Diagnostics
          </h2>
        </div>

        <div
          role="tablist"
          aria-label="Advanced analytics views"
          className="flex flex-wrap items-center gap-1.5 p-1 bg-slate-950/70 border border-slate-800 rounded-xl"
        >
          {tabs.map((tab) => {
            const Icon = tab.icon;
            const isActive = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                role="tab"
                type="button"
                aria-selected={isActive}
                onClick={() => setActiveTab(tab.id)}
                className={`inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  isActive
                    ? 'bg-gradient-to-r from-teal-500/25 to-sky-500/20 text-white border border-teal-400/40'
                    : 'text-slate-400 hover:text-slate-200 border border-transparent'
                }`}
              >
                <Icon className="w-3.5 h-3.5" aria-hidden="true" />
                {tab.label}
              </button>
            );
          })}
        </div>
      </div>

      {/* TAB 1: 3D SPATIAL EXPLORER (#1 & #2) */}
      {show3D && <Plotly3DVisuals analytics={analytics} />}

      {/* TAB 2: ORG & GEO MATRIX (#3, #4, #5) */}
      {showOrg && (
        <div className="space-y-5">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
            {/* #3 Department Attrition Comparison Bar Chart */}
            <div className="lg:col-span-7 glass-panel rounded-xl p-5 flex flex-col">
              <div className="flex items-start justify-between gap-2 mb-4">
                <div>
                  <div className="flex items-center gap-2 text-xs font-medium text-sky-300">
                    <BarChart3 className="w-3.5 h-3.5" />
                    <span>Headcount Composition</span>
                  </div>
                  <h3 className="text-base font-semibold text-white mt-0.5">
                    Department Attrition Comparison (Retained vs Exited)
                  </h3>
                </div>
                <span className="text-xs font-mono-tabular text-slate-400 whitespace-nowrap">
                  Overall: {attritionRate.toFixed(1)}%
                </span>
              </div>

              {departmentStats.length === 0 ? (
                <div className="h-[270px] flex items-center justify-center text-sm text-slate-400 border border-dashed border-slate-700 rounded-lg">
                  No department records in selection.
                </div>
              ) : (
                <div className="h-[270px] relative">
                  <Bar data={deptCompareData} options={deptCompareOptions} />
                </div>
              )}
            </div>

            {/* #5 Voluntary vs Involuntary Exits Doughnut Chart */}
            <div className="lg:col-span-5 glass-panel rounded-xl p-5 flex flex-col justify-between">
              <div className="flex items-start justify-between gap-2 mb-3">
                <div>
                  <div className="flex items-center gap-2 text-xs font-medium text-violet-300">
                    <Layers className="w-3.5 h-3.5" />
                    <span>Exit Classification</span>
                  </div>
                  <h3 className="text-base font-semibold text-white mt-0.5">
                    Voluntary vs Involuntary Exits
                  </h3>
                </div>
                <span className="text-xs font-mono-tabular text-slate-400 whitespace-nowrap">
                  {totalExits} exits
                </span>
              </div>

              {totalExits === 0 ? (
                <div className="h-[240px] flex items-center justify-center text-sm text-slate-400 border border-dashed border-slate-700 rounded-lg">
                  0 exits recorded in active selection.
                </div>
              ) : (
                <>
                  <div className="relative h-[185px] flex items-center justify-center">
                    <Doughnut data={exitTypeData} options={exitTypeOptions} />
                    <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center">
                      <span className="text-2xl font-bold font-display tabular-nums text-white">
                        {safePct(voluntaryExits, totalExits).toFixed(0)}%
                      </span>
                      <span className="text-[11px] text-slate-400">Voluntary</span>
                    </div>
                  </div>

                  <div className="mt-4 pt-3 border-t border-slate-800 grid grid-cols-2 gap-3 text-xs">
                    <div className="bg-slate-900/60 border border-slate-800 rounded-lg p-3">
                      <div className="flex items-center gap-2 text-slate-300">
                        <span className="w-2.5 h-2.5 rounded-xs bg-[#14b8a6]" />
                        <span>Voluntary</span>
                      </div>
                      <div className="mt-1 font-mono-tabular text-lg font-bold text-white">
                        {voluntaryExits}{' '}
                        <span className="text-xs font-normal text-teal-300">
                          ({safePct(voluntaryExits, totalExits).toFixed(1)}%)
                        </span>
                      </div>
                    </div>

                    <div className="bg-slate-900/60 border border-slate-800 rounded-lg p-3">
                      <div className="flex items-center gap-2 text-slate-300">
                        <span className="w-2.5 h-2.5 rounded-xs bg-[#8b5cf6]" />
                        <span>Involuntary</span>
                      </div>
                      <div className="mt-1 font-mono-tabular text-lg font-bold text-white">
                        {involuntaryExits}{' '}
                        <span className="text-xs font-normal text-violet-300">
                          ({safePct(involuntaryExits, totalExits).toFixed(1)}%)
                        </span>
                      </div>
                    </div>
                  </div>
                </>
              )}
            </div>
          </div>

          {/* #4 Location-Wise Attrition Heatmap */}
          <div className="glass-panel rounded-xl p-5">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-4">
              <div>
                <div className="flex items-center gap-2 text-xs font-medium text-teal-300">
                  <Grid2X2 className="w-3.5 h-3.5" />
                  <span>Geographic Risk Matrix</span>
                </div>
                <h3 className="text-base font-semibold text-white mt-0.5">
                  Location-Wise Attrition Heatmap
                </h3>
                <p className="text-xs text-slate-400 mt-0.5">
                  Attrition rate (%) and exit/headcount ratios across office hubs
                </p>
              </div>

              <div className="flex items-center gap-1 p-1 bg-slate-950/70 border border-slate-800 rounded-lg shrink-0">
                <button
                  type="button"
                  onClick={() => setHeatmapDimension('department')}
                  className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap cursor-pointer ${
                    heatmapDimension === 'department'
                      ? 'bg-teal-500/25 text-white border border-teal-400/40'
                      : 'text-slate-400 hover:text-slate-200 border border-transparent'
                  }`}
                >
                  By Department
                </button>
                <button
                  type="button"
                  onClick={() => setHeatmapDimension('jobLevel')}
                  className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap cursor-pointer ${
                    heatmapDimension === 'jobLevel'
                      ? 'bg-teal-500/25 text-white border border-teal-400/40'
                      : 'text-slate-400 hover:text-slate-200 border border-transparent'
                  }`}
                >
                  By Job Level
                </button>
              </div>
            </div>

            {locationHeatmap.locations.length === 0 || heatmapCategories.length === 0 ? (
              <div className="p-8 text-center text-sm text-slate-400 border border-dashed border-slate-700 rounded-lg">
                No location matrix data available for the current selection.
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full border-separate border-spacing-1.5 text-xs">
                  <thead>
                    <tr>
                      <th className="text-left py-2 px-3 text-slate-400 font-semibold whitespace-nowrap">
                        Location
                      </th>
                      {heatmapCategories.map((cat) => (
                        <th
                          key={cat}
                          className="text-center py-2 px-2 text-slate-300 font-semibold whitespace-nowrap"
                        >
                          {cat}
                        </th>
                      ))}
                    </tr>
                  </thead>
                  <tbody>
                    {locationHeatmap.locations.map((loc) => (
                      <tr key={loc}>
                        <td className="py-2 px-3 font-medium text-white whitespace-nowrap bg-slate-900/60 rounded-lg border border-slate-800/80">
                          {loc}
                        </td>
                        {heatmapCategories.map((cat) => {
                          const cell = heatmapCells.find(
                            (c) => c.location === loc && c.category === cat
                          );
                          const headcount = cell?.headcount ?? 0;
                          const exits = cell?.exits ?? 0;
                          const rate = cell?.attritionRate ?? 0;
                          return (
                            <td
                              key={`${loc}-${cat}`}
                              title={
                                headcount > 0
                                  ? `${loc} · ${cat}: ${rate.toFixed(1)}% (${exits}/${headcount} exits)`
                                  : `${loc} · ${cat}: No records`
                              }
                              className={`py-2.5 px-2.5 text-center rounded-lg border transition-transform hover:scale-[1.02] ${heatmapCellStyle(
                                rate,
                                headcount
                              )}`}
                            >
                              {headcount === 0 ? (
                                <span className="font-mono-tabular text-[11px]">—</span>
                              ) : (
                                <div>
                                  <div className="font-mono-tabular font-bold text-sm">
                                    {rate.toFixed(1)}%
                                  </div>
                                  <div className="font-mono-tabular text-[10px] opacity-80">
                                    {exits}/{headcount}
                                  </div>
                                </div>
                              )}
                            </td>
                          );
                        })}
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </div>
      )}

      {/* TAB 3: WORKLOAD & DRIVERS (#6, #7, #9) */}
      {showDrivers && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
          {/* #6 Overtime vs Non-Overtime Attrition Comparison */}
          <div className="lg:col-span-4 glass-panel rounded-xl p-5 flex flex-col justify-between">
            <div>
              <div className="flex items-start justify-between gap-2 mb-3">
                <div>
                  <h3 className="text-base font-semibold text-white">
                    Overtime vs Non-Overtime Attrition
                  </h3>
                  <p className="text-xs text-slate-400 mt-0.5">
                    Observed workload impact on exit rates
                  </p>
                </div>
                <span className="text-xs font-mono-tabular text-violet-300 whitespace-nowrap">
                  {overtimeSplit.rateGapPp >= 0 ? '+' : ''}
                  {overtimeSplit.rateGapPp.toFixed(1)} pp
                </span>
              </div>

              <div className="h-[225px] relative">
                <Bar
                  data={overtimeChartData}
                  options={overtimeChartOptions}
                  plugins={[barValueLabelPlugin]}
                />
              </div>
            </div>

            <div className="mt-4 pt-3 border-t border-slate-800 grid grid-cols-2 gap-3 text-xs">
              <div>
                <div className="text-slate-400">Overtime = Yes</div>
                <div className="font-mono-tabular font-semibold text-white mt-0.5">
                  {overtimeSplit.overtimeYesExits}/{overtimeSplit.overtimeYesCount} exited
                </div>
              </div>
              <div>
                <div className="text-slate-400">Overtime = No</div>
                <div className="font-mono-tabular font-semibold text-white mt-0.5">
                  {overtimeSplit.overtimeNoExits}/{overtimeSplit.overtimeNoCount} exited
                </div>
              </div>
            </div>
          </div>

          {/* #7 Satisfaction & Work-Life Balance Comparison Charts */}
          <div className="lg:col-span-4 glass-panel rounded-xl p-5 flex flex-col justify-between">
            <div>
              <div className="mb-3">
                <h3 className="text-base font-semibold text-white">
                  Satisfaction &amp; Work-Life Balance
                </h3>
                <p className="text-xs text-slate-400 mt-0.5">
                  Attrition rate across survey scores 1 (Low) to 5 (High)
                </p>
              </div>
              <div className="h-[245px] relative">
                <Bar
                  data={satWlbData}
                  options={ratingChartOptions(
                    ratingDistributions.jobSatisfaction,
                    ratingDistributions.workLifeBalance,
                    'Job Satisfaction',
                    'Work-Life Balance'
                  )}
                />
              </div>
            </div>

            <div className="mt-3 pt-3 border-t border-slate-800 flex items-center justify-between text-xs text-slate-400">
              <span>
                Sat avg L/R:{' '}
                <strong className="font-mono-tabular text-sky-300">
                  {fmtNum(factorComparisons.find((f) => f.key === 'Job_Satisfaction')?.leaverMean)} /{' '}
                  {fmtNum(factorComparisons.find((f) => f.key === 'Job_Satisfaction')?.retainedMean)}
                </strong>
              </span>
              <span>
                WLB avg L/R:{' '}
                <strong className="font-mono-tabular text-teal-300">
                  {fmtNum(factorComparisons.find((f) => f.key === 'Work_Life_Balance')?.leaverMean)} /{' '}
                  {fmtNum(factorComparisons.find((f) => f.key === 'Work_Life_Balance')?.retainedMean)}
                </strong>
              </span>
            </div>
          </div>

          {/* #9 Years-Since-Promotion vs Attrition Visualization */}
          <div className="lg:col-span-4 glass-panel rounded-xl p-5 flex flex-col justify-between">
            <div>
              <div className="mb-3">
                <h3 className="text-base font-semibold text-white">
                  Years Since Promotion vs Attrition
                </h3>
                <p className="text-xs text-slate-400 mt-0.5">
                  Exit rate across promotion wait intervals
                </p>
              </div>
              <div className="h-[245px] relative">
                <Bar
                  data={promoData}
                  options={promoOptions}
                  plugins={[barValueLabelPlugin]}
                />
              </div>
            </div>

            <div className="mt-3 pt-3 border-t border-slate-800 flex items-center justify-between text-xs text-slate-400">
              <span>Leaver avg wait</span>
              <span className="font-mono-tabular font-semibold text-white">
                {fmtNum(
                  factorComparisons.find((f) => f.key === 'Years_Since_Promotion')?.leaverMean
                )}{' '}
                yrs (Retained:{' '}
                {fmtNum(
                  factorComparisons.find((f) => f.key === 'Years_Since_Promotion')?.retainedMean
                )}{' '}
                yrs)
              </span>
            </div>
          </div>
        </div>
      )}

      {/* TAB 4: TALENT & LEADERSHIP (#8, #10 + 7-Factor Matrix) */}
      {showTalent && (
        <div className="space-y-5">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
            {/* #8 Manager-Rating & Performance-Rating Analysis */}
            <div className="lg:col-span-6 glass-panel rounded-xl p-5 flex flex-col justify-between">
              <div>
                <div className="mb-3">
                  <h3 className="text-base font-semibold text-white">
                    Manager Rating &amp; Performance Rating Analysis
                  </h3>
                  <p className="text-xs text-slate-400 mt-0.5">
                    Attrition rate (%) across Manager and Performance evaluation scores (1–5)
                  </p>
                </div>

                <div className="h-[250px] relative">
                  <Bar
                    data={mgrPerfData}
                    options={ratingChartOptions(
                      ratingDistributions.managerRating,
                      ratingDistributions.performanceRating,
                      'Manager Rating',
                      'Performance Rating'
                    )}
                  />
                </div>
              </div>

              <div className="mt-3 pt-3 border-t border-slate-800 flex flex-wrap items-center justify-between gap-2 text-xs text-slate-400">
                <span>
                  Manager Rating ≤2 attrition:{' '}
                  <strong className="font-mono-tabular text-violet-300">
                    {fmtPct(
                      factorComparisons.find((f) => f.key === 'Manager_Rating')
                        ?.lowBandAttritionRate,
                      1
                    )}
                  </strong>
                </span>
                <span>
                  Manager Rating ≥4 attrition:{' '}
                  <strong className="font-mono-tabular text-teal-300">
                    {fmtPct(
                      factorComparisons.find((f) => f.key === 'Manager_Rating')
                        ?.highBandAttritionRate,
                      1
                    )}
                  </strong>
                </span>
              </div>
            </div>

            {/* #10 High-Performer Attrition Analysis (Ratings 4 & 5) */}
            <div className="lg:col-span-6 glass-panel rounded-xl p-5 flex flex-col justify-between">
              <div>
                <div className="flex items-start justify-between gap-2 mb-3">
                  <div>
                    <h3 className="text-base font-semibold text-white">
                      High-Performer Attrition Spotlight (Ratings 4 &amp; 5)
                    </h3>
                    <p className="text-xs text-slate-400 mt-0.5">
                      Top-rated cohort attrition rate and overtime exposure
                    </p>
                  </div>
                  <span className="font-mono-tabular text-xs text-violet-300 whitespace-nowrap">
                    {highPerformerStats.highPerformerExits}/
                    {highPerformerStats.totalHighPerformers} exits
                  </span>
                </div>

                {highPerformerStats.totalHighPerformers === 0 ? (
                  <div className="h-[220px] flex items-center justify-center text-sm text-slate-400 border border-dashed border-slate-700 rounded-lg">
                    No Rating 4 or 5 employees in the active filter selection.
                  </div>
                ) : (
                  <div className="h-[215px] relative">
                    <Bar
                      data={hpChartData}
                      options={hpChartOptions}
                      plugins={[barValueLabelPlugin]}
                    />
                  </div>
                )}
              </div>

              <div className="mt-3 pt-3 border-t border-slate-800 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs text-slate-400">
                <div>
                  <span className="text-slate-300 font-medium">Top HP Exit Reasons: </span>
                  {highPerformerStats.topReasons.length > 0
                    ? highPerformerStats.topReasons
                        .map((r) => `${r.reason} (${r.count})`)
                        .join(' · ')
                    : 'None'}
                </div>
                <span className="font-mono-tabular text-sky-300 shrink-0">
                  HP CTC L/R: ₹{fmtNum(highPerformerStats.avgCTCLeavers, 2)}L / ₹
                  {fmtNum(highPerformerStats.avgCTCRetained, 2)}L
                </span>
              </div>
            </div>
          </div>

          {/* 7-Factor Leaver vs Retained Association Matrix */}
          <div className="glass-panel rounded-xl overflow-hidden">
            <div className="px-5 py-4 border-b border-slate-800 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
              <div>
                <h3 className="text-base font-semibold text-white">
                  Workplace Factor Associations (Leavers vs Retained)
                </h3>
                <p className="text-xs text-slate-400 mt-0.5">
                  Empirical averages across satisfaction, work-life balance, manager rating, CTC, tenure, promotion wait, and performance
                </p>
              </div>
              <span className="text-xs text-slate-400 whitespace-nowrap">
                Associations only · Not causal proof
              </span>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="bg-slate-900/70 border-b border-slate-800 text-[11px] font-semibold text-slate-300">
                    <th className="py-3 px-5">Workplace Factor</th>
                    <th className="py-3 px-4 text-right">Leavers Avg</th>
                    <th className="py-3 px-4 text-right">Retained Avg</th>
                    <th className="py-3 px-4 text-right">Delta (L − R)</th>
                    <th className="py-3 px-4">Band Attrition Comparison</th>
                    <th className="py-3 px-5">Observed Association</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-800/70 text-xs">
                  {factorComparisons.map((factor) => {
                    const deltaFormatted =
                      factor.delta === null
                        ? 'N/A'
                        : `${factor.delta >= 0 ? '+' : ''}${factor.delta.toFixed(2)}`;
                    const isNegativeGap = factor.delta !== null && factor.delta < -0.05;
                    return (
                      <tr
                        key={factor.key}
                        className="hover:bg-slate-800/35 transition-colors"
                      >
                        <td className="py-3 px-5 font-medium text-white whitespace-nowrap">
                          {factor.label}
                        </td>
                        <td className="py-3 px-4 text-right font-mono-tabular text-slate-200">
                          {factor.leaverMean !== null
                            ? factor.leaverMean.toFixed(2)
                            : 'N/A'}
                        </td>
                        <td className="py-3 px-4 text-right font-mono-tabular text-slate-400">
                          {factor.retainedMean !== null
                            ? factor.retainedMean.toFixed(2)
                            : 'N/A'}
                        </td>
                        <td
                          className={`py-3 px-4 text-right font-mono-tabular font-semibold ${
                            isNegativeGap ? 'text-violet-300' : 'text-teal-300'
                          }`}
                        >
                          {deltaFormatted}
                        </td>
                        <td className="py-3 px-4 text-slate-300 whitespace-nowrap font-mono-tabular">
                          {factor.lowBandLabel && factor.highBandLabel ? (
                            <span>
                              {factor.lowBandLabel}:{' '}
                              <strong className="text-white">
                                {fmtPct(factor.lowBandAttritionRate, 1)}
                              </strong>
                              {' · '}
                              {factor.highBandLabel}:{' '}
                              <strong className="text-teal-300">
                                {fmtPct(factor.highBandAttritionRate, 1)}
                              </strong>
                            </span>
                          ) : (
                            '—'
                          )}
                        </td>
                        <td className="py-3 px-5 text-slate-300 min-w-[260px]">
                          {factor.associationNote}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}
    </section>
  );
};
