import { ALL_GRADE_LEVELS } from '../data/thaKhanthoOptions';
import {
  PHQALevelKey,
  ST5LevelKey,
  ScreeningRecord,
  SummaryReportConfig,
} from '../types/screening';
import { PHQA_RUBRIC, ST5_RUBRIC } from './scoring';

export const SUMMARY_SCHOOL_ALL = '__ALL__';
export const SUMMARY_SCHOOL_UNSPECIFIED = '__UNSPECIFIED__';

export interface DistributionRow<K extends string> {
  levelKey: K;
  levelLabel: string;
  rangeLabel: string;
  count: number;
  pct: number;
}

export interface GroupAggregateRow {
  label: string;
  count: number;
  normalCount: number;
  phqAModeratePlusCount: number;
  st5HighPlusCount: number;
  item9AlertCount: number;
  priorityCount: number;
  avgPhqA: number;
  avgSt5: number;
}

export interface SummaryStats {
  totalCount: number;
  uniqueSchoolCount: number;
  uniqueGradeCount: number;
  normalCount: number;
  normalPct: number;
  item9AlertCount: number;
  item9AlertPct: number;
  phqAModeratePlusCount: number;
  phqAModeratePlusPct: number;
  st5HighPlusCount: number;
  st5HighPlusPct: number;
  priorityCount: number;
  priorityPct: number;
  avgPhqA: number;
  minPhqA: number;
  maxPhqA: number;
  avgSt5: number;
  minSt5: number;
  maxSt5: number;
  phqADistribution: Array<DistributionRow<PHQALevelKey>>;
  st5Distribution: Array<DistributionRow<ST5LevelKey>>;
  schoolRows: GroupAggregateRow[];
  gradeRows: GroupAggregateRow[];
}

export function normalizeSchoolLabel(school: string | undefined): string {
  const trimmed = (school ?? '').trim();
  return trimmed || 'ไม่ระบุสถานศึกษา';
}

export function normalizeGradeLabel(grade: string | undefined): string {
  const trimmed = (grade ?? '').trim();
  return trimmed || 'ไม่ระบุชั้นเรียน';
}

export function isPriorityRecord(rec: ScreeningRecord): boolean {
  return (
    rec.phqAResult.hasItem9Alert ||
    rec.phqAResult.score >= 10 ||
    rec.st5Result.score >= 8
  );
}

export function filterRecordsForSummary(
  records: ScreeningRecord[],
  config: Pick<SummaryReportConfig, 'selectedSchool' | 'dateFrom' | 'dateTo'>
): ScreeningRecord[] {
  return records
    .filter((rec) => {
      if (config.selectedSchool === SUMMARY_SCHOOL_UNSPECIFIED) {
        if ((rec.generalInfo.school ?? '').trim() !== '') return false;
      } else if (config.selectedSchool !== SUMMARY_SCHOOL_ALL) {
        if ((rec.generalInfo.school ?? '').trim() !== config.selectedSchool) {
          return false;
        }
      }
      if (config.dateFrom && rec.generalInfo.assessmentDate < config.dateFrom) {
        return false;
      }
      if (config.dateTo && rec.generalInfo.assessmentDate > config.dateTo) {
        return false;
      }
      return true;
    })
    .sort((a, b) => {
      const dateDiff = b.generalInfo.assessmentDate.localeCompare(
        a.generalInfo.assessmentDate
      );
      if (dateDiff !== 0) return dateDiff;
      return b.createdAt.localeCompare(a.createdAt);
    });
}

function roundOneDecimal(value: number): number {
  return Math.round(value * 10) / 10;
}

function pctOf(part: number, total: number): number {
  if (total <= 0) return 0;
  return Math.round((part / total) * 100);
}

function aggregateBucket(
  label: string,
  items: ScreeningRecord[]
): GroupAggregateRow {
  const count = items.length;
  let normalCount = 0;
  let phqAModeratePlusCount = 0;
  let st5HighPlusCount = 0;
  let item9AlertCount = 0;
  let priorityCount = 0;
  let phqASum = 0;
  let st5Sum = 0;

  for (const r of items) {
    phqASum += r.phqAResult.score;
    st5Sum += r.st5Result.score;
    if (r.phqAResult.score >= 10) phqAModeratePlusCount += 1;
    if (r.st5Result.score >= 8) st5HighPlusCount += 1;
    if (r.phqAResult.hasItem9Alert) item9AlertCount += 1;
    if (isPriorityRecord(r)) {
      priorityCount += 1;
    } else {
      normalCount += 1;
    }
  }

  return {
    label,
    count,
    normalCount,
    phqAModeratePlusCount,
    st5HighPlusCount,
    item9AlertCount,
    priorityCount,
    avgPhqA: count > 0 ? roundOneDecimal(phqASum / count) : 0,
    avgSt5: count > 0 ? roundOneDecimal(st5Sum / count) : 0,
  };
}

export function computeSummaryStats(records: ScreeningRecord[]): SummaryStats {
  const totalCount = records.length;

  if (totalCount === 0) {
    return {
      totalCount: 0,
      uniqueSchoolCount: 0,
      uniqueGradeCount: 0,
      normalCount: 0,
      normalPct: 0,
      item9AlertCount: 0,
      item9AlertPct: 0,
      phqAModeratePlusCount: 0,
      phqAModeratePlusPct: 0,
      st5HighPlusCount: 0,
      st5HighPlusPct: 0,
      priorityCount: 0,
      priorityPct: 0,
      avgPhqA: 0,
      minPhqA: 0,
      maxPhqA: 0,
      avgSt5: 0,
      minSt5: 0,
      maxSt5: 0,
      phqADistribution: PHQA_RUBRIC.map((b) => ({
        levelKey: b.levelKey,
        levelLabel: b.levelLabel,
        rangeLabel: b.rangeLabel,
        count: 0,
        pct: 0,
      })),
      st5Distribution: ST5_RUBRIC.map((b) => ({
        levelKey: b.levelKey,
        levelLabel: b.levelLabel,
        rangeLabel: b.rangeLabel,
        count: 0,
        pct: 0,
      })),
      schoolRows: [],
      gradeRows: [],
    };
  }

  let phqASum = 0;
  let st5Sum = 0;
  let minPhqA = Infinity;
  let maxPhqA = -Infinity;
  let minSt5 = Infinity;
  let maxSt5 = -Infinity;
  let item9AlertCount = 0;
  let phqAModeratePlusCount = 0;
  let st5HighPlusCount = 0;
  let priorityCount = 0;
  let normalCount = 0;

  const schoolMap = new Map<string, ScreeningRecord[]>();
  const gradeMap = new Map<string, ScreeningRecord[]>();

  for (const r of records) {
    const pScore = r.phqAResult.score;
    const sScore = r.st5Result.score;
    phqASum += pScore;
    st5Sum += sScore;
    if (pScore < minPhqA) minPhqA = pScore;
    if (pScore > maxPhqA) maxPhqA = pScore;
    if (sScore < minSt5) minSt5 = sScore;
    if (sScore > maxSt5) maxSt5 = sScore;

    if (r.phqAResult.hasItem9Alert) item9AlertCount += 1;
    if (pScore >= 10) phqAModeratePlusCount += 1;
    if (sScore >= 8) st5HighPlusCount += 1;
    if (isPriorityRecord(r)) {
      priorityCount += 1;
    } else {
      normalCount += 1;
    }

    const schoolKey = normalizeSchoolLabel(r.generalInfo.school);
    const schoolList = schoolMap.get(schoolKey);
    if (schoolList) {
      schoolList.push(r);
    } else {
      schoolMap.set(schoolKey, [r]);
    }

    const gradeKey = normalizeGradeLabel(r.generalInfo.gradeLevel);
    const gradeList = gradeMap.get(gradeKey);
    if (gradeList) {
      gradeList.push(r);
    } else {
      gradeMap.set(gradeKey, [r]);
    }
  }

  const phqADistribution = PHQA_RUBRIC.map((b) => {
    const count = records.filter(
      (r) => r.phqAResult.levelKey === b.levelKey
    ).length;
    return {
      levelKey: b.levelKey,
      levelLabel: b.levelLabel,
      rangeLabel: b.rangeLabel,
      count,
      pct: pctOf(count, totalCount),
    };
  });

  const st5Distribution = ST5_RUBRIC.map((b) => {
    const count = records.filter(
      (r) => r.st5Result.levelKey === b.levelKey
    ).length;
    return {
      levelKey: b.levelKey,
      levelLabel: b.levelLabel,
      rangeLabel: b.rangeLabel,
      count,
      pct: pctOf(count, totalCount),
    };
  });

  const schoolRows = Array.from(schoolMap.entries())
    .map(([label, items]) => aggregateBucket(label, items))
    .sort((a, b) => {
      if (b.count !== a.count) return b.count - a.count;
      return a.label.localeCompare(b.label, 'th');
    });

  const gradeOrder = new Map<string, number>(
    ALL_GRADE_LEVELS.map((g, idx) => [g, idx])
  );
  const gradeRows = Array.from(gradeMap.entries())
    .map(([label, items]) => aggregateBucket(label, items))
    .sort((a, b) => {
      const idxA = gradeOrder.get(a.label);
      const idxB = gradeOrder.get(b.label);
      if (idxA !== undefined && idxB !== undefined) return idxA - idxB;
      if (idxA !== undefined) return -1;
      if (idxB !== undefined) return 1;
      if (a.label === 'ไม่ระบุชั้นเรียน') return 1;
      if (b.label === 'ไม่ระบุชั้นเรียน') return -1;
      return a.label.localeCompare(b.label, 'th');
    });

  const namedSchoolsCount = Array.from(schoolMap.keys()).filter(
    (s) => s !== 'ไม่ระบุสถานศึกษา'
  ).length;
  const namedGradesCount = Array.from(gradeMap.keys()).filter(
    (g) => g !== 'ไม่ระบุชั้นเรียน'
  ).length;

  return {
    totalCount,
    uniqueSchoolCount: namedSchoolsCount || schoolMap.size,
    uniqueGradeCount: namedGradesCount || gradeMap.size,
    normalCount,
    normalPct: pctOf(normalCount, totalCount),
    item9AlertCount,
    item9AlertPct: pctOf(item9AlertCount, totalCount),
    phqAModeratePlusCount,
    phqAModeratePlusPct: pctOf(phqAModeratePlusCount, totalCount),
    st5HighPlusCount,
    st5HighPlusPct: pctOf(st5HighPlusCount, totalCount),
    priorityCount,
    priorityPct: pctOf(priorityCount, totalCount),
    avgPhqA: roundOneDecimal(phqASum / totalCount),
    minPhqA,
    maxPhqA,
    avgSt5: roundOneDecimal(st5Sum / totalCount),
    minSt5,
    maxSt5,
    phqADistribution,
    st5Distribution,
    schoolRows,
    gradeRows,
  };
}
