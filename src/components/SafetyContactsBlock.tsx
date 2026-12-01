import React from 'react';
import { HeartHandshake, AlertTriangle, CheckCircle2, Settings } from 'lucide-react';
import { EmergencyContact } from '../types/screening';

interface SafetyContactsBlockProps {
  hasItem9Alert: boolean;
  contacts: EmergencyContact[];
  canConfigureContacts?: boolean;
  onOpenSettings?: () => void;
  compact?: boolean;
}

export const SafetyContactsBlock: React.FC<SafetyContactsBlockProps> = ({
  hasItem9Alert,
  contacts,
  canConfigureContacts = false,
  onOpenSettings,
  compact = false,
}) => {
  const unverifiedCount = contacts.filter((c) => !c.verifiedByAdmin).length;

  return (
    <section
      aria-label="คำแนะนำด้านความปลอดภัยและช่องทางช่วยเหลือ"
      className={`rounded-2xl border p-5 sm:p-6 ${
        hasItem9Alert
          ? 'bg-rose-50/60 border-rose-200 text-slate-900'
          : 'bg-white border-[#EDF1F7] shadow-[0_2px_10px_-3px_rgba(15,23,42,0.04)] text-slate-900'
      }`}
    >
      <div className="flex flex-col sm:flex-row sm:items-start sm:justify-between gap-3">
        <div className="flex items-start gap-3">
          <div
            className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 ${
              hasItem9Alert
                ? 'bg-rose-100 text-rose-700 border border-rose-200'
                : 'bg-[#EFF6FF] text-[#0066FF] border border-[#DBEAFE]'
            }`}
          >
            {hasItem9Alert ? (
              <AlertTriangle className="w-5 h-5" aria-hidden="true" />
            ) : (
              <HeartHandshake className="w-5 h-5" aria-hidden="true" />
            )}
          </div>
          <div className="space-y-1.5">
            <h3 className="text-base sm:text-lg font-semibold text-slate-900">
              {hasItem9Alert
                ? 'ข้อแนะนำสำคัญ: ควรให้ผู้ใหญ่ที่ไว้ใจได้หรือบุคลากรสุขภาพช่วยดูแลและประเมินโดยเร็ว'
                : 'ช่องทางปรึกษาและขอความช่วยเหลือในพื้นที่'}
            </h3>
            {hasItem9Alert ? (
              <div className="text-sm text-slate-800 space-y-2 leading-relaxed">
                <p>
                  เนื่องจากมีการตอบในข้อที่ 9 ของแบบประเมิน PHQ-A มากกว่า 0 คะแนน{' '}
                  <strong className="font-semibold">
                    ควรให้ผู้ใหญ่ที่ไว้ใจได้ ผู้ปกครอง ครูแนะแนว หรือบุคลากรสุขภาพที่เหมาะสมเข้ามาช่วยประเมินโดยเร็ว
                  </strong>{' '}
                  โดยไม่ใช้คะแนนรวมมาตัดสินแทนความปลอดภัย
                </p>
                <p className="text-slate-700">
                  หากมีความรู้สึกไม่ปลอดภัยหรือต้องการความช่วยเหลือเร่งด่วน
                  ขอให้ติดต่อผู้ใหญ่ที่อยู่ใกล้ตัวหรือหน่วยช่วยเหลือฉุกเฉินในพื้นที่ทันที
                </p>
              </div>
            ) : (
              <p className="text-sm text-slate-500 leading-relaxed">
                หากมีความกังวลใจหรืออาการรบกวนชีวิตประจำวัน สามารถพูดคุยกับผู้ใหญ่ที่ไว้ใจได้หรือติดต่อช่องทางที่สถานศึกษา/พื้นที่กำหนดไว้ด้านล่าง
              </p>
            )}
          </div>
        </div>

        {canConfigureContacts && onOpenSettings && !compact && (
          <button
            type="button"
            onClick={onOpenSettings}
            className="no-print inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium text-slate-700 bg-white border border-[#E2E8F0] rounded-xl hover:bg-[#F8FAFC] transition-colors whitespace-nowrap shrink-0 self-start"
          >
            <Settings className="w-3.5 h-3.5" aria-hidden="true" />
            ตั้งค่าช่องทางช่วยเหลือ
          </button>
        )}
      </div>

      {/* Admin-configurable emergency/support contact list */}
      <div className="mt-5 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-slate-600">
          <span className="font-semibold text-slate-800">
            ช่องทางติดต่อช่วยเหลือที่ผู้ดูแลระบบกำหนด
          </span>
          {unverifiedCount > 0 && (
            <span className="text-amber-700 font-medium">
              หมายเหตุ: มี {unverifiedCount} ช่องทางที่ยังรอผู้ดูแลระบบตั้งค่าและตรวจสอบความถูกต้องตามพื้นที่
            </span>
          )}
        </div>

        {contacts.length === 0 ? (
          <div className="rounded-xl border border-[#EDF1F7] bg-[#F8FAFC] p-4 text-sm text-slate-600">
            ยังไม่มีช่องทางติดต่อที่ตั้งค่าไว้ ผู้ดูแลระบบควรเพิ่มหมายเลขโทรศัพท์และหน่วยช่วยเหลือในพื้นที่ที่ผ่านการตรวจสอบแล้วในหน้า “ตั้งค่าและคู่มือ”
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            {contacts.map((contact) => (
              <div
                key={contact.id}
                className="rounded-xl border border-[#EDF1F7] bg-[#F8FAFC] p-4 space-y-1.5"
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="font-semibold text-sm text-slate-900">
                    {contact.name}
                  </div>
                  <span
                    className={`inline-flex items-center gap-1 text-xs font-medium whitespace-nowrap shrink-0 ${
                      contact.verifiedByAdmin ? 'text-emerald-600' : 'text-amber-600'
                    }`}
                  >
                    {contact.verifiedByAdmin ? (
                      <>
                        <CheckCircle2 className="w-3.5 h-3.5" aria-hidden="true" />
                        ตรวจสอบแล้ว
                      </>
                    ) : (
                      'รอตรวจสอบข้อมูล'
                    )}
                  </span>
                </div>
                <p className="text-xs text-slate-600">{contact.organization}</p>
                <p className="text-sm font-medium text-slate-900 font-mono-tabular">
                  {contact.channel}
                </p>
                <p className="text-xs text-slate-500">
                  เวลาให้บริการ: {contact.hours}
                  {contact.notes ? ` · ${contact.notes}` : ''}
                </p>
              </div>
            ))}
          </div>
        )}
      </div>
    </section>
  );
};
