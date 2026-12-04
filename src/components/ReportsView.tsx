import React, { useMemo, useState } from 'react';
import {
  FileText,
  Printer,
  Lock,
  RotateCcw,
  School,
  Calendar,
} from 'lucide-react';
import {
  ALL_THA_KHANTHO_SCHOOLS,
  THA_KHANTHO_SCHOOL_GROUPS,
} from '../data/thaKhanthoOptions';
import {
  EmergencyContact,
  ScreeningRecord,
  SummaryReportConfig,
  UserRole,
} from '../types/screening';
import {
  SUMMARY_SCHOOL_ALL,
  SUMMARY_SCHOOL_UNSPECIFIED,
  filterRecordsForSummary,
} from '../utils/summaryStats';
import { A4SummaryReportSheet } from './A4SummaryReportSheet';

interface ReportsViewProps {
  activeRole: UserRole;
  records: ScreeningRecord[];
  contacts: EmergencyContact[];
  onPrintSummary: (config: SummaryReportConfig) => void;
}

export const ReportsView: React.FC<ReportsViewProps> = ({
  activeRole,
  records,
  contacts,
  onPrintSummary,
}) => {
  const [config, setConfig] = useState<SummaryReportConfig>({
    selectedSchool: SUMMARY_SCHOOL_ALL,
    dateFrom: '',
    dateTo: '',
    includeSchoolBreakdown: true,
    includeGradeBreakdown: true,
    includeRespondentList: true,
    onlyPriorityCasesInList: false,
  });

  // Compute record counts per school from current central records
  const schoolCounts = useMemo(() => {
    const map = new Map<string, number>();
    let unspecified = 0;
    for (const r of records) {
      const s = (r.generalInfo.school ?? '').trim();
      if (!s) {
        unspecified += 1;
      } else {
        map.set(s, (map.get(s) ?? 0) + 1);
      }
    }
    return { map, unspecified };
  }, [records]);

  const customSchoolsWithData = useMemo(() => {
    const presetSet = new Set(ALL_THA_KHANTHO_SCHOOLS);
    return Array.from(schoolCounts.map.keys())
      .filter((name) => !presetSet.has(name))
      .sort((a, b) => a.localeCompare(b, 'th'));
  }, [schoolCounts]);

  const filteredPreviewRecords = useMemo(
    () => filterRecordsForSummary(records, config),
    [records, config]
  );

  // Privacy protection for viewer role
  if (activeRole === 'viewer') {
    return (
      <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <div className="bg-white border border-[#EDF1F7] rounded-2xl p-6 space-y-2">
          <div className="inline-flex items-center gap-2 text-xs font-semibold text-[#0066FF]">
            <Lock className="w-4 h-4" aria-hidden="true" />
            <span>การคุ้มครองข้อมูลส่วนบุคคล (PDPA)</span>
          </div>
          <h1 className="text-xl font-bold text-slate-900">
            สิทธิ์ผู้ดูผลไม่สามารถเข้าถึงรายงานรวมของสถานศึกษาได้
          </h1>
          <p className="text-sm text-slate-600">
            รายงานสรุปรวมระดับโรงเรียนและระดับอำเภอสงวนสิทธิ์เฉพาะผู้ดูแลระบบหรือผู้ประเมินที่ได้รับมอบหมายเท่านั้น
          </p>
        </div>
      </div>
    );
  }

  const isAllSchools = config.selectedSchool === SUMMARY_SCHOOL_ALL;
  const hasFilters =
    config.selectedSchool !== SUMMARY_SCHOOL_ALL ||
    Boolean(config.dateFrom) ||
    Boolean(config.dateTo);

  return (
    <div className="no-print max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6 sm:py-8 space-y-6">
      {/* Page Title & Primary PDF Export Button */}
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
        <div className="space-y-1">
          <div className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#1E6F88]">
            <FileText className="w-4 h-4" aria-hidden="true" />
            <span>ระบบออกเอกสารสรุปรายงาน PDF ขนาดมาตรฐาน A4</span>
          </div>
          <h1 className="text-2xl sm:text-3xl font-bold text-slate-900">
            สรุปรายงานผลการคัดกรอง (PDF ขนาด A4)
          </h1>
          <p className="text-sm text-slate-600">
            เลือกดูผลรวมทั้งหมดทุกโรงเรียน หรือเลือกสรุปเฉพาะโรงเรียน พร้อมตัวอย่างหน้ากระดาษ A4 ก่อนพิมพ์หรือบันทึกเป็นไฟล์ PDF
          </p>
        </div>

        <button
          type="button"
          onClick={() => onPrintSummary(config)}
          className="min-h-[46px] px-5 py-2.5 bg-[#0066FF] hover:bg-[#0052CC] text-white text-sm font-semibold rounded-xl inline-flex items-center justify-center gap-2 whitespace-nowrap shrink-0 shadow-[0_6px_16px_-4px_rgba(0,102,255,0.35)] transition-colors"
        >
          <Printer className="w-4 h-4" aria-hidden="true" />
          <span>พิมพ์ / บันทึกเป็น PDF (A4)</span>
        </button>
      </div>

      {/* Interactive Report Filter & Design Controls */}
      <div className="bg-white border border-[#EDF1F7] rounded-2xl shadow-[0_2px_10px_-3px_rgba(15,23,42,0.04)] p-5 sm:p-6 space-y-5">
        <div className="grid grid-cols-1 md:grid-cols-12 gap-4">
          {/* School Selector */}
          <div className="md:col-span-6 space-y-1.5">
            <label
              htmlFor="report-school-select"
              className="flex items-center gap-1.5 text-xs font-semibold text-slate-700"
            >
              <School className="w-3.5 h-3.5 text-[#1E6F88]" aria-hidden="true" />
              <span>ขอบเขตรายงาน (เลือกสรุปรวมทั้งหมด หรือแยกตามโรงเรียน)</span>
            </label>
            <select
              id="report-school-select"
              value={config.selectedSchool}
              onChange={(e) =>
                setConfig((prev) => ({
                  ...prev,
                  selectedSchool: e.target.value,
                }))
              }
              className="w-full min-h-[44px] px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm font-medium text-slate-900 bg-white focus:outline-none focus:ring-2 focus:ring-[#0066FF] focus:border-[#0066FF]"
            >
              <option value={SUMMARY_SCHOOL_ALL}>
                รวมทุกโรงเรียนทั้งหมด — สรุปผลรวมทั้งหมด ({records.length} ราย)
              </option>

              {THA_KHANTHO_SCHOOL_GROUPS.map((group) => (
                <optgroup key={group.groupLabel} label={group.groupLabel}>
                  {group.schools.map((schoolName) => {
                    const count = schoolCounts.map.get(schoolName) ?? 0;
                    return (
                      <option key={schoolName} value={schoolName}>
                        {schoolName} ({count} ราย)
                      </option>
                    );
                  })}
                </optgroup>
              ))}

              {customSchoolsWithData.length > 0 && (
                <optgroup label="สถานศึกษาอื่น ๆ ที่มีข้อมูลในระบบ">
                  {customSchoolsWithData.map((schoolName) => (
                    <option key={schoolName} value={schoolName}>
                      {schoolName} ({schoolCounts.map.get(schoolName) ?? 0} ราย)
                    </option>
                  ))}
                </optgroup>
              )}

              {schoolCounts.unspecified > 0 && (
                <option value={SUMMARY_SCHOOL_UNSPECIFIED}>
                  ไม่ระบุสถานศึกษา ({schoolCounts.unspecified} ราย)
                </option>
              )}
            </select>
          </div>

          {/* Date From */}
          <div className="md:col-span-3 space-y-1.5">
            <label
              htmlFor="report-date-from"
              className="flex items-center gap-1.5 text-xs font-semibold text-slate-700"
            >
              <Calendar className="w-3.5 h-3.5 text-[#1E6F88]" aria-hidden="true" />
              <span>ตั้งแต่วันที่ประเมิน</span>
            </label>
            <input
              id="report-date-from"
              type="date"
              value={config.dateFrom}
              onChange={(e) =>
                setConfig((prev) => ({ ...prev, dateFrom: e.target.value }))
              }
              className="w-full min-h-[44px] px-3 py-2 rounded-xl border border-slate-300 text-sm text-slate-800 tabular-nums focus:outline-none focus:ring-2 focus:ring-[#0066FF]"
            />
          </div>

          {/* Date To */}
          <div className="md:col-span-3 space-y-1.5">
            <label
              htmlFor="report-date-to"
              className="flex items-center gap-1.5 text-xs font-semibold text-slate-700"
            >
              <Calendar className="w-3.5 h-3.5 text-[#1E6F88]" aria-hidden="true" />
              <span>ถึงวันที่ประเมิน</span>
            </label>
            <input
              id="report-date-to"
              type="date"
              value={config.dateTo}
              onChange={(e) =>
                setConfig((prev) => ({ ...prev, dateTo: e.target.value }))
              }
              className="w-full min-h-[44px] px-3 py-2 rounded-xl border border-slate-300 text-sm text-slate-800 tabular-nums focus:outline-none focus:ring-2 focus:ring-[#0066FF]"
            />
          </div>
        </div>

        {/* Report Section Options */}
        <div className="pt-3 border-t border-slate-100 flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-x-5 gap-y-2.5 text-xs sm:text-sm text-slate-700">
            {isAllSchools && (
              <label className="inline-flex items-center gap-2 cursor-pointer select-none">
                <input
                  type="checkbox"
                  checked={config.includeSchoolBreakdown}
                  onChange={(e) =>
                    setConfig((prev) => ({
                      ...prev,
                      includeSchoolBreakdown: e.target.checked,
                    }))
                  }
                  className="w-4 h-4 rounded border-slate-300 text-[#0066FF] focus:ring-[#0066FF]"
                />
                <span>ตารางสรุปผลรวมแยกตามโรงเรียน</span>
              </label>
            )}

            <label className="inline-flex items-center gap-2 cursor-pointer select-none">
              <input
                type="checkbox"
                checked={config.includeGradeBreakdown}
                onChange={(e) =>
                  setConfig((prev) => ({
                    ...prev,
                    includeGradeBreakdown: e.target.checked,
                  }))
                }
                className="w-4 h-4 rounded border-slate-300 text-[#0066FF] focus:ring-[#0066FF]"
              />
              <span>ตารางสรุปแยกตามระดับชั้น</span>
            </label>

            <label className="inline-flex items-center gap-2 cursor-pointer select-none">
              <input
                type="checkbox"
                checked={config.includeRespondentList}
                onChange={(e) =>
                  setConfig((prev) => ({
                    ...prev,
                    includeRespondentList: e.target.checked,
                  }))
                }
                className="w-4 h-4 rounded border-slate-300 text-[#0066FF] focus:ring-[#0066FF]"
              />
              <span>รายชื่อผู้รับการประเมิน</span>
            </label>

            {config.includeRespondentList && (
              <label className="inline-flex items-center gap-2 cursor-pointer select-none">
                <input
                  type="checkbox"
                  checked={config.onlyPriorityCasesInList}
                  onChange={(e) =>
                    setConfig((prev) => ({
                      ...prev,
                      onlyPriorityCasesInList: e.target.checked,
                    }))
                  }
                  className="w-4 h-4 rounded border-slate-300 text-[#0066FF] focus:ring-[#0066FF]"
                />
                <span>เฉพาะกลุ่มเฝ้าระวังพิเศษ (ข้อ 9 &gt; 0 / ปานกลาง–รุนแรง)</span>
              </label>
            )}
          </div>

          <div className="flex items-center gap-3">
            <span className="text-xs font-medium text-slate-500 tabular-nums">
              ข้อมูลในรายงาน: <strong className="text-slate-900">{filteredPreviewRecords.length}</strong> ราย
            </span>
            {hasFilters && (
              <button
                type="button"
                onClick={() =>
                  setConfig((prev) => ({
                    ...prev,
                    selectedSchool: SUMMARY_SCHOOL_ALL,
                    dateFrom: '',
                    dateTo: '',
                  }))
                }
                className="inline-flex items-center gap-1 text-xs font-semibold text-[#0066FF] hover:underline"
              >
                <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
                <span>รีเซ็ตตัวกรอง</span>
              </button>
            )}
          </div>
        </div>
      </div>

      {/* Live A4 Sheet Preview Container */}
      <div className="space-y-2.5">
        <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-slate-500 px-1">
          <span>
            ตัวอย่างเอกสาร PDF ขนาด A4 (210 × 297 มม.) — กดปุ่ม “พิมพ์ / บันทึกเป็น PDF (A4)” ด้านบนแล้วเลือก Save as PDF
          </span>
          <button
            type="button"
            onClick={() => onPrintSummary(config)}
            className="text-xs font-semibold text-[#0066FF] hover:underline inline-flex items-center gap-1"
          >
            <Printer className="w-3.5 h-3.5" aria-hidden="true" />
            <span>สั่งพิมพ์ / บันทึก PDF ทันที</span>
          </button>
        </div>

        <div className="rounded-2xl bg-slate-200/70 border border-slate-300/80 p-3 sm:p-6 overflow-x-auto">
          <div className="shadow-[0_12px_36px_-8px_rgba(15,23,42,0.16)] border border-slate-200 rounded-sm overflow-hidden mx-auto max-w-[210mm]">
            <A4SummaryReportSheet
              records={records}
              contacts={contacts}
              config={config}
            />
          </div>
        </div>
      </div>
    </div>
  );
};
