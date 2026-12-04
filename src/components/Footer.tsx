import React from 'react';
import { BrandEmblem } from './BrandEmblem';
import { AppView } from '../types/screening';

interface FooterProps {
  isStudentKioskMode?: boolean;
  onNavigate: (view: AppView) => void;
  onStartNewScreening: () => void;
}

export const Footer: React.FC<FooterProps> = ({
  isStudentKioskMode = false,
  onNavigate,
  onStartNewScreening,
}) => {
  return (
    <footer className="no-print mt-12 border-t border-[#EAD9C0] bg-[#FFF9F1]">
      {/* Upper Warm Cream Information Tier */}
      <div className="px-4 sm:px-6 lg:px-8 py-8 grid grid-cols-1 md:grid-cols-3 gap-8">
        {/* Column 1: Brand & Disclaimer */}
        <div className="space-y-3">
          <div className="flex items-center gap-2.5">
            <BrandEmblem className="w-9 h-9 shrink-0" />
            <div>
              <p className="text-base font-bold text-[#1E6F88] leading-tight">
                ใจใส คัดกรอง
              </p>
              <p className="text-xs text-slate-600">
                ระบบคัดกรองสุขภาพจิตวัยรุ่น (PHQ-A &amp; ST-5)
              </p>
            </div>
          </div>
          <p className="text-xs text-slate-600 leading-relaxed max-w-sm">
            เครื่องมือคัดกรองสุขภาพจิตเบื้องต้นสำหรับนักเรียน ครูแนะแนว และผู้ดูแล ไม่ใช่เครื่องมือวินิจฉัยโรค หากมีความกังวลใจควรปรึกษาผู้เชี่ยวชาญ
          </p>
        </div>

        {/* Column 2: Quick Navigation */}
        <div className="space-y-3">
          <h3 className="text-xs font-bold text-[#1E6F88]">
            ขั้นตอนการดูแลและเมนูลัด
          </h3>
          <p className="text-xs text-slate-600">
            1. ประเมินตนเอง · 2. พบผู้เชี่ยวชาญ · 3. ดูแลใจตนเอง
          </p>
          <div className="flex flex-wrap items-center gap-x-4 gap-y-2 text-xs font-medium text-slate-700">
            <button
              type="button"
              onClick={onStartNewScreening}
              className="hover:text-[#1E6F88] underline underline-offset-4 transition-colors"
            >
              เริ่มทำแบบคัดกรอง
            </button>
            {!isStudentKioskMode && (
              <>
                <button
                  type="button"
                  onClick={() => onNavigate('records')}
                  className="hover:text-[#1E6F88] underline underline-offset-4 transition-colors"
                >
                  รายการข้อมูลทั้งหมด
                </button>
                <button
                  type="button"
                  onClick={() => onNavigate('dashboard')}
                  className="hover:text-[#1E6F88] underline underline-offset-4 transition-colors"
                >
                  แดชบอร์ดภาพรวม
                </button>
                <button
                  type="button"
                  onClick={() => onNavigate('reports')}
                  className="hover:text-[#1E6F88] underline underline-offset-4 transition-colors"
                >
                  สรุปรายงาน PDF (A4)
                </button>
                <button
                  type="button"
                  onClick={() => onNavigate('settings')}
                  className="hover:text-[#1E6F88] underline underline-offset-4 transition-colors"
                >
                  คู่มือการใช้งานและมาตรฐาน PDPA
                </button>
              </>
            )}
          </div>
        </div>

        {/* Column 3: Institution */}
        <div className="space-y-2 md:text-right">
          <h3 className="text-xs font-bold text-[#1E6F88]">
            หน่วยงานผู้ให้บริการ
          </h3>
          <p className="text-base font-bold text-slate-900">
            โรงพยาบาลท่าคันโท
          </p>
          <p className="text-xs text-slate-600 leading-relaxed">
            เครือข่ายดูแลช่วยเหลือสุขภาพจิตเด็กและวัยรุ่นในสถานศึกษาและชุมชน
          </p>
        </div>
      </div>

      {/* Bottom Deep Teal Attribution Bar matching reference banner */}
      <div className="bg-[#1E6F88] text-white px-4 sm:px-6 lg:px-8 py-3">
        <div className="flex flex-col sm:flex-row items-center justify-between gap-3">
          <div className="text-xs text-teal-100 tabular-nums">
            ใจใส คัดกรอง · โรงพยาบาลท่าคันโท
          </div>

          <div className="inline-flex items-center gap-2.5 bg-white text-[#1E6F88] px-4 py-1.5 rounded-full shadow-xs text-xs font-semibold">
            <span>สนับสนุนโดย กรมสุขภาพจิต</span>
            {/* Clean inline institutional emblems */}
            <svg
              viewBox="0 0 24 24"
              fill="none"
              xmlns="http://www.w3.org/2000/svg"
              className="w-5 h-5 shrink-0"
              aria-hidden="true"
            >
              <circle cx="12" cy="12" r="10.5" fill="#E8F5E9" stroke="#1B5E20" strokeWidth="1.5" />
              <path d="M12 6.5V17.5M8.5 10.5C8.5 8.8 10 8 12 8C14 8 15.5 8.8 15.5 10.5C15.5 12.2 12 13 12 13C12 13 8.5 13.8 8.5 15.5" stroke="#1B5E20" strokeWidth="1.5" strokeLinecap="round" />
            </svg>
            <svg
              viewBox="0 0 24 24"
              fill="none"
              xmlns="http://www.w3.org/2000/svg"
              className="w-5 h-5 shrink-0"
              aria-hidden="true"
            >
              <circle cx="12" cy="12" r="10.5" fill="#EBF6F9" stroke="#1E6F88" strokeWidth="1.5" />
              <path d="M12 16.5C12 16.5 7 13.2 7 9.8C7 8.1 8.3 7 9.8 7C10.8 7 11.6 7.5 12 8.2C12.4 7.5 13.2 7 14.2 7C15.7 7 17 8.1 17 9.8C17 13.2 12 16.5 12 16.5Z" fill="#1E6F88" />
            </svg>
          </div>

          <div className="text-xs text-teal-100">
            คัดกรองเบื้องต้น PHQ-A &amp; ST-5
          </div>
        </div>
      </div>
    </footer>
  );
};
