import React from 'react';
import { ArrowRight } from 'lucide-react';
import { DashboardAnalytics } from '../types/hr';
import { OBSERVATION_PERIOD } from '../data/dataset';
import { BrandMark } from './BrandMark';
import { OrbitalGlassSphere } from './OrbitalGlassSphere';

interface LandingPageProps {
  analytics: DashboardAnalytics;
  onExploreDashboard: () => void;
}

export const LandingPage: React.FC<LandingPageProps> = ({
  analytics,
  onExploreDashboard,
}) => {
  return (
    <div className="min-h-screen text-slate-100 flex flex-col relative overflow-x-hidden">
      {/* Top Navigation Bar (3-zone layout) */}
      <header className="sticky top-0 z-30 bg-[#050a18]/80 backdrop-blur-md border-b border-slate-800/70">
        <div className="max-w-[1360px] mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-6">
          {/* Zone 1: Brand Logo & Wordmark */}
          <a
            href="#top"
            className="inline-flex items-center gap-2.5 text-white whitespace-nowrap shrink-0 focus:outline-none focus-visible:ring-2 focus-visible:ring-teal-400 rounded-lg"
          >
            <BrandMark className="w-7 h-7" />
            <span className="font-display font-extrabold text-base sm:text-lg tracking-[0.08em] text-white">
              ATTRITIONLENS
            </span>
          </a>

          {/* Zone 2: Navigation Links */}
          <nav
            aria-label="Primary landing navigation"
            className="hidden md:flex items-center gap-8 text-sm font-medium text-slate-300"
          >
            <a
              href="#about"
              className="hover:text-teal-300 transition-colors whitespace-nowrap shrink-0"
            >
              About
            </a>
            <a
              href="#insights"
              className="hover:text-teal-300 transition-colors whitespace-nowrap shrink-0"
            >
              Insights
            </a>
            <button
              type="button"
              onClick={onExploreDashboard}
              className="hover:text-teal-300 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              Explore
            </button>
          </nav>

          {/* Zone 3: Single Primary Action */}
          <div className="flex items-center shrink-0">
            <button
              type="button"
              onClick={onExploreDashboard}
              className="group inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-slate-900/90 hover:bg-slate-800 border border-teal-400/35 hover:border-teal-300/70 text-teal-200 text-xs font-semibold transition-all whitespace-nowrap shrink-0 cursor-pointer"
            >
              <span>Explore Dashboard</span>
              <ArrowRight className="w-3.5 h-3.5 transition-transform duration-200 group-hover:translate-x-0.5" />
            </button>
          </div>
        </div>
      </header>

      <main id="top" className="flex-1">
        {/* Hero Section */}
        <section className="relative max-w-[1360px] mx-auto px-4 sm:px-6 pt-10 pb-16 md:pt-14 md:pb-24 min-h-[calc(100vh-4rem)] flex items-center">
          <div className="w-full grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-8 items-center">
            {/* Left Copy Column */}
            <div className="lg:col-span-6 space-y-6 text-center lg:text-left animate-fade-slide-up">
              <p className="text-xs sm:text-sm font-medium tracking-wide text-teal-300/95">
                HR Intelligence &nbsp;|&nbsp; Workforce Insights &nbsp;|&nbsp; Data Storytelling
              </p>

              <h1
                className="font-display font-extrabold tracking-tight text-white [text-wrap:balance] leading-[1.06]"
                style={{ fontSize: 'clamp(2.5rem, 5vw, 4.25rem)' }}
              >
                See Beyond the{' '}
                <span className="bg-gradient-to-r from-teal-300 via-sky-300 to-violet-300 bg-clip-text text-transparent">
                  Numbers.
                </span>
              </h1>

              <p className="text-base sm:text-lg text-slate-300/90 leading-relaxed max-w-xl mx-auto lg:mx-0">
                Discover workforce patterns. Understand employee attrition. Make smarter retention decisions.
              </p>

              <div className="pt-2 flex flex-col sm:flex-row items-center justify-center lg:justify-start gap-4">
                <button
                  type="button"
                  onClick={onExploreDashboard}
                  className="group relative inline-flex items-center justify-center gap-3 px-7 py-3.5 rounded-xl bg-gradient-to-r from-teal-400 via-sky-400 to-violet-400 text-slate-950 font-display font-bold text-sm tracking-wide shadow-[0_0_32px_-6px_rgba(45,212,191,0.55)] hover:shadow-[0_0_44px_-4px_rgba(56,189,248,0.75)] hover:scale-[1.02] active:scale-[0.99] transition-all duration-200 whitespace-nowrap shrink-0 cursor-pointer"
                >
                  <span>Explore Dashboard</span>
                  <ArrowRight className="w-4 h-4 transition-transform duration-200 group-hover:translate-x-1" />
                </button>

                <a
                  href="#insights"
                  className="inline-flex items-center gap-2 px-4 py-3 text-xs font-medium text-slate-300 hover:text-white transition-colors whitespace-nowrap shrink-0"
                >
                  View Live Snapshot
                </a>
              </div>

              <div className="pt-4 border-t border-slate-800/80 flex flex-wrap items-center justify-center lg:justify-start gap-x-6 gap-y-2 text-xs text-slate-400">
                <span>
                  Active Cohort:{' '}
                  <strong className="font-mono-tabular text-slate-200">
                    {analytics.headcount.toLocaleString()}
                  </strong>{' '}
                  employees
                </span>
                <span aria-hidden="true">·</span>
                <span>Period: {OBSERVATION_PERIOD}</span>
              </div>
            </div>

            {/* Right 3D Glass Sphere Showcase */}
            <div className="lg:col-span-6 relative flex items-center justify-center animate-scale-fade-in">
              <div className="relative w-full max-w-[460px] flex items-center justify-center">
                <OrbitalGlassSphere />

                {/* Subtle floating glassmorphic telemetry accents grounded in real data */}
                <div className="hidden sm:block animate-float-slow absolute -left-2 top-[18%] glass-panel rounded-xl px-3.5 py-2.5 border border-teal-400/25 pointer-events-none">
                  <div className="text-[10px] text-slate-400">Attrition Rate</div>
                  <div className="font-mono-tabular text-sm font-bold text-teal-300">
                    {analytics.attritionRate.toFixed(1)}%
                  </div>
                </div>

                <div
                  className="hidden sm:block animate-float-slow absolute -right-2 bottom-[20%] glass-panel rounded-xl px-3.5 py-2.5 border border-violet-400/25 pointer-events-none"
                  style={{ animationDelay: '1.8s' }}
                >
                  <div className="text-[10px] text-slate-400">Overtime Gap</div>
                  <div className="font-mono-tabular text-sm font-bold text-violet-300">
                    {analytics.overtimeSplit.rateGapPp >= 0 ? '+' : ''}
                    {analytics.overtimeSplit.rateGapPp.toFixed(1)} pp
                  </div>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* About Section */}
        <section
          id="about"
          aria-label="About AttritionLens"
          className="max-w-[1360px] mx-auto px-4 sm:px-6 py-16 border-t border-slate-800/70"
        >
          <div className="max-w-2xl mb-10">
            <p className="text-xs font-medium text-teal-300">Platform Architecture</p>
            <h2 className="mt-1.5 text-2xl sm:text-3xl font-bold font-display text-white tracking-tight [text-wrap:balance]">
              Built for evidence-based people decisions.
            </h2>
            <p className="mt-2 text-sm text-slate-400 leading-relaxed">
              AttritionLens transforms raw HRIS records into structured statistical associations, interactive 3D spatial views, and clear executive narratives.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
            <div className="glass-panel rounded-xl p-6 space-y-2.5">
              <div className="text-xs font-mono-tabular text-teal-300">01</div>
              <h3 className="text-base font-semibold font-display text-white">
                Multi-Dimensional Filtering
              </h3>
              <p className="text-xs sm:text-sm text-slate-400 leading-relaxed">
                Slice workforce metrics instantaneously across Department, Job Level, and Location—recalculating every KPI, chart, and cohort view in real time.
              </p>
            </div>

            <div className="glass-panel rounded-xl p-6 space-y-2.5">
              <div className="text-xs font-mono-tabular text-sky-300">02</div>
              <h3 className="text-base font-semibold font-display text-white">
                3D Spatial &amp; Factor Diagnostics
              </h3>
              <p className="text-xs sm:text-sm text-slate-400 leading-relaxed">
                Inspect privacy-safe 3D tenure-CTC-satisfaction clusters, department-by-level distributions, heatmaps, and high-performer risk factors.
              </p>
            </div>

            <div className="glass-panel rounded-xl p-6 space-y-2.5">
              <div className="text-xs font-mono-tabular text-violet-300">03</div>
              <h3 className="text-base font-semibold font-display text-white">
                Dynamic Retention Storytelling
              </h3>
              <p className="text-xs sm:text-sm text-slate-400 leading-relaxed">
                Generate live Context, Insight, and Recommended Action briefs paired with measurable HR interventions and instant CSV or report exports.
              </p>
            </div>
          </div>
        </section>

        {/* Live Insights Preview Section */}
        <section
          id="insights"
          aria-label="Live Workforce Insights Preview"
          className="max-w-[1360px] mx-auto px-4 sm:px-6 py-16 border-t border-slate-800/70"
        >
          <div className="glass-panel rounded-2xl p-6 sm:p-8 flex flex-col lg:flex-row lg:items-center justify-between gap-8">
            <div className="max-w-xl space-y-3">
              <p className="text-xs font-medium text-sky-300">
                Live Dataset Intelligence · {OBSERVATION_PERIOD}
              </p>
              <h2 className="text-2xl font-bold font-display text-white tracking-tight [text-wrap:balance]">
                Empirical signals ready to explore.
              </h2>
              <p className="text-sm text-slate-300 leading-relaxed">
                {analytics.story.insight}
              </p>
              <div className="pt-2">
                <button
                  type="button"
                  onClick={onExploreDashboard}
                  className="group inline-flex items-center gap-2.5 px-5 py-2.5 rounded-lg bg-gradient-to-r from-teal-400 to-sky-400 text-slate-950 text-xs font-bold hover:from-teal-300 hover:to-sky-300 transition-all whitespace-nowrap cursor-pointer"
                >
                  <span>Explore Dashboard</span>
                  <ArrowRight className="w-3.5 h-3.5 transition-transform duration-200 group-hover:translate-x-0.5" />
                </button>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3.5 shrink-0 w-full lg:w-[380px]">
              <div className="bg-slate-950/65 border border-slate-800 rounded-xl p-4">
                <div className="text-[11px] text-slate-400">Workforce Headcount</div>
                <div className="mt-1 text-2xl font-bold font-display tabular-nums text-white">
                  {analytics.headcount.toLocaleString()}
                </div>
              </div>
              <div className="bg-slate-950/65 border border-slate-800 rounded-xl p-4">
                <div className="text-[11px] text-slate-400">Overall Attrition</div>
                <div className="mt-1 text-2xl font-bold font-display tabular-nums text-teal-300">
                  {analytics.attritionRate.toFixed(1)}%
                </div>
              </div>
              <div className="bg-slate-950/65 border border-slate-800 rounded-xl p-4">
                <div className="text-[11px] text-slate-400">OT Attrition Rate</div>
                <div className="mt-1 text-2xl font-bold font-display tabular-nums text-violet-300">
                  {analytics.overtimeSplit.overtimeYesRate.toFixed(1)}%
                </div>
              </div>
              <div className="bg-slate-950/65 border border-slate-800 rounded-xl p-4">
                <div className="text-[11px] text-slate-400">Rating 4–5 Attrition</div>
                <div className="mt-1 text-2xl font-bold font-display tabular-nums text-sky-300">
                  {analytics.highPerformerStats.highPerformerRate.toFixed(1)}%
                </div>
              </div>
            </div>
          </div>
        </section>
      </main>

      <footer className="border-t border-slate-800/80 bg-[#050a18]/80">
        <div className="max-w-[1360px] mx-auto px-4 sm:px-6 py-6 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs text-slate-500">
          <div className="flex items-center gap-2 text-slate-300 font-display font-semibold tracking-wide">
            <BrandMark className="w-5 h-5" />
            <span>ATTRITIONLENS</span>
          </div>
          <span>
            HR Intelligence · Workforce Insights · Data Storytelling
          </span>
        </div>
      </footer>
    </div>
  );
};
