import React from 'react';
import { AppView, UserRole } from '../types/screening';
import { BrandEmblem } from './BrandEmblem';

interface HeaderProps {
  currentView: AppView;
  onNavigate: (view: AppView) => void;
  onStartNewScreening: () => void;
  activeRole: UserRole;
  isStudentKioskMode?: boolean;
}

const VIEW_TITLES: Record<AppView, string> = {
  dashboard: 'แดชบอร์ด',
  screening: 'แบบคัดกรองสุขภาพจิต',
  records: 'รายการข้อมูลแบบคัดกรอง',
  reports: 'สรุปรายงาน PDF (A4)',
  settings: 'ตั้งค่าและคู่มือ',
};

export const Header: React.FC<HeaderProps> = ({
  currentView,
  onNavigate,
  onStartNewScreening,
  activeRole,
  isStudentKioskMode = false,
}) => {
  const allItems: Array<{ id: AppView; label: string }> = [
    { id: 'dashboard', label: 'แดชบอร์ด' },
    { id: 'screening', label: 'แบบคัดกรอง' },
    { id: 'records', label: activeRole === 'viewer' ? 'ผลของฉัน' : 'รายการข้อมูล' },
    { id: 'reports', label: 'รายงาน PDF' },
    { id: 'settings', label: 'ตั้งค่าและคู่มือ' },
  ];

  const navItems = isStudentKioskMode
    ? allItems.filter((i) => i.id === 'screening')
    : activeRole === 'viewer'
    ? allItems.filter((i) => i.id !== 'reports')
    : allItems;

  const pageTitle =
    currentView === 'records' && activeRole === 'viewer'
      ? 'ผลคัดกรองของฉัน'
      : VIEW_TITLES[currentView];

  return (
    <header className="no-print sticky top-0 z-30 bg-[#FFFDF9]/95 backdrop-blur-md border-b border-[#EAD9C0]">
      <div className="px-4 sm:px-6 lg:px-8 h-14 sm:h-16 flex items-center justify-between gap-6">
        {/* Left: Brand Lockup on mobile + Context Page Title */}
        <div className="flex items-center gap-3 min-w-0">
          <button
            type="button"
            onClick={() => onNavigate(isStudentKioskMode ? 'screening' : 'dashboard')}
            className="lg:hidden flex items-center gap-2 text-left whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1E6F88] rounded-lg"
          >
            <BrandEmblem className="w-8 h-8 shrink-0" />
            <span className="text-base font-bold tracking-tight text-[#1E6F88]">
              ใจใส คัดกรอง
            </span>
          </button>
          <span className="lg:hidden text-[#D6C3A5]" aria-hidden="true">
            /
          </span>
          <h2 className="text-base sm:text-lg font-bold text-slate-900 truncate">
            {pageTitle}
          </h2>
        </div>

        {/* Right: Single Primary Action */}
        <div className="flex items-center shrink-0">
          <button
            type="button"
            onClick={onStartNewScreening}
            className="min-h-[40px] px-4 py-2 text-sm font-semibold text-white bg-[#1E6F88] hover:bg-[#17596E] active:scale-[0.99] rounded-xl transition-all whitespace-nowrap shrink-0 shadow-[0_4px_12px_-2px_rgba(30,111,136,0.28)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1E6F88] focus-visible:ring-offset-2"
          >
            เริ่มประเมินใหม่
          </button>
        </div>
      </div>

      {/* Mobile navigation strip */}
      <nav
        aria-label="เมนูมือถือ"
        className="lg:hidden border-t border-[#EAD9C0]/70 bg-white px-2 flex items-center justify-around"
      >
        {navItems.map((item) => {
          const isActive = currentView === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => onNavigate(item.id)}
              className={`min-h-[44px] px-2 py-2 text-xs font-medium border-b-2 transition-colors whitespace-nowrap shrink-0 ${
                isActive
                  ? 'border-[#1E6F88] text-[#1E6F88] font-semibold'
                  : 'border-transparent text-slate-500'
              }`}
            >
              {item.label}
            </button>
          );
        })}
      </nav>
    </header>
  );
};
