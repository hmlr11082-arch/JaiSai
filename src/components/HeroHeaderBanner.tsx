import React from 'react';
import { ClipboardCheck, Stethoscope, HeartHandshake } from 'lucide-react';
import { BrandEmblem, CounselingIllustration } from './BrandEmblem';

interface HeroHeaderBannerProps {
  isStudentKioskMode?: boolean;
}

const CARE_STEPS = [
  {
    step: '1',
    label: 'ประเมินตนเอง',
    icon: ClipboardCheck,
    accent: 'text-[#1E6F88] bg-[#EBF6F9]',
  },
  {
    step: '2',
    label: 'พบผู้เชี่ยวชาญ',
    icon: Stethoscope,
    accent: 'text-[#0066FF] bg-[#EFF6FF]',
  },
  {
    step: '3',
    label: 'ดูแลใจตนเอง',
    icon: HeartHandshake,
    accent: 'text-rose-600 bg-rose-50',
  },
];

export const HeroHeaderBanner: React.FC<HeroHeaderBannerProps> = ({
  isStudentKioskMode = false,
}) => {
  if (isStudentKioskMode) {
    return (
      <section
        aria-label="แบนเนอร์แนะนำระบบคัดกรอง"
        className="no-print bg-gradient-to-r from-[#FFF9F1] via-[#FDF1E0] to-[#F7E6CE] border-b border-[#EAD9C0]"
      >
        <div className="max-w-4xl mx-auto px-4 sm:px-6 py-4 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <BrandEmblem className="w-11 h-11 shrink-0" />
            <div className="min-w-0">
              <div className="flex flex-wrap items-baseline gap-2">
                <h1 className="text-lg sm:text-xl font-bold text-[#1E6F88] tracking-tight">
                  ใจใส คัดกรอง
                </h1>
                <span className="text-xs sm:text-sm font-medium text-slate-700">
                  ระบบคัดกรองสุขภาพจิตวัยรุ่น
                </span>
              </div>
              <p className="text-xs text-slate-600">
                1. ประเมินตนเอง · 2. พบผู้เชี่ยวชาญ · 3. ดูแลใจตนเอง
              </p>
            </div>
          </div>

          <div className="px-3.5 py-1.5 rounded-xl bg-white/85 border border-[#EAD9C0] text-xs font-semibold text-slate-800 whitespace-nowrap shrink-0">
            โรงพยาบาลท่าคันโท
          </div>
        </div>
      </section>
    );
  }

  return (
    <section
      aria-label="แบนเนอร์หัวเว็บไซต์ ใจใส คัดกรอง"
      className="no-print relative overflow-hidden bg-gradient-to-r from-[#FFF9F1] via-[#FDF2E2] to-[#F6E4CB] border-b border-[#EAD9C0]"
    >
      {/* Subtle botanical leaf decoration in top-left */}
      <svg
        viewBox="0 0 180 90"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        className="pointer-events-none absolute top-0 left-0 w-36 h-20 opacity-45"
        aria-hidden="true"
      >
        <path
          d="M12 0C16 24 32 42 54 46C44 26 30 10 12 0Z"
          fill="#529B8E"
        />
        <path
          d="M42 0C45 18 58 32 76 35C68 18 56 6 42 0Z"
          fill="#EAB308"
          opacity="0.7"
        />
        <path
          d="M0 18C16 32 24 50 20 68C6 54 0 36 0 18Z"
          fill="#3C8276"
        />
      </svg>

      <div className="relative px-4 sm:px-6 lg:px-8 py-5 sm:py-6 flex flex-col lg:flex-row lg:items-center justify-between gap-6">
        {/* Left: Emblem + Headline + 3 Care Steps */}
        <div className="space-y-4 max-w-2xl">
          <div className="flex items-center gap-3.5">
            <BrandEmblem className="w-12 h-12 sm:w-14 sm:h-14 shrink-0" />
            <div>
              <h1 className="text-2xl sm:text-3xl font-bold text-[#1E6F88] tracking-tight text-balance">
                ใจใส คัดกรอง
              </h1>
              <p className="text-sm sm:text-base font-semibold text-slate-700">
                – ระบบคัดกรองสุขภาพจิตวัยรุ่น (PHQ-A &amp; ST-5)
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            {CARE_STEPS.map((item) => {
              const Icon = item.icon;
              return (
                <div
                  key={item.step}
                  className="inline-flex items-center gap-2 px-3 py-1.5 rounded-xl bg-white/95 border border-[#EAD9C0] shadow-[0_1px_3px_rgba(30,111,136,0.06)] text-xs sm:text-sm font-medium text-slate-800 whitespace-nowrap"
                >
                  <span
                    className={`w-6 h-6 rounded-lg flex items-center justify-center shrink-0 ${item.accent}`}
                  >
                    <Icon className="w-3.5 h-3.5" aria-hidden="true" />
                  </span>
                  <span className="tabular-nums">
                    {item.step}. {item.label}
                  </span>
                </div>
              );
            })}
          </div>
        </div>

        {/* Right: Warm Counseling Scene + Hospital Attribution */}
        <div className="flex items-end justify-between lg:justify-end gap-4 shrink-0">
          <div className="hidden sm:block">
            <CounselingIllustration className="w-60 h-32 md:w-72 md:h-36" />
          </div>
          <div className="px-4 py-2.5 rounded-2xl bg-white/95 border border-[#EAD9C0] shadow-[0_2px_8px_rgba(30,111,136,0.08)] text-right shrink-0">
            <p className="text-[11px] font-medium text-slate-500">
              หน่วยบริการสาธารณสุข
            </p>
            <p className="text-sm sm:text-base font-bold text-[#1E6F88] whitespace-nowrap">
              โรงพยาบาลท่าคันโท
            </p>
          </div>
        </div>
      </div>
    </section>
  );
};
