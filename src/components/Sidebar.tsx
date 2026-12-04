import React from 'react';
import {
  LayoutGrid,
  ClipboardCheck,
  FileSpreadsheet,
  FileText,
  Settings,
} from 'lucide-react';
import { AppView, UserRole } from '../types/screening';
import { BrandEmblem } from './BrandEmblem';

interface SidebarProps {
  currentView: AppView;
  onNavigate: (view: AppView) => void;
  activeRole: UserRole;
  isStudentKioskMode?: boolean;
}

export const Sidebar: React.FC<SidebarProps> = ({
  currentView,
  onNavigate,
  activeRole,
  isStudentKioskMode = false,
}) => {
  const allItems: Array<{
    id: AppView;
    label: string;
    icon: React.ComponentType<{ className?: string }>;
  }> = [
    { id: 'dashboard', label: 'แดชบอร์ด', icon: LayoutGrid },
    { id: 'screening', label: 'แบบคัดกรอง', icon: ClipboardCheck },
    {
      id: 'records',
      label: activeRole === 'viewer' ? 'ผลของฉัน' : 'รายการข้อมูล',
      icon: FileSpreadsheet,
    },
    { id: 'reports', label: 'สรุปรายงาน PDF', icon: FileText },
    { id: 'settings', label: 'ตั้งค่าและคู่มือ', icon: Settings },
  ];

  const navItems = isStudentKioskMode
    ? allItems.filter((i) => i.id === 'screening')
    : activeRole === 'viewer'
    ? allItems.filter((i) => i.id !== 'reports')
    : allItems;

  return (
    <aside
      aria-label="แถบนำทางด้านข้าง"
      className="no-print hidden lg:flex lg:flex-col lg:w-60 lg:shrink-0 bg-white border-r border-[#EDF1F7] min-h-screen sticky top-0 h-screen"
    >
      {/* Brand Lockup */}
      <div className="h-16 px-5 flex items-center border-b border-[#EAD9C0]/80 bg-[#FFFDF9]">
        <button
          type="button"
          onClick={() => onNavigate(isStudentKioskMode ? 'screening' : 'dashboard')}
          className="flex items-center gap-2.5 text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1E6F88] rounded-lg"
        >
          <BrandEmblem className="w-9 h-9 shrink-0" />
          <span className="text-[17px] font-bold tracking-tight text-[#1E6F88] whitespace-nowrap">
            ใจใส คัดกรอง
          </span>
        </button>
      </div>

      {/* Primary Vertical Menu */}
      <nav aria-label="เมนูหลัก" className="flex-1 px-3.5 py-5 space-y-1.5">
        {navItems.map((item) => {
          const Icon = item.icon;
          const isActive = currentView === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => onNavigate(item.id)}
              className={`w-full min-h-[44px] px-3.5 py-2.5 rounded-xl text-sm font-medium flex items-center gap-3 transition-all whitespace-nowrap ${
                isActive
                  ? 'bg-[#0066FF] text-white font-semibold shadow-[0_6px_16px_-4px_rgba(0,102,255,0.35)]'
                  : 'text-slate-500 hover:text-slate-900 hover:bg-[#F8FAFC]'
              }`}
            >
              <Icon
                className={`w-[18px] h-[18px] shrink-0 ${
                  isActive ? 'text-white' : 'text-slate-400'
                }`}
                aria-hidden="true"
              />
              <span className="truncate">{item.label}</span>
            </button>
          );
        })}
      </nav>

      {/* Bottom Utility Link */}
      <div className="p-4 border-t border-[#EDF1F7]">
        <div className="rounded-xl bg-[#F8FAFC] border border-[#EDF1F7] p-3 text-xs text-slate-500 leading-relaxed">
          คัดกรองเบื้องต้น PHQ-A &amp; ST-5 · ไม่ใช่การวินิจฉัยโรค
        </div>
      </div>
    </aside>
  );
};
