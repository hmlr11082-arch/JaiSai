export type UserRole = 'admin' | 'assessor' | 'viewer';

export type AppView =
  | 'dashboard'
  | 'screening'
  | 'records'
  | 'reports'
  | 'settings';

export interface SummaryReportConfig {
  selectedSchool: string; // '__ALL__' | '__UNSPECIFIED__' | school name
  dateFrom: string;
  dateTo: string;
  includeSchoolBreakdown: boolean;
  includeGradeBreakdown: boolean;
  includeRespondentList: boolean;
  onlyPriorityCasesInList: boolean;
}

export type ScreeningStep =
  | 'general'
  | 'phqa'
  | 'st5'
  | 'review'
  | 'result';

export type ScoreValue = 0 | 1 | 2 | 3;
export type AnswerSlot = ScoreValue | null;

export interface GeneralInfo {
  participantCode: string;
  studentId?: string;
  isAnonymousCode: boolean;
  age: string;
  gradeLevel: string;
  school: string;
  assessmentDate: string; // YYYY-MM-DD
}

export type PHQALevelKey =
  | 'none'
  | 'mild'
  | 'moderate'
  | 'moderately_severe'
  | 'severe';

export type ST5LevelKey =
  | 'low'
  | 'moderate'
  | 'high'
  | 'highest';

export type SemanticTone = 'calm' | 'mild' | 'moderate' | 'urgent';

export interface PHQAResult {
  score: number;
  maxScore: 24;
  levelKey: PHQALevelKey;
  levelLabel: string;
  rangeLabel: string;
  tone: SemanticTone;
  explanation: string;
  nextStep: string;
  item9Score: number;
  hasItem9Alert: boolean;
}

export interface ST5Result {
  score: number;
  maxScore: 15;
  levelKey: ST5LevelKey;
  levelLabel: string;
  rangeLabel: string;
  tone: SemanticTone;
  explanation: string;
  nextStep: string;
}

export interface CompletenessCheck {
  isComplete: boolean;
  missingPhqA: number[];
  missingSt5: number[];
}

export interface ScreeningRecord {
  id: string;
  createdAt: string;
  updatedAt: string;
  isDemoData: boolean;
  createdByRole: UserRole;
  generalInfo: GeneralInfo;
  phqAAnswers: ScoreValue[]; // length 9
  st5Answers: ScoreValue[]; // length 5
  phqAResult: PHQAResult;
  st5Result: ST5Result;
}

export interface EmergencyContact {
  id: string;
  name: string;
  organization: string;
  channel: string; // phone, line, in-person room — admin-configured only
  hours: string;
  verifiedByAdmin: boolean;
  notes: string;
}

export interface BackupSnapshot {
  version: string;
  exportedAt: string;
  mode: 'demo-local';
  records: ScreeningRecord[];
  emergencyContacts: EmergencyContact[];
}
