import React, { useEffect, useRef, useState } from 'react';
import Plotly from 'plotly.js-dist-min';
import type { Data, Layout } from 'plotly.js';
import { Box, Compass, Pause, Play, RotateCcw } from 'lucide-react';
import { DashboardAnalytics } from '../types/hr';

interface Plotly3DVisualsProps {
  analytics: DashboardAnalytics;
}

type CameraPreset = 'iso' | 'top' | 'front' | 'side';

const CAMERA_PRESETS: Record<CameraPreset, { x: number; y: number; z: number }> = {
  iso: { x: 1.55, y: 1.55, z: 1.15 },
  top: { x: 0.01, y: 0.01, z: 2.35 },
  front: { x: 0.01, y: 2.25, z: 0.35 },
  side: { x: 2.25, y: 0.01, z: 0.35 },
};

function buildCubeMesh(
  cx: number,
  cy: number,
  height: number,
  halfW: number,
  halfD: number
) {
  const x0 = cx - halfW;
  const x1 = cx + halfW;
  const y0 = cy - halfD;
  const y1 = cy + halfD;
  const z0 = 0;
  const z1 = Math.max(0.1, height);

  return {
    x: [x0, x1, x1, x0, x0, x1, x1, x0],
    y: [y0, y0, y1, y1, y0, y0, y1, y1],
    z: [z0, z0, z0, z0, z1, z1, z1, z1],
    i: new Int32Array([7, 0, 0, 0, 4, 4, 6, 6, 4, 0, 3, 2]),
    j: new Int32Array([3, 4, 1, 2, 5, 6, 5, 2, 0, 1, 6, 3]),
    k: new Int32Array([0, 7, 2, 3, 6, 7, 1, 1, 5, 5, 7, 6]),
  };
}

function rateToColor(rate: number): string {
  if (rate >= 35) return '#a855f7'; // High attrition: Vivid Purple
  if (rate >= 28) return '#6366f1'; // Elevated: Indigo
  if (rate >= 20) return '#3b82f6'; // Moderate: Electric Blue
  return '#14b8a6'; // Lower: Teal
}

export const Plotly3DVisuals: React.FC<Plotly3DVisualsProps> = ({ analytics }) => {
  const scatterRef = useRef<HTMLDivElement | null>(null);
  const distRef = useRef<HTMLDivElement | null>(null);

  const [scatterPreset, setScatterPreset] = useState<CameraPreset>('iso');
  const [distPreset, setDistPreset] = useState<CameraPreset>('iso');
  const [scatterAutoRotate, setScatterAutoRotate] = useState(false);
  const [distAutoRotate, setDistAutoRotate] = useState(false);

  const { scatter3dCohorts, workforce3DGrid } = analytics;

  // 1. 3D Scatter Plot: Tenure x Annual CTC x Job Satisfaction (Aggregated Privacy-Safe Cohorts)
  useEffect(() => {
    const el = scatterRef.current;
    if (!el || scatter3dCohorts.length === 0) return;

    const retained = scatter3dCohorts.filter((c) => c.attritionStatus === 'Retained');
    const exited = scatter3dCohorts.filter((c) => c.attritionStatus === 'Exited');

    const buildHoverText = (items: typeof scatter3dCohorts) =>
      items.map(
        (c) =>
          `<b>${c.groupLabel}</b><br>` +
          `Status: ${c.attritionStatus} (${c.headcount} staff)<br>` +
          `Avg Tenure: ${c.avgTenure.toFixed(2)} yrs<br>` +
          `Avg Annual CTC: ₹${c.avgCTC.toFixed(2)} Lakh<br>` +
          `Avg Job Satisfaction: ${c.avgSatisfaction.toFixed(2)} / 5<br>` +
          `Avg WLB: ${c.avgWLB !== null ? c.avgWLB.toFixed(2) : 'N/A'} · Mgr: ${
            c.avgManagerRating !== null ? c.avgManagerRating.toFixed(2) : 'N/A'
          }`
      );

    const traces: Data[] = [
      {
        type: 'scatter3d',
        mode: 'markers',
        name: `Retained Cohorts (${retained.length})`,
        x: retained.map((c) => c.avgTenure),
        y: retained.map((c) => c.avgCTC),
        z: retained.map((c) => c.avgSatisfaction),
        text: buildHoverText(retained),
        hovertemplate: '%{text}<extra></extra>',
        marker: {
          size: retained.map((c) => Math.min(18, Math.max(6, Math.sqrt(c.headcount) * 3.8))),
          color: '#14b8a6',
          opacity: 0.85,
          line: { color: '#99f6e4', width: 1 },
        },
      },
      {
        type: 'scatter3d',
        mode: 'markers',
        name: `Exited Cohorts (${exited.length})`,
        x: exited.map((c) => c.avgTenure),
        y: exited.map((c) => c.avgCTC),
        z: exited.map((c) => c.avgSatisfaction),
        text: buildHoverText(exited),
        hovertemplate: '%{text}<extra></extra>',
        marker: {
          size: exited.map((c) => Math.min(18, Math.max(6, Math.sqrt(c.headcount) * 4.2))),
          color: '#a855f7',
          symbol: 'diamond',
          opacity: 0.92,
          line: { color: '#f3e8ff', width: 1 },
        },
      },
    ];

    const layout: Partial<Layout> = {
      paper_bgcolor: 'rgba(0,0,0,0)',
      plot_bgcolor: 'rgba(0,0,0,0)',
      margin: { l: 0, r: 0, t: 10, b: 0 },
      font: { family: 'DM Sans, sans-serif', color: '#cbd5e1', size: 11 },
      showlegend: true,
      legend: {
        orientation: 'h',
        x: 0.02,
        y: 0.99,
        font: { color: '#e2e8f0', size: 11 },
        bgcolor: 'rgba(15, 23, 42, 0.7)',
      },
      hoverlabel: {
        bgcolor: '#091022',
        bordercolor: 'rgba(45, 212, 191, 0.5)',
        font: { family: 'DM Sans, sans-serif', color: '#f8fafc', size: 12 },
      },
      scene: {
        bgcolor: 'rgba(6, 11, 24, 0.4)',
        camera: { eye: CAMERA_PRESETS[scatterPreset] },
        xaxis: {
          title: { text: 'Avg Tenure (Yrs)', font: { color: '#94a3b8', size: 11 } },
          gridcolor: 'rgba(148, 163, 184, 0.16)',
          zerolinecolor: 'rgba(148, 163, 184, 0.28)',
          color: '#94a3b8',
          backgroundcolor: 'rgba(15, 23, 42, 0.35)',
          showbackground: true,
        },
        yaxis: {
          title: { text: 'Avg CTC (₹ Lakh)', font: { color: '#94a3b8', size: 11 } },
          gridcolor: 'rgba(148, 163, 184, 0.16)',
          zerolinecolor: 'rgba(148, 163, 184, 0.28)',
          color: '#94a3b8',
          backgroundcolor: 'rgba(15, 23, 42, 0.35)',
          showbackground: true,
        },
        zaxis: {
          title: { text: 'Job Satisfaction (1–5)', font: { color: '#94a3b8', size: 11 } },
          gridcolor: 'rgba(148, 163, 184, 0.16)',
          zerolinecolor: 'rgba(148, 163, 184, 0.28)',
          color: '#94a3b8',
          backgroundcolor: 'rgba(15, 23, 42, 0.35)',
          showbackground: true,
        },
      },
    };

    Plotly.react(el, traces, layout, {
      responsive: true,
      displaylogo: false,
      modeBarButtonsToRemove: ['toImage', 'sendDataToCloud'],
    });

    const observer = new ResizeObserver(() => {
      Plotly.Plots.resize(el);
    });
    observer.observe(el);

    return () => {
      observer.disconnect();
    };
  }, [scatter3dCohorts, scatterPreset]);

  // Cleanup scatter on unmount
  useEffect(() => {
    const el = scatterRef.current;
    return () => {
      if (el) Plotly.purge(el);
    };
  }, []);

  // Auto-rotation effect for Scatter 3D
  useEffect(() => {
    if (!scatterAutoRotate || !scatterRef.current) return;
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;

    let angle = Math.PI / 4;
    let rafId = 0;
    const radius = 2.15;

    const rotate = () => {
      angle += 0.008;
      if (scatterRef.current) {
        Plotly.relayout(scatterRef.current, {
          'scene.camera.eye': {
            x: radius * Math.cos(angle),
            y: radius * Math.sin(angle),
            z: 1.05,
          },
        });
      }
      rafId = requestAnimationFrame(rotate);
    };

    rafId = requestAnimationFrame(rotate);
    return () => cancelAnimationFrame(rafId);
  }, [scatterAutoRotate]);

  // 2. 3D Workforce Distribution by Department & Job Level
  useEffect(() => {
    const el = distRef.current;
    const { departments, jobLevels, cells } = workforce3DGrid;
    if (!el || cells.length === 0) return;

    const populated = cells.filter((c) => c.headcount > 0);
    const barTraces: Data[] = populated.map((cell) => {
      const cube = buildCubeMesh(cell.deptIndex, cell.levelIndex, cell.headcount, 0.34, 0.32);
      return {
        type: 'mesh3d',
        x: cube.x,
        y: cube.y,
        z: cube.z,
        i: cube.i,
        j: cube.j,
        k: cube.k,
        color: rateToColor(cell.attritionRate),
        opacity: 0.88,
        flatshading: true,
        hoverinfo: 'skip',
        showlegend: false,
      };
    });

    // Interactive cap markers on top of each 3D column for crisp rich tooltips
    const capTrace: Data = {
      type: 'scatter3d',
      mode: 'markers',
      name: 'Dept × Level Cohort',
      x: populated.map((c) => c.deptIndex),
      y: populated.map((c) => c.levelIndex),
      z: populated.map((c) => c.headcount + 1.5),
      text: populated.map(
        (c) =>
          `<b>${c.department} · ${c.jobLevel}</b><br>` +
          `Headcount: ${c.headcount}<br>` +
          `Exits: ${c.exits} (${c.attritionRate.toFixed(1)}% attrition)<br>` +
          `Retained: ${c.retained}<br>` +
          `Avg CTC: ${c.avgCTC !== null ? `₹${c.avgCTC.toFixed(2)} Lakh` : 'N/A'}`
      ),
      hovertemplate: '%{text}<extra></extra>',
      marker: {
        size: 6,
        color: populated.map((c) => rateToColor(c.attritionRate)),
        line: { color: '#f8fafc', width: 1 },
      },
      showlegend: false,
    };

    const layout: Partial<Layout> = {
      paper_bgcolor: 'rgba(0,0,0,0)',
      plot_bgcolor: 'rgba(0,0,0,0)',
      margin: { l: 0, r: 0, t: 10, b: 0 },
      font: { family: 'DM Sans, sans-serif', color: '#cbd5e1', size: 11 },
      hoverlabel: {
        bgcolor: '#091022',
        bordercolor: 'rgba(168, 85, 247, 0.5)',
        font: { family: 'DM Sans, sans-serif', color: '#f8fafc', size: 12 },
      },
      scene: {
        bgcolor: 'rgba(6, 11, 24, 0.4)',
        camera: { eye: CAMERA_PRESETS[distPreset] },
        aspectmode: 'manual',
        aspectratio: {
          x: Math.max(1.2, departments.length * 0.25),
          y: Math.max(0.9, jobLevels.length * 0.26),
          z: 0.95,
        },
        xaxis: {
          title: { text: 'Department', font: { color: '#94a3b8', size: 11 } },
          tickvals: departments.map((_, i) => i),
          ticktext: departments.map((d) =>
            d.length > 10 ? d.slice(0, 9) + '…' : d
          ),
          gridcolor: 'rgba(148, 163, 184, 0.15)',
          color: '#cbd5e1',
          backgroundcolor: 'rgba(15, 23, 42, 0.35)',
          showbackground: true,
        },
        yaxis: {
          title: { text: 'Job Level', font: { color: '#94a3b8', size: 11 } },
          tickvals: jobLevels.map((_, i) => i),
          ticktext: jobLevels.map((l) => l.split(' ')[0]),
          gridcolor: 'rgba(148, 163, 184, 0.15)',
          color: '#cbd5e1',
          backgroundcolor: 'rgba(15, 23, 42, 0.35)',
          showbackground: true,
        },
        zaxis: {
          title: { text: 'Headcount', font: { color: '#94a3b8', size: 11 } },
          gridcolor: 'rgba(148, 163, 184, 0.15)',
          color: '#94a3b8',
          backgroundcolor: 'rgba(15, 23, 42, 0.35)',
          showbackground: true,
        },
      },
    };

    Plotly.react(el, [...barTraces, capTrace], layout, {
      responsive: true,
      displaylogo: false,
      modeBarButtonsToRemove: ['toImage', 'sendDataToCloud'],
    });

    const observer = new ResizeObserver(() => {
      Plotly.Plots.resize(el);
    });
    observer.observe(el);

    return () => {
      observer.disconnect();
    };
  }, [workforce3DGrid, distPreset]);

  useEffect(() => {
    const el = distRef.current;
    return () => {
      if (el) Plotly.purge(el);
    };
  }, []);

  useEffect(() => {
    if (!distAutoRotate || !distRef.current) return;
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;

    let angle = Math.PI / 4;
    let rafId = 0;
    const radius = 2.25;

    const rotate = () => {
      angle += 0.008;
      if (distRef.current) {
        Plotly.relayout(distRef.current, {
          'scene.camera.eye': {
            x: radius * Math.cos(angle),
            y: radius * Math.sin(angle),
            z: 1.15,
          },
        });
      }
      rafId = requestAnimationFrame(rotate);
    };

    rafId = requestAnimationFrame(rotate);
    return () => cancelAnimationFrame(rafId);
  }, [distAutoRotate]);

  return (
    <div className="grid grid-cols-1 xl:grid-cols-2 gap-5">
      {/* 1. 3D Interactive Scatter Plot */}
      <div className="glass-panel rounded-xl p-5 flex flex-col">
        <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3 mb-3">
          <div>
            <div className="flex items-center gap-2 text-xs font-medium text-teal-300">
              <Compass className="w-3.5 h-3.5" />
              <span>3D Cohort Spatial Analysis</span>
            </div>
            <h3 className="text-base font-semibold text-white mt-0.5">
              Tenure × Annual CTC × Job Satisfaction (3D Scatter)
            </h3>
            <p className="text-xs text-slate-400 mt-0.5">
              Aggregated privacy-safe employee cohorts · Drag to orbit, scroll to zoom
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-1.5 shrink-0">
            {(['iso', 'top', 'front', 'side'] as const).map((preset) => (
              <button
                key={preset}
                type="button"
                onClick={() => {
                  setScatterAutoRotate(false);
                  setScatterPreset(preset);
                }}
                className={`px-2 py-1 text-[11px] font-medium rounded border transition-colors whitespace-nowrap cursor-pointer ${
                  !scatterAutoRotate && scatterPreset === preset
                    ? 'bg-teal-500/20 border-teal-400/50 text-teal-200'
                    : 'bg-slate-900/60 border-slate-700 text-slate-300 hover:text-white'
                }`}
              >
                {preset === 'iso'
                  ? 'Isometric'
                  : preset.charAt(0).toUpperCase() + preset.slice(1)}
              </button>
            ))}
            <button
              type="button"
              onClick={() => setScatterAutoRotate((prev) => !prev)}
              className={`inline-flex items-center gap-1 px-2 py-1 text-[11px] font-medium rounded border transition-colors whitespace-nowrap cursor-pointer ${
                scatterAutoRotate
                  ? 'bg-violet-500/25 border-violet-400/50 text-violet-200'
                  : 'bg-slate-900/60 border-slate-700 text-slate-300 hover:text-white'
              }`}
            >
              {scatterAutoRotate ? (
                <Pause className="w-3 h-3" />
              ) : (
                <Play className="w-3 h-3" />
              )}
              {scatterAutoRotate ? 'Stop' : 'Rotate'}
            </button>
          </div>
        </div>

        {scatter3dCohorts.length === 0 ? (
          <div className="h-[360px] flex items-center justify-center text-sm text-slate-400 border border-dashed border-slate-700 rounded-lg">
            No cohort points with Tenure, CTC, and Satisfaction available in current selection.
          </div>
        ) : (
          <div ref={scatterRef} className="w-full h-[360px]" />
        )}

        <div className="mt-2 pt-2.5 border-t border-slate-800 flex items-center justify-between text-[11px] text-slate-400">
          <span>{scatter3dCohorts.length} aggregated cohorts rendered</span>
          <span>Bubble size reflects cohort headcount</span>
        </div>
      </div>

      {/* 2. 3D Workforce Distribution by Department & Job Level */}
      <div className="glass-panel rounded-xl p-5 flex flex-col">
        <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3 mb-3">
          <div>
            <div className="flex items-center gap-2 text-xs font-medium text-sky-300">
              <Box className="w-3.5 h-3.5" />
              <span>3D Structural Grid</span>
            </div>
            <h3 className="text-base font-semibold text-white mt-0.5">
              Workforce Distribution by Department &amp; Job Level
            </h3>
            <p className="text-xs text-slate-400 mt-0.5">
              Column height = headcount · Color = attrition rate intensity
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-1.5 shrink-0">
            {(['iso', 'top', 'front', 'side'] as const).map((preset) => (
              <button
                key={preset}
                type="button"
                onClick={() => {
                  setDistAutoRotate(false);
                  setDistPreset(preset);
                }}
                className={`px-2 py-1 text-[11px] font-medium rounded border transition-colors whitespace-nowrap cursor-pointer ${
                  !distAutoRotate && distPreset === preset
                    ? 'bg-sky-500/20 border-sky-400/50 text-sky-200'
                    : 'bg-slate-900/60 border-slate-700 text-slate-300 hover:text-white'
                }`}
              >
                {preset === 'iso'
                  ? 'Isometric'
                  : preset.charAt(0).toUpperCase() + preset.slice(1)}
              </button>
            ))}
            <button
              type="button"
              onClick={() => setDistAutoRotate((prev) => !prev)}
              className={`inline-flex items-center gap-1 px-2 py-1 text-[11px] font-medium rounded border transition-colors whitespace-nowrap cursor-pointer ${
                distAutoRotate
                  ? 'bg-violet-500/25 border-violet-400/50 text-violet-200'
                  : 'bg-slate-900/60 border-slate-700 text-slate-300 hover:text-white'
              }`}
            >
              {distAutoRotate ? (
                <Pause className="w-3 h-3" />
              ) : (
                <Play className="w-3 h-3" />
              )}
              {distAutoRotate ? 'Stop' : 'Rotate'}
            </button>
            <button
              type="button"
              aria-label="Reset 3D camera"
              onClick={() => {
                setDistAutoRotate(false);
                setDistPreset('iso');
              }}
              className="p-1 rounded border bg-slate-900/60 border-slate-700 text-slate-300 hover:text-white cursor-pointer"
            >
              <RotateCcw className="w-3 h-3" />
            </button>
          </div>
        </div>

        {workforce3DGrid.cells.every((c) => c.headcount === 0) ? (
          <div className="h-[360px] flex items-center justify-center text-sm text-slate-400 border border-dashed border-slate-700 rounded-lg">
            No Department × Job Level cells in current selection.
          </div>
        ) : (
          <div ref={distRef} className="w-full h-[360px]" />
        )}

        <div className="mt-2 pt-2.5 border-t border-slate-800 flex flex-wrap items-center justify-between gap-2 text-[11px] text-slate-400">
          <div className="flex items-center gap-3">
            <span className="inline-flex items-center gap-1.5">
              <span className="w-2.5 h-2.5 rounded-xs bg-[#14b8a6]" /> &lt;20%
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="w-2.5 h-2.5 rounded-xs bg-[#3b82f6]" /> 20–28%
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="w-2.5 h-2.5 rounded-xs bg-[#6366f1]" /> 28–35%
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="w-2.5 h-2.5 rounded-xs bg-[#a855f7]" /> 35%+
            </span>
          </div>
          <span>Hover column tips for exact counts</span>
        </div>
      </div>
    </div>
  );
};
