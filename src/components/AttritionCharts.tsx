import React, { useMemo } from 'react';
import {
  Chart as ChartJS,
  ArcElement,
  BarElement,
  CategoryScale,
  LinearScale,
  PointElement,
  LineElement,
  Tooltip,
  Legend,
  Filler,
  ChartOptions,
  Plugin,
} from 'chart.js';
import { Bar, Doughnut } from 'react-chartjs-2';
import { DashboardAnalytics } from '../types/hr';

ChartJS.register(
  ArcElement,
  BarElement,
  CategoryScale,
  LinearScale,
  PointElement,
  LineElement,
  Tooltip,
  Legend,
  Filler
);

interface AttritionChartsProps {
  analytics: DashboardAnalytics;
}

export const barValueLabelPlugin: Plugin<'bar'> = {
  id: 'barValueLabelsDark',
  afterDatasetsDraw(chart) {
    const { ctx } = chart;
    const datasetMeta = chart.getDatasetMeta(0);
    if (!datasetMeta || datasetMeta.hidden) return;

    ctx.save();
    ctx.font = '600 11px "JetBrains Mono", monospace';
    ctx.fillStyle = '#e2e8f0';

    const isHorizontal = chart.options.indexAxis === 'y';

    datasetMeta.data.forEach((barElement, index) => {
      const rawValue = chart.data.datasets[0]?.data[index];
      if (typeof rawValue !== 'number') return;
      const label = `${rawValue.toFixed(1)}%`;

      if (isHorizontal) {
        ctx.textAlign = 'left';
        ctx.textBaseline = 'middle';
        ctx.fillText(label, barElement.x + 6, barElement.y);
      } else {
        ctx.textAlign = 'center';
        ctx.textBaseline = 'bottom';
        ctx.fillText(label, barElement.x, barElement.y - 5);
      }
    });

    ctx.restore();
  },
};

const DOUGHNUT_PALETTE = [
  '#14b8a6', // Teal
  '#3b82f6', // Electric Blue
  '#8b5cf6', // Purple
  '#06b6d4', // Cyan
  '#6366f1', // Indigo
  '#2dd4bf', // Soft Teal
  '#64748b', // Slate
];

export const AttritionCharts: React.FC<AttritionChartsProps> = ({ analytics }) => {
  const { departmentStats, exitReasons, jobLevelStats, totalExits } = analytics;

  const deptChartData = useMemo(() => {
    return {
      labels: departmentStats.map((d) => d.department),
      datasets: [
        {
          label: 'Attrition Rate (%)',
          data: departmentStats.map((d) => Number(d.attritionRate.toFixed(2))),
          backgroundColor: departmentStats.map((_, idx) =>
            idx === 0 ? '#14b8a6' : idx === 1 ? '#3b82f6' : 'rgba(56, 189, 248, 0.55)'
          ),
          borderRadius: 6,
          barThickness: 22,
        },
      ],
    };
  }, [departmentStats]);

  const deptChartOptions: ChartOptions<'bar'> = useMemo(() => {
    const maxRate = Math.max(35, ...departmentStats.map((d) => d.attritionRate));
    return {
      indexAxis: 'y',
      responsive: true,
      maintainAspectRatio: false,
      layout: {
        padding: { right: 50, top: 4, bottom: 4, left: 4 },
      },
      plugins: {
        legend: { display: false },
        tooltip: {
          backgroundColor: '#091022',
          borderColor: 'rgba(148, 163, 184, 0.25)',
          borderWidth: 1,
          titleColor: '#f8fafc',
          bodyColor: '#cbd5e1',
          titleFont: { family: 'Plus Jakarta Sans', size: 12, weight: 'bold' },
          bodyFont: { family: 'DM Sans', size: 12 },
          padding: 10,
          callbacks: {
            label: (ctx) => {
              const item = departmentStats[ctx.dataIndex];
              if (!item) return '';
              return [
                `Attrition Rate: ${item.attritionRate.toFixed(1)}%`,
                `Exits: ${item.exits} of ${item.headcount} employees`,
                `Voluntary: ${item.voluntaryExits} | Involuntary: ${item.involuntaryExits}`,
              ];
            },
          },
        },
      },
      scales: {
        x: {
          beginAtZero: true,
          suggestedMax: Math.ceil((maxRate + 8) / 10) * 10,
          grid: { color: 'rgba(148, 163, 184, 0.1)' },
          ticks: {
            color: '#94a3b8',
            font: { family: 'JetBrains Mono', size: 11 },
            callback: (value) => `${value}%`,
          },
        },
        y: {
          grid: { display: false },
          ticks: {
            color: '#e2e8f0',
            font: { family: 'DM Sans', size: 12, weight: 500 },
          },
        },
      },
    };
  }, [departmentStats]);

  const reasonChartData = useMemo(() => {
    return {
      labels: exitReasons.map((r) => r.reason),
      datasets: [
        {
          data: exitReasons.map((r) => r.count),
          backgroundColor: exitReasons.map(
            (_, i) => DOUGHNUT_PALETTE[i % DOUGHNUT_PALETTE.length]
          ),
          borderColor: '#0b1326',
          borderWidth: 2,
          hoverOffset: 6,
        },
      ],
    };
  }, [exitReasons]);

  const reasonChartOptions: ChartOptions<'doughnut'> = useMemo(() => {
    return {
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
          titleFont: { family: 'Plus Jakarta Sans', size: 12, weight: 'bold' },
          bodyFont: { family: 'DM Sans', size: 12 },
          padding: 10,
          callbacks: {
            label: (ctx) => {
              const item = exitReasons[ctx.dataIndex];
              if (!item) return '';
              return ` ${item.count} exits (${item.shareOfExits.toFixed(1)}%)`;
            },
          },
        },
      },
    };
  }, [exitReasons]);

  const levelChartData = useMemo(() => {
    return {
      labels: jobLevelStats.map((l) => l.jobLevel),
      datasets: [
        {
          label: 'Attrition Rate (%)',
          data: jobLevelStats.map((l) => Number(l.attritionRate.toFixed(2))),
          backgroundColor: jobLevelStats.map((_, idx) =>
            idx === 0 ? '#8b5cf6' : idx === 1 ? '#14b8a6' : '#3b82f6'
          ),
          borderRadius: 6,
          maxBarThickness: 54,
        },
      ],
    };
  }, [jobLevelStats]);

  const levelChartOptions: ChartOptions<'bar'> = useMemo(() => {
    const maxRate = Math.max(35, ...jobLevelStats.map((l) => l.attritionRate));
    return {
      responsive: true,
      maintainAspectRatio: false,
      layout: {
        padding: { top: 24, right: 8, left: 8 },
      },
      plugins: {
        legend: { display: false },
        tooltip: {
          backgroundColor: '#091022',
          borderColor: 'rgba(148, 163, 184, 0.25)',
          borderWidth: 1,
          titleColor: '#f8fafc',
          bodyColor: '#cbd5e1',
          titleFont: { family: 'Plus Jakarta Sans', size: 12, weight: 'bold' },
          bodyFont: { family: 'DM Sans', size: 12 },
          padding: 10,
          callbacks: {
            label: (ctx) => {
              const item = jobLevelStats[ctx.dataIndex];
              if (!item) return '';
              return [
                `Attrition Rate: ${item.attritionRate.toFixed(1)}%`,
                `Exits: ${item.exits} of ${item.headcount} employees`,
                `Avg CTC: ${item.avgCTC !== null ? `₹${item.avgCTC.toFixed(2)} Lakh` : 'N/A'}`,
              ];
            },
          },
        },
      },
      scales: {
        y: {
          beginAtZero: true,
          suggestedMax: Math.ceil((maxRate + 10) / 10) * 10,
          grid: { color: 'rgba(148, 163, 184, 0.1)' },
          ticks: {
            color: '#94a3b8',
            font: { family: 'JetBrains Mono', size: 11 },
            callback: (value) => `${value}%`,
          },
        },
        x: {
          grid: { display: false },
          ticks: {
            color: '#e2e8f0',
            font: { family: 'DM Sans', size: 12, weight: 500 },
          },
        },
      },
    };
  }, [jobLevelStats]);

  return (
    <section
      id="charts"
      aria-label="Core Attrition Overview Charts"
      className="grid grid-cols-1 lg:grid-cols-12 gap-5"
    >
      {/* Chart 1: Department-wise Attrition Rate Bar Chart */}
      <div className="lg:col-span-4 glass-panel rounded-xl p-5 flex flex-col">
        <div className="flex items-start justify-between gap-2 mb-4">
          <div>
            <h3 className="text-base font-semibold text-white">
              Department-wise Attrition Rate
            </h3>
            <p className="text-xs text-slate-400 mt-0.5">
              Exit percentage across active business units
            </p>
          </div>
          <span className="text-xs font-mono-tabular text-teal-300 whitespace-nowrap">
            {departmentStats.length} depts
          </span>
        </div>

        {departmentStats.length === 0 ? (
          <div className="flex-1 min-h-[260px] flex items-center justify-center text-sm text-slate-400 border border-dashed border-slate-700 rounded-lg">
            No department data in current selection.
          </div>
        ) : (
          <div className="flex-1 min-h-[265px] relative">
            <Bar
              data={deptChartData}
              options={deptChartOptions}
              plugins={[barValueLabelPlugin]}
            />
          </div>
        )}
      </div>

      {/* Chart 2: Exit Reasons Doughnut Chart */}
      <div className="lg:col-span-4 glass-panel rounded-xl p-5 flex flex-col">
        <div className="flex items-start justify-between gap-2 mb-4">
          <div>
            <h3 className="text-base font-semibold text-white">
              Exit Reasons Breakdown
            </h3>
            <p className="text-xs text-slate-400 mt-0.5">
              Share of recorded departures by primary reason
            </p>
          </div>
          <span className="text-xs font-mono-tabular text-sky-300 whitespace-nowrap">
            {totalExits} exits
          </span>
        </div>

        {exitReasons.length === 0 ? (
          <div className="flex-1 min-h-[260px] flex items-center justify-center text-sm text-slate-400 border border-dashed border-slate-700 rounded-lg text-center px-4">
            No exits recorded in the current selection.
          </div>
        ) : (
          <div className="flex flex-col gap-4 flex-1">
            <div className="relative h-[185px] w-full flex items-center justify-center">
              <Doughnut data={reasonChartData} options={reasonChartOptions} />
              <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center">
                <span className="text-2xl font-bold font-display tabular-nums text-white">
                  {totalExits}
                </span>
                <span className="text-[11px] text-slate-400">Total Exits</span>
              </div>
            </div>

            <div className="border-t border-slate-700/60 pt-3 space-y-1.5 max-h-[140px] overflow-y-auto pr-1">
              {exitReasons.map((item, idx) => (
                <div
                  key={item.reason}
                  className="flex items-center justify-between text-xs gap-2"
                >
                  <div className="flex items-center gap-2 min-w-0">
                    <span
                      className="w-2.5 h-2.5 rounded-sm shrink-0"
                      style={{
                        backgroundColor:
                          DOUGHNUT_PALETTE[idx % DOUGHNUT_PALETTE.length],
                      }}
                      aria-hidden="true"
                    />
                    <span className="text-slate-300 truncate">{item.reason}</span>
                  </div>
                  <div className="font-mono-tabular text-slate-400 shrink-0">
                    <span className="font-semibold text-white">{item.count}</span>
                    <span className="text-slate-500 ml-1.5">
                      ({item.shareOfExits.toFixed(1)}%)
                    </span>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>

      {/* Chart 3: Job-Level Attrition Chart */}
      <div className="lg:col-span-4 glass-panel rounded-xl p-5 flex flex-col">
        <div className="flex items-start justify-between gap-2 mb-4">
          <div>
            <h3 className="text-base font-semibold text-white">
              Job-Level Attrition Rate
            </h3>
            <p className="text-xs text-slate-400 mt-0.5">
              Turnover distribution from L1 Entry to L4 Senior Manager
            </p>
          </div>
          <span className="text-xs font-mono-tabular text-violet-300 whitespace-nowrap">
            {jobLevelStats.length} levels
          </span>
        </div>

        {jobLevelStats.length === 0 ? (
          <div className="flex-1 min-h-[260px] flex items-center justify-center text-sm text-slate-400 border border-dashed border-slate-700 rounded-lg">
            No job-level data in current selection.
          </div>
        ) : (
          <div className="flex flex-col flex-1 justify-between gap-3">
            <div className="h-[225px] relative">
              <Bar
                data={levelChartData}
                options={levelChartOptions}
                plugins={[barValueLabelPlugin]}
              />
            </div>

            <div className="border-t border-slate-700/60 pt-3 grid grid-cols-2 gap-x-4 gap-y-1.5 text-xs">
              {jobLevelStats.map((lvl) => (
                <div
                  key={lvl.jobLevel}
                  className="flex items-center justify-between gap-2"
                >
                  <span className="text-slate-400 truncate">{lvl.jobLevel}</span>
                  <span className="font-mono-tabular text-slate-200 shrink-0">
                    {lvl.exits}/{lvl.headcount}
                  </span>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>
    </section>
  );
};
