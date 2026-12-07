import React from 'react';
import { Users, UserMinus, Percent, Clock } from 'lucide-react';
import { DashboardAnalytics } from '../types/hr';
import { fmtNum } from '../utils/analytics';
import { useAnimatedNumber } from '../hooks/useAnimatedNumber';

interface KpiGridProps {
  analytics: DashboardAnalytics;
  totalDatasetCount: number;
}

export const KpiGrid: React.FC<KpiGridProps> = ({ analytics, totalDatasetCount }) => {
  const animatedHeadcount = useAnimatedNumber(analytics.headcount);
  const animatedExits = useAnimatedNumber(analytics.totalExits);
  const animatedRate = useAnimatedNumber(analytics.attritionRate);
  const animatedTenure = useAnimatedNumber(analytics.avgTenureLeavers);

  const selectionShare =
    totalDatasetCount > 0 ? (analytics.headcount / totalDatasetCount) * 100 : 0;

  const cards = [
    {
      label: 'Headcount',
      value:
        animatedHeadcount !== null
          ? Math.round(animatedHeadcount).toLocaleString()
          : '0',
      subtext:
        analytics.headcount === totalDatasetCount
          ? '100% of active workforce dataset'
          : `${selectionShare.toFixed(1)}% of ${totalDatasetCount.toLocaleString()} total records`,
      icon: Users,
      iconStyle: 'text-sky-300 bg-sky-500/15 border border-sky-400/25',
      glowStyle: 'from-sky-500/10 via-transparent to-transparent',
    },
    {
      label: 'Total Exits',
      value:
        animatedExits !== null
          ? Math.round(animatedExits).toLocaleString()
          : '0',
      subtext:
        analytics.totalExits > 0
          ? `${analytics.voluntaryExits} Voluntary · ${analytics.involuntaryExits} Involuntary`
          : '0 exits in current selection',
      icon: UserMinus,
      iconStyle: 'text-violet-300 bg-violet-500/15 border border-violet-400/25',
      glowStyle: 'from-violet-500/10 via-transparent to-transparent',
    },
    {
      label: 'Attrition Rate',
      value:
        animatedRate !== null ? `${animatedRate.toFixed(1)}%` : '0.0%',
      subtext: `${analytics.totalExits.toLocaleString()} exits / ${analytics.headcount.toLocaleString()} headcount`,
      icon: Percent,
      iconStyle: 'text-teal-300 bg-teal-500/15 border border-teal-400/25',
      glowStyle: 'from-teal-500/12 via-transparent to-transparent',
    },
    {
      label: 'Avg Tenure of Leavers',
      value:
        animatedTenure !== null
          ? `${animatedTenure.toFixed(2)} yrs`
          : 'N/A',
      subtext:
        analytics.avgTenureRetained !== null
          ? `Retained avg: ${fmtNum(analytics.avgTenureRetained, 2)} yrs`
          : 'No retained benchmark available',
      icon: Clock,
      iconStyle: 'text-cyan-300 bg-cyan-500/15 border border-cyan-400/25',
      glowStyle: 'from-cyan-500/10 via-transparent to-transparent',
    },
  ];

  return (
    <section
      aria-label="Core Attrition KPIs"
      className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4"
    >
      {cards.map((card) => {
        const Icon = card.icon;
        return (
          <div
            key={card.label}
            className="glass-panel glass-panel-hover relative overflow-hidden rounded-xl p-5 flex flex-col justify-between"
          >
            <div
              className={`pointer-events-none absolute inset-0 bg-gradient-to-br ${card.glowStyle}`}
              aria-hidden="true"
            />
            <div className="relative flex items-start justify-between gap-3">
              <span className="text-xs font-medium text-slate-300 tracking-wide">
                {card.label}
              </span>
              <span
                className={`w-8 h-8 rounded-lg flex items-center justify-center shrink-0 ${card.iconStyle}`}
                aria-hidden="true"
              >
                <Icon className="w-4 h-4" />
              </span>
            </div>
            <div className="relative mt-3">
              <div className="text-3xl font-bold text-white font-display tabular-nums tracking-tight">
                {card.value}
              </div>
              <p className="mt-1.5 text-xs text-slate-400 tabular-nums">
                {card.subtext}
              </p>
            </div>
          </div>
        );
      })}
    </section>
  );
};
