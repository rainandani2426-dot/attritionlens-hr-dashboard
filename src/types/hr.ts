export type YesNo = 'Yes' | 'No';

export interface EmployeeRecord {
  Employee_ID: string;
  Department: string;
  Job_Level: string;
  Location: string;
  Gender: string;
  Age: number | null;
  Tenure_Years: number | null;
  Annual_CTC_Lakh: number | null;
  Work_Mode: string;
  Commute_Minutes: number | null;
  Overtime: string;
  Job_Satisfaction: number | null;
  Work_Life_Balance: number | null;
  Manager_Rating: number | null;
  Performance_Rating: number | null;
  Years_Since_Promotion: number | null;
  Training_Hours: number | null;
  Attrition: YesNo;
  Exit_Date: string;
  Exit_Type: string;
  Exit_Reason: string;
}

export interface FilterState {
  department: string;
  jobLevel: string;
  location: string;
}

export interface DepartmentStat {
  department: string;
  headcount: number;
  exits: number;
  retained: number;
  attritionRate: number;
  voluntaryExits: number;
  involuntaryExits: number;
  avgCTC: number | null;
}

export interface JobLevelStat {
  jobLevel: string;
  headcount: number;
  exits: number;
  retained: number;
  attritionRate: number;
  avgCTC: number | null;
  avgTenureLeavers: number | null;
}

export interface LocationStat {
  location: string;
  headcount: number;
  exits: number;
  attritionRate: number;
}

export interface ExitReasonStat {
  reason: string;
  count: number;
  shareOfExits: number;
  voluntaryCount: number;
  involuntaryCount: number;
}

export interface FactorComparison {
  key: string;
  label: string;
  unit: string;
  leaverMean: number | null;
  retainedMean: number | null;
  overallMean: number | null;
  delta: number | null;
  leaverCount: number;
  retainedCount: number;
  lowBandLabel?: string;
  lowBandAttritionRate?: number | null;
  highBandLabel?: string;
  highBandAttritionRate?: number | null;
  associationNote: string;
}

export interface OvertimeSplit {
  overtimeYesCount: number;
  overtimeYesExits: number;
  overtimeYesRate: number;
  overtimeNoCount: number;
  overtimeNoExits: number;
  overtimeNoRate: number;
  rateGapPp: number;
}

export interface HighPerformerStats {
  totalHighPerformers: number;
  highPerformerExits: number;
  highPerformerRate: number;
  otherPerformersCount: number;
  otherPerformersExits: number;
  otherPerformersRate: number;
  shareOfAllExits: number;
  overtimeYesRate: number | null;
  overtimeNoRate: number | null;
  avgCTCLeavers: number | null;
  avgCTCRetained: number | null;
  avgYearsSincePromotionLeavers: number | null;
  topReasons: { reason: string; count: number; share: number }[];
}

export interface RetentionAction {
  id: string;
  priority: string;
  title: string;
  targetGroup: string;
  evidenceBasis: string;
  actionSteps: string[];
  measurableIndicator: string;
  baselineMetric: string;
}

export interface StorySection {
  context: string;
  insight: string;
  recommendedAction: string;
  methodologyNote: string;
}

export interface Scatter3DCohort {
  cohortId: string;
  groupLabel: string;
  department: string;
  jobLevel: string;
  location: string;
  attritionStatus: 'Exited' | 'Retained';
  headcount: number;
  avgTenure: number;
  avgCTC: number;
  avgSatisfaction: number;
  avgWLB: number | null;
  avgManagerRating: number | null;
}

export interface Workforce3DCell {
  department: string;
  jobLevel: string;
  deptIndex: number;
  levelIndex: number;
  headcount: number;
  exits: number;
  retained: number;
  attritionRate: number;
  avgCTC: number | null;
}

export interface HeatmapCell {
  location: string;
  category: string;
  headcount: number;
  exits: number;
  attritionRate: number;
  voluntaryExits: number;
  involuntaryExits: number;
}

export interface RatingBucketStat {
  rating: number;
  label: string;
  headcount: number;
  exits: number;
  retained: number;
  attritionRate: number;
}

export interface PromotionBucketStat {
  bucket: string;
  headcount: number;
  exits: number;
  retained: number;
  attritionRate: number;
  avgCTC: number | null;
}

export interface AggregatedCohortRow {
  key: string;
  department: string;
  jobLevel: string;
  location: string;
  headcount: number;
  exits: number;
  retained: number;
  attritionRate: number;
  avgTenure: number | null;
  avgCTC: number | null;
  overtimeShare: number;
  avgSatisfaction: number | null;
  avgManagerRating: number | null;
  topExitReason: string;
}

export interface DashboardAnalytics {
  headcount: number;
  totalExits: number;
  retainedCount: number;
  attritionRate: number;
  voluntaryExits: number;
  involuntaryExits: number;
  avgTenureLeavers: number | null;
  avgTenureRetained: number | null;
  missingValuesSummary: {
    totalCellsMissingNonExit: number;
    blankExitReasonOnExits: number;
  };
  departmentStats: DepartmentStat[];
  jobLevelStats: JobLevelStat[];
  locationStats: LocationStat[];
  exitReasons: ExitReasonStat[];
  overtimeSplit: OvertimeSplit;
  factorComparisons: FactorComparison[];
  highPerformerStats: HighPerformerStats;
  story: StorySection;
  retentionActions: RetentionAction[];
  scatter3dCohorts: Scatter3DCohort[];
  workforce3DGrid: {
    departments: string[];
    jobLevels: string[];
    cells: Workforce3DCell[];
  };
  locationHeatmap: {
    locations: string[];
    departments: string[];
    deptCells: HeatmapCell[];
    jobLevels: string[];
    levelCells: HeatmapCell[];
  };
  ratingDistributions: {
    jobSatisfaction: RatingBucketStat[];
    workLifeBalance: RatingBucketStat[];
    managerRating: RatingBucketStat[];
    performanceRating: RatingBucketStat[];
  };
  promotionBuckets: PromotionBucketStat[];
  cohortSummaryRows: AggregatedCohortRow[];
}
