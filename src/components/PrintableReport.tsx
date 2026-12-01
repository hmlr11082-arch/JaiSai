import React from 'react';
import { EmergencyContact, ScreeningRecord } from '../types/screening';
import { formatThaiDate } from '../utils/scoring';
import { SafetyContactsBlock } from './SafetyContactsBlock';

interface PrintableReportProps {
  record: ScreeningRecord | null;
  contacts: EmergencyContact[];
}

/**
 * เอกสารสรุปผลสำหรับพิมพ์หรือบันทึกเป็น PDF
 * แสดงเฉพาะวันที่ประเมิน ข้อมูลที่จำเป็น ผลคัดกรองแยก PHQ-A และ ST-5 และคำชี้แจงว่าไม่ใช่การวินิจฉัยโรค
 */
export const PrintableReport: React.FC<PrintableReportProps> = ({
  record,
  contacts,
}) => {
  if (!record) return null;

  return (
    <div className="hidden print-only bg-white text-slate-900 p-2 space-y-6">
      <div className="border-b border-slate-300 pb-4 flex items-start justify-between gap-4">
        <div>
          <h1 className="text-xl font-bold text-slate-900">
            สรุปผลการคัดกรองสุขภาพจิตวัยรุ่นเบื้องต้น (PHQ-A และ ST-5)
          </h1>
          <p className="text-sm text-slate-600 mt-1">
            ผลการคัดกรอง ณ วันที่ {formatThaiDate(record.generalInfo.assessmentDate)}
            {record.isDemoData ? ' · ข้อมูลสมมติ (โหมดสาธิต)' : ''}
          </p>
        </div>
        <div className="text-right text-xs text-slate-500 font-mono-tabular">
          <div>รหัสอ้างอิง: {record.id}</div>
          <div>แบบฟอร์มคัดกรองเบื้องต้น</div>
        </div>
      </div>

      {/* Minimal Necessary Respondent Info */}
      <div className="border border-slate-200 rounded-lg p-4 grid grid-cols-2 sm:grid-cols-4 gap-3 text-sm">
        <div>
          <div className="text-xs text-slate-500">
            {record.generalInfo.isAnonymousCode
              ? 'รหัสผู้รับการประเมิน'
              : 'ชื่อ–นามสกุล ผู้รับการประเมิน'}
          </div>
          <div className="font-semibold text-slate-900 mt-0.5">
            {record.generalInfo.participantCode || 'ไม่ระบุ'}
            {record.generalInfo.studentId
              ? ` (${record.generalInfo.studentId})`
              : ''}
          </div>
        </div>
        <div>
          <div className="text-xs text-slate-500">อายุ / ชั้นเรียน</div>
          <div className="font-medium text-slate-900 mt-0.5 tabular-nums">
            {record.generalInfo.age ? `${record.generalInfo.age} ปี` : '-'}
            {record.generalInfo.gradeLevel ? ` · ${record.generalInfo.gradeLevel}` : ''}
          </div>
        </div>
        <div>
          <div className="text-xs text-slate-500">สถานศึกษา</div>
          <div className="font-medium text-slate-900 mt-0.5">
            {record.generalInfo.school || '-'}
          </div>
        </div>
        <div>
          <div className="text-xs text-slate-500">วันที่ประเมิน</div>
          <div className="font-medium text-slate-900 mt-0.5 tabular-nums">
            {formatThaiDate(record.generalInfo.assessmentDate)}
          </div>
        </div>
      </div>

      {/* Separate PHQ-A and ST-5 Result Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 print-break-inside-avoid">
        <div className="border border-slate-300 rounded-lg p-4 space-y-2">
          <div className="text-xs font-semibold text-slate-500">
            แบบประเมินชุดที่ 1: PHQ-A
          </div>
          <div className="flex items-baseline justify-between gap-2">
            <div className="text-2xl font-bold text-slate-900 tabular-nums">
              {record.phqAResult.score} / {record.phqAResult.maxScore}
            </div>
            <div className="text-sm font-semibold text-slate-800">
              {record.phqAResult.levelLabel}
            </div>
          </div>
          <p className="text-xs text-slate-600 leading-relaxed">
            {record.phqAResult.explanation}
          </p>
          <p className="text-xs text-slate-800 leading-relaxed pt-1 border-t border-slate-100">
            คำแนะนำเบื้องต้น: {record.phqAResult.nextStep}
          </p>
        </div>

        <div className="border border-slate-300 rounded-lg p-4 space-y-2">
          <div className="text-xs font-semibold text-slate-500">
            แบบประเมินชุดที่ 2: ST-5
          </div>
          <div className="flex items-baseline justify-between gap-2">
            <div className="text-2xl font-bold text-slate-900 tabular-nums">
              {record.st5Result.score} / {record.st5Result.maxScore}
            </div>
            <div className="text-sm font-semibold text-slate-800">
              {record.st5Result.levelLabel}
            </div>
          </div>
          <p className="text-xs text-slate-600 leading-relaxed">
            {record.st5Result.explanation}
          </p>
          <p className="text-xs text-slate-800 leading-relaxed pt-1 border-t border-slate-100">
            คำแนะนำเบื้องต้น: {record.st5Result.nextStep}
          </p>
        </div>
      </div>

      {/* Safety Contacts if Item 9 > 0 or always helpful */}
      <div className="print-break-inside-avoid">
        <SafetyContactsBlock
          hasItem9Alert={record.phqAResult.hasItem9Alert}
          contacts={contacts}
          compact
        />
      </div>

      {/* Non-diagnostic Footer Disclaimer */}
      <div className="border-t border-slate-300 pt-3 text-xs text-slate-600 space-y-1">
        <p className="font-semibold text-slate-800">
          คำชี้แจงสำคัญ: ผลนี้เป็นเพียงข้อมูลคัดกรองเบื้องต้น ณ วันที่{' '}
          {formatThaiDate(record.generalInfo.assessmentDate)} ไม่ใช่การวินิจฉัยโรคทางการแพทย์
        </p>
        <p>
          ผลนี้เป็นเพียงข้อมูลคัดกรอง หากกังวลหรืออาการรบกวนชีวิตประจำวัน ควรปรึกษาผู้เชี่ยวชาญ
        </p>
      </div>
    </div>
  );
};
