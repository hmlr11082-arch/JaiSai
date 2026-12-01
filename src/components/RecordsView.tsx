import React, { useMemo, useState } from 'react';
import {
  Search,
  Download,
  Printer,
  Edit3,
  Trash2,
  Eye,
  Lock,
  AlertTriangle,
  X,
  RefreshCw,
  UploadCloud,
} from 'lucide-react';
import {
  EmergencyContact,
  PHQALevelKey,
  ST5LevelKey,
  ScreeningRecord,
  UserRole,
} from '../types/screening';
import { PHQA_RUBRIC, ST5_RUBRIC, formatThaiDate } from '../utils/scoring';
import { CENTRAL_SPREADSHEET_ID } from '../services/googleSheets';
import { SafetyContactsBlock } from './SafetyContactsBlock';
import { GoogleSignInButton } from './GoogleSignInButton';

interface RecordsViewProps {
  activeRole: UserRole;
  records: ScreeningRecord[];
  sessionRecordIds: string[];
  contacts: EmergencyContact[];
  onEditRecord: (record: ScreeningRecord) => void;
  onDeleteRecord: (id: string) => void;
  onExportCsv: (filtered: ScreeningRecord[]) => void;
  onPrintRecord: (record: ScreeningRecord) => void;
  onStartNewScreening: () => void;
  isSheetConnected: boolean;
  isLoggingIn: boolean;
  isSyncingSheet: boolean;
  sheetRecordIds: Set<string>;
  unsyncedCount: number;
  onGoogleSignIn: () => void;
  onRefreshFromSheet: () => void;
  onRequestSyncUnsynced: () => void;
}

export const RecordsView: React.FC<RecordsViewProps> = ({
  activeRole,
  records,
  sessionRecordIds,
  contacts,
  onEditRecord,
  onDeleteRecord,
  onExportCsv,
  onPrintRecord,
  onStartNewScreening,
  isSheetConnected,
  isLoggingIn,
  isSyncingSheet,
  sheetRecordIds,
  unsyncedCount,
  onGoogleSignIn,
  onRefreshFromSheet,
  onRequestSyncUnsynced,
}) => {
  const [searchQuery, setSearchQuery] = useState('');
  const [dateFrom, setDateFrom] = useState('');
  const [dateTo, setDateTo] = useState('');
  const [phqaFilter, setPhqaFilter] = useState<PHQALevelKey | 'all'>('all');
  const [st5Filter, setSt5Filter] = useState<ST5LevelKey | 'all'>('all');
  const [onlyItem9Alert, setOnlyItem9Alert] = useState(false);

  const [inspectRecord, setInspectRecord] = useState<ScreeningRecord | null>(
    null
  );
  const [deleteTarget, setDeleteTarget] = useState<ScreeningRecord | null>(
    null
  );

  // RBAC: Viewer sees ONLY their own current-session records
  const visibleRecords = useMemo(() => {
    if (activeRole === 'viewer') {
      return records.filter((r) => sessionRecordIds.includes(r.id));
    }
    return records;
  }, [activeRole, records, sessionRecordIds]);

  const filteredRecords = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return visibleRecords
      .filter((rec) => {
        if (q) {
          const codeMatch = rec.generalInfo.participantCode
            .toLowerCase()
            .includes(q);
          const studentIdMatch = (rec.generalInfo.studentId || '')
            .toLowerCase()
            .includes(q);
          const schoolMatch = rec.generalInfo.school.toLowerCase().includes(q);
          const idMatch = rec.id.toLowerCase().includes(q);
          if (!codeMatch && !studentIdMatch && !schoolMatch && !idMatch) return false;
        }
        if (dateFrom && rec.generalInfo.assessmentDate < dateFrom) return false;
        if (dateTo && rec.generalInfo.assessmentDate > dateTo) return false;
        if (phqaFilter !== 'all' && rec.phqAResult.levelKey !== phqaFilter)
          return false;
        if (st5Filter !== 'all' && rec.st5Result.levelKey !== st5Filter)
          return false;
        if (onlyItem9Alert && !rec.phqAResult.hasItem9Alert) return false;
        return true;
      })
      .sort((a, b) =>
        b.generalInfo.assessmentDate.localeCompare(a.generalInfo.assessmentDate)
      );
  }, [
    visibleRecords,
    searchQuery,
    dateFrom,
    dateTo,
    phqaFilter,
    st5Filter,
    onlyItem9Alert,
  ]);

  const canEdit = activeRole === 'admin' || activeRole === 'assessor';
  const canDelete = activeRole === 'admin';

  if (activeRole === 'viewer') {
    return (
      <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-6">
        <div className="bg-white border border-[#EDF1F7] rounded-2xl p-6 space-y-2">
          <div className="inline-flex items-center gap-2 text-xs font-semibold text-[#0066FF]">
            <Lock className="w-4 h-4" aria-hidden="true" />
            <span>การควบคุมสิทธิ์ข้อมูลสุขภาพ (Privacy Protection)</span>
          </div>
          <h1 className="text-xl sm:text-2xl font-bold text-slate-900">
            ผลการคัดกรองของคุณในรอบการใช้งานนี้
          </h1>
          <p className="text-sm text-slate-600">
            สิทธิ์ “ผู้ดูผล / ผู้รับการประเมิน” จะไม่แสดงข้อมูลสุขภาพของบุคคลอื่น เพื่อคุ้มครองความเป็นส่วนตัวตามหลัก PDPA
          </p>
        </div>

        {visibleRecords.length === 0 ? (
          <div className="bg-white border border-[#EDF1F7] rounded-2xl p-10 text-center space-y-3">
            <p className="text-sm text-slate-600">
              ยังไม่มีรายการที่บันทึกในรอบการใช้งานนี้
            </p>
            <button
              type="button"
              onClick={onStartNewScreening}
              className="min-h-[44px] px-5 py-2.5 bg-[#0066FF] hover:bg-[#0052CC] text-white text-sm font-semibold rounded-xl"
            >
              เริ่มทำแบบคัดกรองใหม่
            </button>
          </div>
        ) : (
          <div className="bg-white border border-[#EDF1F7] rounded-2xl divide-y divide-[#F1F5F9]">
            {visibleRecords.map((rec) => (
              <div
                key={rec.id}
                className="p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
              >
                <div className="space-y-1">
                  <div className="font-semibold text-slate-900">
                    รหัส {rec.generalInfo.participantCode} · วันที่{' '}
                    {formatThaiDate(rec.generalInfo.assessmentDate)}
                  </div>
                  <div className="text-sm text-slate-600 tabular-nums">
                    PHQ-A: {rec.phqAResult.score}/24 ({rec.phqAResult.levelLabel}) · ST-5:{' '}
                    {rec.st5Result.score}/15 ({rec.st5Result.levelLabel})
                  </div>
                </div>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => setInspectRecord(rec)}
                    className="min-h-[40px] px-3.5 py-2 text-xs font-semibold text-slate-700 border border-slate-300 rounded-lg hover:bg-slate-50 inline-flex items-center gap-1.5"
                  >
                    <Eye className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>ดูผล</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => onPrintRecord(rec)}
                    className="min-h-[40px] px-3.5 py-2 text-xs font-semibold text-white bg-slate-900 rounded-lg hover:bg-slate-800 inline-flex items-center gap-1.5"
                  >
                    <Printer className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>พิมพ์ / PDF</span>
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}

        {inspectRecord && (
          <RecordDetailModal
            record={inspectRecord}
            contacts={contacts}
            onClose={() => setInspectRecord(null)}
            onPrint={() => onPrintRecord(inspectRecord)}
          />
        )}
      </div>
    );
  }

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6 sm:py-8 space-y-6">
      {/* Header & Export */}
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
        <div className="space-y-1">
          <p className="text-xs font-medium text-slate-500 tabular-nums">
            พบ {filteredRecords.length} รายการ จากทั้งหมด {records.length} รายการ
            {activeRole === 'assessor'
              ? ' · สิทธิ์ผู้ประเมิน (แก้ไข/ส่งออกได้ · การลบสงวนสิทธิ์เฉพาะผู้ดูแลระบบ)'
              : ' · สิทธิ์ผู้ดูแลระบบ'}
          </p>
          <h1 className="text-2xl sm:text-3xl font-bold text-slate-900">
            รายการบันทึกแบบคัดกรอง
          </h1>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          {isSheetConnected ? (
            <>
              <button
                type="button"
                onClick={onRefreshFromSheet}
                disabled={isSyncingSheet}
                className="min-h-[44px] px-4 py-2 text-sm font-medium text-[#0066FF] bg-[#EFF6FF] border border-[#DBEAFE] rounded-xl hover:bg-[#DBEAFE] disabled:opacity-50 inline-flex items-center gap-2"
              >
                <RefreshCw
                  className={`w-4 h-4 ${isSyncingSheet ? 'animate-spin' : ''}`}
                  aria-hidden="true"
                />
                <span>{isSyncingSheet ? 'กำลังซิงก์...' : 'ดึงข้อมูลล่าสุด'}</span>
              </button>
              {unsyncedCount > 0 && (
                <button
                  type="button"
                  onClick={onRequestSyncUnsynced}
                  disabled={isSyncingSheet}
                  className="min-h-[44px] px-4 py-2 text-sm font-semibold text-amber-900 bg-amber-50 border border-amber-200 rounded-xl hover:bg-amber-100 inline-flex items-center gap-2"
                >
                  <UploadCloud className="w-4 h-4" aria-hidden="true" />
                  <span>ส่งขึ้น Sheet ({unsyncedCount})</span>
                </button>
              )}
            </>
          ) : (
            <GoogleSignInButton
              loading={isLoggingIn}
              onClick={onGoogleSignIn}
              label="Sign in with Google"
            />
          )}
          <button
            type="button"
            disabled={filteredRecords.length === 0}
            onClick={() => onExportCsv(filteredRecords)}
            className="min-h-[44px] px-4 py-2 text-sm font-semibold text-slate-800 bg-white border border-slate-300 rounded-xl hover:bg-slate-50 disabled:opacity-50 inline-flex items-center gap-2"
          >
            <Download className="w-4 h-4" aria-hidden="true" />
            <span>ส่งออก CSV ({filteredRecords.length})</span>
          </button>
          <button
            type="button"
            onClick={onStartNewScreening}
            className="min-h-[44px] px-4 py-2 text-sm font-semibold text-white bg-[#0066FF] hover:bg-[#0052CC] rounded-xl"
          >
            + บันทึกแบบคัดกรองใหม่
          </button>
        </div>
      </div>

      {/* Filter & Search Bar */}
      <div className="bg-white border border-[#EDF1F7] rounded-2xl p-4 sm:p-5 space-y-4">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3">
          <div className="lg:col-span-2 relative">
            <label htmlFor="search-records" className="sr-only">
              ค้นหาตามรหัสผู้ตอบ หรือสถานศึกษา
            </label>
            <Search
              className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none"
              aria-hidden="true"
            />
            <input
              id="search-records"
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="ค้นหาด้วยรหัสผู้ตอบ, โรงเรียน หรือรหัสรายการ..."
              className="w-full min-h-[42px] pl-10 pr-3 py-2 rounded-xl border border-slate-300 text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-[#0066FF]"
            />
          </div>

          <div>
            <label htmlFor="filter-date-from" className="sr-only">
              ตั้งแต่วันที่
            </label>
            <input
              id="filter-date-from"
              type="date"
              value={dateFrom}
              onChange={(e) => setDateFrom(e.target.value)}
              aria-label="ตั้งแต่วันที่"
              className="w-full min-h-[42px] px-3 py-2 rounded-xl border border-slate-300 text-sm text-slate-800 tabular-nums focus:outline-none focus:ring-2 focus:ring-[#0066FF]"
            />
          </div>

          <div>
            <label htmlFor="filter-phqa" className="sr-only">
              กรองตามระดับผล PHQ-A
            </label>
            <select
              id="filter-phqa"
              value={phqaFilter}
              onChange={(e) =>
                setPhqaFilter(e.target.value as PHQALevelKey | 'all')
              }
              className="w-full min-h-[42px] px-3 py-2 rounded-xl border border-slate-300 text-sm text-slate-800 bg-white focus:outline-none focus:ring-2 focus:ring-[#0066FF]"
            >
              <option value="all">PHQ-A: ทุกระดับ</option>
              {PHQA_RUBRIC.map((r) => (
                <option key={r.levelKey} value={r.levelKey}>
                  {r.levelLabel} ({r.rangeLabel})
                </option>
              ))}
            </select>
          </div>

          <div>
            <label htmlFor="filter-st5" className="sr-only">
              กรองตามระดับผล ST-5
            </label>
            <select
              id="filter-st5"
              value={st5Filter}
              onChange={(e) =>
                setSt5Filter(e.target.value as ST5LevelKey | 'all')
              }
              className="w-full min-h-[42px] px-3 py-2 rounded-xl border border-slate-300 text-sm text-slate-800 bg-white focus:outline-none focus:ring-2 focus:ring-[#0066FF]"
            >
              <option value="all">ST-5: ทุกระดับ</option>
              {ST5_RUBRIC.map((r) => (
                <option key={r.levelKey} value={r.levelKey}>
                  {r.levelLabel} ({r.rangeLabel})
                </option>
              ))}
            </select>
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
          <div className="flex flex-wrap items-center gap-4">
            <label className="inline-flex items-center gap-2 text-xs sm:text-sm text-slate-700 cursor-pointer select-none">
              <input
                type="checkbox"
                checked={onlyItem9Alert}
                onChange={(e) => setOnlyItem9Alert(e.target.checked)}
                className="w-4 h-4 rounded border-slate-300 text-[#0066FF] focus:ring-[#0066FF]"
              />
              <span>เฉพาะรายการที่มีการแจ้งเตือนข้อ 9 (PHQ-A ข้อ 9 &gt; 0)</span>
            </label>

            <div className="flex items-center gap-2 text-xs text-slate-600">
              <span>ถึงวันที่:</span>
              <input
                type="date"
                value={dateTo}
                onChange={(e) => setDateTo(e.target.value)}
                aria-label="ถึงวันที่"
                className="px-2.5 py-1 rounded-lg border border-slate-300 text-xs text-slate-800 tabular-nums"
              />
            </div>
          </div>

          {(searchQuery ||
            dateFrom ||
            dateTo ||
            phqaFilter !== 'all' ||
            st5Filter !== 'all' ||
            onlyItem9Alert) && (
            <button
              type="button"
              onClick={() => {
                setSearchQuery('');
                setDateFrom('');
                setDateTo('');
                setPhqaFilter('all');
                setSt5Filter('all');
                setOnlyItem9Alert(false);
              }}
              className="text-xs font-semibold text-[#0066FF] hover:underline"
            >
              ล้างตัวกรองทั้งหมด
            </button>
          )}
        </div>
      </div>

      {/* Empty State or Data Table */}
      {filteredRecords.length === 0 ? (
        <div className="bg-white border border-[#EDF1F7] rounded-2xl p-10 text-center space-y-3">
          <p className="text-base font-semibold text-slate-900">
            {records.length === 0
              ? 'ยังไม่มีรายการบันทึกการคัดกรองในเครื่อง'
              : 'ไม่พบรายการที่ตรงกับเงื่อนไขการค้นหา'}
          </p>
          <p className="text-sm text-slate-600">
            {records.length === 0
              ? 'เริ่มต้นด้วยการกด “บันทึกแบบคัดกรองใหม่” เพื่อกรอกข้อมูลจริงของผู้รับการประเมิน'
              : 'ลองปรับคำค้นหา ช่วงวันที่ หรือตัวกรองระดับผลใหม่อีกครั้ง'}
          </p>
          {records.length === 0 && (
            <div className="pt-2">
              <button
                type="button"
                onClick={onStartNewScreening}
                className="min-h-[44px] px-5 py-2.5 bg-[#0066FF] hover:bg-[#0052CC] text-white text-sm font-semibold rounded-xl"
              >
                + บันทึกแบบคัดกรองใหม่
              </button>
            </div>
          )}
        </div>
      ) : (
        <div className="bg-white border border-[#EDF1F7] rounded-2xl overflow-hidden">
          {/* Desktop Table */}
          <div className="hidden md:block overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-[#EDF1F7] bg-slate-50/70 text-xs font-semibold text-slate-600">
                  <th className="py-3.5 px-4">รหัส / ข้อมูลผู้ตอบ</th>
                  <th className="py-3.5 px-4">วันที่ประเมิน</th>
                  <th className="py-3.5 px-4 text-right">PHQ-A (เต็ม 24)</th>
                  <th className="py-3.5 px-4">ระดับ PHQ-A</th>
                  <th className="py-3.5 px-4 text-right">ST-5 (เต็ม 15)</th>
                  <th className="py-3.5 px-4">ระดับ ST-5</th>
                  <th className="py-3.5 px-4">ความปลอดภัยข้อ 9</th>
                  <th className="py-3.5 px-4 text-right">จัดการ</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#F1F5F9] text-sm">
                {filteredRecords.map((rec) => (
                  <tr
                    key={rec.id}
                    className="hover:bg-slate-50/70 transition-colors"
                  >
                    <td className="py-3.5 px-4">
                      <div className="font-semibold text-slate-900 flex flex-wrap items-center gap-2">
                        <span>{rec.generalInfo.participantCode}</span>
                        {isSheetConnected &&
                          !rec.isDemoData &&
                          !sheetRecordIds.has(rec.id) && (
                            <span className="text-[11px] font-medium text-amber-800 bg-amber-50 border border-amber-200 px-1.5 py-0.5 rounded">
                              รอซิงก์ขึ้น Sheet
                            </span>
                          )}
                      </div>
                      <div className="text-xs text-slate-500">
                        {[
                          rec.generalInfo.studentId
                            ? `รหัส ${rec.generalInfo.studentId}`
                            : null,
                          rec.generalInfo.age ? `${rec.generalInfo.age} ปี` : null,
                          rec.generalInfo.gradeLevel || null,
                          rec.generalInfo.school || null,
                          rec.isDemoData ? 'ข้อมูลตัวอย่าง' : null,
                        ]
                          .filter(Boolean)
                          .join(' · ') || 'ไม่ระบุรายละเอียดเพิ่มเติม'}
                      </div>
                    </td>
                    <td className="py-3.5 px-4 text-slate-700 tabular-nums whitespace-nowrap">
                      {formatThaiDate(rec.generalInfo.assessmentDate)}
                    </td>
                    <td className="py-3.5 px-4 text-right font-semibold text-slate-900 font-mono-tabular whitespace-nowrap">
                      {rec.phqAResult.score} / 24
                    </td>
                    <td className="py-3.5 px-4 text-slate-800 max-w-[200px]">
                      <span className="line-clamp-2 text-xs font-medium">
                        {rec.phqAResult.levelLabel}
                      </span>
                    </td>
                    <td className="py-3.5 px-4 text-right font-semibold text-slate-900 font-mono-tabular whitespace-nowrap">
                      {rec.st5Result.score} / 15
                    </td>
                    <td className="py-3.5 px-4 text-slate-800 whitespace-nowrap">
                      <span className="text-xs font-medium">
                        {rec.st5Result.levelLabel}
                      </span>
                    </td>
                    <td className="py-3.5 px-4 whitespace-nowrap">
                      {rec.phqAResult.hasItem9Alert ? (
                        <span className="inline-flex items-center gap-1 text-xs font-semibold text-rose-800">
                          <AlertTriangle className="w-3.5 h-3.5" aria-hidden="true" />
                          <span>ต้องประเมินโดยเร็ว (ข้อ 9={rec.phqAResult.item9Score})</span>
                        </span>
                      ) : (
                        <span className="text-xs text-slate-500">ปกติ (0)</span>
                      )}
                    </td>
                    <td className="py-3.5 px-4 text-right whitespace-nowrap">
                      <div className="inline-flex items-center gap-1">
                        <button
                          type="button"
                          onClick={() => setInspectRecord(rec)}
                          title="ดูรายละเอียด"
                          className="p-2 text-slate-600 hover:text-slate-900 hover:bg-slate-100 rounded-lg"
                        >
                          <Eye className="w-4 h-4" aria-hidden="true" />
                          <span className="sr-only">ดูรายละเอียด</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => onPrintRecord(rec)}
                          title="พิมพ์ / บันทึก PDF"
                          className="p-2 text-slate-600 hover:text-slate-900 hover:bg-slate-100 rounded-lg"
                        >
                          <Printer className="w-4 h-4" aria-hidden="true" />
                          <span className="sr-only">พิมพ์ / บันทึก PDF</span>
                        </button>
                        {canEdit && (
                          <button
                            type="button"
                            onClick={() => onEditRecord(rec)}
                            title="แก้ไขรายการ"
                            className="p-2 text-[#0066FF] hover:text-[#0044AA] hover:bg-[#EFF6FF] rounded-lg"
                          >
                            <Edit3 className="w-4 h-4" aria-hidden="true" />
                            <span className="sr-only">แก้ไข</span>
                          </button>
                        )}
                        {canDelete && (
                          <button
                            type="button"
                            onClick={() => setDeleteTarget(rec)}
                            title="ลบรายการ"
                            className="p-2 text-rose-700 hover:text-rose-900 hover:bg-rose-50 rounded-lg"
                          >
                            <Trash2 className="w-4 h-4" aria-hidden="true" />
                            <span className="sr-only">ลบ</span>
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {/* Mobile Card List */}
          <div className="md:hidden divide-y divide-[#F1F5F9]">
            {filteredRecords.map((rec) => (
              <div key={rec.id} className="p-4 space-y-3">
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <div className="font-semibold text-slate-900">
                      {rec.generalInfo.participantCode}
                    </div>
                    <div className="text-xs text-slate-500 tabular-nums">
                      {formatThaiDate(rec.generalInfo.assessmentDate)}
                      {rec.generalInfo.school ? ` · ${rec.generalInfo.school}` : ''}
                      {rec.isDemoData ? ' · ข้อมูลสมมติ' : ''}
                    </div>
                  </div>
                  {rec.phqAResult.hasItem9Alert && (
                    <span className="inline-flex items-center gap-1 text-xs font-semibold text-rose-800 shrink-0">
                      <AlertTriangle className="w-3.5 h-3.5" aria-hidden="true" />
                      ข้อ 9 &gt; 0
                    </span>
                  )}
                </div>

                <div className="grid grid-cols-2 gap-2 text-xs bg-slate-50 border border-[#EDF1F7] rounded-xl p-3">
                  <div>
                    <div className="text-slate-500">PHQ-A</div>
                    <div className="font-semibold text-slate-900 tabular-nums mt-0.5">
                      {rec.phqAResult.score}/24 · {rec.phqAResult.levelLabel}
                    </div>
                  </div>
                  <div>
                    <div className="text-slate-500">ST-5</div>
                    <div className="font-semibold text-slate-900 tabular-nums mt-0.5">
                      {rec.st5Result.score}/15 · {rec.st5Result.levelLabel}
                    </div>
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    onClick={() => setInspectRecord(rec)}
                    className="min-h-[40px] px-3 py-1.5 text-xs font-medium text-slate-700 border border-slate-300 rounded-lg"
                  >
                    ดูผล
                  </button>
                  <button
                    type="button"
                    onClick={() => onPrintRecord(rec)}
                    className="min-h-[40px] px-3 py-1.5 text-xs font-medium text-slate-700 border border-slate-300 rounded-lg"
                  >
                    พิมพ์ / PDF
                  </button>
                  {canEdit && (
                    <button
                      type="button"
                      onClick={() => onEditRecord(rec)}
                      className="min-h-[40px] px-3 py-1.5 text-xs font-medium text-[#0066FF] border border-[#DBEAFE] bg-[#EFF6FF] rounded-lg"
                    >
                      แก้ไข
                    </button>
                  )}
                  {canDelete && (
                    <button
                      type="button"
                      onClick={() => setDeleteTarget(rec)}
                      className="min-h-[40px] px-3 py-1.5 text-xs font-medium text-rose-800 border border-rose-200 bg-rose-50 rounded-lg"
                    >
                      ลบ
                    </button>
                  )}
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Inspect Individual Record Modal */}
      {inspectRecord && (
        <RecordDetailModal
          record={inspectRecord}
          contacts={contacts}
          onClose={() => setInspectRecord(null)}
          onPrint={() => onPrintRecord(inspectRecord)}
        />
      )}

      {/* Delete Confirmation Modal */}
      {deleteTarget && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="delete-dialog-title"
          className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-xs flex items-center justify-center p-4"
        >
          <div className="bg-white border border-[#EDF1F7] rounded-2xl max-w-md w-full p-6 space-y-4">
            <h2
              id="delete-dialog-title"
              className="text-lg font-bold text-slate-900"
            >
              ยืนยันการลบรายการแบบคัดกรอง
            </h2>
            <p className="text-sm text-slate-600 leading-relaxed">
              คุณต้องการลบข้อมูลของรหัส{' '}
              <strong className="text-slate-900">
                {deleteTarget.generalInfo.participantCode}
              </strong>{' '}
              (วันที่ {formatThaiDate(deleteTarget.generalInfo.assessmentDate)}) ใช่หรือไม่?{' '}
              {isSheetConnected && sheetRecordIds.has(deleteTarget.id)
                ? `การลบนี้จะลบแถวข้อมูลออกจาก Google Sheet ส่วนกลาง (Sheet ID: ${CENTRAL_SPREADSHEET_ID}) และระบบอย่างถาวร ไม่สามารถย้อนกลับได้`
                : 'การลบนี้ไม่สามารถย้อนกลับได้ เว้นแต่จะกู้คืนจากไฟล์สำรองข้อมูล'}
            </p>
            <div className="flex items-center justify-end gap-2.5 pt-2">
              <button
                type="button"
                onClick={() => setDeleteTarget(null)}
                className="min-h-[42px] px-4 py-2 text-sm font-medium text-slate-700 border border-slate-300 rounded-xl hover:bg-slate-50"
              >
                ยกเลิก
              </button>
              <button
                type="button"
                onClick={() => {
                  onDeleteRecord(deleteTarget.id);
                  setDeleteTarget(null);
                }}
                className="min-h-[42px] px-4 py-2 text-sm font-semibold text-white bg-rose-700 hover:bg-rose-800 rounded-xl"
              >
                ยืนยันลบรายการ
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

interface RecordDetailModalProps {
  record: ScreeningRecord;
  contacts: EmergencyContact[];
  onClose: () => void;
  onPrint: () => void;
}

const RecordDetailModal: React.FC<RecordDetailModalProps> = ({
  record,
  contacts,
  onClose,
  onPrint,
}) => {
  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="record-detail-title"
      className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-xs flex items-center justify-center p-4 overflow-y-auto"
    >
      <div className="bg-white border border-[#EDF1F7] rounded-2xl max-w-3xl w-full max-h-[90vh] overflow-y-auto p-6 space-y-5">
        <div className="flex items-start justify-between gap-4 border-b border-slate-100 pb-4">
          <div>
            <p className="text-xs text-slate-500 tabular-nums">
              ผลการคัดกรอง ณ วันที่ {formatThaiDate(record.generalInfo.assessmentDate)}
              {record.isDemoData ? ' · ข้อมูลสมมติ (โหมดสาธิต)' : ''}
            </p>
            <h2
              id="record-detail-title"
              className="text-xl font-bold text-slate-900 mt-0.5"
            >
              รหัสผู้รับการประเมิน: {record.generalInfo.participantCode}
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="ปิดหน้าต่าง"
            className="p-2 text-slate-500 hover:text-slate-900 rounded-lg hover:bg-slate-100"
          >
            <X className="w-5 h-5" aria-hidden="true" />
          </button>
        </div>

        {record.phqAResult.hasItem9Alert && (
          <SafetyContactsBlock hasItem9Alert={true} contacts={contacts} compact />
        )}

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div className="border border-[#EDF1F7] rounded-xl p-4 space-y-2">
            <div className="text-xs font-semibold text-slate-500">
              PHQ-A (คะแนนเต็ม 24)
            </div>
            <div className="text-2xl font-bold text-slate-900 tabular-nums">
              {record.phqAResult.score} / 24
            </div>
            <div className="text-sm font-semibold text-slate-900">
              {record.phqAResult.levelLabel} ({record.phqAResult.rangeLabel})
            </div>
            <p className="text-xs text-slate-600 leading-relaxed">
              {record.phqAResult.nextStep}
            </p>
          </div>

          <div className="border border-[#EDF1F7] rounded-xl p-4 space-y-2">
            <div className="text-xs font-semibold text-slate-500">
              ST-5 (คะแนนเต็ม 15)
            </div>
            <div className="text-2xl font-bold text-slate-900 tabular-nums">
              {record.st5Result.score} / 15
            </div>
            <div className="text-sm font-semibold text-slate-900">
              {record.st5Result.levelLabel} ({record.st5Result.rangeLabel})
            </div>
            <p className="text-xs text-slate-600 leading-relaxed">
              {record.st5Result.nextStep}
            </p>
          </div>
        </div>

        <p className="text-xs text-slate-600 bg-slate-50 border border-[#EDF1F7] rounded-xl p-3.5">
          ผลนี้เป็นเพียงข้อมูลคัดกรอง หากกังวลหรืออาการรบกวนชีวิตประจำวัน ควรปรึกษาผู้เชี่ยวชาญ (ไม่ใช่การวินิจฉัยโรค)
        </p>

        <div className="flex items-center justify-end gap-2.5 pt-2">
          <button
            type="button"
            onClick={onClose}
            className="min-h-[42px] px-4 py-2 text-sm font-medium text-slate-700 border border-slate-300 rounded-xl hover:bg-slate-50"
          >
            ปิด
          </button>
          <button
            type="button"
            onClick={onPrint}
            className="min-h-[42px] px-5 py-2 text-sm font-semibold text-white bg-slate-900 hover:bg-slate-800 rounded-xl inline-flex items-center gap-2"
          >
            <Printer className="w-4 h-4" aria-hidden="true" />
            <span>พิมพ์ / บันทึก PDF</span>
          </button>
        </div>
      </div>
    </div>
  );
};
