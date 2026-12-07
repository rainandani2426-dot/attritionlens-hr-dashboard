import React, { useMemo, useState } from 'react';
import { ChevronLeft, ChevronRight, Search, Shield } from 'lucide-react';
import { AggregatedCohortRow } from '../types/hr';

interface EmployeeExplorerProps {
  cohorts: AggregatedCohortRow[];
}

const PAGE_SIZE = 10;

export const EmployeeExplorer: React.FC<EmployeeExplorerProps> = ({ cohorts }) => {
  const [searchQuery, setSearchQuery] = useState('');
  const [page, setPage] = useState(1);

  const searched = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return cohorts;
    return cohorts.filter(
      (c) =>
        c.department.toLowerCase().includes(q) ||
        c.jobLevel.toLowerCase().includes(q) ||
        c.location.toLowerCase().includes(q) ||
        c.topExitReason.toLowerCase().includes(q)
    );
  }, [cohorts, searchQuery]);

  const totalPages = Math.max(1, Math.ceil(searched.length / PAGE_SIZE));
  const safePage = Math.min(page, totalPages);
  const pageRows = searched.slice((safePage - 1) * PAGE_SIZE, safePage * PAGE_SIZE);

  const handleSearchChange = (val: string) => {
    setSearchQuery(val);
    setPage(1);
  };

  return (
    <section
      id="cohorts"
      aria-label="Privacy-Safe Aggregated Cohort Summary"
      className="glass-panel rounded-xl overflow-hidden"
    >
      <div className="px-5 py-4 border-b border-slate-800 flex flex-col md:flex-row md:items-center justify-between gap-3">
        <div>
          <div className="flex items-center gap-2 text-xs font-medium text-teal-300">
            <Shield className="w-3.5 h-3.5" />
            <span>Privacy-Safe Aggregated View</span>
          </div>
          <h3 className="text-base font-semibold text-white mt-0.5">
            Department × Level × Location Cohort Breakdown
          </h3>
          <p className="text-xs text-slate-400 mt-0.5">
            Showing {searched.length.toLocaleString()} aggregated cohorts · Personal employee attributes are never exposed
          </p>
        </div>

        <div className="relative">
          <Search
            className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none"
            aria-hidden="true"
          />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => handleSearchChange(e.target.value)}
            placeholder="Filter dept, level, location, reason..."
            aria-label="Search aggregated cohorts"
            className="pl-8 pr-3 py-1.5 text-xs bg-slate-950/70 border border-slate-700 rounded-lg text-white placeholder:text-slate-500 focus:outline-none focus:ring-2 focus:ring-teal-500/40 focus:border-teal-400 w-64"
          />
        </div>
      </div>

      {pageRows.length === 0 ? (
        <div className="p-8 text-center text-sm text-slate-400">
          No aggregated cohorts match your current filters and search term.
        </div>
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-slate-900/70 border-b border-slate-800 text-[11px] font-semibold text-slate-300">
                <th className="py-2.5 px-4 whitespace-nowrap">Department</th>
                <th className="py-2.5 px-4 whitespace-nowrap">Job Level</th>
                <th className="py-2.5 px-4 whitespace-nowrap">Location</th>
                <th className="py-2.5 px-4 text-right whitespace-nowrap">Headcount</th>
                <th className="py-2.5 px-4 text-right whitespace-nowrap">Exits</th>
                <th className="py-2.5 px-4 text-right whitespace-nowrap">Attrition %</th>
                <th className="py-2.5 px-4 text-right whitespace-nowrap">Avg Tenure</th>
                <th className="py-2.5 px-4 text-right whitespace-nowrap">Avg CTC (₹L)</th>
                <th className="py-2.5 px-4 text-right whitespace-nowrap">OT Share</th>
                <th className="py-2.5 px-4 text-right whitespace-nowrap">Avg Sat</th>
                <th className="py-2.5 px-4 text-right whitespace-nowrap">Avg Mgr</th>
                <th className="py-2.5 px-4 whitespace-nowrap">Leading Exit Reason</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800/70 text-xs">
              {pageRows.map((row) => (
                <tr key={row.key} className="hover:bg-slate-800/35 transition-colors">
                  <td className="py-2.5 px-4 font-medium text-white whitespace-nowrap">
                    {row.department}
                  </td>
                  <td className="py-2.5 px-4 text-slate-300 whitespace-nowrap">
                    {row.jobLevel}
                  </td>
                  <td className="py-2.5 px-4 text-slate-300 whitespace-nowrap">
                    {row.location}
                  </td>
                  <td className="py-2.5 px-4 text-right font-mono-tabular text-slate-200">
                    {row.headcount}
                  </td>
                  <td className="py-2.5 px-4 text-right font-mono-tabular text-slate-200">
                    {row.exits}
                  </td>
                  <td
                    className={`py-2.5 px-4 text-right font-mono-tabular font-semibold ${
                      row.attritionRate >= 35
                        ? 'text-violet-300'
                        : row.attritionRate >= 25
                        ? 'text-sky-300'
                        : 'text-teal-300'
                    }`}
                  >
                    {row.attritionRate.toFixed(1)}%
                  </td>
                  <td className="py-2.5 px-4 text-right font-mono-tabular text-slate-300">
                    {row.avgTenure !== null ? `${row.avgTenure.toFixed(1)}y` : '—'}
                  </td>
                  <td className="py-2.5 px-4 text-right font-mono-tabular text-slate-300">
                    {row.avgCTC !== null ? row.avgCTC.toFixed(2) : '—'}
                  </td>
                  <td className="py-2.5 px-4 text-right font-mono-tabular text-slate-300">
                    {row.overtimeShare.toFixed(0)}%
                  </td>
                  <td className="py-2.5 px-4 text-right font-mono-tabular text-slate-300">
                    {row.avgSatisfaction !== null ? row.avgSatisfaction.toFixed(2) : '—'}
                  </td>
                  <td className="py-2.5 px-4 text-right font-mono-tabular text-slate-300">
                    {row.avgManagerRating !== null
                      ? row.avgManagerRating.toFixed(2)
                      : '—'}
                  </td>
                  <td className="py-2.5 px-4 text-slate-300 whitespace-nowrap">
                    {row.topExitReason}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {totalPages > 1 && (
        <div className="px-5 py-3 border-t border-slate-800 bg-slate-950/50 flex items-center justify-between text-xs text-slate-400">
          <span className="font-mono-tabular">
            Page {safePage} of {totalPages}
          </span>
          <div className="flex items-center gap-2">
            <button
              type="button"
              disabled={safePage <= 1}
              onClick={() => setPage((p) => Math.max(1, p - 1))}
              className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-md border border-slate-700 bg-slate-900 text-slate-200 hover:bg-slate-800 disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer"
            >
              <ChevronLeft className="w-3.5 h-3.5" />
              Prev
            </button>
            <button
              type="button"
              disabled={safePage >= totalPages}
              onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
              className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-md border border-slate-700 bg-slate-900 text-slate-200 hover:bg-slate-800 disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer"
            >
              Next
              <ChevronRight className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
      )}
    </section>
  );
};
