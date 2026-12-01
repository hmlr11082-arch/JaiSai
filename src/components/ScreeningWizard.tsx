import React, { useMemo, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  Check,
  AlertCircle,
  Printer,
  ShieldCheck,
  Sparkles,
  Edit3,
  FileCheck2,
  Lock,
} from 'lucide-react';
import {
  AnswerSlot,
  EmergencyContact,
  GeneralInfo,
  ScoreValue,
  ScreeningRecord,
  ScreeningStep,
  SemanticTone,
  UserRole,
} from '../types/screening';
import {
  PHQA_INSTRUCTION,
  PHQA_OPTIONS,
  PHQA_QUESTIONS,
  ST5_INSTRUCTION,
  ST5_OPTIONS,
  ST5_QUESTIONS,
  calculatePHQAResult,
  calculateST5Result,
  formatThaiDate,
  generateAnonymousCode,
  validateCompleteness,
} from '../utils/scoring';
import { SafetyContactsBlock } from './SafetyContactsBlock';
import { StudentQrCard } from './StudentQrCard';
import { GoogleSignInButton } from './GoogleSignInButton';
import { CENTRAL_SPREADSHEET_ID } from '../services/googleSheets';

export interface SaveRecordOutcome {
  syncedToSheet: boolean;
  viaCollector?: boolean;
  error?: string;
}

interface ScreeningWizardProps {
  activeRole: UserRole;
  contacts: EmergencyContact[];
  editingRecord: ScreeningRecord | null;
  onCancelEdit: () => void;
  onSaveRecord: (
    record: ScreeningRecord,
    isEdit: boolean
  ) => Promise<SaveRecordOutcome>;
  onPrintRecord: (record: ScreeningRecord) => void;
  onNavigateRecords: () => void;
  onOpenSettings: () => void;
  isStudentKioskMode?: boolean;
  isSheetConnected: boolean;
  hasCollectorConfigured: boolean;
  isLoggingIn: boolean;
  onGoogleSignIn: () => void;
  onUploadSingleRecord: (record: ScreeningRecord) => Promise<SaveRecordOutcome>;
}

const STEPS: Array<{ id: ScreeningStep; order: number; label: string }> = [
  { id: 'general', order: 1, label: 'ข้อมูลทั่วไป' },
  { id: 'phqa', order: 2, label: 'PHQ-A' },
  { id: 'st5', order: 3, label: 'ST-5' },
  { id: 'review', order: 4, label: 'ตรวจทาน' },
  { id: 'result', order: 5, label: 'ผลการประเมิน' },
];

function toneClasses(tone: SemanticTone): {
  surface: string;
  badgeText: string;
  bar: string;
} {
  switch (tone) {
    case 'calm':
      return {
        surface: 'bg-emerald-50/70 border-emerald-200',
        badgeText: 'text-emerald-800',
        bar: 'bg-emerald-600',
      };
    case 'mild':
      return {
        surface: 'bg-sky-50/70 border-sky-200',
        badgeText: 'text-sky-800',
        bar: 'bg-sky-600',
      };
    case 'moderate':
      return {
        surface: 'bg-amber-50/70 border-amber-200',
        badgeText: 'text-amber-800',
        bar: 'bg-amber-600',
      };
    case 'urgent':
      return {
        surface: 'bg-rose-50/70 border-rose-200',
        badgeText: 'text-rose-800',
        bar: 'bg-rose-600',
      };
  }
}

export const ScreeningWizard: React.FC<ScreeningWizardProps> = ({
  activeRole,
  contacts,
  editingRecord,
  onCancelEdit,
  onSaveRecord,
  onPrintRecord,
  onNavigateRecords,
  onOpenSettings,
  isStudentKioskMode = false,
  isSheetConnected,
  hasCollectorConfigured,
  isLoggingIn,
  onGoogleSignIn,
  onUploadSingleRecord,
}) => {
  const todayIso = new Date().toISOString().slice(0, 10);

  const [consentAccepted, setConsentAccepted] = useState<boolean>(
    Boolean(editingRecord) || isStudentKioskMode
  );
  const [step, setStep] = useState<ScreeningStep>('general');

  const [generalInfo, setGeneralInfo] = useState<GeneralInfo>(
    editingRecord
      ? editingRecord.generalInfo
      : {
          participantCode: '',
          studentId: '',
          isAnonymousCode: false,
          age: '',
          gradeLevel: '',
          school: '',
          assessmentDate: todayIso,
        }
  );

  const [phqAAnswers, setPhqAAnswers] = useState<AnswerSlot[]>(
    editingRecord
      ? [...editingRecord.phqAAnswers]
      : Array<AnswerSlot>(9).fill(null)
  );

  const [st5Answers, setSt5Answers] = useState<AnswerSlot[]>(
    editingRecord
      ? [...editingRecord.st5Answers]
      : Array<AnswerSlot>(5).fill(null)
  );

  const [validationError, setValidationError] = useState<string | null>(null);
  const [savedRecord, setSavedRecord] = useState<ScreeningRecord | null>(null);
  const [pendingRecord, setPendingRecord] = useState<ScreeningRecord | null>(null);
  const [confirmSingleUpload, setConfirmSingleUpload] = useState<boolean>(false);
  const [isSubmitting, setIsSubmitting] = useState<boolean>(false);
  const [saveOutcome, setSaveOutcome] = useState<SaveRecordOutcome | null>(null);

  const completeness = useMemo(
    () => validateCompleteness(phqAAnswers, st5Answers),
    [phqAAnswers, st5Answers]
  );

  const isStudentOnlyFlow = isStudentKioskMode || activeRole === 'viewer';
  const visibleSteps = useMemo(
    () => (isStudentOnlyFlow ? STEPS.slice(0, 3) : STEPS),
    [isStudentOnlyFlow]
  );

  const phqAAnsweredCount = phqAAnswers.filter((v) => v !== null).length;
  const st5AnsweredCount = st5Answers.filter((v) => v !== null).length;
  const totalAnsweredCount = phqAAnsweredCount + st5AnsweredCount;
  const totalQuestionsCount = PHQA_QUESTIONS.length + ST5_QUESTIONS.length;
  const rawStepOrder = STEPS.find((s) => s.id === step)?.order ?? 1;
  const currentStepOrder = Math.min(rawStepOrder, visibleSteps.length);

  const handleResetNew = () => {
    setConsentAccepted(isStudentKioskMode);
    setStep('general');
    setGeneralInfo({
      participantCode: '',
      studentId: '',
      isAnonymousCode: false,
      age: '',
      gradeLevel: '',
      school: '',
      assessmentDate: new Date().toISOString().slice(0, 10),
    });
    setPhqAAnswers(Array<AnswerSlot>(9).fill(null));
    setSt5Answers(Array<AnswerSlot>(5).fill(null));
    setValidationError(null);
    setSavedRecord(null);
    setPendingRecord(null);
    setSaveOutcome(null);
    if (editingRecord) {
      onCancelEdit();
    }
  };

  const handleGoToStep = (target: ScreeningStep) => {
    setValidationError(null);
    if (target === 'result' && !savedRecord) {
      return;
    }
    setStep(target);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleNextFromPhqa = () => {
    if (completeness.missingPhqA.length > 0) {
      setValidationError(
        `กรุณาเลือกคำตอบแบบประเมิน PHQ-A ให้ครบทุกข้อก่อนดำเนินการต่อ (ยังไม่ได้ตอบข้อที่ ${completeness.missingPhqA.join(', ')})`
      );
      return;
    }
    setValidationError(null);
    setStep('st5');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleNextFromSt5 = () => {
    if (completeness.missingSt5.length > 0) {
      setValidationError(
        `กรุณาเลือกคำตอบแบบประเมิน ST-5 ให้ครบทุกข้อก่อนดำเนินการต่อ (ยังไม่ได้ตอบข้อที่ ${completeness.missingSt5.join(', ')})`
      );
      return;
    }
    setValidationError(null);
    setStep('review');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const executeSave = async (record: ScreeningRecord) => {
    setIsSubmitting(true);
    try {
      const outcome = await onSaveRecord(record, Boolean(editingRecord));
      setSaveOutcome(outcome);
      setSavedRecord(record);
      setPendingRecord(null);
      setValidationError(null);
      setStep('result');
      window.scrollTo({ top: 0, behavior: 'smooth' });
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleConfirmAndSave = async () => {
    const check = validateCompleteness(phqAAnswers, st5Answers);
    if (!check.isComplete) {
      const parts: string[] = [];
      if (check.missingPhqA.length > 0) {
        parts.push(`PHQ-A ข้อที่ ${check.missingPhqA.join(', ')}`);
      }
      if (check.missingSt5.length > 0) {
        parts.push(`ST-5 ข้อที่ ${check.missingSt5.join(', ')}`);
      }
      setValidationError(
        `ยังตอบแบบประเมินไม่ครบ จึงยังไม่สามารถสรุปผลคะแนนสมบูรณ์ได้ กรุณาตอบเพิ่มเติม: ${parts.join(' และ ')}`
      );
      return;
    }

    const solidPhqA = phqAAnswers as ScoreValue[];
    const solidSt5 = st5Answers as ScoreValue[];
    const phqAResult = calculatePHQAResult(solidPhqA);
    const st5Result = calculateST5Result(solidSt5);

    const nowIso = new Date().toISOString();
    const finalCode = generalInfo.participantCode.trim()
      ? generalInfo.participantCode.trim()
      : generalInfo.isAnonymousCode
      ? generateAnonymousCode()
      : 'ไม่ระบุชื่อ';

    const record: ScreeningRecord = {
      id: editingRecord ? editingRecord.id : `rec-${Date.now()}`,
      createdAt: editingRecord ? editingRecord.createdAt : nowIso,
      updatedAt: nowIso,
      isDemoData: false,
      createdByRole: activeRole,
      generalInfo: {
        ...generalInfo,
        participantCode: finalCode,
        studentId: generalInfo.studentId?.trim() || undefined,
        assessmentDate: generalInfo.assessmentDate || todayIso,
      },
      phqAAnswers: solidPhqA,
      st5Answers: solidSt5,
      phqAResult,
      st5Result,
    };

    if (isSheetConnected || hasCollectorConfigured) {
      setPendingRecord(record);
      return;
    }

    await executeSave(record);
  };

  // Pre-assessment Privacy & Screening Warning Gate
  if (!consentAccepted) {
    return (
      <div className="max-w-4xl mx-auto px-4 sm:px-6 py-6 sm:py-8 space-y-6">
        {activeRole !== 'viewer' && !editingRecord && (
          <StudentQrCard defaultOpen={true} />
        )}

        <div className="bg-white border border-[#EDF1F7] rounded-2xl shadow-[0_2px_10px_-3px_rgba(15,23,42,0.04)] p-6 sm:p-8 space-y-6">
          <div className="space-y-2">
            <p className="text-xs font-semibold text-[#0066FF]">
              ข้อมูลก่อนเริ่มทำแบบคัดกรอง · ความเป็นส่วนตัวและความปลอดภัย
            </p>
            <h1 className="text-2xl sm:text-3xl font-bold text-slate-900 text-balance">
              แบบคัดกรองสุขภาพจิตวัยรุ่นเบื้องต้น (PHQ-A และ ST-5)
            </h1>
            <p className="text-sm sm:text-base text-slate-600 leading-relaxed">
              แบบประเมินนี้ช่วยให้คุณหรือผู้ดูแลเข้าใจความรู้สึกและระดับความเครียดในช่วง 2–4 สัปดาห์ที่ผ่านมาอย่างอ่อนโยนและเป็นระบบ ไม่มีคำตอบที่ถูกหรือผิด
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="rounded-xl border border-[#EDF1F7] bg-slate-50/70 p-4 space-y-2">
              <div className="flex items-center gap-2 text-sm font-semibold text-slate-900">
                <ShieldCheck className="w-4 h-4 text-[#0066FF] shrink-0" aria-hidden="true" />
                <span>เครื่องมือคัดกรองเบื้องต้น ไม่ใช่การวินิจฉัยโรค</span>
              </div>
              <p className="text-xs sm:text-sm text-slate-600 leading-relaxed">
                คะแนนที่ได้เป็นเพียงข้อมูลเบื้องต้นเพื่อการดูแลและส่งต่ออย่างเหมาะสม ไม่ใช่การวินิจฉัยทางการแพทย์หรือการตัดสินตัวตนของคุณ
              </p>
            </div>

            <div className="rounded-xl border border-[#EDF1F7] bg-slate-50/70 p-4 space-y-2">
              <div className="flex items-center gap-2 text-sm font-semibold text-slate-900">
                <Lock className="w-4 h-4 text-[#0066FF] shrink-0" aria-hidden="true" />
                <span>การปกป้องความเป็นส่วนตัว (PDPA &amp; การจัดเก็บในเครื่อง)</span>
              </div>
              <p className="text-xs sm:text-sm text-slate-600 leading-relaxed">
                สามารถระบุชื่อ–นามสกุลจริงเพื่อใช้ติดตามดูแลรายบุคคล หรือเลือกใช้ “รหัสแทนชื่อจริง” เพื่อลดการระบุตัวตนได้ โดยข้อมูลจะบันทึกในเบราว์เซอร์เครื่องนี้เท่านั้น (ยังไม่ได้ซิงก์ขึ้นคลาวด์)
              </p>
            </div>
          </div>

          <div className="rounded-xl border border-[#EDF1F7] bg-white p-4 space-y-2 text-xs sm:text-sm text-slate-700">
            <div className="font-semibold text-slate-900">ขั้นตอนการประเมิน (ใช้เวลาประมาณ 3–5 นาที)</div>
            <div className="flex flex-wrap items-center gap-2 text-slate-600">
              <span>1. ข้อมูลทั่วไป</span>
              <span aria-hidden="true">→</span>
              <span>2. แบบคัดกรอง PHQ-A (9 ข้อ)</span>
              <span aria-hidden="true">→</span>
              <span>3. แบบประเมินความเครียด ST-5 (5 ข้อ)</span>
              {!isStudentOnlyFlow && (
                <>
                  <span aria-hidden="true">→</span>
                  <span>4. ตรวจทานคำตอบ</span>
                  <span aria-hidden="true">→</span>
                  <span>5. ดูผลการประเมิน</span>
                </>
              )}
            </div>
          </div>

          <div className="pt-2 flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3">
            <p className="text-xs text-slate-500">
              หากกำลังรู้สึกไม่ปลอดภัยหรือต้องการความช่วยเหลือเร่งด่วน สามารถติดต่อผู้ใหญ่ที่ไว้ใจได้ใกล้ตัวทันที
            </p>
            <button
              type="button"
              onClick={() => setConsentAccepted(true)}
              className="min-h-[48px] px-6 py-3 bg-[#0066FF] hover:bg-[#0052CC] text-white text-sm sm:text-base font-semibold rounded-xl transition-colors whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0066FF] focus-visible:ring-offset-2"
            >
              รับทราบและเริ่มทำแบบคัดกรอง
            </button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="max-w-4xl mx-auto px-4 sm:px-6 py-6 sm:py-8 space-y-6">
      {/* Editing Mode Header Notice */}
      {editingRecord && step !== 'result' && (
        <div className="rounded-xl border border-amber-200 bg-amber-50/70 px-4 py-3 flex flex-wrap items-center justify-between gap-3 text-sm">
          <span className="text-amber-900 font-medium">
            กำลังแก้ไขรายการ: {editingRecord.generalInfo.participantCode} · วันที่ประเมิน{' '}
            {formatThaiDate(editingRecord.generalInfo.assessmentDate)}
          </span>
          <button
            type="button"
            onClick={onCancelEdit}
            className="text-xs font-semibold text-slate-700 underline underline-offset-2 hover:text-slate-900"
          >
            ยกเลิกการแก้ไข
          </button>
        </div>
      )}

      {/* Stepper & Progress Indicator */}
      <div className="bg-white border border-[#EDF1F7] rounded-2xl p-4 sm:p-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="text-xs sm:text-sm font-medium text-slate-600 tabular-nums">
            ขั้นตอนที่ {currentStepOrder} จาก {visibleSteps.length} · ตอบคำถามแล้ว{' '}
            <span className="font-semibold text-slate-900">
              {totalAnsweredCount} / {totalQuestionsCount} ข้อ
            </span>
          </div>
          <div className="text-xs text-slate-500 tabular-nums">
            ความคืบหน้าคำถาม{' '}
            {Math.round((totalAnsweredCount / totalQuestionsCount) * 100)}%
          </div>
        </div>

        {/* Visual Progress Bar */}
        <div
          className="w-full h-2 bg-slate-100 rounded-full overflow-hidden"
          role="progressbar"
          aria-valuenow={Math.round((totalAnsweredCount / totalQuestionsCount) * 100)}
          aria-valuemin={0}
          aria-valuemax={100}
        >
          <div
            className="h-full bg-[#0066FF] transition-all duration-200"
            style={{
              width: `${Math.max(
                6,
                Math.round((currentStepOrder / visibleSteps.length) * 100)
              )}%`,
            }}
          />
        </div>

        {/* Stepper Navigation Buttons */}
        <ol
          className={`grid gap-1.5 sm:gap-2 ${
            isStudentOnlyFlow ? 'grid-cols-3' : 'grid-cols-5'
          }`}
        >
          {visibleSteps.map((s) => {
            const isCurrent = s.id === step;
            const isDone =
              Boolean(savedRecord) ||
              s.order < currentStepOrder ||
              (s.id === 'result' && Boolean(savedRecord));
            const canClick =
              s.id !== 'result'
                ? step !== 'result'
                : Boolean(savedRecord);

            return (
              <li key={s.id}>
                <button
                  type="button"
                  disabled={!canClick}
                  onClick={() => canClick && handleGoToStep(s.id)}
                  className={`w-full min-h-[44px] px-1.5 sm:px-3 py-2 rounded-lg text-center transition-colors flex flex-col sm:flex-row items-center justify-center gap-1 text-[11px] sm:text-xs font-medium ${
                    isCurrent
                      ? 'bg-[#0066FF] text-white font-semibold'
                      : isDone
                      ? 'bg-[#EFF6FF] text-[#0044AA] border border-[#DBEAFE] hover:bg-[#DBEAFE]'
                      : 'bg-slate-50 text-slate-500 border border-[#EDF1F7]'
                  } disabled:cursor-default`}
                >
                  <span className="tabular-nums shrink-0">
                    {isDone && !isCurrent ? '✓' : `${s.order}.`}
                  </span>
                  <span className="truncate">{s.label}</span>
                </button>
              </li>
            );
          })}
        </ol>
      </div>

      {/* Validation Alert if Incomplete */}
      {validationError && (
        <div
          role="alert"
          className="rounded-xl border border-amber-300 bg-amber-50 p-4 flex items-start gap-3 text-sm text-amber-950"
        >
          <AlertCircle className="w-5 h-5 text-amber-700 shrink-0 mt-0.5" aria-hidden="true" />
          <div className="space-y-1">
            <p className="font-semibold">ยังกรอกข้อมูลไม่ครบถ้วน</p>
            <p>{validationError}</p>
          </div>
        </div>
      )}

      {/* Compact non-blocking notice when entering directly via Student QR */}
      {isStudentKioskMode && step === 'general' && (
        <div className="rounded-xl border border-[#DBEAFE] bg-[#EFF6FF] px-4 py-3 flex items-start gap-2.5 text-xs sm:text-sm text-slate-700">
          <ShieldCheck className="w-4 h-4 text-[#0066FF] shrink-0 mt-0.5" aria-hidden="true" />
          <p className="leading-relaxed">
            <strong className="text-slate-900">แบบคัดกรองสุขภาพจิตวัยรุ่นเบื้องต้น (PHQ-A และ ST-5):</strong>{' '}
            เครื่องมือนี้ใช้เพื่อการคัดกรองเบื้องต้น ไม่ใช่การวินิจฉัยโรค สามารถกรอกข้อมูลจริงหรือสลับเป็นรหัสแทนชื่อได้
          </p>
        </div>
      )}

      {/* STEP 1: GENERAL INFO */}
      {step === 'general' && (
        <section className="bg-white border border-[#EDF1F7] rounded-2xl p-6 sm:p-8 space-y-6">
          <div className="space-y-1.5 border-b border-slate-100 pb-4">
            <h2 className="text-xl font-bold text-slate-900">
              ขั้นตอนที่ 1: ข้อมูลทั่วไปของผู้รับการประเมิน
            </h2>
            <p className="text-sm text-slate-600">
              สามารถระบุข้อมูลจริง (ชื่อ–นามสกุล) เพื่อติดตามดูแลรายบุคคล หรือสลับเป็น “ใช้รหัสแทนชื่อจริง” หากต้องการปกปิดตัวตน
            </p>
          </div>

          {/* Real Info vs Anonymous Code Switch */}
          <div className="space-y-2">
            <span className="block text-xs font-semibold text-slate-600">
              รูปแบบการระบุตัวตน
            </span>
            <div
              role="group"
              aria-label="เลือกรูปแบบการระบุตัวตน"
              className="inline-flex flex-wrap gap-1.5 p-1 bg-[#F8FAFC] border border-[#EDF1F7] rounded-xl"
            >
              <button
                type="button"
                onClick={() => {
                  setValidationError(null);
                  setGeneralInfo((prev) => ({
                    ...prev,
                    isAnonymousCode: false,
                  }));
                }}
                className={`min-h-[38px] px-4 py-1.5 text-xs sm:text-sm font-medium rounded-lg transition-colors ${
                  !generalInfo.isAnonymousCode
                    ? 'bg-[#0066FF] text-white font-semibold'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                ระบุข้อมูลจริง (ชื่อ–นามสกุล)
              </button>
              <button
                type="button"
                onClick={() => {
                  setValidationError(null);
                  setGeneralInfo((prev) => ({
                    ...prev,
                    isAnonymousCode: true,
                  }));
                }}
                className={`min-h-[38px] px-4 py-1.5 text-xs sm:text-sm font-medium rounded-lg transition-colors ${
                  generalInfo.isAnonymousCode
                    ? 'bg-[#0066FF] text-white font-semibold'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                ใช้รหัสแทนชื่อจริง (ไม่เปิดเผยชื่อ)
              </button>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
            <div className={generalInfo.isAnonymousCode ? 'sm:col-span-2 space-y-2' : 'space-y-2'}>
              <div className="flex flex-wrap items-center justify-between gap-2">
                <label
                  htmlFor="participant-code"
                  className="block text-sm font-semibold text-slate-800"
                >
                  {generalInfo.isAnonymousCode
                    ? 'รหัสผู้รับการประเมิน (เช่น STD-2045)'
                    : 'ชื่อ–นามสกุล ผู้รับการประเมิน *'}
                </label>
                {generalInfo.isAnonymousCode && (
                  <button
                    type="button"
                    onClick={() =>
                      setGeneralInfo((prev) => ({
                        ...prev,
                        participantCode: generateAnonymousCode(),
                        isAnonymousCode: true,
                      }))
                    }
                    className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#0066FF] hover:text-[#003D99] py-1 px-2.5 rounded-lg bg-[#EFF6FF] border border-[#DBEAFE] transition-colors"
                  >
                    <Sparkles className="w-3.5 h-3.5" aria-hidden="true" />
                    สุ่มรหัสแทนชื่อจริง
                  </button>
                )}
              </div>
              <input
                id="participant-code"
                type="text"
                maxLength={80}
                value={generalInfo.participantCode}
                onChange={(e) => {
                  setValidationError(null);
                  setGeneralInfo((prev) => ({
                    ...prev,
                    participantCode: e.target.value,
                  }));
                }}
                placeholder={
                  generalInfo.isAnonymousCode
                    ? 'เช่น STD-2045 (หากเว้นว่างระบบจะสุ่มรหัสให้อัตโนมัติ)'
                    : 'ระบุชื่อ–นามสกุลจริง เช่น ด.ญ. มานี ใจดี'
                }
                className="w-full min-h-[44px] px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-[#0066FF] focus:border-[#0066FF]"
              />
            </div>

            {!generalInfo.isAnonymousCode && (
              <div className="space-y-2">
                <label
                  htmlFor="student-id"
                  className="block text-sm font-medium text-slate-800"
                >
                  รหัสนักเรียน / เลขประจำตัว (ไม่บังคับ)
                </label>
                <input
                  id="student-id"
                  type="text"
                  maxLength={40}
                  value={generalInfo.studentId || ''}
                  onChange={(e) =>
                    setGeneralInfo((prev) => ({
                      ...prev,
                      studentId: e.target.value,
                    }))
                  }
                  placeholder="เช่น 650142"
                  className="w-full min-h-[44px] px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm text-slate-900 placeholder:text-slate-400 font-mono-tabular focus:outline-none focus:ring-2 focus:ring-[#0066FF] focus:border-[#0066FF]"
                />
              </div>
            )}

            <div className="space-y-1.5">
              <label
                htmlFor="age"
                className="block text-sm font-medium text-slate-800"
              >
                อายุ (ปี · ไม่บังคับ)
              </label>
              <input
                id="age"
                type="number"
                min={10}
                max={25}
                value={generalInfo.age}
                onChange={(e) =>
                  setGeneralInfo((prev) => ({ ...prev, age: e.target.value }))
                }
                placeholder="เช่น 15"
                className="w-full min-h-[44px] px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm text-slate-900 placeholder:text-slate-400 tabular-nums focus:outline-none focus:ring-2 focus:ring-[#0066FF]"
              />
            </div>

            <div className="space-y-1.5">
              <label
                htmlFor="grade"
                className="block text-sm font-medium text-slate-800"
              >
                ชั้นเรียน (ไม่บังคับ)
              </label>
              <input
                id="grade"
                type="text"
                maxLength={40}
                value={generalInfo.gradeLevel}
                onChange={(e) =>
                  setGeneralInfo((prev) => ({
                    ...prev,
                    gradeLevel: e.target.value,
                  }))
                }
                placeholder="เช่น ม.3/1 หรือ ปวช.1"
                className="w-full min-h-[44px] px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-[#0066FF]"
              />
            </div>

            <div className="space-y-1.5">
              <label
                htmlFor="school"
                className="block text-sm font-medium text-slate-800"
              >
                โรงเรียน / สถานศึกษา (ไม่บังคับ)
              </label>
              <input
                id="school"
                type="text"
                maxLength={80}
                value={generalInfo.school}
                onChange={(e) =>
                  setGeneralInfo((prev) => ({ ...prev, school: e.target.value }))
                }
                placeholder="ระบุชื่อโรงเรียนหรือสถานศึกษา"
                className="w-full min-h-[44px] px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-[#0066FF]"
              />
            </div>

            <div className="space-y-1.5">
              <label
                htmlFor="assessment-date"
                className="block text-sm font-medium text-slate-800"
              >
                วันที่ประเมิน
              </label>
              <input
                id="assessment-date"
                type="date"
                value={generalInfo.assessmentDate}
                onChange={(e) =>
                  setGeneralInfo((prev) => ({
                    ...prev,
                    assessmentDate: e.target.value,
                  }))
                }
                className="w-full min-h-[44px] px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm text-slate-900 tabular-nums focus:outline-none focus:ring-2 focus:ring-[#0066FF]"
              />
            </div>
          </div>

          <div
            className={`pt-4 border-t border-slate-100 flex items-center gap-4 ${
              isStudentKioskMode ? 'justify-end' : 'justify-between'
            }`}
          >
            {!isStudentKioskMode && (
              <button
                type="button"
                onClick={() => setConsentAccepted(false)}
                className="min-h-[44px] px-4 py-2 text-sm font-medium text-slate-600 hover:text-slate-900 rounded-xl border border-[#EDF1F7] hover:bg-slate-50 transition-colors"
              >
                อ่านคำชี้แจงอีกครั้ง
              </button>
            )}
            <button
              type="button"
              onClick={() => {
                if (!generalInfo.isAnonymousCode && !generalInfo.participantCode.trim()) {
                  setValidationError(
                    'กรุณาระบุชื่อ–นามสกุลผู้รับการประเมิน หรือสลับเป็นโหมด “ใช้รหัสแทนชื่อจริง” หากไม่ต้องการระบุชื่อ'
                  );
                  return;
                }
                handleGoToStep('phqa');
              }}
              className="min-h-[48px] px-6 py-2.5 bg-[#0066FF] hover:bg-[#0052CC] text-white text-sm font-semibold rounded-xl inline-flex items-center gap-2 transition-colors"
            >
              <span>ถัดไป: แบบประเมิน PHQ-A</span>
              <ArrowRight className="w-4 h-4" aria-hidden="true" />
            </button>
          </div>
        </section>
      )}

      {/* STEP 2: PHQ-A */}
      {step === 'phqa' && (
        <section className="space-y-5">
          <div className="bg-white border border-[#EDF1F7] rounded-2xl p-6 space-y-2">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="text-xs font-semibold text-[#0066FF]">
                แบบประเมินชุดที่ 1: PHQ-A (9 ข้อ)
              </span>
              <span className="text-xs text-slate-500 tabular-nums">
                ตอบแล้ว {phqAAnsweredCount} / 9 ข้อ
              </span>
            </div>
            <h2 className="text-lg sm:text-xl font-bold text-slate-900">
              คำชี้แจง: “{PHQA_INSTRUCTION}”
            </h2>
            <p className="text-sm text-slate-600">
              กรุณาเลือกคำตอบที่ตรงกับความรู้สึกของคุณมากที่สุดในแต่ละข้อ (เลือกได้ข้อละ 1 คำตอบ)
            </p>
          </div>

          <div className="space-y-4">
            {PHQA_QUESTIONS.map((q, idx) => {
              const selected = phqAAnswers[idx];
              const isMissing =
                validationError !== null && selected === null;

              return (
                <div
                  key={q.number}
                  className={`bg-white rounded-2xl border p-5 sm:p-6 space-y-4 transition-colors ${
                    isMissing ? 'border-amber-400 bg-amber-50/20' : 'border-[#EDF1F7]'
                  }`}
                >
                  <div className="flex items-start justify-between gap-3">
                    <h3 className="text-base sm:text-lg font-semibold text-slate-900 leading-snug">
                      <span className="tabular-nums text-[#0066FF] mr-2">
                        {q.number}.
                      </span>
                      {q.text}
                    </h3>
                    {selected !== null && (
                      <span className="text-xs font-medium text-[#0066FF] whitespace-nowrap shrink-0 tabular-nums">
                        เลือกแล้ว ({selected} คะแนน)
                      </span>
                    )}
                  </div>

                  <div
                    role="radiogroup"
                    aria-label={`คำถาม PHQ-A ข้อที่ ${q.number}`}
                    className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2.5"
                  >
                    {PHQA_OPTIONS.map((opt) => {
                      const isChosen = selected === opt.value;
                      return (
                        <button
                          key={opt.value}
                          type="button"
                          role="radio"
                          aria-checked={isChosen}
                          onClick={() => {
                            const next = [...phqAAnswers];
                            next[idx] = opt.value;
                            setPhqAAnswers(next);
                            setValidationError(null);
                          }}
                          className={`min-h-[52px] px-4 py-3 rounded-xl border text-left transition-all flex items-center justify-between gap-2 ${
                            isChosen
                              ? 'bg-[#0066FF] border-[#0066FF] text-white font-semibold'
                              : 'bg-slate-50/70 border-[#EDF1F7] text-slate-800 hover:bg-[#EFF6FF] hover:border-[#93C5FD]'
                          }`}
                        >
                          <span className="text-sm">{opt.label}</span>
                          <span
                            className={`text-xs font-mono-tabular px-2 py-0.5 rounded ${
                              isChosen
                                ? 'bg-[#0052CC] text-blue-50'
                                : 'bg-white text-slate-500 border border-[#EDF1F7]'
                            }`}
                          >
                            {opt.value}
                          </span>
                        </button>
                      );
                    })}
                  </div>

                  {/* Calm, supportive inline notice if Question 9 > 0 */}
                  {q.isSafetySensitive && selected !== null && selected > 0 && (
                    <div className="rounded-xl border border-rose-200 bg-rose-50/70 p-4 text-sm text-slate-800 space-y-1">
                      <p className="font-semibold text-rose-900">
                        ข้อความห่วงใยจากระบบคัดกรอง
                      </p>
                      <p className="leading-relaxed">
                        ขอบคุณที่กล้าบอกเล่าความรู้สึกนี้ ควรให้ผู้ใหญ่ที่ไว้ใจได้ ผู้ปกครอง หรือบุคลากรสุขภาพที่เหมาะสมเข้ามาช่วยดูแลและประเมินร่วมกันโดยเร็ว คุณไม่จำเป็นต้องแบกรับความรู้สึกนี้เพียงลำพัง
                      </p>
                    </div>
                  )}
                </div>
              );
            })}
          </div>

          <div className="bg-white border border-[#EDF1F7] rounded-2xl p-4 sm:p-5 flex items-center justify-between gap-4">
            <button
              type="button"
              onClick={() => handleGoToStep('general')}
              className="min-h-[48px] px-4 py-2.5 text-sm font-medium text-slate-700 border border-slate-300 rounded-xl hover:bg-slate-50 inline-flex items-center gap-2"
            >
              <ArrowLeft className="w-4 h-4" aria-hidden="true" />
              <span>ย้อนกลับ</span>
            </button>
            <button
              type="button"
              onClick={handleNextFromPhqa}
              className="min-h-[48px] px-6 py-2.5 bg-[#0066FF] hover:bg-[#0052CC] text-white text-sm font-semibold rounded-xl inline-flex items-center gap-2"
            >
              <span>ถัดไป: แบบประเมิน ST-5</span>
              <ArrowRight className="w-4 h-4" aria-hidden="true" />
            </button>
          </div>
        </section>
      )}

      {/* STEP 3: ST-5 */}
      {step === 'st5' && (
        <section className="space-y-5">
          <div className="bg-white border border-[#EDF1F7] rounded-2xl p-6 space-y-2">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="text-xs font-semibold text-[#0066FF]">
                แบบประเมินชุดที่ 2: ST-5 (5 ข้อ)
              </span>
              <span className="text-xs text-slate-500 tabular-nums">
                ตอบแล้ว {st5AnsweredCount} / 5 ข้อ
              </span>
            </div>
            <h2 className="text-lg sm:text-xl font-bold text-slate-900">
              คำชี้แจง: “{ST5_INSTRUCTION}”
            </h2>
            <p className="text-sm text-slate-600">
              แต่ละข้อให้เลือกหนึ่งคะแนน: 0, 1, 2 หรือ 3 ตามระดับความรู้สึกของคุณ
            </p>
          </div>

          <div className="space-y-4">
            {ST5_QUESTIONS.map((q, idx) => {
              const selected = st5Answers[idx];
              const isMissing =
                validationError !== null && selected === null;

              return (
                <div
                  key={q.number}
                  className={`bg-white rounded-2xl border p-5 sm:p-6 space-y-4 transition-colors ${
                    isMissing ? 'border-amber-400 bg-amber-50/20' : 'border-[#EDF1F7]'
                  }`}
                >
                  <div className="flex items-start justify-between gap-3">
                    <h3 className="text-base sm:text-lg font-semibold text-slate-900 leading-snug">
                      <span className="tabular-nums text-[#0066FF] mr-2">
                        {q.number}.
                      </span>
                      {q.text}
                    </h3>
                    {selected !== null && (
                      <span className="text-xs font-medium text-[#0066FF] whitespace-nowrap shrink-0 tabular-nums">
                        คะแนน {selected}
                      </span>
                    )}
                  </div>

                  <div
                    role="radiogroup"
                    aria-label={`คำถาม ST-5 ข้อที่ ${q.number}`}
                    className="grid grid-cols-2 lg:grid-cols-4 gap-2.5"
                  >
                    {ST5_OPTIONS.map((opt) => {
                      const isChosen = selected === opt.value;
                      return (
                        <button
                          key={opt.value}
                          type="button"
                          role="radio"
                          aria-checked={isChosen}
                          onClick={() => {
                            const next = [...st5Answers];
                            next[idx] = opt.value;
                            setSt5Answers(next);
                            setValidationError(null);
                          }}
                          className={`min-h-[60px] px-4 py-3 rounded-xl border text-left transition-all flex flex-col justify-center gap-0.5 ${
                            isChosen
                              ? 'bg-[#0066FF] border-[#0066FF] text-white'
                              : 'bg-slate-50/70 border-[#EDF1F7] text-slate-800 hover:bg-[#EFF6FF] hover:border-[#93C5FD]'
                          }`}
                        >
                          <div className="text-base font-bold font-mono-tabular">
                            {opt.scoreText} คะแนน
                          </div>
                          <div
                            className={`text-xs ${
                              isChosen ? 'text-blue-50' : 'text-slate-600'
                            }`}
                          >
                            {opt.label}
                          </div>
                        </button>
                      );
                    })}
                  </div>
                </div>
              );
            })}
          </div>

          <div className="bg-white border border-[#EDF1F7] rounded-2xl p-4 sm:p-5 flex items-center justify-between gap-4">
            <button
              type="button"
              onClick={() => handleGoToStep('phqa')}
              className="min-h-[48px] px-4 py-2.5 text-sm font-medium text-slate-700 border border-slate-300 rounded-xl hover:bg-slate-50 inline-flex items-center gap-2"
            >
              <ArrowLeft className="w-4 h-4" aria-hidden="true" />
              <span>ย้อนกลับ</span>
            </button>
            {isStudentOnlyFlow ? (
              <button
                type="button"
                disabled={isSubmitting}
                onClick={handleConfirmAndSave}
                className="min-h-[48px] px-6 py-2.5 bg-[#0066FF] hover:bg-[#0052CC] disabled:opacity-60 text-white text-sm font-semibold rounded-xl inline-flex items-center gap-2"
              >
                <FileCheck2 className="w-4 h-4" aria-hidden="true" />
                <span>{isSubmitting ? 'กำลังส่งข้อมูล...' : 'ส่งข้อมูลแบบคัดกรอง'}</span>
              </button>
            ) : (
              <button
                type="button"
                onClick={handleNextFromSt5}
                className="min-h-[48px] px-6 py-2.5 bg-[#0066FF] hover:bg-[#0052CC] text-white text-sm font-semibold rounded-xl inline-flex items-center gap-2"
              >
                <span>ถัดไป: ตรวจทานคำตอบ</span>
                <ArrowRight className="w-4 h-4" aria-hidden="true" />
              </button>
            )}
          </div>
        </section>
      )}

      {/* STEP 4: REVIEW */}
      {step === 'review' && (
        <section className="space-y-6">
          <div className="bg-white border border-[#EDF1F7] rounded-2xl p-6 sm:p-8 space-y-6">
            <div className="space-y-1 border-b border-slate-100 pb-4">
              <h2 className="text-xl font-bold text-slate-900">
                ขั้นตอนที่ 4: ตรวจทานข้อมูลและคำตอบก่อนยืนยันบันทึก
              </h2>
              <p className="text-sm text-slate-600">
                กรุณาตรวจสอบความครบถ้วนของคำตอบทั้ง 2 ชุด หากต้องการแก้ไขสามารถกดย้อนกลับไปปรับได้ทันที
              </p>
            </div>

            {!completeness.isComplete && (
              <div className="rounded-xl border border-amber-300 bg-amber-50 p-4 text-sm text-amber-950 space-y-1">
                <p className="font-semibold">
                  พบคำถามที่ยังไม่ได้ตอบ — ยังไม่แสดงผลคะแนนจนกว่าจะตอบครบทุกข้อ
                </p>
                {completeness.missingPhqA.length > 0 && (
                  <p>
                    • PHQ-A ยังไม่ได้ตอบข้อที่:{' '}
                    {completeness.missingPhqA.join(', ')}
                  </p>
                )}
                {completeness.missingSt5.length > 0 && (
                  <p>
                    • ST-5 ยังไม่ได้ตอบข้อที่:{' '}
                    {completeness.missingSt5.join(', ')}
                  </p>
                )}
              </div>
            )}

            {/* General Info Review */}
            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <h3 className="text-sm font-semibold text-slate-900">
                  ข้อมูลทั่วไป
                </h3>
                <button
                  type="button"
                  onClick={() => handleGoToStep('general')}
                  className="inline-flex items-center gap-1 text-xs font-medium text-[#0066FF] hover:underline"
                >
                  <Edit3 className="w-3.5 h-3.5" aria-hidden="true" />
                  แก้ไขข้อมูลทั่วไป
                </button>
              </div>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-sm bg-slate-50 border border-[#EDF1F7] rounded-xl p-4">
                <div>
                  <div className="text-xs text-slate-500">
                    {generalInfo.isAnonymousCode
                      ? 'รหัสผู้รับการประเมิน'
                      : 'ชื่อ–นามสกุล ผู้รับการประเมิน'}
                  </div>
                  <div className="font-semibold text-slate-900 mt-0.5">
                    {generalInfo.participantCode.trim() || 'สร้างรหัสอัตโนมัติเมื่อบันทึก'}
                    {generalInfo.studentId ? ` (${generalInfo.studentId})` : ''}
                  </div>
                </div>
                <div>
                  <div className="text-xs text-slate-500">อายุ / ชั้นเรียน</div>
                  <div className="font-medium text-slate-900 mt-0.5 tabular-nums">
                    {generalInfo.age ? `${generalInfo.age} ปี` : '-'}
                    {generalInfo.gradeLevel ? ` · ${generalInfo.gradeLevel}` : ''}
                  </div>
                </div>
                <div>
                  <div className="text-xs text-slate-500">โรงเรียน</div>
                  <div className="font-medium text-slate-900 mt-0.5">
                    {generalInfo.school || '-'}
                  </div>
                </div>
                <div>
                  <div className="text-xs text-slate-500">วันที่ประเมิน</div>
                  <div className="font-medium text-slate-900 mt-0.5 tabular-nums">
                    {formatThaiDate(generalInfo.assessmentDate)}
                  </div>
                </div>
              </div>
            </div>

            {/* PHQ-A Review */}
            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <h3 className="text-sm font-semibold text-slate-900">
                  คำตอบแบบประเมิน PHQ-A (9 ข้อ)
                </h3>
                <button
                  type="button"
                  onClick={() => handleGoToStep('phqa')}
                  className="inline-flex items-center gap-1 text-xs font-medium text-[#0066FF] hover:underline"
                >
                  <Edit3 className="w-3.5 h-3.5" aria-hidden="true" />
                  แก้ไข PHQ-A
                </button>
              </div>
              <div className="divide-y divide-[#F1F5F9] border border-[#EDF1F7] rounded-xl bg-white">
                {PHQA_QUESTIONS.map((q, idx) => {
                  const ans = phqAAnswers[idx];
                  const optLabel =
                    ans !== null
                      ? PHQA_OPTIONS.find((o) => o.value === ans)?.label
                      : null;
                  return (
                    <div
                      key={q.number}
                      className="px-4 py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-sm"
                    >
                      <span className="text-slate-800">
                        <span className="tabular-nums font-semibold mr-1.5">
                          {q.number}.
                        </span>
                        {q.text}
                      </span>
                      <span
                        className={`text-xs font-medium whitespace-nowrap shrink-0 tabular-nums ${
                          ans === null ? 'text-amber-700' : 'text-[#0066FF]'
                        }`}
                      >
                        {ans === null
                          ? 'ยังไม่ได้ตอบ'
                          : `${optLabel} (${ans} คะแนน)`}
                      </span>
                    </div>
                  );
                })}
              </div>
            </div>

            {/* ST-5 Review */}
            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <h3 className="text-sm font-semibold text-slate-900">
                  คำตอบแบบประเมิน ST-5 (5 ข้อ)
                </h3>
                <button
                  type="button"
                  onClick={() => handleGoToStep('st5')}
                  className="inline-flex items-center gap-1 text-xs font-medium text-[#0066FF] hover:underline"
                >
                  <Edit3 className="w-3.5 h-3.5" aria-hidden="true" />
                  แก้ไข ST-5
                </button>
              </div>
              <div className="divide-y divide-[#F1F5F9] border border-[#EDF1F7] rounded-xl bg-white">
                {ST5_QUESTIONS.map((q, idx) => {
                  const ans = st5Answers[idx];
                  const optLabel =
                    ans !== null
                      ? ST5_OPTIONS.find((o) => o.value === ans)?.label
                      : null;
                  return (
                    <div
                      key={q.number}
                      className="px-4 py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-sm"
                    >
                      <span className="text-slate-800">
                        <span className="tabular-nums font-semibold mr-1.5">
                          {q.number}.
                        </span>
                        {q.text}
                      </span>
                      <span
                        className={`text-xs font-medium whitespace-nowrap shrink-0 tabular-nums ${
                          ans === null ? 'text-amber-700' : 'text-[#0066FF]'
                        }`}
                      >
                        {ans === null
                          ? 'ยังไม่ได้ตอบ'
                          : `คะแนน ${ans} (${optLabel})`}
                      </span>
                    </div>
                  );
                })}
              </div>
            </div>

            <div className="pt-4 border-t border-slate-100 flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3">
              <button
                type="button"
                onClick={() => handleGoToStep('st5')}
                className="min-h-[48px] px-4 py-2.5 text-sm font-medium text-slate-700 border border-slate-300 rounded-xl hover:bg-slate-50 inline-flex items-center justify-center gap-2"
              >
                <ArrowLeft className="w-4 h-4" aria-hidden="true" />
                <span>ย้อนกลับไปแก้ไข</span>
              </button>

              <button
                type="button"
                disabled={!completeness.isComplete || isSubmitting}
                onClick={handleConfirmAndSave}
                className="min-h-[48px] px-6 py-3 bg-[#0066FF] hover:bg-[#0052CC] disabled:bg-slate-300 disabled:text-slate-500 text-white text-sm font-semibold rounded-xl inline-flex items-center justify-center gap-2 transition-colors"
              >
                <FileCheck2 className="w-4 h-4" aria-hidden="true" />
                <span>
                  {isSubmitting
                    ? 'กำลังบันทึก...'
                    : editingRecord
                    ? 'ยืนยันการแก้ไขและแสดงผล'
                    : 'ยืนยันบันทึกและดูผลการประเมิน'}
                </span>
              </button>
            </div>
          </div>
        </section>
      )}

      {/* STEP 5: RESULTS (or Student Submission Thank-You Screen) */}
      {step === 'result' && savedRecord && isStudentOnlyFlow && (
        <section className="space-y-6">
          <div className="bg-white border border-[#EDF1F7] rounded-2xl p-6 sm:p-8 space-y-5">
            <div className="flex items-start gap-3.5">
              <span className="w-11 h-11 rounded-2xl bg-emerald-50 border border-emerald-200 text-emerald-700 flex items-center justify-center shrink-0">
                <Check className="w-6 h-6" aria-hidden="true" />
              </span>
              <div className="space-y-1.5">
                <h2 className="text-xl sm:text-2xl font-bold text-slate-900">
                  ส่งข้อมูลแบบคัดกรองเรียบร้อยแล้ว
                </h2>
                <p className="text-sm text-slate-600 leading-relaxed">
                  ขอบคุณ{' '}
                  <strong className="text-slate-900">
                    {savedRecord.generalInfo.participantCode}
                  </strong>{' '}
                  ที่ทำแบบประเมิน ข้อมูลของคุณถูกบันทึกเรียบร้อยเพื่อให้ครูแนะแนวหรือผู้เชี่ยวชาญดูแลช่วยเหลืออย่างเหมาะสมต่อไป
                </p>
              </div>
            </div>

            {saveOutcome?.syncedToSheet ? (
              <div className="rounded-xl border border-emerald-200 bg-emerald-50/70 px-4 py-3 text-xs sm:text-sm font-medium text-emerald-800 flex items-center gap-2">
                <Check className="w-4 h-4 shrink-0" aria-hidden="true" />
                <span>ส่งข้อมูลเข้าสู่ฐานข้อมูลส่วนกลางเรียบร้อยแล้ว</span>
              </div>
            ) : (
              <div className="rounded-xl border border-[#DBEAFE] bg-[#EFF6FF] p-4 flex flex-wrap items-center justify-between gap-3">
                <span className="text-xs sm:text-sm text-slate-700">
                  บันทึกข้อมูลลงในเครื่องเรียบร้อย (รอส่งเข้า Google Sheet ส่วนกลาง)
                </span>
                {isSheetConnected ? (
                  <button
                    type="button"
                    disabled={isSubmitting}
                    onClick={() => setConfirmSingleUpload(true)}
                    className="min-h-[38px] px-3.5 py-1.5 bg-[#0066FF] hover:bg-[#0052CC] text-white text-xs font-semibold rounded-xl"
                  >
                    {isSubmitting ? 'กำลังส่ง...' : 'ส่งข้อมูลเข้าส่วนกลาง'}
                  </button>
                ) : (
                  <GoogleSignInButton
                    compact
                    loading={isLoggingIn}
                    onClick={onGoogleSignIn}
                    label="Sign in with Google"
                  />
                )}
              </div>
            )}

            <div className="pt-2 flex flex-wrap items-center justify-end gap-3">
              <button
                type="button"
                onClick={handleResetNew}
                className="min-h-[44px] px-5 py-2.5 text-sm font-semibold text-white bg-[#0066FF] hover:bg-[#0052CC] rounded-xl transition-colors"
              >
                กรอกแบบคัดกรองใหม่
              </button>
            </div>
          </div>

          {savedRecord.phqAResult.hasItem9Alert && (
            <SafetyContactsBlock
              hasItem9Alert={true}
              contacts={contacts}
              canConfigureContacts={false}
              onOpenSettings={onOpenSettings}
            />
          )}
        </section>
      )}

      {step === 'result' && savedRecord && !isStudentOnlyFlow && (
        <section className="space-y-6">
          {/* Header summary banner */}
          <div className="bg-white border border-[#EDF1F7] rounded-2xl p-6 sm:p-8 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="text-xs font-medium text-slate-500 tabular-nums">
                ผลการคัดกรอง ณ วันที่{' '}
                {formatThaiDate(savedRecord.generalInfo.assessmentDate)} ·{' '}
                {savedRecord.generalInfo.isAnonymousCode ? 'รหัส' : 'ชื่อ'}:{' '}
                {savedRecord.generalInfo.participantCode}
                {savedRecord.generalInfo.studentId
                  ? ` (${savedRecord.generalInfo.studentId})`
                  : ''}
              </div>
              {saveOutcome?.syncedToSheet ? (
                <div className="inline-flex items-center gap-1.5 text-xs font-semibold text-emerald-700">
                  <Check className="w-4 h-4" aria-hidden="true" />
                  <span>
                    {saveOutcome.viaCollector
                      ? 'ส่งข้อมูลเข้า Google Sheet ส่วนกลางแล้ว'
                      : 'บันทึกเข้า Google Sheet ส่วนกลางเรียบร้อย'}
                  </span>
                </div>
              ) : (
                <div className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#0066FF]">
                  <Check className="w-4 h-4" aria-hidden="true" />
                  <span>บันทึกข้อมูลในเครื่องเรียบร้อย (รอส่งขึ้น Sheet ส่วนกลาง)</span>
                </div>
              )}
            </div>
            <h2 className="text-2xl font-bold text-slate-900">
              สรุปผลการคัดกรองเบื้องต้น
            </h2>
            <p className="text-sm text-slate-600 leading-relaxed">
              ผลนี้เป็นเพียงข้อมูลคัดกรอง หากกังวลหรืออาการรบกวนชีวิตประจำวัน ควรปรึกษาผู้เชี่ยวชาญ
              (แบบประเมินนี้เป็นการคัดกรองเบื้องต้น ไม่สรุปว่าเป็นการวินิจฉัยโรค)
            </p>
            {saveOutcome?.error && (
              <div className="rounded-xl border border-amber-300 bg-amber-50 p-3 text-xs text-amber-900">
                ไม่สามารถส่งเข้า Google Sheet ได้ในขณะนี้: {saveOutcome.error} (ข้อมูลถูกสำรองไว้ในเครื่องนี้แล้ว)
              </div>
            )}
            {!saveOutcome?.syncedToSheet && (
              <div className="pt-2 border-t border-[#F1F5F9] flex flex-wrap items-center justify-between gap-3">
                <span className="text-xs text-slate-600">
                  หากบัญชี Google ของคุณมีสิทธิ์เข้าถึงสเปรดชีตส่วนกลาง ({CENTRAL_SPREADSHEET_ID.slice(0, 12)}...) สามารถส่งผลรอบนี้ไปรวมที่ส่วนกลางได้ทันที
                </span>
                {isSheetConnected ? (
                  <button
                    type="button"
                    disabled={isSubmitting}
                    onClick={() => setConfirmSingleUpload(true)}
                    className="min-h-[38px] px-3.5 py-1.5 bg-[#0066FF] hover:bg-[#0052CC] text-white text-xs font-semibold rounded-xl"
                  >
                    {isSubmitting ? 'กำลังส่ง...' : 'ส่งข้อมูลนี้เข้า Google Sheet ส่วนกลาง'}
                  </button>
                ) : (
                  <GoogleSignInButton
                    compact
                    loading={isLoggingIn}
                    onClick={onGoogleSignIn}
                    label="Sign in with Google"
                  />
                )}
              </div>
            )}
          </div>

          {/* Item 9 Safety Alert Placed Prominently (Never Hidden by Low Total Score) */}
          {savedRecord.phqAResult.hasItem9Alert && (
            <SafetyContactsBlock
              hasItem9Alert={true}
              contacts={contacts}
              canConfigureContacts={activeRole === 'admin'}
              onOpenSettings={onOpenSettings}
            />
          )}

          {/* Separate PHQ-A & ST-5 Result Cards */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
            {/* PHQ-A Card */}
            {(() => {
              const style = toneClasses(savedRecord.phqAResult.tone);
              return (
                <div className="bg-white border border-[#EDF1F7] rounded-2xl p-6 flex flex-col justify-between gap-5">
                  <div className="space-y-4">
                    <div className="flex items-start justify-between gap-3">
                      <div>
                        <p className="text-xs font-semibold text-slate-500">
                          แบบประเมินชุดที่ 1: PHQ-A
                        </p>
                        <h3 className="text-lg font-bold text-slate-900 mt-0.5">
                          {savedRecord.phqAResult.levelLabel}
                        </h3>
                      </div>
                      <div className="text-right tabular-nums shrink-0">
                        <div className="text-3xl font-bold text-slate-900">
                          {savedRecord.phqAResult.score}
                          <span className="text-base font-medium text-slate-500">
                            {' '}
                            / {savedRecord.phqAResult.maxScore}
                          </span>
                        </div>
                        <div className="text-xs text-slate-500">
                          เกณฑ์ช่วง {savedRecord.phqAResult.rangeLabel} คะแนน
                        </div>
                      </div>
                    </div>

                    <div className="w-full h-2 bg-slate-100 rounded-full overflow-hidden">
                      <div
                        className={`h-full ${style.bar}`}
                        style={{
                          width: `${Math.min(
                            100,
                            Math.round(
                              (savedRecord.phqAResult.score /
                                savedRecord.phqAResult.maxScore) *
                                100
                            )
                          )}%`,
                        }}
                      />
                    </div>

                    <div className={`rounded-xl border p-4 space-y-2 ${style.surface}`}>
                      <p className={`text-xs font-semibold ${style.badgeText}`}>
                        คำอธิบายเบื้องต้น
                      </p>
                      <p className="text-sm text-slate-800 leading-relaxed">
                        {savedRecord.phqAResult.explanation}
                      </p>
                    </div>

                    <div className="space-y-1">
                      <p className="text-xs font-semibold text-slate-700">
                        แนวทางดูแลขั้นต่อไป (ไม่ใช่การวินิจฉัยโรค)
                      </p>
                      <p className="text-sm text-slate-600 leading-relaxed">
                        {savedRecord.phqAResult.nextStep}
                      </p>
                    </div>
                  </div>
                </div>
              );
            })()}

            {/* ST-5 Card */}
            {(() => {
              const style = toneClasses(savedRecord.st5Result.tone);
              return (
                <div className="bg-white border border-[#EDF1F7] rounded-2xl p-6 flex flex-col justify-between gap-5">
                  <div className="space-y-4">
                    <div className="flex items-start justify-between gap-3">
                      <div>
                        <p className="text-xs font-semibold text-slate-500">
                          แบบประเมินชุดที่ 2: ST-5
                        </p>
                        <h3 className="text-lg font-bold text-slate-900 mt-0.5">
                          {savedRecord.st5Result.levelLabel}
                        </h3>
                      </div>
                      <div className="text-right tabular-nums shrink-0">
                        <div className="text-3xl font-bold text-slate-900">
                          {savedRecord.st5Result.score}
                          <span className="text-base font-medium text-slate-500">
                            {' '}
                            / {savedRecord.st5Result.maxScore}
                          </span>
                        </div>
                        <div className="text-xs text-slate-500">
                          เกณฑ์ช่วง {savedRecord.st5Result.rangeLabel} คะแนน
                        </div>
                      </div>
                    </div>

                    <div className="w-full h-2 bg-slate-100 rounded-full overflow-hidden">
                      <div
                        className={`h-full ${style.bar}`}
                        style={{
                          width: `${Math.min(
                            100,
                            Math.round(
                              (savedRecord.st5Result.score /
                                savedRecord.st5Result.maxScore) *
                                100
                            )
                          )}%`,
                        }}
                      />
                    </div>

                    <div className={`rounded-xl border p-4 space-y-2 ${style.surface}`}>
                      <p className={`text-xs font-semibold ${style.badgeText}`}>
                        คำอธิบายเบื้องต้น
                      </p>
                      <p className="text-sm text-slate-800 leading-relaxed">
                        {savedRecord.st5Result.explanation}
                      </p>
                    </div>

                    <div className="space-y-1">
                      <p className="text-xs font-semibold text-slate-700">
                        แนวทางดูแลขั้นต่อไป (ไม่ใช่การวินิจฉัยโรค)
                      </p>
                      <p className="text-sm text-slate-600 leading-relaxed">
                        {savedRecord.st5Result.nextStep}
                      </p>
                    </div>
                  </div>
                </div>
              );
            })()}
          </div>

          {/* General support contacts when Item 9 is 0 */}
          {!savedRecord.phqAResult.hasItem9Alert && (
            <SafetyContactsBlock
              hasItem9Alert={false}
              contacts={contacts}
              canConfigureContacts={activeRole === 'admin'}
              onOpenSettings={onOpenSettings}
            />
          )}

          {/* Action Buttons */}
          <div className="bg-white border border-[#EDF1F7] rounded-2xl p-5 flex flex-wrap items-center justify-between gap-3">
            <div className="flex flex-wrap items-center gap-3">
              <button
                type="button"
                onClick={() => onPrintRecord(savedRecord)}
                className="min-h-[44px] px-5 py-2.5 bg-slate-900 hover:bg-slate-800 text-white text-sm font-semibold rounded-xl inline-flex items-center gap-2 transition-colors"
              >
                <Printer className="w-4 h-4" aria-hidden="true" />
                <span>พิมพ์ / บันทึก PDF สรุปผล</span>
              </button>
              <button
                type="button"
                onClick={onNavigateRecords}
                className="min-h-[44px] px-4 py-2.5 bg-white hover:bg-slate-50 text-slate-700 border border-slate-300 text-sm font-medium rounded-xl transition-colors"
              >
                ไปที่รายการข้อมูลทั้งหมด
              </button>
            </div>

            <button
              type="button"
              onClick={handleResetNew}
              className="min-h-[44px] px-4 py-2.5 text-sm font-semibold text-[#0066FF] bg-[#EFF6FF] hover:bg-[#DBEAFE] border border-[#DBEAFE] rounded-xl transition-colors"
            >
              ทำแบบคัดกรองชุดใหม่
            </button>
          </div>
        </section>
      )}

      {pendingRecord && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="sheet-save-confirm-title"
          className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-xs flex items-center justify-center p-4"
        >
          <div className="bg-white border border-[#EDF1F7] rounded-2xl max-w-md w-full p-6 space-y-4 shadow-xl">
            <h3
              id="sheet-save-confirm-title"
              className="text-lg font-bold text-slate-900"
            >
              {editingRecord
                ? 'ยืนยันอัปเดตข้อมูลใน Google Sheet ส่วนกลาง'
                : 'ยืนยันส่งและบันทึกข้อมูลเข้า Google Sheet ส่วนกลาง'}
            </h3>
            <p className="text-sm text-slate-600 leading-relaxed">
              {editingRecord
                ? `ระบบจะอัปเดตแถวข้อมูลของ “${pendingRecord.generalInfo.participantCode}” (วันที่ ${formatThaiDate(
                    pendingRecord.generalInfo.assessmentDate
                  )}) ในสเปรดชีตส่วนกลาง Sheet ID: ${CENTRAL_SPREADSHEET_ID}`
                : `ระบบจะบันทึกข้อมูลการคัดกรองของ “${pendingRecord.generalInfo.participantCode}” (วันที่ ${formatThaiDate(
                    pendingRecord.generalInfo.assessmentDate
                  )}) เพิ่มลงในสเปรดชีตส่วนกลาง Sheet ID: ${CENTRAL_SPREADSHEET_ID}`}
            </p>
            <div className="flex items-center justify-end gap-2.5 pt-2">
              <button
                type="button"
                disabled={isSubmitting}
                onClick={() => setPendingRecord(null)}
                className="min-h-[42px] px-4 py-2 text-sm font-medium text-slate-700 border border-slate-300 rounded-xl hover:bg-slate-50"
              >
                ยกเลิก
              </button>
              <button
                type="button"
                disabled={isSubmitting}
                onClick={() => executeSave(pendingRecord)}
                className="min-h-[42px] px-4 py-2 text-sm font-semibold text-white bg-[#0066FF] hover:bg-[#0052CC] rounded-xl disabled:opacity-60"
              >
                {isSubmitting ? 'กำลังส่งข้อมูล...' : 'ยืนยันบันทึกข้อมูล'}
              </button>
            </div>
          </div>
        </div>
      )}
      {confirmSingleUpload && savedRecord && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="single-upload-confirm-title"
          className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-xs flex items-center justify-center p-4"
        >
          <div className="bg-white border border-[#EDF1F7] rounded-2xl max-w-md w-full p-6 space-y-4 shadow-xl">
            <h3
              id="single-upload-confirm-title"
              className="text-lg font-bold text-slate-900"
            >
              ยืนยันส่งข้อมูลเข้า Google Sheet ส่วนกลาง
            </h3>
            <p className="text-sm text-slate-600 leading-relaxed">
              ระบบจะเพิ่มข้อมูลของ “{savedRecord.generalInfo.participantCode}” (วันที่{' '}
              {formatThaiDate(savedRecord.generalInfo.assessmentDate)}) ลงในสเปรดชีตส่วนกลาง Sheet ID:{' '}
              {CENTRAL_SPREADSHEET_ID}
            </p>
            <div className="flex items-center justify-end gap-2.5 pt-2">
              <button
                type="button"
                disabled={isSubmitting}
                onClick={() => setConfirmSingleUpload(false)}
                className="min-h-[42px] px-4 py-2 text-sm font-medium text-slate-700 border border-slate-300 rounded-xl hover:bg-slate-50"
              >
                ยกเลิก
              </button>
              <button
                type="button"
                disabled={isSubmitting}
                onClick={async () => {
                  setIsSubmitting(true);
                  try {
                    const res = await onUploadSingleRecord(savedRecord);
                    setSaveOutcome(res);
                    setConfirmSingleUpload(false);
                  } finally {
                    setIsSubmitting(false);
                  }
                }}
                className="min-h-[42px] px-4 py-2 text-sm font-semibold text-white bg-[#0066FF] hover:bg-[#0052CC] rounded-xl disabled:opacity-60"
              >
                {isSubmitting ? 'กำลังส่งข้อมูล...' : 'ยืนยันส่งข้อมูล'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
