import React from 'react';
import { ShieldAlert, UserCheck, DatabaseZap } from 'lucide-react';
import { UserRole } from '../types/screening';

interface WorkspaceBarProps {
  activeRole: UserRole;
  onChangeRole: (role: UserRole) => void;
  lastBackupTime: string | null;
  totalRecords: number;
  onOpenSettings: () => void;
  isStudentKioskMode?: boolean;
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
  lastBackupTime,
  totalRecords,
  onOpenSettings,
  isStudentKioskMode = false,
}) => {
  const currentRoleMeta = ROLE_OPTIONS.find((r) => r.id === activeRole);

  if (isStudentKioskMode) {
    return (
      <div className="no-print bg-[#EFF6FF] border-b border-[#DBEAFE]">
        <div className="px-4 sm:px-6 lg:px-8 py-2.5 flex items-center gap-2 text-xs text-[#0044AA]">
          <ShieldAlert className="w-4 h-4 text-[#0066FF] shrink-0" aria-hidden="true" />
          <span>
            โหมดสำหรับผู้รับการประเมิน: ข้อมูลของคุณจะแสดงเฉพาะในรอบการใช้งานบนเครื่องนี้เท่านั้น และไม่สามารถเข้าถึงข้อมูลของผู้อื่นได้
          </span>
        </div>
      </div>
    );
  }

  return (
    <div className="no-print bg-white border-b border-[#EDF1F7]">
      <div className="px-4 sm:px-6 lg:px-8 py-2.5 flex flex-col xl:flex-row xl:items-center xl:justify-between gap-2.5">
        {/* Honest Local Storage Notice */}
        <div className="flex items-start sm:items-center gap-2 text-xs text-slate-600 leading-relaxed">
          <ShieldAlert className="w-4 h-4 text-[#0066FF] shrink-0 mt-0.5 sm:mt-0" aria-hidden="true" />
          <p>
            <span className="font-semibold text-slate-900">บันทึกข้อมูลจริงในเครื่อง (Local Storage):</span>{' '}
            จัดเก็บข้อมูลในเบราว์เซอร์เครื่องนี้เท่านั้น ยังไม่ซิงก์ขึ้นคลาวด์ · แนะนำส่งออกสำรองเป็นประจำ ·{' '}
            <button
              type="button"
              onClick={onOpenSettings}
              className="underline underline-offset-2 font-medium text-[#0066FF] hover:text-[#0052CC]"
            >
              ตั้งค่าและคู่มือเชื่อมฐานข้อมูลจริง
            </button>
          </p>
        </div>

        {/* Role Switcher & Local Snapshot Info */}
        <div className="flex flex-wrap items-center gap-3">
          <div className="flex items-center gap-1.5 text-xs text-slate-500">
            <DatabaseZap className="w-3.5 h-3.5 text-slate-400" aria-hidden="true" />
            <span className="tabular-nums">
              บันทึกล่าสุด: {lastBackupTime ? lastBackupTime : 'ยังไม่มี'} ({totalRecords} รายการ)
            </span>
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
    </div>
  );
};
