import {
  AggregatedCohortRow,
  DashboardAnalytics,
  DepartmentStat,
  EmployeeRecord,
  ExitReasonStat,
  FactorComparison,
  FilterState,
  HeatmapCell,
  HighPerformerStats,
  JobLevelStat,
  LocationStat,
  OvertimeSplit,
  PromotionBucketStat,
  RatingBucketStat,
  RetentionAction,
  Scatter3DCohort,
  StorySection,
  Workforce3DCell,
} from '../types/hr';
import { OBSERVATION_PERIOD } from '../data/dataset';

const JOB_LEVEL_ORDER: Record<string, number> = {
  'L1 Entry': 1,
  'L2 Executive': 2,
  'L3 Manager': 3,
  'L4 Senior Manager': 4,
};

function isFiniteNumber(value: unknown): value is number {
  return typeof value === 'number' && Number.isFinite(value);
}

export function safeMean(values: Array<number | null | undefined>): number | null {
  let sum = 0;
  let count = 0;
  for (const v of values) {
    if (isFiniteNumber(v)) {
      sum += v;
      count += 1;
    }
  }
  return count > 0 ? sum / count : null;
}

export function safePct(numerator: number, denominator: number): number {
  if (denominator <= 0) return 0;
  return (numerator / denominator) * 100;
}

export function fmtNum(value: number | null | undefined, decimals = 2): string {
  if (!isFiniteNumber(value)) return 'N/A';
  return value.toFixed(decimals);
}

export function fmtPct(value: number | null | undefined, decimals = 1): string {
  if (!isFiniteNumber(value)) return 'N/A';
  return `${value.toFixed(decimals)}%`;
}

function sortJobLevels(levels: string[]): string[] {
  return [...levels].sort((a, b) => {
    const orderA = JOB_LEVEL_ORDER[a] ?? 99;
    const orderB = JOB_LEVEL_ORDER[b] ?? 99;
    if (orderA !== orderB) return orderA - orderB;
    return a.localeCompare(b);
  });
}

export function getFilterOptions(records: EmployeeRecord[]) {
  const departments = Array.from(
    new Set(records.map((r) => r.Department).filter((v) => v && v.trim() !== ''))
  ).sort((a, b) => a.localeCompare(b));

  const jobLevels = sortJobLevels(
    Array.from(
      new Set(records.map((r) => r.Job_Level).filter((v) => v && v.trim() !== ''))
    )
  );

  const locations = Array.from(
    new Set(records.map((r) => r.Location).filter((v) => v && v.trim() !== ''))
  ).sort((a, b) => a.localeCompare(b));

  return { departments, jobLevels, locations };
}

export function filterRecords(records: EmployeeRecord[], filters: FilterState): EmployeeRecord[] {
  return records.filter((record) => {
    if (filters.department !== 'All' && record.Department !== filters.department) {
      return false;
    }
    if (filters.jobLevel !== 'All' && record.Job_Level !== filters.jobLevel) {
      return false;
    }
    if (filters.location !== 'All' && record.Location !== filters.location) {
      return false;
    }
    return true;
  });
}

function buildFactorComparison(
  key: keyof EmployeeRecord,
  label: string,
  unit: string,
  records: EmployeeRecord[],
  leavers: EmployeeRecord[],
  retained: EmployeeRecord[],
  bandConfig?: {
    lowLabel: string;
    lowPredicate: (val: number) => boolean;
    highLabel: string;
    highPredicate: (val: number) => boolean;
  }
): FactorComparison {
  const leaverVals = leavers.map((r) => r[key] as number | null);
  const retainedVals = retained.map((r) => r[key] as number | null);
  const overallVals = records.map((r) => r[key] as number | null);

  const leaverMean = safeMean(leaverVals);
  const retainedMean = safeMean(retainedVals);
  const overallMean = safeMean(overallVals);
  const delta =
    leaverMean !== null && retainedMean !== null ? leaverMean - retainedMean : null;

  let lowBandAttritionRate: number | null = null;
  let highBandAttritionRate: number | null = null;

  if (bandConfig) {
    const lowSubset = records.filter((r) => {
      const val = r[key] as number | null;
      return isFiniteNumber(val) && bandConfig.lowPredicate(val);
    });
    const highSubset = records.filter((r) => {
      const val = r[key] as number | null;
      return isFiniteNumber(val) && bandConfig.highPredicate(val);
    });

    if (lowSubset.length > 0) {
      lowBandAttritionRate = safePct(
        lowSubset.filter((r) => r.Attrition === 'Yes').length,
        lowSubset.length
      );
    }
    if (highSubset.length > 0) {
      highBandAttritionRate = safePct(
        highSubset.filter((r) => r.Attrition === 'Yes').length,
        highSubset.length
      );
    }
  }

  let associationNote = 'Insufficient records to compare leavers and retained staff.';
  if (leaverMean !== null && retainedMean !== null && delta !== null) {
    if (Math.abs(delta) < 0.05) {
      associationNote = `Near-identical average between leavers (${leaverMean.toFixed(2)}${unit ? ' ' + unit : ''}) and retained staff (${retainedMean.toFixed(2)}${unit ? ' ' + unit : ''}).`;
    } else if (delta < 0) {
      associationNote = `Leavers averaged ${Math.abs(delta).toFixed(2)}${unit ? ' ' + unit : ''} lower than retained peers (${leaverMean.toFixed(2)} vs ${retainedMean.toFixed(2)}).`;
    } else {
      associationNote = `Leavers averaged ${delta.toFixed(2)}${unit ? ' ' + unit : ''} higher than retained peers (${leaverMean.toFixed(2)} vs ${retainedMean.toFixed(2)}).`;
    }
  }

  return {
    key: String(key),
    label,
    unit,
    leaverMean,
    retainedMean,
    overallMean,
    delta,
    leaverCount: leaverVals.filter(isFiniteNumber).length,
    retainedCount: retainedVals.filter(isFiniteNumber).length,
    lowBandLabel: bandConfig?.lowLabel,
    lowBandAttritionRate,
    highBandLabel: bandConfig?.highLabel,
    highBandAttritionRate,
    associationNote,
  };
}

function buildRatingDistribution(
  records: EmployeeRecord[],
  key: 'Job_Satisfaction' | 'Work_Life_Balance' | 'Manager_Rating' | 'Performance_Rating'
): RatingBucketStat[] {
  return [1, 2, 3, 4, 5].map((rating) => {
    const group = records.filter((r) => r[key] === rating);
    const exits = group.filter((r) => r.Attrition === 'Yes').length;
    return {
      rating,
      label: `Rating ${rating}`,
      headcount: group.length,
      exits,
      retained: group.length - exits,
      attritionRate: safePct(exits, group.length),
    };
  });
}

function buildPromotionBuckets(records: EmployeeRecord[]): PromotionBucketStat[] {
  const defs: Array<{ bucket: string; test: (v: number) => boolean }> = [
    { bucket: '< 1 yr', test: (v) => v < 1 },
    { bucket: '1–2 yrs', test: (v) => v >= 1 && v < 2 },
    { bucket: '2–3 yrs', test: (v) => v >= 2 && v < 3 },
    { bucket: '3–5 yrs', test: (v) => v >= 3 && v < 5 },
    { bucket: '5+ yrs', test: (v) => v >= 5 },
  ];

  return defs.map((d) => {
    const group = records.filter(
      (r) => isFiniteNumber(r.Years_Since_Promotion) && d.test(r.Years_Since_Promotion)
    );
    const exits = group.filter((r) => r.Attrition === 'Yes').length;
    return {
      bucket: d.bucket,
      headcount: group.length,
      exits,
      retained: group.length - exits,
      attritionRate: safePct(exits, group.length),
      avgCTC: safeMean(group.map((r) => r.Annual_CTC_Lakh)),
    };
  });
}

function buildScatter3DCohorts(records: EmployeeRecord[]): Scatter3DCohort[] {
  if (records.length === 0) return [];

  // Primary privacy-safe cohort aggregation: Department × Job_Level × Location × Attrition
  const primaryMap = new Map<string, EmployeeRecord[]>();
  for (const r of records) {
    if (
      !isFiniteNumber(r.Tenure_Years) ||
      !isFiniteNumber(r.Annual_CTC_Lakh) ||
      !isFiniteNumber(r.Job_Satisfaction)
    ) {
      continue;
    }
    const status = r.Attrition === 'Yes' ? 'Exited' : 'Retained';
    const key = `${r.Department}||${r.Job_Level}||${r.Location}||${status}`;
    const arr = primaryMap.get(key) ?? [];
    arr.push(r);
    primaryMap.set(key, arr);
  }

  // If user drilled down to a very narrow slice (< 8 cohorts), aggregate by Work_Mode & Overtime instead so 3D scatter remains rich & privacy-safe
  const useFineGrouping = primaryMap.size < 8 && records.length >= 8;
  const activeMap = new Map<
    string,
    { label: string; dept: string; level: string; loc: string; status: 'Exited' | 'Retained'; rows: EmployeeRecord[] }
  >();

  if (useFineGrouping) {
    for (const r of records) {
      if (
        !isFiniteNumber(r.Tenure_Years) ||
        !isFiniteNumber(r.Annual_CTC_Lakh) ||
        !isFiniteNumber(r.Job_Satisfaction)
      ) {
        continue;
      }
      const status: 'Exited' | 'Retained' = r.Attrition === 'Yes' ? 'Exited' : 'Retained';
      const workMode = r.Work_Mode || 'Unspecified';
      const ot = r.Overtime === 'Yes' ? 'OT: Yes' : 'OT: No';
      const key = `${r.Department}||${r.Job_Level}||${r.Location}||${workMode}||${ot}||${status}`;
      const existing = activeMap.get(key);
      if (existing) {
        existing.rows.push(r);
      } else {
        activeMap.set(key, {
          label: `${r.Department} · ${r.Job_Level} · ${workMode} · ${ot}`,
          dept: r.Department,
          level: r.Job_Level,
          loc: r.Location,
          status,
          rows: [r],
        });
      }
    }
  } else {
    for (const [key, rows] of primaryMap.entries()) {
      const [dept, level, loc, status] = key.split('||');
      activeMap.set(key, {
        label: `${dept} · ${level} · ${loc}`,
        dept,
        level,
        loc,
        status: status as 'Exited' | 'Retained',
        rows,
      });
    }
  }

  return Array.from(activeMap.entries()).map(([cohortId, item]) => {
    const avgTenure = safeMean(item.rows.map((r) => r.Tenure_Years)) ?? 0;
    const avgCTC = safeMean(item.rows.map((r) => r.Annual_CTC_Lakh)) ?? 0;
    const avgSatisfaction = safeMean(item.rows.map((r) => r.Job_Satisfaction)) ?? 0;
    return {
      cohortId,
      groupLabel: item.label,
      department: item.dept,
      jobLevel: item.level,
      location: item.loc,
      attritionStatus: item.status,
      headcount: item.rows.length,
      avgTenure,
      avgCTC,
      avgSatisfaction,
      avgWLB: safeMean(item.rows.map((r) => r.Work_Life_Balance)),
      avgManagerRating: safeMean(item.rows.map((r) => r.Manager_Rating)),
    };
  });
}

function buildWorkforce3DGrid(
  records: EmployeeRecord[],
  departments: string[],
  jobLevels: string[]
): { departments: string[]; jobLevels: string[]; cells: Workforce3DCell[] } {
  const cells: Workforce3DCell[] = [];
  departments.forEach((dept, dIdx) => {
    jobLevels.forEach((lvl, lIdx) => {
      const group = records.filter(
        (r) => (r.Department || 'Unspecified') === dept && (r.Job_Level || 'Unspecified') === lvl
      );
      const exits = group.filter((r) => r.Attrition === 'Yes').length;
      cells.push({
        department: dept,
        jobLevel: lvl,
        deptIndex: dIdx,
        levelIndex: lIdx,
        headcount: group.length,
        exits,
        retained: group.length - exits,
        attritionRate: safePct(exits, group.length),
        avgCTC: safeMean(group.map((r) => r.Annual_CTC_Lakh)),
      });
    });
  });

  return { departments, jobLevels, cells };
}

function buildHeatmapCells(
  records: EmployeeRecord[],
  locations: string[],
  categories: string[],
  field: 'Department' | 'Job_Level'
): HeatmapCell[] {
  const cells: HeatmapCell[] = [];
  for (const loc of locations) {
    for (const cat of categories) {
      const group = records.filter(
        (r) =>
          (r.Location || 'Unspecified') === loc &&
          (r[field] || 'Unspecified') === cat
      );
      const exits = group.filter((r) => r.Attrition === 'Yes').length;
      const voluntaryExits = group.filter(
        (r) => r.Attrition === 'Yes' && r.Exit_Type === 'Voluntary'
      ).length;
      const involuntaryExits = group.filter(
        (r) => r.Attrition === 'Yes' && r.Exit_Type === 'Involuntary'
      ).length;

      cells.push({
        location: loc,
        category: cat,
        headcount: group.length,
        exits,
        attritionRate: safePct(exits, group.length),
        voluntaryExits,
        involuntaryExits,
      });
    }
  }
  return cells;
}

function buildAggregatedCohortRows(records: EmployeeRecord[]): AggregatedCohortRow[] {
  const map = new Map<string, EmployeeRecord[]>();
  for (const r of records) {
    const key = `${r.Department || 'Unspecified'}||${r.Job_Level || 'Unspecified'}||${r.Location || 'Unspecified'}`;
    const arr = map.get(key) ?? [];
    arr.push(r);
    map.set(key, arr);
  }

  return Array.from(map.entries())
    .map(([key, group]) => {
      const [department, jobLevel, location] = key.split('||');
      const leavers = group.filter((r) => r.Attrition === 'Yes');
      const otCount = group.filter((r) => r.Overtime === 'Yes').length;

      const reasonCounts = new Map<string, number>();
      for (const l of leavers) {
        const reason = l.Exit_Reason?.trim() || 'Unspecified';
        reasonCounts.set(reason, (reasonCounts.get(reason) ?? 0) + 1);
      }
      const topExitReason =
        Array.from(reasonCounts.entries()).sort((a, b) => b[1] - a[1])[0]?.[0] ?? 'None';

      return {
        key,
        department,
        jobLevel,
        location,
        headcount: group.length,
        exits: leavers.length,
        retained: group.length - leavers.length,
        attritionRate: safePct(leavers.length, group.length),
        avgTenure: safeMean(group.map((r) => r.Tenure_Years)),
        avgCTC: safeMean(group.map((r) => r.Annual_CTC_Lakh)),
        overtimeShare: safePct(otCount, group.length),
        avgSatisfaction: safeMean(group.map((r) => r.Job_Satisfaction)),
        avgManagerRating: safeMean(group.map((r) => r.Manager_Rating)),
        topExitReason: leavers.length > 0 ? topExitReason : 'No Exits',
      };
    })
    .sort((a, b) => b.attritionRate - a.attritionRate || b.exits - a.exits);
}

function describeSelectionScope(filters: FilterState): string {
  const parts: string[] = [];
  if (filters.department !== 'All') parts.push(`${filters.department} department`);
  if (filters.jobLevel !== 'All') parts.push(`${filters.jobLevel} level`);
  if (filters.location !== 'All') parts.push(`${filters.location} location`);
  if (parts.length === 0) return 'all departments, job levels, and locations';
  return parts.join(', ');
}

function buildRetentionActions(
  records: EmployeeRecord[],
  leavers: EmployeeRecord[],
  overtimeSplit: OvertimeSplit,
  factorComparisons: FactorComparison[],
  exitReasons: ExitReasonStat[],
  highPerformerStats: HighPerformerStats,
  attritionRate: number
): RetentionAction[] {
  if (records.length === 0) {
    return [
      {
        id: 'empty-1',
        priority: 'Action 01',
        title: 'Expand Filter Scope to Establish Baseline',
        targetGroup: 'Current filter selection (0 matching employees)',
        evidenceBasis: 'No employee records match the active filter combination.',
        actionSteps: [
          'Reset one or more active filters (Department, Job Level, or Location) to inspect populated cohorts.',
          'Review adjacent job levels or regional offices with comparable workforce profiles.',
        ],
        measurableIndicator: 'Restore active sample coverage before setting attrition reduction targets.',
        baselineMetric: '0 employees in selection',
      },
      {
        id: 'empty-2',
        priority: 'Action 02',
        title: 'Verify HRIS Extract & Missing Field Completeness',
        targetGroup: 'Uploaded or filtered workforce records',
        evidenceBasis: 'Empty selections indicate either narrow filter intersections or incomplete attribute mapping.',
        actionSteps: [
          'Confirm Department, Job_Level, and Location labels match standardized HR taxonomy.',
          'Validate Attrition flags (Yes/No) across the observation period.',
        ],
        measurableIndicator: '100% schema alignment across Department, Job_Level, and Location fields.',
        baselineMetric: 'No active cohort',
      },
      {
        id: 'empty-3',
        priority: 'Action 03',
        title: 'Benchmark Against Organization-Wide Baseline',
        targetGroup: 'All business units',
        evidenceBasis: 'Organization-wide patterns anchor unit-level retention targets.',
        actionSteps: [
          'Click Reset Filters to restore the full dataset view.',
          'Compare high-attrition departments and overtime cohorts against overall rates.',
        ],
        measurableIndicator: 'Establish quarterly exit tracking across all active locations.',
        baselineMetric: 'Baseline unavailable for empty slice',
      },
    ];
  }

  const payAndCareerExits = exitReasons
    .filter((r) => r.reason === 'Better pay' || r.reason === 'Career growth')
    .reduce((sum, r) => sum + r.count, 0);
  const wlbExits = exitReasons.find((r) => r.reason === 'Work-life balance')?.count ?? 0;
  const mgrExits = exitReasons.find((r) => r.reason === 'Manager relationship')?.count ?? 0;

  const ctcFactor = factorComparisons.find((f) => f.key === 'Annual_CTC_Lakh');
  const mgrFactor = factorComparisons.find((f) => f.key === 'Manager_Rating');
  const wlbFactor = factorComparisons.find((f) => f.key === 'Work_Life_Balance');
  const satFactor = factorComparisons.find((f) => f.key === 'Job_Satisfaction');

  const otGap = overtimeSplit.rateGapPp;
  const targetOtRate = Math.max(overtimeSplit.overtimeNoRate, overtimeSplit.overtimeYesRate - Math.max(5, otGap * 0.5));

  const action1: RetentionAction = {
    id: 'overtime-workload',
    priority: 'Priority 01',
    title: 'Overtime Load Balancing & Roster Governance',
    targetGroup: `Overtime cohort (${overtimeSplit.overtimeYesCount} employees · ${fmtPct(overtimeSplit.overtimeYesRate)} attrition)`,
    evidenceBasis:
      overtimeSplit.overtimeYesCount > 0 && overtimeSplit.overtimeNoCount > 0
        ? `Employees working overtime show a ${fmtPct(overtimeSplit.overtimeYesRate)} attrition rate versus ${fmtPct(overtimeSplit.overtimeNoRate)} for non-overtime peers (${otGap >= 0 ? '+' : ''}${otGap.toFixed(1)} pp association), alongside ${wlbExits} exits citing work-life balance.`
        : `Work-life balance and workload patterns account for ${wlbExits} recorded exits in the current selection.`,
    actionSteps: [
      'Introduce bi-weekly overtime threshold alerts for team leads when sustained overtime exceeds 2 consecutive sprints or monthly shifts.',
      'Rebalance peak operational shifts and cross-train backup capacity in teams with elevated overtime concentration.',
      'Pair overtime-heavy roles with compensatory time-off or flexible hybrid scheduling where role structure permits.',
    ],
    measurableIndicator: `Reduce overtime-cohort attrition from ${fmtPct(overtimeSplit.overtimeYesRate)} toward ${fmtPct(targetOtRate)} within 2 quarters and raise mean Work-Life Balance rating from ${fmtNum(wlbFactor?.leaverMean ?? wlbFactor?.overallMean)} toward 3.80/5.0.`,
    baselineMetric: `${fmtPct(overtimeSplit.overtimeYesRate)} OT vs ${fmtPct(overtimeSplit.overtimeNoRate)} non-OT`,
  };

  const ctcGapText =
    ctcFactor && ctcFactor.leaverMean !== null && ctcFactor.retainedMean !== null
      ? `Leavers averaged ₹${ctcFactor.leaverMean.toFixed(2)} Lakh CTC compared to ₹${ctcFactor.retainedMean.toFixed(2)} Lakh among retained peers`
      : 'Compensation parity differences were observed between exiting and retained cohorts';

  const hpBaselineText =
    highPerformerStats.totalHighPerformers > 0
      ? `High performers (Rating 4–5) show ${fmtPct(highPerformerStats.highPerformerRate)} attrition (${highPerformerStats.highPerformerExits}/${highPerformerStats.totalHighPerformers})`
      : 'No Rating 4–5 employees in the current slice';

  const action2: RetentionAction = {
    id: 'pay-career-mobility',
    priority: 'Priority 02',
    title: 'Targeted Compensation Benchmarking & Career Pathing',
    targetGroup: `High performers & early/mid-career talent (${highPerformerStats.totalHighPerformers} rated 4–5)`,
    evidenceBasis: `${payAndCareerExits} of ${leavers.length} exits (${fmtPct(safePct(payAndCareerExits, leavers.length))}) cite "Better pay" or "Career growth". ${ctcGapText}. ${hpBaselineText}.`,
    actionSteps: [
      'Conduct half-yearly market compa-ratio audits prioritizing L1 Entry and L2 Executive bands where CTC lags peer medians.',
      'Publish transparent 12-to-18 month skill-milestone progression rubrics for high performers (Rating 4–5) so internal mobility is visible before external offers arise.',
      'Channel retention adjustments and stretch role rotations toward high-performing cohorts with lower-than-median CTC.',
    ],
    measurableIndicator: `Cut "Better pay" and "Career growth" voluntary exits by 25% (from ${payAndCareerExits} exits in the baseline period) and reduce High Performer attrition from ${fmtPct(highPerformerStats.highPerformerRate)} below ${fmtPct(Math.max(12, highPerformerStats.highPerformerRate - 6))} over the next 2 quarters.`,
    baselineMetric: `${payAndCareerExits} pay/growth exits · ${fmtPct(highPerformerStats.highPerformerRate)} HP`,
  };

  const lowMgrRate = mgrFactor?.lowBandAttritionRate;
  const highMgrRate = mgrFactor?.highBandAttritionRate;
  const mgrBandNote =
    lowMgrRate !== null && lowMgrRate !== undefined && highMgrRate !== null && highMgrRate !== undefined
      ? `Employees rating managers ≤2/5 exited at ${fmtPct(lowMgrRate)} versus ${fmtPct(highMgrRate)} for ≥4/5 ratings.`
      : `Manager relationship was cited in ${mgrExits} exits.`;

  const action3: RetentionAction = {
    id: 'manager-capability-stay',
    priority: 'Priority 03',
    title: 'Manager Coaching & Structured Stay-Interview Cadence',
    targetGroup: `People managers & low-satisfaction teams (${mgrExits} manager-related exits)`,
    evidenceBasis: `${mgrBandNote} Job satisfaction among leavers averaged ${fmtNum(satFactor?.leaverMean)} vs ${fmtNum(satFactor?.retainedMean)} for retained staff (${leavers.length > 0 ? `${mgrExits} exits cited Manager relationship` : '0 exits recorded'}).`,
    actionSteps: [
      'Roll out mandatory coaching and 1:1 feedback training for managers whose teams record Manager_Rating ≤ 2 or elevated turnover.',
      'Institute structured quarterly "Stay Interviews" at the 6-month and 18-month tenure marks to surface role friction early.',
      'Track unit-level Job Satisfaction and Manager Rating pulse scores every quarter alongside attrition rate.',
    ],
    measurableIndicator: `Reduce "Manager relationship" exits by 30% (from ${mgrExits} exits) and lower overall selection attrition from ${fmtPct(attritionRate)} toward ${fmtPct(Math.max(10, attritionRate - 4.5))} across the next annual cycle.`,
    baselineMetric: `${mgrExits} mgr exits · ${fmtNum(mgrFactor?.leaverMean)} avg score`,
  };

  return [action1, action2, action3];
}

function buildStory(
  records: EmployeeRecord[],
  leavers: EmployeeRecord[],
  filters: FilterState,
  departmentStats: DepartmentStat[],
  jobLevelStats: JobLevelStat[],
  locationStats: LocationStat[],
  exitReasons: ExitReasonStat[],
  overtimeSplit: OvertimeSplit,
  factorComparisons: FactorComparison[],
  highPerformerStats: HighPerformerStats,
  avgTenureLeavers: number | null
): StorySection {
  const scopeLabel = describeSelectionScope(filters);
  const headcount = records.length;
  const totalExits = leavers.length;
  const attritionRate = safePct(totalExits, headcount);
  const voluntaryExits = leavers.filter((r) => r.Exit_Type === 'Voluntary').length;
  const involuntaryExits = leavers.filter((r) => r.Exit_Type === 'Involuntary').length;

  if (headcount === 0) {
    return {
      context: `No employee records match the current filter selection (${scopeLabel}) during the observation period ${OBSERVATION_PERIOD}.`,
      insight: 'Because zero records are selected, comparative attrition rates, exit reason shares, and factor associations cannot be computed for this slice.',
      recommendedAction: 'Use "Reset Filters" to restore the full workforce view or widen one filter dimension (Department, Job Level, or Location) to inspect active cohorts.',
      methodologyNote: 'All figures are calculated directly from the loaded dataset. Associations indicate observed statistical differences between leavers and retained employees, not proven causation.',
    };
  }

  if (totalExits === 0) {
    return {
      context: `During the observation period (${OBSERVATION_PERIOD}), the selected cohort (${scopeLabel}) comprises ${headcount.toLocaleString()} employees with 0 recorded exits (0.0% attrition rate).`,
      insight: `All ${headcount.toLocaleString()} employees in this selection were retained. Average job satisfaction is ${fmtNum(factorComparisons.find((f) => f.key === 'Job_Satisfaction')?.overallMean)}/5.0 and average annual CTC is ₹${fmtNum(factorComparisons.find((f) => f.key === 'Annual_CTC_Lakh')?.overallMean)} Lakh.`,
      recommendedAction: 'Document the managerial, workload, and compensation practices sustaining 100% retention in this cohort and replicate them across higher-attrition units.',
      methodologyNote: 'All figures are computed live from the active selection. No individual demographic attributes (age or gender) are used for employee judgment.',
    };
  }

  const topDept = departmentStats[0];
  const topLevel = [...jobLevelStats].sort((a, b) => b.attritionRate - a.attritionRate)[0];
  const topLocation = [...locationStats].sort((a, b) => b.attritionRate - a.attritionRate)[0];
  const topReason = exitReasons[0];
  const secondReason = exitReasons[1];

  const ctcFactor = factorComparisons.find((f) => f.key === 'Annual_CTC_Lakh');
  const satFactor = factorComparisons.find((f) => f.key === 'Job_Satisfaction');
  const wlbFactor = factorComparisons.find((f) => f.key === 'Work_Life_Balance');
  const mgrFactor = factorComparisons.find((f) => f.key === 'Manager_Rating');
  const promoFactor = factorComparisons.find((f) => f.key === 'Years_Since_Promotion');

  const voluntaryPct = safePct(voluntaryExits, totalExits);

  const contextParts: string[] = [
    `Across ${scopeLabel} during ${OBSERVATION_PERIOD}, the workforce selection covers ${headcount.toLocaleString()} employees, of whom ${totalExits.toLocaleString()} exited—producing a ${attritionRate.toFixed(1)}% overall attrition rate (${voluntaryExits} voluntary [${voluntaryPct.toFixed(1)}% of exits] and ${involuntaryExits} involuntary).`,
  ];
  if (avgTenureLeavers !== null) {
    contextParts.push(`Leavers exited at an average tenure of ${avgTenureLeavers.toFixed(2)} years.`);
  }
  if (filters.department === 'All' && topDept) {
    contextParts.push(
      `By department, ${topDept.department} shows the highest attrition rate at ${topDept.attritionRate.toFixed(1)}% (${topDept.exits} of ${topDept.headcount}).`
    );
  }
  if (filters.jobLevel === 'All' && topLevel) {
    contextParts.push(
      `Across job levels, ${topLevel.jobLevel} experiences the steepest turnover at ${topLevel.attritionRate.toFixed(1)}% (${topLevel.exits} exits).`
    );
  }
  if (filters.location === 'All' && topLocation) {
    contextParts.push(
      `Location-wise, ${topLocation.location} leads at ${topLocation.attritionRate.toFixed(1)}% attrition.`
    );
  }

  const insightParts: string[] = [];
  if (overtimeSplit.overtimeYesCount > 0 && overtimeSplit.overtimeNoCount > 0) {
    const gapDirection = overtimeSplit.rateGapPp >= 0 ? 'higher' : 'lower';
    insightParts.push(
      `Overtime shows the strongest operational association with turnover: employees working overtime exited at ${overtimeSplit.overtimeYesRate.toFixed(1)}% (${overtimeSplit.overtimeYesExits}/${overtimeSplit.overtimeYesCount}) versus ${overtimeSplit.overtimeNoRate.toFixed(1)}% (${overtimeSplit.overtimeNoExits}/${overtimeSplit.overtimeNoCount}) for non-overtime peers—a ${Math.abs(overtimeSplit.rateGapPp).toFixed(1)} percentage-point ${gapDirection} rate.`
    );
  }

  if (topReason) {
    const secondText = secondReason
      ? `, followed by "${secondReason.reason}" (${secondReason.count} exits, ${secondReason.shareOfExits.toFixed(1)}%)`
      : '';
    insightParts.push(
      `Among recorded exit reasons, "${topReason.reason}" is the leading category (${topReason.count} exits, ${topReason.shareOfExits.toFixed(1)}% of all exits)${secondText}.`
    );
  }

  const metricDiffs: string[] = [];
  if (ctcFactor?.leaverMean !== null && ctcFactor?.retainedMean !== null && ctcFactor) {
    metricDiffs.push(
      `lower average Annual CTC (₹${ctcFactor.leaverMean.toFixed(2)}L vs ₹${ctcFactor.retainedMean.toFixed(2)}L retained)`
    );
  }
  if (satFactor?.leaverMean !== null && satFactor?.retainedMean !== null && satFactor) {
    metricDiffs.push(
      `lower Job Satisfaction (${satFactor.leaverMean.toFixed(2)} vs ${satFactor.retainedMean.toFixed(2)})`
    );
  }
  if (wlbFactor?.leaverMean !== null && wlbFactor?.retainedMean !== null && wlbFactor) {
    metricDiffs.push(
      `lower Work-Life Balance (${wlbFactor.leaverMean.toFixed(2)} vs ${wlbFactor.retainedMean.toFixed(2)})`
    );
  }
  if (mgrFactor?.leaverMean !== null && mgrFactor?.retainedMean !== null && mgrFactor) {
    metricDiffs.push(
      `lower Manager Rating (${mgrFactor.leaverMean.toFixed(2)} vs ${mgrFactor.retainedMean.toFixed(2)})`
    );
  }
  if (promoFactor?.leaverMean !== null && promoFactor?.retainedMean !== null && promoFactor) {
    metricDiffs.push(
      `${promoFactor.leaverMean.toFixed(2)} yrs since last promotion (vs ${promoFactor.retainedMean.toFixed(2)} yrs retained)`
    );
  }
  if (metricDiffs.length > 0) {
    insightParts.push(`Exiting employees also exhibit observed associations with ${metricDiffs.join(', ')}.`);
  }

  if (highPerformerStats.totalHighPerformers > 0) {
    const topHpReason = highPerformerStats.topReasons[0];
    insightParts.push(
      `Critically, High Performers (Performance Rating 4 or 5; ${highPerformerStats.totalHighPerformers} employees) experienced a ${highPerformerStats.highPerformerRate.toFixed(1)}% attrition rate (${highPerformerStats.highPerformerExits} exits, representing ${highPerformerStats.shareOfAllExits.toFixed(1)}% of all exits)${topHpReason ? `, most frequently citing "${topHpReason.reason}" (${topHpReason.count} exits)` : ''}.`
    );
  }

  const recParts: string[] = [
    `Prioritize structural retention interventions around the highest-impact associations in this selection rather than broad, untargeted perks:`,
    `1) Cap and rebalance sustained overtime in the ${overtimeSplit.overtimeYesCount}-person overtime cohort (${overtimeSplit.overtimeYesRate.toFixed(1)}% attrition);`,
    `2) Audit pay parity and visible career progression paths for high performers (Rating 4–5, ${highPerformerStats.highPerformerRate.toFixed(1)}% attrition) and L1–L2 roles; and`,
    `3) Deploy targeted coaching and structured stay interviews for managers in teams showing lower satisfaction or manager ratings.`,
  ];

  return {
    context: contextParts.join(' '),
    insight: insightParts.join(' '),
    recommendedAction: recParts.join(' '),
    methodologyNote:
      'Analytical note: Metrics reflect observed statistical associations within the selected cohort for 1 April 2025 – 31 March 2026, not proven causal proof. Demographic attributes (Age, Gender) are excluded from evaluative judgments and individual action recommendations.',
  };
}

export function computeDashboardAnalytics(
  records: EmployeeRecord[],
  filters: FilterState
): DashboardAnalytics {
  const headcount = records.length;
  const leavers = records.filter((r) => r.Attrition === 'Yes');
  const retained = records.filter((r) => r.Attrition === 'No');
  const totalExits = leavers.length;
  const retainedCount = retained.length;
  const attritionRate = safePct(totalExits, headcount);

  const voluntaryExits = leavers.filter((r) => r.Exit_Type === 'Voluntary').length;
  const involuntaryExits = leavers.filter((r) => r.Exit_Type === 'Involuntary').length;

  const avgTenureLeavers = safeMean(leavers.map((r) => r.Tenure_Years));
  const avgTenureRetained = safeMean(retained.map((r) => r.Tenure_Years));

  const numericOrCoreFields: Array<keyof EmployeeRecord> = [
    'Department',
    'Job_Level',
    'Location',
    'Tenure_Years',
    'Annual_CTC_Lakh',
    'Overtime',
    'Job_Satisfaction',
    'Work_Life_Balance',
    'Manager_Rating',
    'Performance_Rating',
    'Years_Since_Promotion',
    'Attrition',
  ];
  let totalCellsMissingNonExit = 0;
  for (const r of records) {
    for (const f of numericOrCoreFields) {
      const val = r[f];
      if (val === null || val === undefined || val === '') {
        totalCellsMissingNonExit += 1;
      }
    }
  }
  const blankExitReasonOnExits = leavers.filter(
    (r) => !r.Exit_Reason || r.Exit_Reason.trim() === ''
  ).length;

  // 1. Department stats
  const deptMap = new Map<string, EmployeeRecord[]>();
  for (const r of records) {
    const key = r.Department?.trim() || 'Unspecified';
    const arr = deptMap.get(key) ?? [];
    arr.push(r);
    deptMap.set(key, arr);
  }
  const departmentStats: DepartmentStat[] = Array.from(deptMap.entries())
    .map(([department, group]) => {
      const exits = group.filter((r) => r.Attrition === 'Yes').length;
      const voluntary = group.filter(
        (r) => r.Attrition === 'Yes' && r.Exit_Type === 'Voluntary'
      ).length;
      const involuntary = group.filter(
        (r) => r.Attrition === 'Yes' && r.Exit_Type === 'Involuntary'
      ).length;
      return {
        department,
        headcount: group.length,
        exits,
        retained: group.length - exits,
        attritionRate: safePct(exits, group.length),
        voluntaryExits: voluntary,
        involuntaryExits: involuntary,
        avgCTC: safeMean(group.map((r) => r.Annual_CTC_Lakh)),
      };
    })
    .sort((a, b) => b.attritionRate - a.attritionRate || b.exits - a.exits);

  // 2. Job Level stats
  const levelMap = new Map<string, EmployeeRecord[]>();
  for (const r of records) {
    const key = r.Job_Level?.trim() || 'Unspecified';
    const arr = levelMap.get(key) ?? [];
    arr.push(r);
    levelMap.set(key, arr);
  }
  const jobLevelStats: JobLevelStat[] = Array.from(levelMap.entries())
    .map(([jobLevel, group]) => {
      const levelLeavers = group.filter((r) => r.Attrition === 'Yes');
      return {
        jobLevel,
        headcount: group.length,
        exits: levelLeavers.length,
        retained: group.length - levelLeavers.length,
        attritionRate: safePct(levelLeavers.length, group.length),
        avgCTC: safeMean(group.map((r) => r.Annual_CTC_Lakh)),
        avgTenureLeavers: safeMean(levelLeavers.map((r) => r.Tenure_Years)),
      };
    })
    .sort((a, b) => {
      const oA = JOB_LEVEL_ORDER[a.jobLevel] ?? 99;
      const oB = JOB_LEVEL_ORDER[b.jobLevel] ?? 99;
      if (oA !== oB) return oA - oB;
      return a.jobLevel.localeCompare(b.jobLevel);
    });

  // 3. Location stats
  const locMap = new Map<string, EmployeeRecord[]>();
  for (const r of records) {
    const key = r.Location?.trim() || 'Unspecified';
    const arr = locMap.get(key) ?? [];
    arr.push(r);
    locMap.set(key, arr);
  }
  const locationStats: LocationStat[] = Array.from(locMap.entries())
    .map(([location, group]) => {
      const exits = group.filter((r) => r.Attrition === 'Yes').length;
      return {
        location,
        headcount: group.length,
        exits,
        attritionRate: safePct(exits, group.length),
      };
    })
    .sort((a, b) => b.attritionRate - a.attritionRate);

  // 4. Exit reasons
  const reasonMap = new Map<string, EmployeeRecord[]>();
  for (const r of leavers) {
    const key = r.Exit_Reason?.trim() || 'Unspecified';
    const arr = reasonMap.get(key) ?? [];
    arr.push(r);
    reasonMap.set(key, arr);
  }
  const exitReasons: ExitReasonStat[] = Array.from(reasonMap.entries())
    .map(([reason, group]) => ({
      reason,
      count: group.length,
      shareOfExits: safePct(group.length, totalExits),
      voluntaryCount: group.filter((r) => r.Exit_Type === 'Voluntary').length,
      involuntaryCount: group.filter((r) => r.Exit_Type === 'Involuntary').length,
    }))
    .sort((a, b) => b.count - a.count);

  // 5. Overtime split
  const otYes = records.filter((r) => r.Overtime === 'Yes');
  const otNo = records.filter((r) => r.Overtime === 'No');
  const otYesExits = otYes.filter((r) => r.Attrition === 'Yes').length;
  const otNoExits = otNo.filter((r) => r.Attrition === 'Yes').length;
  const otYesRate = safePct(otYesExits, otYes.length);
  const otNoRate = safePct(otNoExits, otNo.length);

  const overtimeSplit: OvertimeSplit = {
    overtimeYesCount: otYes.length,
    overtimeYesExits: otYesExits,
    overtimeYesRate: otYesRate,
    overtimeNoCount: otNo.length,
    overtimeNoExits: otNoExits,
    overtimeNoRate: otNoRate,
    rateGapPp: otYesRate - otNoRate,
  };

  // 6. Factor comparisons
  const factorComparisons: FactorComparison[] = [
    buildFactorComparison(
      'Job_Satisfaction',
      'Job Satisfaction (1–5)',
      '/ 5',
      records,
      leavers,
      retained,
      {
        lowLabel: 'Low (1–2)',
        lowPredicate: (v) => v <= 2,
        highLabel: 'High (4–5)',
        highPredicate: (v) => v >= 4,
      }
    ),
    buildFactorComparison(
      'Work_Life_Balance',
      'Work-Life Balance (1–5)',
      '/ 5',
      records,
      leavers,
      retained,
      {
        lowLabel: 'Low (1–2)',
        lowPredicate: (v) => v <= 2,
        highLabel: 'High (4–5)',
        highPredicate: (v) => v >= 4,
      }
    ),
    buildFactorComparison(
      'Manager_Rating',
      'Manager Rating (1–5)',
      '/ 5',
      records,
      leavers,
      retained,
      {
        lowLabel: 'Low (1–2)',
        lowPredicate: (v) => v <= 2,
        highLabel: 'High (4–5)',
        highPredicate: (v) => v >= 4,
      }
    ),
    buildFactorComparison(
      'Annual_CTC_Lakh',
      'Annual CTC',
      '₹ Lakh',
      records,
      leavers,
      retained,
      {
        lowLabel: '< ₹6 Lakh',
        lowPredicate: (v) => v < 6,
        highLabel: '≥ ₹12 Lakh',
        highPredicate: (v) => v >= 12,
      }
    ),
    buildFactorComparison(
      'Tenure_Years',
      'Tenure',
      'Years',
      records,
      leavers,
      retained,
      {
        lowLabel: '< 2 Years',
        lowPredicate: (v) => v < 2,
        highLabel: '≥ 5 Years',
        highPredicate: (v) => v >= 5,
      }
    ),
    buildFactorComparison(
      'Years_Since_Promotion',
      'Years Since Promotion',
      'Years',
      records,
      leavers,
      retained,
      {
        lowLabel: '< 1 Year',
        lowPredicate: (v) => v < 1,
        highLabel: '≥ 3 Years',
        highPredicate: (v) => v >= 3,
      }
    ),
    buildFactorComparison(
      'Performance_Rating',
      'Performance Rating (1–5)',
      '/ 5',
      records,
      leavers,
      retained,
      {
        lowLabel: 'Rated 1–3',
        lowPredicate: (v) => v <= 3,
        highLabel: 'Rated 4–5',
        highPredicate: (v) => v >= 4,
      }
    ),
  ];

  // 7. High Performer Attrition Analysis
  const highPerformers = records.filter(
    (r) => isFiniteNumber(r.Performance_Rating) && r.Performance_Rating >= 4
  );
  const otherPerformers = records.filter(
    (r) => isFiniteNumber(r.Performance_Rating) && r.Performance_Rating < 4
  );
  const hpLeavers = highPerformers.filter((r) => r.Attrition === 'Yes');
  const hpRetained = highPerformers.filter((r) => r.Attrition === 'No');
  const otherLeavers = otherPerformers.filter((r) => r.Attrition === 'Yes');

  const hpOtYes = highPerformers.filter((r) => r.Overtime === 'Yes');
  const hpOtNo = highPerformers.filter((r) => r.Overtime === 'No');

  const hpReasonMap = new Map<string, number>();
  for (const r of hpLeavers) {
    const key = r.Exit_Reason?.trim() || 'Unspecified';
    hpReasonMap.set(key, (hpReasonMap.get(key) ?? 0) + 1);
  }
  const topReasons = Array.from(hpReasonMap.entries())
    .map(([reason, count]) => ({
      reason,
      count,
      share: safePct(count, hpLeavers.length),
    }))
    .sort((a, b) => b.count - a.count)
    .slice(0, 3);

  const highPerformerStats: HighPerformerStats = {
    totalHighPerformers: highPerformers.length,
    highPerformerExits: hpLeavers.length,
    highPerformerRate: safePct(hpLeavers.length, highPerformers.length),
    otherPerformersCount: otherPerformers.length,
    otherPerformersExits: otherLeavers.length,
    otherPerformersRate: safePct(otherLeavers.length, otherPerformers.length),
    shareOfAllExits: safePct(hpLeavers.length, totalExits),
    overtimeYesRate:
      hpOtYes.length > 0
        ? safePct(
            hpOtYes.filter((r) => r.Attrition === 'Yes').length,
            hpOtYes.length
          )
        : null,
    overtimeNoRate:
      hpOtNo.length > 0
        ? safePct(
            hpOtNo.filter((r) => r.Attrition === 'Yes').length,
            hpOtNo.length
          )
        : null,
    avgCTCLeavers: safeMean(hpLeavers.map((r) => r.Annual_CTC_Lakh)),
    avgCTCRetained: safeMean(hpRetained.map((r) => r.Annual_CTC_Lakh)),
    avgYearsSincePromotionLeavers: safeMean(hpLeavers.map((r) => r.Years_Since_Promotion)),
    topReasons,
  };

  // 8. Extended aggregations for Advanced Visualizations
  const sortedDepts = departmentStats.map((d) => d.department);
  const sortedLevels = sortJobLevels(jobLevelStats.map((l) => l.jobLevel));
  const sortedLocations = locationStats.map((l) => l.location);

  const scatter3dCohorts = buildScatter3DCohorts(records);
  const workforce3DGrid = buildWorkforce3DGrid(records, sortedDepts, sortedLevels);
  const locationHeatmap = {
    locations: sortedLocations,
    departments: sortedDepts,
    deptCells: buildHeatmapCells(records, sortedLocations, sortedDepts, 'Department'),
    jobLevels: sortedLevels,
    levelCells: buildHeatmapCells(records, sortedLocations, sortedLevels, 'Job_Level'),
  };

  const ratingDistributions = {
    jobSatisfaction: buildRatingDistribution(records, 'Job_Satisfaction'),
    workLifeBalance: buildRatingDistribution(records, 'Work_Life_Balance'),
    managerRating: buildRatingDistribution(records, 'Manager_Rating'),
    performanceRating: buildRatingDistribution(records, 'Performance_Rating'),
  };

  const promotionBuckets = buildPromotionBuckets(records);
  const cohortSummaryRows = buildAggregatedCohortRows(records);

  const story = buildStory(
    records,
    leavers,
    filters,
    departmentStats,
    jobLevelStats,
    locationStats,
    exitReasons,
    overtimeSplit,
    factorComparisons,
    highPerformerStats,
    avgTenureLeavers
  );

  const retentionActions = buildRetentionActions(
    records,
    leavers,
    overtimeSplit,
    factorComparisons,
    exitReasons,
    highPerformerStats,
    attritionRate
  );

  return {
    headcount,
    totalExits,
    retainedCount,
    attritionRate,
    voluntaryExits,
    involuntaryExits,
    avgTenureLeavers,
    avgTenureRetained,
    missingValuesSummary: {
      totalCellsMissingNonExit,
      blankExitReasonOnExits,
    },
    departmentStats,
    jobLevelStats,
    locationStats,
    exitReasons,
    overtimeSplit,
    factorComparisons,
    highPerformerStats,
    story,
    retentionActions,
    scatter3dCohorts,
    workforce3DGrid,
    locationHeatmap,
    ratingDistributions,
    promotionBuckets,
    cohortSummaryRows,
  };
}
