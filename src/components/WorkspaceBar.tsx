import React from 'react';
import { UserCheck, ShieldAlert, CheckCircle2 } from 'lucide-react';
import { UserRole } from '../types/screening';

interface WorkspaceBarProps {
  activeRole: UserRole;
  onChangeRole: (role: UserRole) => void;
  totalRecords: number;
  isStudentKioskMode?: boolean;
  centralConnected?: boolean;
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
  centralConnected = false,
}) => {
  const currentRoleMeta = ROLE_OPTIONS.find((r) => r.id === activeRole);

  if (isStudentKioskMode) {
    return (
      <div className="no-print bg-[#EFF6FF] border-b border-[#DBEAFE]">
        <div className="px-4 sm:px-6 lg:px-8 py-2.5 flex flex-wrap items-center justify-between gap-2 text-xs text-[#0044AA]">
          <div className="flex items-center gap-2">
            <ShieldAlert className="w-4 h-4 text-[#0066FF] shrink-0" aria-hidden="true" />
            <span>
              โหมดสำหรับผู้รับการประเมิน: สามารถกรอกแบบคัดกรองได้ทันทีโดยไม่ต้องลงชื่อเข้าใช้ · ข้อมูลจะไม่แสดงผลของผู้อื่นเพื่อรักษาความเป็นส่วนตัว
            </span>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="no-print bg-white border-b border-[#EDF1F7]">
      <div className="px-4 sm:px-6 lg:px-8 py-2.5 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2.5">
        {/* Clean Central Database Status (no login or connect buttons) */}
        <div className="flex flex-wrap items-center gap-2 text-xs text-slate-600 tabular-nums">
          <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" aria-hidden="true" />
          <span className="font-medium text-slate-800">
            {centralConnected
              ? 'เชื่อมต่อฐานข้อมูลส่วนกลางอัตโนมัติแล้ว'
              : 'ระบบคัดกรองพร้อมใช้งาน'}
          </span>
          <span className="text-slate-300" aria-hidden="true">·</span>
          <span className="text-slate-500">
            รายการทั้งหมด {totalRecords} รายการ
          </span>
        </div>

        {/* Role Switcher */}
        <div className="flex flex-wrap items-center gap-2">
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
          {currentRoleMeta && (
            <span className="sr-only">{currentRoleMeta.shortDesc}</span>
          )}
        </div>
      </div>
    </div>
  );
};
