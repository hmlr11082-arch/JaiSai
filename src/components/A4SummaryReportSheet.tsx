import React from 'react';
import {
  EmergencyContact,
  PHQALevelKey,
  ST5LevelKey,
  ScreeningRecord,
  SummaryReportConfig,
} from '../types/screening';
import { formatThaiDate } from '../utils/scoring';
import {
  SUMMARY_SCHOOL_ALL,
  SUMMARY_SCHOOL_UNSPECIFIED,
  computeSummaryStats,
  filterRecordsForSummary,
  isPriorityRecord,
  normalizeGradeLabel,
  normalizeSchoolLabel,
} from '../utils/summaryStats';
import { BrandEmblem } from './BrandEmblem';

interface A4SummaryReportSheetProps {
  records: ScreeningRecord[];
  contacts: EmergencyContact[];
  config: SummaryReportConfig;
}

const PHQA_BAR_COLORS: Record<PHQALevelKey, string> = {
  none: 'bg-emerald-600',
  mild: 'bg-sky-500',
  moderate: 'bg-amber-500',
  moderately_severe: 'bg-orange-600',
  severe: 'bg-rose-700',
};

const ST5_BAR_COLORS: Record<ST5LevelKey, string> = {
  low: 'bg-emerald-600',
  moderate: 'bg-amber-500',
  high: 'bg-orange-600',
  highest: 'bg-rose-700',
};

export const A4SummaryReportSheet: React.FC<A4SummaryReportSheetProps> = ({
  records,
  contacts,
  config,
}) => {
  const filteredRecords = filterRecordsForSummary(records, config);
  const stats = computeSummaryStats(filteredRecords);

  const isAllSchools = config.selectedSchool === SUMMARY_SCHOOL_ALL;
  const scopeTitle = isAllSchools
    ? 'ภาพรวมทุกสถานศึกษา (สรุปผลรวมทั้งหมด)'
    : config.selectedSchool === SUMMARY_SCHOOL_UNSPECIFIED
    ? 'กลุ่มผู้รับการประเมินที่ยังไม่ระบุสถานศึกษา'
    : config.selectedSchool;

  const dateRangeLabel =
    config.dateFrom && config.dateTo
      ? `${formatThaiDate(config.dateFrom)} – ${formatThaiDate(config.dateTo)}`
      : config.dateFrom
      ? `ตั้งแต่ ${formatThaiDate(config.dateFrom)} เป็นต้นไป`
      : config.dateTo
      ? `ถึง ${formatThaiDate(config.dateTo)}`
      : 'ข้อมูลทั้งหมดที่มีในระบบ';

  const generatedAtLabel = formatThaiDate(new Date().toISOString().slice(0, 10));

  const listRecords = config.onlyPriorityCasesInList
    ? filteredRecords.filter(isPriorityRecord)
    : filteredRecords;

  const verifiedContacts = contacts.filter((c) => c.verifiedByAdmin);
  const displayContacts =
    verifiedContacts.length > 0 ? verifiedContacts : contacts.slice(0, 2);

  return (
    <article className="a4-paper-sheet text-slate-900 space-y-5 text-[12px] leading-relaxed">
      {/* Top Institutional Accent Line */}
      <div className="border-t-4 border-[#1E6F88] pt-3.5 border-b border-slate-300 pb-3.5 flex flex-col sm:flex-row sm:items-start justify-between gap-4">
        <div className="flex items-start gap-3">
          <BrandEmblem className="w-11 h-11 shrink-0" />
          <div className="space-y-0.5">
            <div className="text-[10px] font-bold tracking-wide text-[#1E6F88]">
              โรงพยาบาลท่าคันโท · อำเภอท่าคันโท จังหวัดกาฬสินธุ์
            </div>
            <h1 className="text-[17px] font-bold text-slate-900 leading-snug">
              รายงานสรุปผลการคัดกรองสุขภาพจิตวัยรุ่น (PHQ-A และ ST-5)
            </h1>
            <p className="text-[12px] font-semibold text-slate-700">
              ขอบเขตรายงาน: <span className="text-[#0066FF]">{scopeTitle}</span>
            </p>
          </div>
        </div>

        <div className="border border-slate-300 rounded-lg bg-slate-50/80 px-3 py-2 text-[10.5px] text-slate-700 space-y-0.5 shrink-0 min-w-[195px]">
          <div className="flex justify-between gap-3">
            <span className="text-slate-500">วันที่ออกรายงาน:</span>
            <span className="font-semibold text-slate-900 tabular-nums">
              {generatedAtLabel}
            </span>
          </div>
          <div className="flex justify-between gap-3">
            <span className="text-slate-500">ช่วงข้อมูล:</span>
            <span className="font-medium text-slate-900 tabular-nums">
              {dateRangeLabel}
            </span>
          </div>
          <div className="flex justify-between gap-3">
            <span className="text-slate-500">จำนวนรวมทั้งหมด:</span>
            <span className="font-bold text-[#1E6F88] tabular-nums">
              {stats.totalCount.toLocaleString('th-TH')} ราย
            </span>
          </div>
        </div>
      </div>

      {stats.totalCount === 0 ? (
        <div className="border border-dashed border-slate-300 rounded-xl p-10 text-center space-y-1.5 bg-slate-50/50">
          <p className="text-sm font-bold text-slate-800">
            ไม่พบข้อมูลการคัดกรองตามเงื่อนไขที่เลือก
          </p>
          <p className="text-xs text-slate-500">
            ลองเลือก “รวมทุกโรงเรียนทั้งหมด” หรือปรับช่วงวันที่ประเมินใหม่อีกครั้ง
          </p>
        </div>
      ) : (
        <>
          {/* Section 1: Executive Total Summary KPI Grid */}
          <section className="space-y-2 print-break-inside-avoid">
            <div className="flex items-center justify-between">
              <h2 className="text-[13px] font-bold text-slate-900 border-l-4 border-[#1E6F88] pl-2">
                1. สรุปภาพรวมผลรวมทั้งหมด
              </h2>
              <span className="text-[10.5px] text-slate-500 tabular-nums">
                ครอบคลุม {stats.uniqueSchoolCount} สถานศึกษา · {stats.uniqueGradeCount} ระดับชั้น
              </span>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
              <div className="border border-slate-300 rounded-lg p-3 bg-[#F8FAFC]">
                <div className="text-[10px] font-semibold text-slate-500">
                  ผู้รับการประเมินทั้งหมด
                </div>
                <div className="text-xl font-bold text-slate-900 tabular-nums mt-0.5">
                  {stats.totalCount.toLocaleString('th-TH')}{' '}
                  <span className="text-xs font-medium text-slate-600">ราย</span>
                </div>
                <div className="text-[10px] text-emerald-700 font-medium mt-0.5 tabular-nums">
                  เกณฑ์ปกติ {stats.normalCount} ราย ({stats.normalPct}%)
                </div>
              </div>

              <div
                className={`border rounded-lg p-3 ${
                  stats.item9AlertCount > 0
                    ? 'border-rose-300 bg-rose-50/70'
                    : 'border-slate-300 bg-white'
                }`}
              >
                <div className="text-[10px] font-semibold text-slate-600">
                  เฝ้าระวังเร่งด่วน (ข้อ 9 &gt; 0)
                </div>
                <div
                  className={`text-xl font-bold tabular-nums mt-0.5 ${
                    stats.item9AlertCount > 0 ? 'text-rose-800' : 'text-slate-900'
                  }`}
                >
                  {stats.item9AlertCount.toLocaleString('th-TH')}{' '}
                  <span className="text-xs font-medium">ราย</span>
                </div>
                <div className="text-[10px] text-slate-600 mt-0.5 tabular-nums">
                  ร้อยละ {stats.item9AlertPct}% ของผู้ประเมิน
                </div>
              </div>

              <div className="border border-amber-200 rounded-lg p-3 bg-amber-50/40">
                <div className="text-[10px] font-semibold text-slate-600">
                  PHQ-A ปานกลางขึ้นไป (≥10)
                </div>
                <div className="text-xl font-bold text-amber-900 tabular-nums mt-0.5">
                  {stats.phqAModeratePlusCount.toLocaleString('th-TH')}{' '}
                  <span className="text-xs font-medium">ราย</span>
                </div>
                <div className="text-[10px] text-slate-600 mt-0.5 tabular-nums">
                  {stats.phqAModeratePlusPct}% · เฉลี่ย {stats.avgPhqA}/24
                </div>
              </div>

              <div className="border border-orange-200 rounded-lg p-3 bg-orange-50/40">
                <div className="text-[10px] font-semibold text-slate-600">
                  ST-5 เครียดมาก–มากที่สุด (≥8)
                </div>
                <div className="text-xl font-bold text-orange-900 tabular-nums mt-0.5">
                  {stats.st5HighPlusCount.toLocaleString('th-TH')}{' '}
                  <span className="text-xs font-medium">ราย</span>
                </div>
                <div className="text-[10px] text-slate-600 mt-0.5 tabular-nums">
                  {stats.st5HighPlusPct}% · เฉลี่ย {stats.avgSt5}/15
                </div>
              </div>
            </div>
          </section>

          {/* Section 2: Distribution Tables (PHQ-A & ST-5 Side by Side) */}
          <section className="space-y-2 print-break-inside-avoid">
            <h2 className="text-[13px] font-bold text-slate-900 border-l-4 border-[#1E6F88] pl-2">
              2. สรุปการแจกแจงผลรวมตามระดับความรุนแรง (PHQ-A และ ST-5)
            </h2>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              {/* PHQ-A Distribution Table */}
              <div className="border border-slate-300 rounded-lg overflow-hidden">
                <div className="bg-slate-100 border-b border-slate-300 px-3 py-2 flex items-center justify-between">
                  <span className="text-[11px] font-bold text-slate-900">
                    แบบคัดกรองภาวะซึมเศร้า (PHQ-A)
                  </span>
                  <span className="text-[10px] text-slate-600 tabular-nums">
                    เฉลี่ย {stats.avgPhqA} (ต่ำสุด {stats.minPhqA} · สูงสุด {stats.maxPhqA})
                  </span>
                </div>
                <table className="w-full text-[11px] border-collapse">
                  <thead>
                    <tr className="border-b border-slate-200 bg-slate-50 text-slate-600">
                      <th className="py-1.5 px-2.5 text-left font-semibold">ระดับ / ช่วงคะแนน</th>
                      <th className="py-1.5 px-2 text-left font-semibold w-24">สัดส่วน</th>
                      <th className="py-1.5 px-2 text-right font-semibold">จำนวน</th>
                      <th className="py-1.5 px-2.5 text-right font-semibold">ร้อยละ</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-200">
                    {stats.phqADistribution.map((row) => (
                      <tr key={row.levelKey}>
                        <td className="py-1.5 px-2.5 text-slate-800">
                          {row.levelLabel}{' '}
                          <span className="text-slate-500 font-mono-tabular">
                            ({row.rangeLabel})
                          </span>
                        </td>
                        <td className="py-1.5 px-2">
                          <div className="w-full h-2 bg-slate-100 rounded-full overflow-hidden">
                            <div
                              className={`h-full rounded-full ${PHQA_BAR_COLORS[row.levelKey]}`}
                              style={{ width: `${row.pct}%` }}
                            />
                          </div>
                        </td>
                        <td className="py-1.5 px-2 text-right font-semibold tabular-nums">
                          {row.count}
                        </td>
                        <td className="py-1.5 px-2.5 text-right text-slate-600 tabular-nums">
                          {row.pct}%
                        </td>
                      </tr>
                    ))}
                  </tbody>
                  <tfoot>
                    <tr className="border-t-2 border-slate-300 bg-slate-50 font-bold text-slate-900">
                      <td className="py-1.5 px-2.5" colSpan={2}>
                        รวมทั้งหมด (PHQ-A)
                      </td>
                      <td className="py-1.5 px-2 text-right tabular-nums">
                        {stats.totalCount}
                      </td>
                      <td className="py-1.5 px-2.5 text-right tabular-nums">100%</td>
                    </tr>
                  </tfoot>
                </table>
              </div>

              {/* ST-5 Distribution Table */}
              <div className="border border-slate-300 rounded-lg overflow-hidden">
                <div className="bg-slate-100 border-b border-slate-300 px-3 py-2 flex items-center justify-between">
                  <span className="text-[11px] font-bold text-slate-900">
                    แบบประเมินความเครียด (ST-5)
                  </span>
                  <span className="text-[10px] text-slate-600 tabular-nums">
                    เฉลี่ย {stats.avgSt5} (ต่ำสุด {stats.minSt5} · สูงสุด {stats.maxSt5})
                  </span>
                </div>
                <table className="w-full text-[11px] border-collapse">
                  <thead>
                    <tr className="border-b border-slate-200 bg-slate-50 text-slate-600">
                      <th className="py-1.5 px-2.5 text-left font-semibold">ระดับ / ช่วงคะแนน</th>
                      <th className="py-1.5 px-2 text-left font-semibold w-24">สัดส่วน</th>
                      <th className="py-1.5 px-2 text-right font-semibold">จำนวน</th>
                      <th className="py-1.5 px-2.5 text-right font-semibold">ร้อยละ</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-200">
                    {stats.st5Distribution.map((row) => (
                      <tr key={row.levelKey}>
                        <td className="py-1.5 px-2.5 text-slate-800">
                          {row.levelLabel}{' '}
                          <span className="text-slate-500 font-mono-tabular">
                            ({row.rangeLabel})
                          </span>
                        </td>
                        <td className="py-1.5 px-2">
                          <div className="w-full h-2 bg-slate-100 rounded-full overflow-hidden">
                            <div
                              className={`h-full rounded-full ${ST5_BAR_COLORS[row.levelKey]}`}
                              style={{ width: `${row.pct}%` }}
                            />
                          </div>
                        </td>
                        <td className="py-1.5 px-2 text-right font-semibold tabular-nums">
                          {row.count}
                        </td>
                        <td className="py-1.5 px-2.5 text-right text-slate-600 tabular-nums">
                          {row.pct}%
                        </td>
                      </tr>
                    ))}
                  </tbody>
                  <tfoot>
                    <tr className="border-t-2 border-slate-300 bg-slate-50 font-bold text-slate-900">
                      <td className="py-1.5 px-2.5" colSpan={2}>
                        รวมทั้งหมด (ST-5)
                      </td>
                      <td className="py-1.5 px-2 text-right tabular-nums">
                        {stats.totalCount}
                      </td>
                      <td className="py-1.5 px-2.5 text-right tabular-nums">100%</td>
                    </tr>
                  </tfoot>
                </table>
              </div>
            </div>
          </section>

          {/* Section 3: School-by-School Summary Table (Shown when All Schools selected) */}
          {isAllSchools && config.includeSchoolBreakdown && stats.schoolRows.length > 0 && (
            <section className="space-y-2">
              <div className="flex items-center justify-between">
                <h2 className="text-[13px] font-bold text-slate-900 border-l-4 border-[#1E6F88] pl-2">
                  3. ตารางสรุปผลรวมแยกตามโรงเรียน / สถานศึกษา
                </h2>
                <span className="text-[10.5px] text-slate-500 tabular-nums">
                  {stats.schoolRows.length} สถานศึกษา
                </span>
              </div>

              <div className="border border-slate-300 rounded-lg overflow-hidden">
                <table className="print-table w-full text-[11px] border-collapse">
                  <thead>
                    <tr className="border-b border-slate-300 bg-slate-100 text-slate-800">
                      <th className="py-2 px-2.5 text-center font-semibold w-10">ที่</th>
                      <th className="py-2 px-2.5 text-left font-semibold">โรงเรียน / สถานศึกษา</th>
                      <th className="py-2 px-2 text-right font-semibold">ทั้งหมด (ราย)</th>
                      <th className="py-2 px-2 text-right font-semibold">ปกติ (ราย)</th>
                      <th className="py-2 px-2 text-right font-semibold">PHQ-A ≥ 10</th>
                      <th className="py-2 px-2 text-right font-semibold">ST-5 ≥ 8</th>
                      <th className="py-2 px-2 text-right font-semibold">ข้อ 9 &gt; 0</th>
                      <th className="py-2 px-2.5 text-right font-semibold">เฉลี่ย PHQ-A / ST-5</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-200">
                    {stats.schoolRows.map((row, idx) => (
                      <tr key={row.label} className={idx % 2 === 1 ? 'bg-slate-50/40' : ''}>
                        <td className="py-1.5 px-2.5 text-center text-slate-500 tabular-nums">
                          {idx + 1}
                        </td>
                        <td className="py-1.5 px-2.5 font-medium text-slate-900">
                          {row.label}
                        </td>
                        <td className="py-1.5 px-2 text-right font-bold tabular-nums">
                          {row.count}
                        </td>
                        <td className="py-1.5 px-2 text-right text-emerald-700 tabular-nums">
                          {row.normalCount}
                        </td>
                        <td className="py-1.5 px-2 text-right text-amber-800 tabular-nums">
                          {row.phqAModeratePlusCount}
                        </td>
                        <td className="py-1.5 px-2 text-right text-orange-800 tabular-nums">
                          {row.st5HighPlusCount}
                        </td>
                        <td
                          className={`py-1.5 px-2 text-right font-semibold tabular-nums ${
                            row.item9AlertCount > 0 ? 'text-rose-700' : 'text-slate-500'
                          }`}
                        >
                          {row.item9AlertCount}
                        </td>
                        <td className="py-1.5 px-2.5 text-right text-slate-700 font-mono-tabular">
                          {row.avgPhqA} / {row.avgSt5}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                  <tfoot>
                    <tr className="border-t-2 border-slate-400 bg-[#EFF6FF] font-bold text-slate-900">
                      <td className="py-2 px-2.5 text-center">-</td>
                      <td className="py-2 px-2.5">รวมทั้งหมด ({stats.schoolRows.length} สถานศึกษา)</td>
                      <td className="py-2 px-2 text-right tabular-nums">{stats.totalCount}</td>
                      <td className="py-2 px-2 text-right text-emerald-800 tabular-nums">
                        {stats.normalCount}
                      </td>
                      <td className="py-2 px-2 text-right text-amber-900 tabular-nums">
                        {stats.phqAModeratePlusCount}
                      </td>
                      <td className="py-2 px-2 text-right text-orange-900 tabular-nums">
                        {stats.st5HighPlusCount}
                      </td>
                      <td className="py-2 px-2 text-right text-rose-800 tabular-nums">
                        {stats.item9AlertCount}
                      </td>
                      <td className="py-2 px-2.5 text-right font-mono-tabular">
                        {stats.avgPhqA} / {stats.avgSt5}
                      </td>
                    </tr>
                  </tfoot>
                </table>
              </div>
            </section>
          )}

          {/* Section 4: Grade Level Breakdown Table */}
          {config.includeGradeBreakdown && stats.gradeRows.length > 0 && (
            <section className="space-y-2 print-break-inside-avoid">
              <div className="flex items-center justify-between">
                <h2 className="text-[13px] font-bold text-slate-900 border-l-4 border-[#1E6F88] pl-2">
                  {isAllSchools && config.includeSchoolBreakdown ? '4.' : '3.'}{' '}
                  ตารางสรุปผลแยกตามระดับชั้นเรียน
                </h2>
                <span className="text-[10.5px] text-slate-500 tabular-nums">
                  {stats.gradeRows.length} กลุ่มชั้นเรียน
                </span>
              </div>

              <div className="border border-slate-300 rounded-lg overflow-hidden">
                <table className="print-table w-full text-[11px] border-collapse">
                  <thead>
                    <tr className="border-b border-slate-300 bg-slate-100 text-slate-800">
                      <th className="py-1.5 px-2.5 text-left font-semibold">ระดับชั้นเรียน</th>
                      <th className="py-1.5 px-2 text-right font-semibold">ทั้งหมด (ราย)</th>
                      <th className="py-1.5 px-2 text-right font-semibold">ปกติ (ราย)</th>
                      <th className="py-1.5 px-2 text-right font-semibold">PHQ-A ≥ 10</th>
                      <th className="py-1.5 px-2 text-right font-semibold">ST-5 ≥ 8</th>
                      <th className="py-1.5 px-2 text-right font-semibold">ข้อ 9 &gt; 0</th>
                      <th className="py-1.5 px-2.5 text-right font-semibold">เฉลี่ย PHQ-A / ST-5</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-200">
                    {stats.gradeRows.map((row, idx) => (
                      <tr key={row.label} className={idx % 2 === 1 ? 'bg-slate-50/40' : ''}>
                        <td className="py-1.5 px-2.5 font-medium text-slate-900">
                          {row.label}
                        </td>
                        <td className="py-1.5 px-2 text-right font-bold tabular-nums">
                          {row.count}
                        </td>
                        <td className="py-1.5 px-2 text-right text-emerald-700 tabular-nums">
                          {row.normalCount}
                        </td>
                        <td className="py-1.5 px-2 text-right text-amber-800 tabular-nums">
                          {row.phqAModeratePlusCount}
                        </td>
                        <td className="py-1.5 px-2 text-right text-orange-800 tabular-nums">
                          {row.st5HighPlusCount}
                        </td>
                        <td
                          className={`py-1.5 px-2 text-right font-semibold tabular-nums ${
                            row.item9AlertCount > 0 ? 'text-rose-700' : 'text-slate-500'
                          }`}
                        >
                          {row.item9AlertCount}
                        </td>
                        <td className="py-1.5 px-2.5 text-right text-slate-700 font-mono-tabular">
                          {row.avgPhqA} / {row.avgSt5}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                  <tfoot>
                    <tr className="border-t-2 border-slate-400 bg-slate-100 font-bold text-slate-900">
                      <td className="py-1.5 px-2.5">รวมทั้งหมด</td>
                      <td className="py-1.5 px-2 text-right tabular-nums">{stats.totalCount}</td>
                      <td className="py-1.5 px-2 text-right text-emerald-800 tabular-nums">
                        {stats.normalCount}
                      </td>
                      <td className="py-1.5 px-2 text-right text-amber-900 tabular-nums">
                        {stats.phqAModeratePlusCount}
                      </td>
                      <td className="py-1.5 px-2 text-right text-orange-900 tabular-nums">
                        {stats.st5HighPlusCount}
                      </td>
                      <td className="py-1.5 px-2 text-right text-rose-800 tabular-nums">
                        {stats.item9AlertCount}
                      </td>
                      <td className="py-1.5 px-2.5 text-right font-mono-tabular">
                        {stats.avgPhqA} / {stats.avgSt5}
                      </td>
                    </tr>
                  </tfoot>
                </table>
              </div>
            </section>
          )}

          {/* Section 5: Respondent Detail Table */}
          {config.includeRespondentList && (
            <section className="space-y-2">
              {(() => {
                const sectionNum =
                  3 +
                  (isAllSchools && config.includeSchoolBreakdown ? 1 : 0) +
                  (config.includeGradeBreakdown ? 1 : 0);
                return (
                  <div className="flex items-center justify-between">
                    <h2 className="text-[13px] font-bold text-slate-900 border-l-4 border-[#1E6F88] pl-2">
                      {sectionNum}.{' '}
                      {config.onlyPriorityCasesInList
                        ? 'รายชื่อกลุ่มที่ต้องติดตามดูแลเป็นพิเศษ (ข้อ 9 > 0 / PHQ-A ≥ 10 / ST-5 ≥ 8)'
                        : 'รายชื่อและผลการคัดกรองรายบุคคล'}
                    </h2>
                    <span className="text-[10.5px] text-slate-500 tabular-nums">
                      แสดง {listRecords.length} รายการ
                    </span>
                  </div>
                );
              })()}

              {listRecords.length === 0 ? (
                <div className="border border-slate-200 rounded-lg p-4 text-center text-[11px] text-slate-500 bg-slate-50">
                  ไม่พบรายชื่อในกลุ่มเงื่อนไขที่เลือก
                </div>
              ) : (
                <div className="border border-slate-300 rounded-lg overflow-hidden">
                  <table className="print-table w-full text-[10.5px] border-collapse">
                    <thead>
                      <tr className="border-b border-slate-300 bg-slate-100 text-slate-800">
                        <th className="py-1.5 px-2 text-center font-semibold w-9">ที่</th>
                        <th className="py-1.5 px-2 text-left font-semibold">ชื่อ–นามสกุล / รหัส</th>
                        <th className="py-1.5 px-2 text-left font-semibold">ชั้น</th>
                        {isAllSchools && (
                          <th className="py-1.5 px-2 text-left font-semibold">โรงเรียน</th>
                        )}
                        <th className="py-1.5 px-2 text-left font-semibold">วันที่ประเมิน</th>
                        <th className="py-1.5 px-2 text-left font-semibold">ผล PHQ-A</th>
                        <th className="py-1.5 px-2 text-left font-semibold">ผล ST-5</th>
                        <th className="py-1.5 px-2 text-center font-semibold">ข้อ 9</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-200">
                      {listRecords.map((rec, idx) => (
                        <tr
                          key={rec.id}
                          className={
                            rec.phqAResult.hasItem9Alert
                              ? 'bg-rose-50/50'
                              : idx % 2 === 1
                              ? 'bg-slate-50/40'
                              : ''
                          }
                        >
                          <td className="py-1.5 px-2 text-center text-slate-500 tabular-nums">
                            {idx + 1}
                          </td>
                          <td className="py-1.5 px-2 font-medium text-slate-900">
                            {rec.generalInfo.participantCode}
                            {rec.generalInfo.studentId
                              ? ` (${rec.generalInfo.studentId})`
                              : ''}
                          </td>
                          <td className="py-1.5 px-2 text-slate-700 whitespace-nowrap">
                            {normalizeGradeLabel(rec.generalInfo.gradeLevel)}
                          </td>
                          {isAllSchools && (
                            <td className="py-1.5 px-2 text-slate-700">
                              {normalizeSchoolLabel(rec.generalInfo.school)}
                            </td>
                          )}
                          <td className="py-1.5 px-2 text-slate-600 tabular-nums whitespace-nowrap">
                            {formatThaiDate(rec.generalInfo.assessmentDate)}
                          </td>
                          <td className="py-1.5 px-2 tabular-nums">
                            <span className="font-semibold text-slate-900">
                              {rec.phqAResult.score}/24
                            </span>{' '}
                            <span className="text-slate-600">
                              ({rec.phqAResult.levelLabel})
                            </span>
                          </td>
                          <td className="py-1.5 px-2 tabular-nums">
                            <span className="font-semibold text-slate-900">
                              {rec.st5Result.score}/15
                            </span>{' '}
                            <span className="text-slate-600">
                              ({rec.st5Result.levelLabel})
                            </span>
                          </td>
                          <td
                            className={`py-1.5 px-2 text-center font-semibold tabular-nums whitespace-nowrap ${
                              rec.phqAResult.hasItem9Alert
                                ? 'text-rose-700'
                                : 'text-slate-500'
                            }`}
                          >
                            {rec.phqAResult.hasItem9Alert
                              ? `แจ้งเตือน (${rec.phqAResult.item9Score})`
                              : 'ปกติ (0)'}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </section>
          )}
        </>
      )}

      {/* Official Footer, Contacts & Sign-Off Block */}
      <footer className="border-t border-slate-300 pt-4 space-y-4 print-break-inside-avoid">
        {displayContacts.length > 0 && (
          <div className="rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-[10.5px] text-slate-700">
            <span className="font-bold text-slate-900">ช่องทางประสานงานส่งต่อ: </span>
            {displayContacts
              .map((c) => `${c.name} (${c.channel})`)
              .join(' · ')}
          </div>
        )}

        <div className="grid grid-cols-2 gap-8 pt-4 text-[11px] text-slate-700">
          <div className="text-center space-y-6">
            <div>ลงชื่อ ...................................................... ผู้จัดทำรายงาน</div>
            <div>(......................................................)</div>
            <div className="text-[10px] text-slate-500">
              ตำแหน่ง ...................................................... วันที่ ........../........../..........
            </div>
          </div>
          <div className="text-center space-y-6">
            <div>ลงชื่อ ...................................................... ผู้ตรวจสอบ / รับทราบ</div>
            <div>(......................................................)</div>
            <div className="text-[10px] text-slate-500">
              ตำแหน่ง ...................................................... วันที่ ........../........../..........
            </div>
          </div>
        </div>

        <div className="border-t border-slate-200 pt-2 text-[10px] text-slate-500 flex flex-col sm:flex-row sm:items-center justify-between gap-1">
          <span>
            หมายเหตุ: เอกสารนี้จัดทำจากข้อมูลการคัดกรองเบื้องต้น PHQ-A และ ST-5 เพื่อการดูแลช่วยเหลือ ไม่ใช่การวินิจฉัยโรคทางการแพทย์
          </span>
          <span className="font-medium text-slate-600 whitespace-nowrap">
            ใจใส คัดกรอง · โรงพยาบาลท่าคันโท
          </span>
        </div>
      </footer>
    </article>
  );
};
