import * as XLSX from 'xlsx';
import { DashboardAnalytics, EmployeeRecord, FilterState } from '../types/hr';
import { OBSERVATION_PERIOD } from '../data/dataset';
import { fmtNum, fmtPct } from './analytics';

const NUMERIC_COLUMNS = new Set<keyof EmployeeRecord>([
  'Age',
  'Tenure_Years',
  'Annual_CTC_Lakh',
  'Commute_Minutes',
  'Job_Satisfaction',
  'Work_Life_Balance',
  'Manager_Rating',
  'Performance_Rating',
  'Years_Since_Promotion',
  'Training_Hours',
]);

const EXPECTED_HEADERS: Array<keyof EmployeeRecord> = [
  'Employee_ID',
  'Department',
  'Job_Level',
  'Location',
  'Gender',
  'Age',
  'Tenure_Years',
  'Annual_CTC_Lakh',
  'Work_Mode',
  'Commute_Minutes',
  'Overtime',
  'Job_Satisfaction',
  'Work_Life_Balance',
  'Manager_Rating',
  'Performance_Rating',
  'Years_Since_Promotion',
  'Training_Hours',
  'Attrition',
  'Exit_Date',
  'Exit_Type',
  'Exit_Reason',
];

function normalizeHeader(raw: string): keyof EmployeeRecord | null {
  const clean = raw.replace(/^\uFEFF/, '').trim().toLowerCase().replace(/[\s-]+/g, '_');
  const match = EXPECTED_HEADERS.find((h) => h.toLowerCase() === clean);
  return match ?? null;
}

function toNullableNumber(value: unknown): number | null {
  if (value === null || value === undefined || value === '') return null;
  if (typeof value === 'number') {
    return Number.isFinite(value) ? value : null;
  }
  const str = String(value).trim().replace(/,/g, '');
  if (!str || str.toLowerCase() === 'na' || str.toLowerCase() === 'n/a' || str.toLowerCase() === 'null') {
    return null;
  }
  const num = Number(str);
  return Number.isFinite(num) ? num : null;
}

function toCleanString(value: unknown): string {
  if (value === null || value === undefined) return '';
  return String(value).trim();
}

function normalizeYesNo(value: unknown, fallback: 'Yes' | 'No' = 'No'): 'Yes' | 'No' {
  const s = toCleanString(value).toLowerCase();
  if (s === 'yes' || s === 'y' || s === '1' || s === 'true' || s === 'left' || s === 'exited') {
    return 'Yes';
  }
  if (s === 'no' || s === 'n' || s === '0' || s === 'false' || s === 'active' || s === 'retained') {
    return 'No';
  }
  return fallback;
}

function mapRawRow(rawRow: Record<string, unknown>, rowIndex: number): EmployeeRecord {
  const normalized: Partial<EmployeeRecord> = {};
  for (const [k, v] of Object.entries(rawRow)) {
    const header = normalizeHeader(k);
    if (!header) continue;
    if (NUMERIC_COLUMNS.has(header)) {
      (normalized as Record<string, unknown>)[header] = toNullableNumber(v);
    } else if (header === 'Attrition') {
      normalized.Attrition = normalizeYesNo(v, 'No');
    } else {
      (normalized as Record<string, unknown>)[header] = toCleanString(v);
    }
  }

  return {
    Employee_ID: normalized.Employee_ID || `ROW_${String(rowIndex + 1).padStart(4, '0')}`,
    Department: normalized.Department || 'Unspecified',
    Job_Level: normalized.Job_Level || 'Unspecified',
    Location: normalized.Location || 'Unspecified',
    Gender: normalized.Gender || 'Unspecified',
    Age: normalized.Age ?? null,
    Tenure_Years: normalized.Tenure_Years ?? null,
    Annual_CTC_Lakh: normalized.Annual_CTC_Lakh ?? null,
    Work_Mode: normalized.Work_Mode || 'Unspecified',
    Commute_Minutes: normalized.Commute_Minutes ?? null,
    Overtime: normalized.Overtime ? normalizeYesNo(normalized.Overtime, 'No') : 'No',
    Job_Satisfaction: normalized.Job_Satisfaction ?? null,
    Work_Life_Balance: normalized.Work_Life_Balance ?? null,
    Manager_Rating: normalized.Manager_Rating ?? null,
    Performance_Rating: normalized.Performance_Rating ?? null,
    Years_Since_Promotion: normalized.Years_Since_Promotion ?? null,
    Training_Hours: normalized.Training_Hours ?? null,
    Attrition: normalized.Attrition ?? 'No',
    Exit_Date: normalized.Exit_Date || '',
    Exit_Type: normalized.Exit_Type || '',
    Exit_Reason: normalized.Exit_Reason || '',
  };
}

export async function parseUploadedDataset(
  file: File
): Promise<{ records: EmployeeRecord[]; warnings: string[] }> {
  const ext = file.name.split('.').pop()?.toLowerCase() ?? '';
  const warnings: string[] = [];

  if (!['csv', 'xlsx', 'xls'].includes(ext)) {
    throw new Error('Unsupported file format. Please upload a .csv, .xlsx, or .xls file.');
  }

  const buffer = await file.arrayBuffer();
  const workbook = XLSX.read(buffer, { type: 'array', raw: false });
  const firstSheetName = workbook.SheetNames[0];
  if (!firstSheetName) {
    throw new Error('The uploaded file contains no readable worksheets.');
  }

  const sheet = workbook.Sheets[firstSheetName];
  const rawObjects = XLSX.utils.sheet_to_json<Record<string, unknown>>(sheet, {
    defval: '',
  });

  if (rawObjects.length === 0) {
    throw new Error('The uploaded file has no data rows.');
  }

  const firstKeys = Object.keys(rawObjects[0]).map((k) => normalizeHeader(k)).filter(Boolean);
  if (!firstKeys.includes('Department') || !firstKeys.includes('Attrition')) {
    throw new Error(
      'Missing required columns. Ensure your file includes at least "Department" and "Attrition" headers.'
    );
  }

  const missingRecommended = ['Job_Level', 'Location', 'Tenure_Years', 'Performance_Rating'].filter(
    (col) => !firstKeys.includes(col as keyof EmployeeRecord)
  );
  if (missingRecommended.length > 0) {
    warnings.push(
      `Some optional columns were not found (${missingRecommended.join(', ')}) and were safely defaulted.`
    );
  }

  const records = rawObjects.map((row, idx) => mapRawRow(row, idx));
  return { records, warnings };
}

function escapeCSVCell(val: string | number | null | undefined): string {
  if (val === null || val === undefined) return '';
  const str = String(val);
  if (str.includes(',') || str.includes('"') || str.includes('\n')) {
    return `"${str.replace(/"/g, '""')}"`;
  }
  return str;
}

function triggerDownload(blob: Blob, filename: string) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}

export function downloadFilteredCSV(records: EmployeeRecord[], filters: FilterState) {
  const headerLine = EXPECTED_HEADERS.join(',');
  const dataLines = records.map((rec) =>
    EXPECTED_HEADERS.map((col) => escapeCSVCell(rec[col])).join(',')
  );
  const csvContent = '\uFEFF' + [headerLine, ...dataLines].join('\n');
  const scopeSlug = [filters.department, filters.jobLevel, filters.location]
    .map((s) => s.toLowerCase().replace(/[^a-z0-9]+/g, '-'))
    .join('_');
  const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
  triggerDownload(blob, `attritionlens_filtered_${scopeSlug}.csv`);
}

export function downloadBusinessStory(analytics: DashboardAnalytics, filters: FilterState) {
  const scopeSummary = `Department: ${filters.department} | Job Level: ${filters.jobLevel} | Location: ${filters.location}`;
  const lines: string[] = [
    '========================================================================',
    'ATTRITIONLENS – HR ATTRITION STORY DESK (EXECUTIVE BRIEF)',
    'Bennett University | BBA Semester 5 | Business Storytelling Project',
    '========================================================================',
    `Observation Period : ${OBSERVATION_PERIOD}`,
    `Active Filter Scope: ${scopeSummary}`,
    `Generated On       : ${new Date().toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' })}`,
    '',
    '1. CORE WORKFORCE KPIs',
    '------------------------------------------------------------------------',
    `Total Headcount           : ${analytics.headcount.toLocaleString()}`,
    `Total Exits               : ${analytics.totalExits.toLocaleString()} (Voluntary: ${analytics.voluntaryExits}, Involuntary: ${analytics.involuntaryExits})`,
    `Attrition Rate            : ${fmtPct(analytics.attritionRate, 2)}`,
    `Avg Tenure of Leavers     : ${analytics.avgTenureLeavers !== null ? `${analytics.avgTenureLeavers.toFixed(2)} years` : 'N/A'}`,
    `Avg Tenure of Retained    : ${analytics.avgTenureRetained !== null ? `${analytics.avgTenureRetained.toFixed(2)} years` : 'N/A'}`,
    '',
    '2. BUSINESS STORY (CONTEXT · INSIGHT · RECOMMENDED ACTION)',
    '------------------------------------------------------------------------',
    'CONTEXT:',
    analytics.story.context,
    '',
    'INSIGHT:',
    analytics.story.insight,
    '',
    'RECOMMENDED ACTION:',
    analytics.story.recommendedAction,
    '',
    `Methodology Note: ${analytics.story.methodologyNote}`,
    '',
    '3. DEPARTMENT-WISE ATTRITION BREAKDOWN',
    '------------------------------------------------------------------------',
    ...analytics.departmentStats.map(
      (d) =>
        `- ${d.department.padEnd(18, ' ')} | Headcount: ${String(d.headcount).padStart(4, ' ')} | Exits: ${String(d.exits).padStart(3, ' ')} | Attrition: ${fmtPct(d.attritionRate, 1)}`
    ),
    '',
    '4. JOB-LEVEL ATTRITION BREAKDOWN',
    '------------------------------------------------------------------------',
    ...analytics.jobLevelStats.map(
      (l) =>
        `- ${l.jobLevel.padEnd(18, ' ')} | Headcount: ${String(l.headcount).padStart(4, ' ')} | Exits: ${String(l.exits).padStart(3, ' ')} | Attrition: ${fmtPct(l.attritionRate, 1)}`
    ),
    '',
    '5. EXIT REASONS DISTRIBUTION',
    '------------------------------------------------------------------------',
    ...(analytics.exitReasons.length > 0
      ? analytics.exitReasons.map(
          (r) =>
            `- ${r.reason.padEnd(28, ' ')} | Exits: ${String(r.count).padStart(3, ' ')} (${fmtPct(r.shareOfExits, 1)})`
        )
      : ['- No exits recorded in the current selection.']),
    '',
    '6. WORKPLACE FACTOR ASSOCIATIONS (LEAVERS VS RETAINED)',
    '------------------------------------------------------------------------',
    `- Overtime Yes Attrition: ${fmtPct(analytics.overtimeSplit.overtimeYesRate, 1)} (${analytics.overtimeSplit.overtimeYesExits}/${analytics.overtimeSplit.overtimeYesCount}) vs Overtime No: ${fmtPct(analytics.overtimeSplit.overtimeNoRate, 1)} (${analytics.overtimeSplit.overtimeNoExits}/${analytics.overtimeSplit.overtimeNoCount})`,
    ...analytics.factorComparisons.map(
      (f) =>
        `- ${f.label.padEnd(26, ' ')} | Leavers: ${fmtNum(f.leaverMean)} | Retained: ${fmtNum(f.retainedMean)} | ${f.associationNote}`
    ),
    '',
    '7. HIGH PERFORMER ATTRITION SPOTLIGHT (PERFORMANCE RATING 4 OR 5)',
    '------------------------------------------------------------------------',
    `High Performers Count : ${analytics.highPerformerStats.totalHighPerformers}`,
    `High Performer Exits  : ${analytics.highPerformerStats.highPerformerExits} (${fmtPct(analytics.highPerformerStats.highPerformerRate, 1)} attrition rate)`,
    `Share of Total Exits  : ${fmtPct(analytics.highPerformerStats.shareOfAllExits, 1)}`,
    `Top Exit Reasons (HP) : ${
      analytics.highPerformerStats.topReasons.length > 0
        ? analytics.highPerformerStats.topReasons
            .map((r) => `${r.reason} (${r.count})`)
            .join(', ')
        : 'None'
    }`,
    '',
    '8. THREE PRACTICAL HR RETENTION ACTIONS & MEASURABLE INDICATORS',
    '------------------------------------------------------------------------',
    ...analytics.retentionActions.flatMap((act) => [
      `${act.priority}: ${act.title}`,
      `  Target Group        : ${act.targetGroup}`,
      `  Evidence Basis      : ${act.evidenceBasis}`,
      `  Success Indicator   : ${act.measurableIndicator}`,
      `  Baseline Metric     : ${act.baselineMetric}`,
      '',
    ]),
  ];

  const scopeSlug = [filters.department, filters.jobLevel, filters.location]
    .map((s) => s.toLowerCase().replace(/[^a-z0-9]+/g, '-'))
    .join('_');
  const blob = new Blob([lines.join('\n')], { type: 'text/plain;charset=utf-8;' });
  triggerDownload(blob, `attritionlens_business_story_${scopeSlug}.txt`);
}
