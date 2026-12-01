import React from 'react';
import {
  UserCheck,
  RefreshCw,
  LogOut,
  ExternalLink,
  UploadCloud,
  CheckCircle2,
  AlertCircle,
  ShieldAlert,
} from 'lucide-react';
import { UserRole } from '../types/screening';
import { CENTRAL_SPREADSHEET_ID, CENTRAL_SPREADSHEET_URL } from '../services/googleSheets';
import { GoogleSignInButton } from './GoogleSignInButton';

interface WorkspaceBarProps {
  activeRole: UserRole;
  onChangeRole: (role: UserRole) => void;
  totalRecords: number;
  isStudentKioskMode?: boolean;
  isSheetConnected: boolean;
  googleUserEmail: string | null;
  isLoggingIn: boolean;
  isSyncingSheet: boolean;
  lastSheetSyncTime: string | null;
  unsyncedCount: number;
  sheetError: string | null;
  onGoogleSignIn: () => void;
  onGoogleLogout: () => void;
  onRefreshFromSheet: () => void;
  onRequestSyncUnsynced: () => void;
  onDismissSheetError: () => void;
}

const ROLE_OPTIONS: Array<{
  id: UserRole;
  label: string;
  shortDesc: string;
}> = [
  {
    id: 'admin',
    label: 'ผู้ดูแลระบบ',
    shortDesc: 'ดู แก้ไข ลบ ส่งออก และตั้งค่าช่องทางฉุกเฉิน',
  },
  {
    id: 'assessor',
    label: 'ผู้ประเมิน / ครูแนะแนว',
    shortDesc: 'บันทึก แก้ไข และส่งออกรายงาน',
  },
  {
    id: 'viewer',
    label: 'ผู้ดูผล / ผู้รับการประเมิน',
    shortDesc: 'ทำแบบคัดกรองและดูเฉพาะผลรอบของตนเอง',
  },
];

export const WorkspaceBar: React.FC<WorkspaceBarProps> = ({
  activeRole,
  onChangeRole,
  totalRecords,
  isStudentKioskMode = false,
  isSheetConnected,
  googleUserEmail,
  isLoggingIn,
  isSyncingSheet,
  lastSheetSyncTime,
  unsyncedCount,
  sheetError,
  onGoogleSignIn,
  onGoogleLogout,
  onRefreshFromSheet,
  onRequestSyncUnsynced,
  onDismissSheetError,
}) => {
  const currentRoleMeta = ROLE_OPTIONS.find((r) => r.id === activeRole);

  if (isStudentKioskMode) {
    return (
      <div className="no-print bg-[#EFF6FF] border-b border-[#DBEAFE]">
        <div className="px-4 sm:px-6 lg:px-8 py-2.5 flex flex-wrap items-center justify-between gap-2 text-xs text-[#0044AA]">
          <div className="flex items-center gap-2">
            <ShieldAlert className="w-4 h-4 text-[#0066FF] shrink-0" aria-hidden="true" />
            <span>
              โหมดสำหรับผู้รับการประเมิน: ข้อมูลของคุณจะไม่แสดงผลของผู้อื่นเพื่อรักษาความเป็นส่วนตัว
              {isSheetConnected
                ? ' · เชื่อมต่อระบบส่งข้อมูลเข้า Google Sheet ส่วนกลางแล้ว'
                : ''}
            </span>
          </div>
          {!isSheetConnected && (
            <GoogleSignInButton
              compact
              loading={isLoggingIn}
              onClick={onGoogleSignIn}
              label="Sign in with Google"
            />
          )}
        </div>
      </div>
    );
  }

  return (
    <div className="no-print bg-white border-b border-[#EDF1F7]">
      <div className="px-4 sm:px-6 lg:px-8 py-2.5 flex flex-col xl:flex-row xl:items-center xl:justify-between gap-2.5">
        {/* Central Google Sheets Connection Status */}
        <div className="flex flex-wrap items-center gap-2.5 text-xs text-slate-600">
          {isSheetConnected ? (
            <div className="inline-flex items-center gap-1.5 text-emerald-700 font-semibold">
              <CheckCircle2 className="w-4 h-4 shrink-0" aria-hidden="true" />
              <span>เชื่อมต่อ Google Sheet ส่วนกลางแล้ว</span>
            </div>
          ) : (
            <div className="inline-flex items-center gap-1.5 text-slate-800 font-semibold">
              <ShieldAlert className="w-4 h-4 text-[#0066FF] shrink-0" aria-hidden="true" />
              <span>ยังไม่เชื่อมต่อ Google Sheet ส่วนกลาง</span>
            </div>
          )}

          <span className="text-slate-300" aria-hidden="true">·</span>

          <a
            href={CENTRAL_SPREADSHEET_URL}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1 text-slate-600 hover:text-[#0066FF] font-mono-tabular underline underline-offset-2"
            title={`เปิดสเปรดชีต ${CENTRAL_SPREADSHEET_ID}`}
          >
            <span>Sheet ID: {CENTRAL_SPREADSHEET_ID.slice(0, 12)}...</span>
            <ExternalLink className="w-3 h-3" aria-hidden="true" />
          </a>

          {isSheetConnected ? (
            <>
              {googleUserEmail && (
                <>
                  <span className="text-slate-300" aria-hidden="true">·</span>
                  <span className="text-slate-500">{googleUserEmail}</span>
                </>
              )}
              <button
                type="button"
                onClick={onRefreshFromSheet}
                disabled={isSyncingSheet}
                className="min-h-[30px] px-2.5 py-1 text-xs font-medium text-[#0066FF] bg-[#EFF6FF] border border-[#DBEAFE] hover:bg-[#DBEAFE] rounded-lg inline-flex items-center gap-1.5 disabled:opacity-50"
              >
                <RefreshCw
                  className={`w-3.5 h-3.5 ${isSyncingSheet ? 'animate-spin' : ''}`}
                  aria-hidden="true"
                />
                <span>{isSyncingSheet ? 'กำลังซิงก์...' : 'ดึงข้อมูลล่าสุด'}</span>
              </button>

              {unsyncedCount > 0 && (
                <button
                  type="button"
                  onClick={onRequestSyncUnsynced}
                  disabled={isSyncingSheet}
                  className="min-h-[30px] px-2.5 py-1 text-xs font-semibold text-amber-800 bg-amber-50 border border-amber-200 hover:bg-amber-100 rounded-lg inline-flex items-center gap-1.5"
                >
                  <UploadCloud className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>ส่งขึ้นส่วนกลาง ({unsyncedCount})</span>
                </button>
              )}

              <button
                type="button"
                onClick={onGoogleLogout}
                className="min-h-[30px] px-2 py-1 text-xs font-medium text-slate-500 hover:text-slate-900 rounded-lg inline-flex items-center gap-1"
                title="ออกจากระบบ Google"
              >
                <LogOut className="w-3.5 h-3.5" aria-hidden="true" />
                <span>ออกจากระบบ</span>
              </button>
            </>
          ) : (
            <GoogleSignInButton
              compact
              loading={isLoggingIn}
              onClick={onGoogleSignIn}
              label="Sign in with Google"
            />
          )}
        </div>

        {/* Role Switcher & Sync Timestamp */}
        <div className="flex flex-wrap items-center gap-3">
          <div className="text-xs text-slate-500 tabular-nums">
            {isSheetConnected
              ? `ซิงก์ล่าสุด: ${lastSheetSyncTime || 'เมื่อสักครู่'} (${totalRecords} รายการ)`
              : `ข้อมูลในเครื่อง: ${totalRecords} รายการ`}
          </div>

          <span className="hidden sm:inline text-slate-200" aria-hidden="true">|</span>

          <div className="flex items-center gap-2">
            <span className="inline-flex items-center gap-1 text-xs font-medium text-slate-600 whitespace-nowrap">
              <UserCheck className="w-3.5 h-3.5 text-[#0066FF]" aria-hidden="true" />
              บทบาท:
            </span>
            <div
              role="group"
              aria-label="สลับบทบาทผู้ใช้งาน"
              className="inline-flex items-center p-0.5 bg-[#F8FAFC] border border-[#EDF1F7] rounded-xl"
            >
              {ROLE_OPTIONS.map((role) => {
                const isSelected = activeRole === role.id;
                return (
                  <button
                    key={role.id}
                    type="button"
                    onClick={() => onChangeRole(role.id)}
                    title={role.shortDesc}
                    className={`min-h-[30px] px-2.5 py-1 text-xs font-medium rounded-lg transition-colors whitespace-nowrap shrink-0 ${
                      isSelected
                        ? 'bg-[#0066FF] text-white'
                        : 'text-slate-600 hover:text-slate-900 hover:bg-white'
                    }`}
                  >
                    {role.label}
                  </button>
                );
              })}
            </div>
          </div>
          {currentRoleMeta && (
            <span className="sr-only">{currentRoleMeta.shortDesc}</span>
          )}
        </div>
      </div>

      {sheetError && (
        <div className="px-4 sm:px-6 lg:px-8 py-2 bg-rose-50 border-t border-rose-200 flex items-center justify-between gap-2 text-xs text-rose-800">
          <div className="flex items-center gap-2">
            <AlertCircle className="w-4 h-4 shrink-0" aria-hidden="true" />
            <span>{sheetError}</span>
          </div>
          <button
            type="button"
            onClick={onDismissSheetError}
            className="font-semibold underline shrink-0"
          >
            ปิด
          </button>
        </div>
      )}
    </div>
  );
};
