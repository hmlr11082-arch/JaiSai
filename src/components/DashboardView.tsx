import React from 'react';
import {
  ClipboardList,
  AlertTriangle,
  Activity,
  Download,
  ArrowRight,
  Lock,
  Printer,
  RefreshCw,
  UploadCloud,
  ExternalLink,
} from 'lucide-react';
import {
  PHQALevelKey,
  ST5LevelKey,
  ScreeningRecord,
  UserRole,
} from '../types/screening';
import { PHQA_RUBRIC, ST5_RUBRIC, formatThaiDate } from '../utils/scoring';
import {
  CENTRAL_SPREADSHEET_ID,
  CENTRAL_SPREADSHEET_URL,
} from '../services/googleSheets';
import { GoogleSignInButton } from './GoogleSignInButton';

const PHQA_SEVERITY_BARS: Record<PHQALevelKey, string> = {
  none: 'bg-gradient-to-r from-emerald-500 to-emerald-600',
  mild: 'bg-gradient-to-r from-lime-400 to-yellow-400',
  moderate: 'bg-gradient-to-r from-amber-400 to-amber-500',
  moderately_severe: 'bg-gradient-to-r from-orange-500 to-red-500',
  severe: 'bg-gradient-to-r from-red-500 to-rose-700',
};

const ST5_SEVERITY_BARS: Record<ST5LevelKey, string> = {
  low: 'bg-gradient-to-r from-emerald-500 to-emerald-600',
  moderate: 'bg-gradient-to-r from-amber-400 to-amber-500',
  high: 'bg-gradient-to-r from-orange-500 to-red-500',
  highest: 'bg-gradient-to-r from-red-500 to-rose-700',
};

interface DashboardViewProps {
  activeRole: UserRole;
  records: ScreeningRecord[];
  sessionRecordIds: string[];
  onStartNewScreening: () => void;
  onNavigateRecords: () => void;
  onPrintRecord: (record: ScreeningRecord) => void;
  onExportCsv: () => void;
  onLoadSampleData?: () => void;
  isSheetConnected: boolean;
  isLoggingIn: boolean;
  isSyncingSheet: boolean;
  unsyncedCount: number;
  onGoogleSignIn: () => void;
  onRefreshFromSheet: () => void;
  onRequestSyncUnsynced: () => void;
}

const CARD_SURFACE =
  'bg-white border border-[#EDF1F7] rounded-2xl shadow-[0_2px_10px_-3px_rgba(15,23,42,0.04)]';

export const DashboardView: React.FC<DashboardViewProps> = ({
  activeRole,
  records,
  sessionRecordIds,
  onStartNewScreening,
  onNavigateRecords,
  onPrintRecord,
  onExportCsv,
  onLoadSampleData,
  isSheetConnected,
  isLoggingIn,
  isSyncingSheet,
  unsyncedCount,
  onGoogleSignIn,
  onRefreshFromSheet,
  onRequestSyncUnsynced,
}) => {
  // Viewer role MUST NOT see other people's health records
  if (activeRole === 'viewer') {
    const mySessionRecords = records.filter((r) =>
      sessionRecordIds.includes(r.id)
    );

    return (
      <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-6">
        <div
          className={`${CARD_SURFACE} p-6 sm:p-8 flex flex-col lg:flex-row lg:items-center justify-between gap-6`}
        >
          <div className="space-y-3 max-w-2xl">
            <div className="inline-flex items-center gap-2 text-xs font-semibold text-[#0066FF]">
              <Lock className="w-4 h-4" aria-hidden="true" />
              <span>การปกป้องข้อมูลส่วนบุคคล · สิทธิ์ผู้ดูผล / ผู้รับการประเมิน</span>
            </div>
            <h1 className="text-2xl sm:text-3xl font-bold text-slate-900 text-balance">
              พื้นที่คัดกรองสุขภาพจิตเบื้องต้นสำหรับวัยรุ่น
            </h1>
            <p className="text-sm sm:text-base text-slate-500 leading-relaxed">
              ในสิทธิ์ผู้ดูผล ระบบจะซ่อนข้อมูลสุขภาพของผู้อื่นทั้งหมดเพื่อรักษาความลับส่วนบุคคล คุณสามารถทำแบบคัดกรองด้วยตนเองและพิมพ์สรุปผลเฉพาะรอบของคุณได้
            </p>
          </div>
          <button
            type="button"
            onClick={onStartNewScreening}
            className="min-h-[48px] px-6 py-3 bg-[#0066FF] hover:bg-[#0052CC] text-white text-sm font-semibold rounded-xl inline-flex items-center justify-center gap-2 whitespace-nowrap shrink-0 shadow-[0_6px_16px_-4px_rgba(0,102,255,0.35)]"
          >
            <span>เริ่มทำแบบคัดกรองใหม่</span>
            <ArrowRight className="w-4 h-4" aria-hidden="true" />
          </button>
        </div>

        <div className={`${CARD_SURFACE} p-6 space-y-4`}>
          <h2 className="text-lg font-bold text-slate-900">
            ผลการคัดกรองในรอบการใช้งานปัจจุบันของคุณ
          </h2>
          {mySessionRecords.length === 0 ? (
            <div className="py-8 text-center space-y-3 border border-dashed border-[#E2E8F0] rounded-xl bg-[#F8FAFC]">
              <p className="text-sm text-slate-500">
                ยังไม่มีผลการคัดกรองในรอบการใช้งานนี้
              </p>
              <button
                type="button"
                onClick={onStartNewScreening}
                className="min-h-[44px] px-4 py-2 text-sm font-semibold text-[#0066FF] bg-[#EFF6FF] border border-[#DBEAFE] rounded-xl hover:bg-[#DBEAFE]"
              >
                เริ่มทำแบบคัดกรอง
              </button>
            </div>
          ) : (
            <div className="divide-y divide-[#F1F5F9] border border-[#EDF1F7] rounded-xl">
              {mySessionRecords.map((rec) => (
                <div
                  key={rec.id}
                  className="p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                >
                  <div className="space-y-1">
                    <div className="text-sm font-semibold text-slate-900">
                      รหัส {rec.generalInfo.participantCode} · วันที่{' '}
                      {formatThaiDate(rec.generalInfo.assessmentDate)}
                    </div>
                    <div className="text-xs text-slate-500 tabular-nums">
                      PHQ-A: {rec.phqAResult.score}/24 ({rec.phqAResult.levelLabel}) · ST-5:{' '}
                      {rec.st5Result.score}/15 ({rec.st5Result.levelLabel})
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => onPrintRecord(rec)}
                    className="min-h-[40px] px-3.5 py-2 text-xs font-semibold text-slate-700 bg-white border border-[#E2E8F0] rounded-xl hover:bg-[#F8FAFC] inline-flex items-center gap-1.5 self-start sm:self-auto"
                  >
                    <Printer className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>พิมพ์ / บันทึก PDF</span>
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    );
  }

  // Real-time aggregates for Admin / Assessor
  const totalCount = records.length;
  const todayIso = new Date().toISOString().slice(0, 10);
  const todayCount = records.filter(
    (r) => r.generalInfo.assessmentDate === todayIso
  ).length;
  const item9AlertRecords = records.filter((r) => r.phqAResult.hasItem9Alert);
  const phqAModeratePlusCount = records.filter(
    (r) => r.phqAResult.score >= 10
  ).length;
  const st5HighPlusCount = records.filter((r) => r.st5Result.score >= 8).length;
  const demoCount = records.filter((r) => r.isDemoData).length;

  const phqADistribution = PHQA_RUBRIC.map((bucket) => {
    const count = records.filter(
      (r) => r.phqAResult.levelKey === bucket.levelKey
    ).length;
    const pct = totalCount > 0 ? Math.round((count / totalCount) * 100) : 0;
    return { ...bucket, count, pct };
  });

  const st5Distribution = ST5_RUBRIC.map((bucket) => {
    const count = records.filter(
      (r) => r.st5Result.levelKey === bucket.levelKey
    ).length;
    const pct = totalCount > 0 ? Math.round((count / totalCount) * 100) : 0;
    return { ...bucket, count, pct };
  });

  const recentRecords = [...records]
    .sort((a, b) => b.createdAt.localeCompare(a.createdAt))
    .slice(0, 5);

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6 sm:py-8 space-y-6">
      {/* Top Overview Header */}
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
        <div className="space-y-1">
          <p className="text-xs font-medium text-slate-500 tabular-nums">
            {isSheetConnected
              ? `ฐานข้อมูลส่วนกลาง Google Sheet · รวม ${totalCount - demoCount} รายการ`
              : `ข้อมูลที่บันทึกในเครื่อง ${totalCount - demoCount} รายการ`}
            {demoCount > 0 ? ` · ข้อมูลตัวอย่างสำหรับทดสอบ ${demoCount} รายการ` : ''}
            {isSheetConnected && unsyncedCount > 0
              ? ` · รอส่งขึ้นส่วนกลาง ${unsyncedCount} รายการ`
              : ''}
          </p>
          <h1 className="text-2xl sm:text-3xl font-bold text-slate-900 text-balance">
            ภาพรวมการคัดกรองสุขภาพจิตวัยรุ่น
          </h1>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          {isSheetConnected && (
            <button
              type="button"
              onClick={onRefreshFromSheet}
              disabled={isSyncingSheet}
              className="min-h-[42px] px-4 py-2 text-sm font-medium text-[#0066FF] bg-[#EFF6FF] border border-[#DBEAFE] rounded-xl hover:bg-[#DBEAFE] disabled:opacity-50 inline-flex items-center gap-2 whitespace-nowrap"
            >
              <RefreshCw
                className={`w-4 h-4 ${isSyncingSheet ? 'animate-spin' : ''}`}
                aria-hidden="true"
              />
              <span>{isSyncingSheet ? 'กำลังดึงข้อมูล...' : 'ซิงก์ข้อมูลส่วนกลาง'}</span>
            </button>
          )}
          {isSheetConnected && unsyncedCount > 0 && (
            <button
              type="button"
              onClick={onRequestSyncUnsynced}
              disabled={isSyncingSheet}
              className="min-h-[42px] px-4 py-2 text-sm font-semibold text-amber-900 bg-amber-50 border border-amber-200 rounded-xl hover:bg-amber-100 inline-flex items-center gap-2 whitespace-nowrap"
            >
              <UploadCloud className="w-4 h-4" aria-hidden="true" />
              <span>อัปโหลดข้อมูลค้างส่ง ({unsyncedCount})</span>
            </button>
          )}
          <button
            type="button"
            onClick={onExportCsv}
            disabled={totalCount === 0}
            className="min-h-[42px] px-4 py-2 text-sm font-medium text-slate-700 bg-white border border-[#E2E8F0] rounded-xl hover:bg-[#F8FAFC] disabled:opacity-50 inline-flex items-center gap-2 whitespace-nowrap"
          >
            <Download className="w-4 h-4 text-slate-500" aria-hidden="true" />
            <span>ส่งออก CSV</span>
          </button>
          <button
            type="button"
            onClick={onNavigateRecords}
            className="min-h-[42px] px-4 py-2 text-sm font-medium text-slate-700 bg-white border border-[#E2E8F0] rounded-xl hover:bg-[#F8FAFC] inline-flex items-center gap-2 whitespace-nowrap"
          >
            <span>จัดการรายการทั้งหมด</span>
            <ArrowRight className="w-4 h-4 text-slate-500" aria-hidden="true" />
          </button>
        </div>
      </div>

      {/* Central Google Sheets Connection Banner when not authenticated */}
      {!isSheetConnected && (
        <div className={`${CARD_SURFACE} p-5 sm:p-6 flex flex-col lg:flex-row lg:items-center justify-between gap-4`}>
          <div className="space-y-1.5">
            <div className="flex flex-wrap items-center gap-2">
              <h2 className="text-base font-bold text-slate-900">
                เชื่อมต่อฐานข้อมูลส่วนกลาง (Google Sheets)
              </h2>
              <a
                href={CENTRAL_SPREADSHEET_URL}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1 text-xs font-mono-tabular text-[#0066FF] hover:underline"
              >
                <span>Sheet ID: {CENTRAL_SPREADSHEET_ID}</span>
                <ExternalLink className="w-3 h-3" aria-hidden="true" />
              </a>
            </div>
            <p className="text-sm text-slate-600 leading-relaxed">
              เข้าสู่ระบบด้วยบัญชี Google ที่มีสิทธิ์เข้าถึงสเปรดชีตส่วนกลาง เพื่อดึงข้อมูลผลการคัดกรองจากทุกเครื่องมารวมไว้ที่เดียวกันแบบเรียลไทม์
            </p>
          </div>
          <div className="shrink-0">
            <GoogleSignInButton
              loading={isLoggingIn}
              onClick={onGoogleSignIn}
              label="Sign in with Google"
            />
          </div>
        </div>
      )}

      {/* Empty State Callout when no screening records exist yet */}
      {totalCount === 0 && (
        <div className={`${CARD_SURFACE} p-6 sm:p-8 flex flex-col sm:flex-row sm:items-center justify-between gap-4`}>
          <div className="space-y-1.5">
            <h2 className="text-lg font-bold text-slate-900">
              {isSheetConnected
                ? 'เชื่อมต่อ Google Sheet ส่วนกลางแล้ว — พร้อมบันทึกข้อมูลจริง'
                : 'พร้อมเริ่มบันทึกข้อมูลจริง'}
            </h2>
            <p className="text-sm text-slate-500 leading-relaxed">
              {isSheetConnected
                ? 'ยังไม่มีข้อมูลการคัดกรองในสเปรดชีตส่วนกลาง กด “เริ่มบันทึกแบบคัดกรอง” เพื่อเพิ่มรายการแรกเข้าสู่ฐานข้อมูลรวม'
                : 'ขณะนี้ยังไม่มีข้อมูลการคัดกรอง เชื่อมต่อ Google Sheet ด้านบนเพื่อดึงข้อมูลส่วนกลาง หรือกด “เริ่มบันทึกแบบคัดกรอง”'}
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2.5 shrink-0">
            <button
              type="button"
              onClick={onStartNewScreening}
              className="min-h-[44px] px-5 py-2.5 bg-[#0066FF] hover:bg-[#0052CC] text-white text-sm font-semibold rounded-xl whitespace-nowrap"
            >
              เริ่มบันทึกแบบคัดกรอง
            </button>
            {onLoadSampleData && (
              <button
                type="button"
                onClick={onLoadSampleData}
                className="min-h-[44px] px-4 py-2.5 bg-white hover:bg-[#F8FAFC] text-slate-700 border border-[#E2E8F0] text-sm font-medium rounded-xl whitespace-nowrap"
              >
                โหลดข้อมูลตัวอย่าง (6 รายการ)
              </button>
            )}
          </div>
        </div>
      )}

      {/* 4-Column KPI Strip */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className={`${CARD_SURFACE} p-5 space-y-2`}>
          <div className="flex items-center justify-between text-xs font-medium text-slate-500">
            <span>แบบคัดกรองทั้งหมด</span>
            <span className="w-8 h-8 rounded-xl bg-[#EFF6FF] text-[#0066FF] flex items-center justify-center">
              <ClipboardList className="w-4 h-4" aria-hidden="true" />
            </span>
          </div>
          <div className="text-3xl font-bold text-slate-900 tabular-nums">
            {totalCount}
          </div>
          <p className="text-xs text-emerald-600 font-medium tabular-nums">
            บันทึกวันนี้ +{todayCount} รายการ
          </p>
        </div>

        <div
          className={`rounded-2xl border p-5 space-y-2 shadow-[0_2px_10px_-3px_rgba(15,23,42,0.04)] ${
            item9AlertRecords.length > 0
              ? 'bg-rose-50/50 border-rose-200'
              : 'bg-white border-[#EDF1F7]'
          }`}
        >
          <div className="flex items-center justify-between text-xs font-medium text-slate-600">
            <span>ต้องดูแลเร่งด่วน (PHQ-A ข้อ 9 &gt; 0)</span>
            <span
              className={`w-8 h-8 rounded-xl flex items-center justify-center ${
                item9AlertRecords.length > 0
                  ? 'bg-rose-100 text-rose-600'
                  : 'bg-[#F8FAFC] text-slate-400'
              }`}
            >
              <AlertTriangle className="w-4 h-4" aria-hidden="true" />
            </span>
          </div>
          <div className="text-3xl font-bold text-slate-900 tabular-nums">
            {item9AlertRecords.length}
          </div>
          <p className="text-xs text-slate-600">
            ควรให้ผู้ใหญ่ที่ไว้ใจได้หรือผู้เชี่ยวชาญประเมินโดยเร็ว
          </p>
        </div>

        <div className={`${CARD_SURFACE} p-5 space-y-2`}>
          <div className="flex items-center justify-between text-xs font-medium text-slate-500">
            <span>PHQ-A ระดับปานกลางขึ้นไป (10+)</span>
            <span className="w-8 h-8 rounded-xl bg-amber-50 text-amber-500 flex items-center justify-center">
              <Activity className="w-4 h-4" aria-hidden="true" />
            </span>
          </div>
          <div className="text-3xl font-bold text-slate-900 tabular-nums">
            {phqAModeratePlusCount}
          </div>
          <p className="text-xs text-slate-500 tabular-nums">
            คิดเป็น{' '}
            {totalCount > 0
              ? Math.round((phqAModeratePlusCount / totalCount) * 100)
              : 0}
            % ของทั้งหมด
          </p>
        </div>

        <div className={`${CARD_SURFACE} p-5 space-y-2`}>
          <div className="flex items-center justify-between text-xs font-medium text-slate-500">
            <span>ST-5 เครียดมาก–มากที่สุด (8+)</span>
            <span className="w-8 h-8 rounded-xl bg-orange-50 text-orange-500 flex items-center justify-center">
              <Activity className="w-4 h-4" aria-hidden="true" />
            </span>
          </div>
          <div className="text-3xl font-bold text-slate-900 tabular-nums">
            {st5HighPlusCount}
          </div>
          <p className="text-xs text-slate-500 tabular-nums">
            คิดเป็น{' '}
            {totalCount > 0
              ? Math.round((st5HighPlusCount / totalCount) * 100)
              : 0}
            % ของทั้งหมด
          </p>
        </div>
      </div>

      {/* Distribution Analytics Row */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        {/* PHQ-A Breakdown */}
        <div className={`${CARD_SURFACE} p-6 space-y-5`}>
          <div className="flex items-baseline justify-between gap-2 border-b border-[#F1F5F9] pb-3.5">
            <div>
              <h2 className="text-base font-bold text-slate-900">
                สัดส่วนผลการคัดกรอง PHQ-A
              </h2>
              <p className="text-xs text-slate-500 mt-0.5">
                แยกตามเกณฑ์คะแนนมาตรฐาน (คะแนนเต็ม 24)
              </p>
            </div>
            <span className="text-xs text-slate-500 tabular-nums">
              รวม {totalCount} รายการ
            </span>
          </div>

          <div className="space-y-4">
            {phqADistribution.map((item) => (
              <div key={item.levelKey} className="space-y-1.5">
                <div className="flex items-center justify-between gap-2 text-xs sm:text-sm">
                  <span className="text-slate-800 font-medium truncate">
                    {item.levelLabel}{' '}
                    <span className="text-slate-400 font-mono-tabular">
                      ({item.rangeLabel})
                    </span>
                  </span>
                  <span className="text-slate-700 font-semibold tabular-nums shrink-0">
                    {item.count} ({item.pct}%)
                  </span>
                </div>
                <div className="w-full h-2.5 bg-[#F1F5F9] rounded-full overflow-hidden">
                  <div
                    className={`h-full rounded-full transition-all duration-300 ${PHQA_SEVERITY_BARS[item.levelKey]}`}
                    style={{ width: `${item.pct}%` }}
                  />
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* ST-5 Breakdown */}
        <div className={`${CARD_SURFACE} p-6 space-y-5`}>
          <div className="flex items-baseline justify-between gap-2 border-b border-[#F1F5F9] pb-3.5">
            <div>
              <h2 className="text-base font-bold text-slate-900">
                สัดส่วนระดับความเครียด ST-5
              </h2>
              <p className="text-xs text-slate-500 mt-0.5">
                แยกตามเกณฑ์คะแนนมาตรฐาน (คะแนนเต็ม 15)
              </p>
            </div>
            <span className="text-xs text-slate-500 tabular-nums">
              รวม {totalCount} รายการ
            </span>
          </div>

          <div className="space-y-4">
            {st5Distribution.map((item) => (
              <div key={item.levelKey} className="space-y-1.5">
                <div className="flex items-center justify-between gap-2 text-xs sm:text-sm">
                  <span className="text-slate-800 font-medium truncate">
                    {item.levelLabel}{' '}
                    <span className="text-slate-400 font-mono-tabular">
                      ({item.rangeLabel})
                    </span>
                  </span>
                  <span className="text-slate-700 font-semibold tabular-nums shrink-0">
                    {item.count} ({item.pct}%)
                  </span>
                </div>
                <div className="w-full h-2.5 bg-[#F1F5F9] rounded-full overflow-hidden">
                  <div
                    className={`h-full rounded-full transition-all duration-300 ${ST5_SEVERITY_BARS[item.levelKey]}`}
                    style={{ width: `${item.pct}%` }}
                  />
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Priority Follow-up (Item 9 > 0) & Recent Activity */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        {/* Item 9 Priority Follow-up */}
        <div className={`${CARD_SURFACE} p-6 space-y-4`}>
          <div className="space-y-1 border-b border-[#F1F5F9] pb-3.5">
            <h2 className="text-base font-bold text-slate-900">
              รายการที่ต้องให้ความสำคัญจากคำตอบข้อ 9 (PHQ-A ข้อ 9 &gt; 0)
            </h2>
            <p className="text-xs text-slate-500">
              แสดงทุกรายการที่ข้อ 9 มากกว่า 0 คะแนน แม้คะแนนรวมจะอยู่ในระดับต่ำ
            </p>
          </div>

          {item9AlertRecords.length === 0 ? (
            <div className="py-6 text-center text-sm text-slate-500 border border-dashed border-[#E2E8F0] rounded-xl bg-[#F8FAFC]">
              ไม่พบรายการที่มีการแจ้งเตือนข้อ 9 ในขณะนี้
            </div>
          ) : (
            <div className="divide-y divide-[#F1F5F9]">
              {item9AlertRecords.map((rec) => (
                <div
                  key={rec.id}
                  className="py-3 first:pt-0 last:pb-0 flex items-center justify-between gap-3"
                >
                  <div className="min-w-0">
                    <div className="text-sm font-semibold text-slate-900 truncate">
                      {rec.generalInfo.participantCode}
                      {rec.isDemoData ? ' (ข้อมูลสมมติ)' : ''}
                    </div>
                    <div className="text-xs text-slate-500 tabular-nums">
                      วันที่ {formatThaiDate(rec.generalInfo.assessmentDate)} ·
                      ข้อ 9 = {rec.phqAResult.item9Score} · คะแนนรวม PHQ-A{' '}
                      {rec.phqAResult.score}/24
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => onPrintRecord(rec)}
                    className="min-h-[36px] px-3 py-1.5 text-xs font-semibold text-[#0066FF] bg-[#EFF6FF] border border-[#DBEAFE] rounded-xl hover:bg-[#DBEAFE] whitespace-nowrap shrink-0"
                  >
                    ดูสรุปผล
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Recent Screenings */}
        <div className={`${CARD_SURFACE} p-6 space-y-4`}>
          <div className="flex items-center justify-between gap-2 border-b border-[#F1F5F9] pb-3.5">
            <div>
              <h2 className="text-base font-bold text-slate-900">
                รายการคัดกรองล่าสุด
              </h2>
              <p className="text-xs text-slate-500 mt-0.5">
                อัปเดตทันทีเมื่อมีการบันทึกหรือแก้ไขข้อมูล
              </p>
            </div>
            <button
              type="button"
              onClick={onNavigateRecords}
              className="text-xs font-semibold text-[#0066FF] hover:underline"
            >
              ดูทั้งหมด
            </button>
          </div>

          {recentRecords.length === 0 ? (
            <div className="py-6 text-center text-sm text-slate-500 border border-dashed border-[#E2E8F0] rounded-xl bg-[#F8FAFC]">
              ยังไม่มีข้อมูลคัดกรอง กด “เริ่มประเมินใหม่” เพื่อบันทึกรายการแรก
            </div>
          ) : (
            <div className="divide-y divide-[#F1F5F9]">
              {recentRecords.map((rec) => (
                <div
                  key={rec.id}
                  className="py-3 first:pt-0 last:pb-0 flex items-center justify-between gap-3"
                >
                  <div className="min-w-0">
                    <div className="text-sm font-semibold text-slate-900 truncate">
                      {rec.generalInfo.participantCode}
                      {rec.generalInfo.school
                        ? ` · ${rec.generalInfo.school}`
                        : ''}
                    </div>
                    <div className="text-xs text-slate-500 tabular-nums">
                      {formatThaiDate(rec.generalInfo.assessmentDate)} · PHQ-A{' '}
                      {rec.phqAResult.score}/24 · ST-5 {rec.st5Result.score}/15
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => onPrintRecord(rec)}
                    className="min-h-[36px] px-3 py-1.5 text-xs font-medium text-slate-700 bg-white border border-[#E2E8F0] rounded-xl hover:bg-[#F8FAFC] whitespace-nowrap shrink-0"
                  >
                    พิมพ์ / PDF
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
