/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertCircle,
  ArrowLeft,
  Download,
  FileSpreadsheet,
  RotateCcw,
  Upload,
  X,
} from 'lucide-react';
import { BUNDLED_DATASET, OBSERVATION_PERIOD } from './data/dataset';
import { EmployeeRecord, FilterState } from './types/hr';
import {
  computeDashboardAnalytics,
  filterRecords,
  getFilterOptions,
} from './utils/analytics';
import {
  downloadBusinessStory,
  downloadFilteredCSV,
  parseUploadedDataset,
} from './utils/fileHandlers';
import { BrandMark } from './components/BrandMark';
import { LandingPage } from './components/LandingPage';
import { KpiGrid } from './components/KpiGrid';
import { AttritionCharts } from './components/AttritionCharts';
import { AdvancedAnalyticsSection } from './components/AdvancedAnalyticsSection';
import { StoryDeskSection } from './components/StoryDeskSection';
import { EmployeeExplorer } from './components/EmployeeExplorer';

const INITIAL_FILTERS: FilterState = {
  department: 'All',
  jobLevel: 'All',
  location: 'All',
};

type AppView = 'landing' | 'dashboard';

export default function App() {
  const [activeView, setActiveView] = useState<AppView>('landing');
  const [dataset, setDataset] = useState<EmployeeRecord[]>(BUNDLED_DATASET);
  const [datasetSourceName, setDatasetSourceName] = useState<string>(
    'HR_Attrition_Dataset.csv (Bundled)'
  );
  const [isCustomDataset, setIsCustomDataset] = useState(false);
  const [filters, setFilters] = useState<FilterState>(INITIAL_FILTERS);
  const [uploadStatus, setUploadStatus] = useState<{
    type: 'success' | 'error';
    message: string;
    warnings?: string[];
  } | null>(null);

  const fileInputRef = useRef<HTMLInputElement | null>(null);

  // Ensure landing page is always the default opening screen on initial load / refresh,
  // while supporting browser Back / Forward navigation cleanly.
  useEffect(() => {
    const baseUrl = window.location.pathname + window.location.search;
    window.history.replaceState({ view: 'landing' }, '', baseUrl);

    const handlePopState = (event: PopStateEvent) => {
      const stateView = (event.state as { view?: AppView } | null)?.view;
      if (stateView === 'dashboard' || window.location.hash === '#dashboard') {
        setActiveView('dashboard');
      } else {
        setActiveView('landing');
      }
    };

    window.addEventListener('popstate', handlePopState);
    return () => window.removeEventListener('popstate', handlePopState);
  }, []);

  const navigateToDashboard = () => {
    if (activeView !== 'dashboard') {
      window.history.pushState({ view: 'dashboard' }, '', '#dashboard');
      setActiveView('dashboard');
      window.scrollTo({ top: 0, behavior: 'auto' });
    }
  };

  const navigateToLanding = () => {
    if (activeView !== 'landing') {
      const baseUrl = window.location.pathname + window.location.search;
      window.history.pushState({ view: 'landing' }, '', baseUrl);
      setActiveView('landing');
      window.scrollTo({ top: 0, behavior: 'auto' });
    }
  };

  const filterOptions = useMemo(() => getFilterOptions(dataset), [dataset]);

  const filteredRecords = useMemo(
    () => filterRecords(dataset, filters),
    [dataset, filters]
  );

  const analytics = useMemo(
    () => computeDashboardAnalytics(filteredRecords, filters),
    [filteredRecords, filters]
  );

  const hasActiveFilters =
    filters.department !== 'All' ||
    filters.jobLevel !== 'All' ||
    filters.location !== 'All';

  const handleResetFilters = () => {
    setFilters(INITIAL_FILTERS);
  };

  const handleRestoreBundledDataset = () => {
    setDataset(BUNDLED_DATASET);
    setDatasetSourceName('HR_Attrition_Dataset.csv (Bundled)');
    setIsCustomDataset(false);
    setFilters(INITIAL_FILTERS);
    setUploadStatus({
      type: 'success',
      message: `Restored bundled dataset (${BUNDLED_DATASET.length.toLocaleString()} records).`,
    });
  };

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    e.target.value = '';

    try {
      const { records, warnings } = await parseUploadedDataset(file);
      setDataset(records);
      setDatasetSourceName(file.name);
      setIsCustomDataset(true);
      setFilters(INITIAL_FILTERS);
      setUploadStatus({
        type: 'success',
        message: `Loaded ${records.length.toLocaleString()} employee records from "${file.name}".`,
        warnings,
      });
    } catch (err) {
      setUploadStatus({
        type: 'error',
        message:
          err instanceof Error
            ? err.message
            : 'Unable to parse the selected Excel or CSV file.',
      });
    }
  };

  return activeView === 'landing' ? (
    <div key="landing-view" className="animate-view-enter">
      <LandingPage
        analytics={analytics}
        onExploreDashboard={navigateToDashboard}
      />
    </div>
  ) : (
    <div
      key="dashboard-view"
      className="min-h-screen text-slate-100 flex flex-col animate-view-enter"
    >
          {/* Top Navigation Bar (Strict 3-zone layout with consistent BrandMark) */}
          <header className="sticky top-0 z-30 bg-[#050a18]/85 backdrop-blur-md border-b border-slate-800/80">
            <div className="max-w-[1440px] mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-8">
              <button
                type="button"
                onClick={navigateToLanding}
                title="Return to AttritionLens Welcome Screen"
                className="inline-flex items-center gap-2.5 text-white whitespace-nowrap shrink-0 cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-teal-400 rounded-lg"
              >
                <BrandMark className="w-7 h-7" />
                <span className="font-display font-extrabold text-base sm:text-lg tracking-[0.08em] text-white">
                  ATTRITIONLENS
                </span>
              </button>

              <nav
                aria-label="Dashboard sections"
                className="hidden md:flex items-center gap-6 text-sm font-medium text-slate-400"
              >
                <a
                  href="#overview"
                  className="hover:text-teal-300 transition-colors whitespace-nowrap shrink-0"
                >
                  Overview
                </a>
                <a
                  href="#charts"
                  className="hover:text-teal-300 transition-colors whitespace-nowrap shrink-0"
                >
                  Core Charts
                </a>
                <a
                  href="#advanced-analytics"
                  className="hover:text-teal-300 transition-colors whitespace-nowrap shrink-0"
                >
                  Advanced Analytics
                </a>
                <a
                  href="#story-desk"
                  className="hover:text-teal-300 transition-colors whitespace-nowrap shrink-0"
                >
                  Story Desk
                </a>
                <a
                  href="#cohorts"
                  className="hover:text-teal-300 transition-colors whitespace-nowrap shrink-0"
                >
                  Cohorts
                </a>
              </nav>

              <div className="flex items-center shrink-0">
                <button
                  type="button"
                  onClick={() => downloadBusinessStory(analytics, filters)}
                  className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-gradient-to-r from-teal-500 to-sky-500 hover:from-teal-400 hover:to-sky-400 text-slate-950 text-xs font-bold transition-all whitespace-nowrap shrink-0 cursor-pointer"
                >
                  <Download className="w-3.5 h-3.5" />
                  Download Story
                </button>
              </div>
            </div>
          </header>

          <main className="flex-1 max-w-[1440px] w-full mx-auto px-4 sm:px-6 py-6 space-y-6">
            {/* Executive Workspace Title, Back-to-Home Control & Observation Period */}
            <section
              id="overview"
              className="flex flex-col lg:flex-row lg:items-end justify-between gap-4"
            >
              <div className="max-w-3xl">
                <div className="mb-3">
                  <button
                    type="button"
                    onClick={navigateToLanding}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-slate-900/80 hover:bg-slate-800 border border-slate-700/80 hover:border-teal-400/50 text-xs font-medium text-slate-200 transition-colors whitespace-nowrap cursor-pointer"
                  >
                    <ArrowLeft className="w-3.5 h-3.5 text-teal-300" />
                    Back to Home
                  </button>
                </div>
                <div className="flex flex-wrap items-center gap-2 text-xs text-slate-400">
                  <span className="font-medium text-teal-300">
                    Bennett University · BBA Semester 5 Business Storytelling
                  </span>
                  <span aria-hidden="true">·</span>
                  <span>Observation Period: {OBSERVATION_PERIOD}</span>
                </div>
                <h1 className="mt-1.5 text-2xl sm:text-3xl font-bold font-display tracking-tight text-white [text-wrap:balance]">
                  HR Attrition Story Desk
                </h1>
                <p className="mt-1 text-sm text-slate-400">
                  Multi-dimensional workforce attrition intelligence, 3D cohort exploration, and dynamic retention storytelling computed directly from {dataset.length.toLocaleString()} records.
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-2 text-xs text-slate-400 shrink-0">
                <FileSpreadsheet className="w-4 h-4 text-teal-300" aria-hidden="true" />
                <span>Source: {datasetSourceName}</span>
                {isCustomDataset && (
                  <>
                    <span aria-hidden="true">·</span>
                    <button
                      type="button"
                      onClick={handleRestoreBundledDataset}
                      className="font-medium text-violet-300 hover:text-violet-200 hover:underline cursor-pointer whitespace-nowrap"
                    >
                      Restore Bundled 1,200 Records
                    </button>
                  </>
                )}
              </div>
            </section>

            {/* Interactive Filter & Dataset Controls Bar */}
            <section
              aria-label="Filters and Data Actions"
              className="glass-panel rounded-xl p-4 flex flex-col xl:flex-row xl:items-end justify-between gap-4"
            >
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 flex-1">
                {/* Department Filter */}
                <div>
                  <label
                    htmlFor="filter-department"
                    className="block text-[11px] font-semibold text-slate-300 mb-1"
                  >
                    Department
                  </label>
                  <select
                    id="filter-department"
                    value={filters.department}
                    onChange={(e) =>
                      setFilters((prev) => ({ ...prev, department: e.target.value }))
                    }
                    className="w-full px-3 py-2 text-xs bg-slate-950/75 border border-slate-700 rounded-lg text-white font-medium focus:outline-none focus:ring-2 focus:ring-teal-500/40 focus:border-teal-400"
                  >
                    <option value="All">All Departments</option>
                    {filterOptions.departments.map((dept) => (
                      <option key={dept} value={dept}>
                        {dept}
                      </option>
                    ))}
                  </select>
                </div>

                {/* Job_Level Filter */}
                <div>
                  <label
                    htmlFor="filter-job-level"
                    className="block text-[11px] font-semibold text-slate-300 mb-1"
                  >
                    Job Level
                  </label>
                  <select
                    id="filter-job-level"
                    value={filters.jobLevel}
                    onChange={(e) =>
                      setFilters((prev) => ({ ...prev, jobLevel: e.target.value }))
                    }
                    className="w-full px-3 py-2 text-xs bg-slate-950/75 border border-slate-700 rounded-lg text-white font-medium focus:outline-none focus:ring-2 focus:ring-teal-500/40 focus:border-teal-400"
                  >
                    <option value="All">All Job Levels</option>
                    {filterOptions.jobLevels.map((lvl) => (
                      <option key={lvl} value={lvl}>
                        {lvl}
                      </option>
                    ))}
                  </select>
                </div>

                {/* Location Filter */}
                <div>
                  <label
                    htmlFor="filter-location"
                    className="block text-[11px] font-semibold text-slate-300 mb-1"
                  >
                    Location
                  </label>
                  <select
                    id="filter-location"
                    value={filters.location}
                    onChange={(e) =>
                      setFilters((prev) => ({ ...prev, location: e.target.value }))
                    }
                    className="w-full px-3 py-2 text-xs bg-slate-950/75 border border-slate-700 rounded-lg text-white font-medium focus:outline-none focus:ring-2 focus:ring-teal-500/40 focus:border-teal-400"
                  >
                    <option value="All">All Locations</option>
                    {filterOptions.locations.map((loc) => (
                      <option key={loc} value={loc}>
                        {loc}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              {/* Action Buttons */}
              <div className="flex flex-wrap items-center gap-2.5 shrink-0">
                <input
                  ref={fileInputRef}
                  type="file"
                  accept=".csv,.xlsx,.xls"
                  onChange={handleFileChange}
                  className="hidden"
                  aria-label="Upload Excel or CSV dataset"
                />
                <button
                  type="button"
                  onClick={() => fileInputRef.current?.click()}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg border border-slate-700 bg-slate-900/75 hover:bg-slate-800 text-slate-100 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                >
                  <Upload className="w-3.5 h-3.5 text-teal-400" />
                  Upload Excel / CSV
                </button>

                <button
                  type="button"
                  disabled={filteredRecords.length === 0}
                  onClick={() => downloadFilteredCSV(filteredRecords, filters)}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg border border-slate-700 bg-slate-900/75 hover:bg-slate-800 text-slate-100 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer"
                >
                  <Download className="w-3.5 h-3.5 text-violet-400" />
                  Download Filtered CSV
                </button>

                <button
                  type="button"
                  disabled={!hasActiveFilters}
                  onClick={handleResetFilters}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg border border-slate-700 bg-slate-950/75 hover:bg-slate-900 text-slate-300 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                  Reset Filters
                </button>
              </div>
            </section>

            {/* Upload Feedback Alert */}
            {uploadStatus && (
              <div
                role="status"
                className={`rounded-xl px-4 py-3 border flex items-start justify-between gap-3 text-xs ${
                  uploadStatus.type === 'error'
                    ? 'bg-red-950/60 border-red-500/40 text-red-100'
                    : 'bg-teal-950/50 border-teal-500/40 text-teal-100'
                }`}
              >
                <div className="space-y-1">
                  <p className="font-medium">{uploadStatus.message}</p>
                  {uploadStatus.warnings && uploadStatus.warnings.length > 0 && (
                    <p className="text-slate-300">{uploadStatus.warnings.join(' ')}</p>
                  )}
                </div>
                <button
                  type="button"
                  onClick={() => setUploadStatus(null)}
                  aria-label="Dismiss notification"
                  className="text-slate-400 hover:text-white p-0.5 cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            )}

            {/* Empty Selection Safety Notice */}
            {filteredRecords.length === 0 && (
              <div className="glass-panel rounded-xl p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4 border border-violet-500/35">
                <div className="flex items-start gap-3">
                  <AlertCircle className="w-5 h-5 text-violet-300 shrink-0 mt-0.5" />
                  <div>
                    <h2 className="text-sm font-semibold text-white">
                      No employees match the selected filters
                    </h2>
                    <p className="text-xs text-slate-300 mt-0.5">
                      The combination of Department ({filters.department}), Job Level ({filters.jobLevel}), and Location ({filters.location}) returned 0 records. All KPIs and charts have safely adjusted to zero-state.
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={handleResetFilters}
                  className="px-4 py-2 rounded-lg bg-teal-500 text-slate-950 text-xs font-bold hover:bg-teal-400 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                >
                  Reset Filters
                </button>
              </div>
            )}

            {/* 4 Glassmorphism Animated KPI Cards */}
            <KpiGrid analytics={analytics} totalDatasetCount={dataset.length} />

            {/* 3 Core Overview Charts */}
            <AttritionCharts analytics={analytics} />

            {/* Advanced Analytics Suite (Tabbed 10 Visualizations incl. 3D Plotly) */}
            <AdvancedAnalyticsSection analytics={analytics} />

            {/* Context · Insight · Recommended Action + 3 Measurable HR Retention Actions */}
            <StoryDeskSection
              analytics={analytics}
              filters={filters}
              onDownloadStory={() => downloadBusinessStory(analytics, filters)}
            />

            {/* Privacy-Safe Aggregated Cohort Breakdown */}
            <EmployeeExplorer cohorts={analytics.cohortSummaryRows} />
          </main>

          <footer className="border-t border-slate-800/80 bg-[#050a18]/80 mt-8">
            <div className="max-w-[1440px] mx-auto px-4 sm:px-6 py-5 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs text-slate-500">
              <div className="flex items-center gap-2 text-slate-300 font-display font-semibold tracking-wide">
                <BrandMark className="w-4 h-4" />
                <span>ATTRITIONLENS · HR Attrition Story Desk</span>
              </div>
              <span>
                Observation Period: {OBSERVATION_PERIOD} · Observed associations only
              </span>
            </div>
          </footer>
        </div>
  );
}
