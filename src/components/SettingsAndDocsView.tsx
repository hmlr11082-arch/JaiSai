import React, { useRef, useState } from 'react';
import {
  PhoneCall,
  Plus,
  Trash2,
  Download,
  Upload,
  RotateCcw,
  ShieldCheck,
  BookOpen,
  Server,
  Lock,
  CheckCircle2,
  AlertTriangle,
  ExternalLink,
  Copy,
  Check,
} from 'lucide-react';
import {
  BackupSnapshot,
  EmergencyContact,
  ScreeningRecord,
  UserRole,
} from '../types/screening';
import {
  CENTRAL_SPREADSHEET_ID,
  CENTRAL_SPREADSHEET_URL,
} from '../services/googleSheets';

interface SettingsAndDocsViewProps {
  activeRole: UserRole;
  contacts: EmergencyContact[];
  records: ScreeningRecord[];
  lastBackupTime: string | null;
  onUpdateContacts: (contacts: EmergencyContact[]) => void;
  onDownloadBackup: () => void;
  onRestoreBackup: (snapshot: BackupSnapshot) => void;
  onResetDemoData: () => void;
  onClearAllRecords: () => void;
}

type SettingsTab = 'contacts' | 'backup' | 'manual' | 'architecture';

export const SettingsAndDocsView: React.FC<SettingsAndDocsViewProps> = ({
  activeRole,
  contacts,
  records,
  lastBackupTime,
  onUpdateContacts,
  onDownloadBackup,
  onRestoreBackup,
  onResetDemoData,
  onClearAllRecords,
}) => {
  const [tab, setTab] = useState<SettingsTab>('contacts');
  const [statusMessage, setStatusMessage] = useState<string | null>(null);
  const [confirmAction, setConfirmAction] = useState<
    'reset-demo' | 'clear-all' | null
  >(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const [newName, setNewName] = useState('');
  const [newOrg, setNewOrg] = useState('');
  const [newChannel, setNewChannel] = useState('');
  const [newHours, setNewHours] = useState('');
  const [newNotes, setNewNotes] = useState('');
  const [newVerified, setNewVerified] = useState(false);
  const [copiedScript, setCopiedScript] = useState(false);

  const isAdmin = activeRole === 'admin';

  const handleAddContact = (e: React.FormEvent) => {
    e.preventDefault();
    if (!isAdmin || !newName.trim() || !newChannel.trim()) return;

    const item: EmergencyContact = {
      id: `contact-${Date.now()}`,
      name: newName.trim(),
      organization: newOrg.trim() || 'หน่วยงานในพื้นที่',
      channel: newChannel.trim(),
      hours: newHours.trim() || 'ตามเวลาทำการที่หน่วยงานกำหนด',
      verifiedByAdmin: newVerified,
      notes: newNotes.trim(),
    };

    onUpdateContacts([...contacts, item]);
    setNewName('');
    setNewOrg('');
    setNewChannel('');
    setNewHours('');
    setNewNotes('');
    setNewVerified(false);
    setStatusMessage('เพิ่มช่องทางช่วยเหลือเรียบร้อยแล้ว');
  };

  const handleToggleVerified = (id: string) => {
    if (!isAdmin) return;
    onUpdateContacts(
      contacts.map((c) =>
        c.id === id ? { ...c, verifiedByAdmin: !c.verifiedByAdmin } : c
      )
    );
  };

  const handleDeleteContact = (id: string) => {
    if (!isAdmin) return;
    onUpdateContacts(contacts.filter((c) => c.id !== id));
    setStatusMessage('ลบช่องทางติดต่อออกจากรายการแล้ว');
  };

  const handleImportFile = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      try {
        const parsed = JSON.parse(String(reader.result)) as BackupSnapshot;
        if (
          !parsed ||
          !Array.isArray(parsed.records) ||
          !Array.isArray(parsed.emergencyContacts)
        ) {
          setStatusMessage('รูปแบบไฟล์สำรองไม่ถูกต้อง กรุณาเลือกไฟล์ .json ที่ส่งออกจากระบบนี้');
          return;
        }
        onRestoreBackup(parsed);
        setStatusMessage(
          `กู้คืนข้อมูลจากไฟล์สำรองเรียบร้อยแล้ว (${parsed.records.length} รายการ)`
        );
      } catch {
        setStatusMessage('ไม่สามารถอ่านไฟล์สำรองได้ กรุณาตรวจสอบว่าเป็น JSON ที่ถูกต้อง');
      }
    };
    reader.readAsText(file);
    e.target.value = '';
  };

  const tabs: Array<{ id: SettingsTab; label: string }> = [
    { id: 'contacts', label: 'ช่องทางช่วยเหลือฉุกเฉิน' },
    { id: 'backup', label: 'สำรองข้อมูลและการจัดเก็บ' },
    { id: 'manual', label: 'คู่มือผู้ใช้งาน' },
    { id: 'architecture', label: 'นักพัฒนา PDPA และสถาปัตยกรรม' },
  ];

  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-6 sm:py-8 space-y-6">
      <div className="space-y-1">
        <h1 className="text-2xl sm:text-3xl font-bold text-slate-900">
          การตั้งค่าระบบ ความปลอดภัย และคู่มือการใช้งาน
        </h1>
        <p className="text-sm text-slate-600">
          จัดการช่องทางติดต่อฉุกเฉินในพื้นที่ ระบบสำรองข้อมูลอัตโนมัติในเบราว์เซอร์ คู่มือผู้ใช้งาน และแนวทางพัฒนาตามมาตรฐาน PDPA
        </p>
      </div>

      {/* Segmented Navigation Tabs */}
      <div
        role="tablist"
        aria-label="หมวดการตั้งค่าและเอกสาร"
        className="flex flex-wrap gap-1.5 p-1 bg-slate-200/70 rounded-xl"
      >
        {tabs.map((t) => {
          const isActive = tab === t.id;
          return (
            <button
              key={t.id}
              type="button"
              role="tab"
              aria-selected={isActive}
              onClick={() => {
                setTab(t.id);
                setStatusMessage(null);
              }}
              className={`min-h-[40px] px-4 py-2 text-xs sm:text-sm font-medium rounded-lg transition-colors whitespace-nowrap ${
                isActive
                  ? 'bg-white text-slate-900 font-semibold shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              {t.label}
            </button>
          );
        })}
      </div>

      {statusMessage && (
        <div className="rounded-xl border border-[#DBEAFE] bg-[#EFF6FF] px-4 py-3 text-sm text-[#0044AA] flex items-center justify-between gap-2">
          <span>{statusMessage}</span>
          <button
            type="button"
            onClick={() => setStatusMessage(null)}
            className="text-xs font-semibold underline"
          >
            ปิด
          </button>
        </div>
      )}

      {/* TAB 1: EMERGENCY CONTACTS */}
      {tab === 'contacts' && (
        <div className="space-y-6">
          <div className="bg-white border border-[#EDF1F7] rounded-2xl p-6 space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-slate-100 pb-4">
              <div>
                <h2 className="text-lg font-bold text-slate-900 flex items-center gap-2">
                  <PhoneCall className="w-5 h-5 text-[#0066FF]" aria-hidden="true" />
                  <span>ช่องทางติดต่อฉุกเฉินและหน่วยช่วยเหลือในพื้นที่</span>
                </h2>
                <p className="text-xs sm:text-sm text-slate-600 mt-1">
                  ระบบจะไม่สร้างหมายเลขโทรศัพท์ขึ้นเอง ผู้ดูแลระบบต้องระบุและตรวจสอบช่องทางติดต่อให้ตรงกับพื้นที่จริงก่อนเปิดใช้งาน
                </p>
              </div>
              {!isAdmin && (
                <span className="text-xs font-medium text-amber-800 bg-amber-50 border border-amber-200 rounded-lg px-3 py-1.5 shrink-0">
                  โหมดอ่านอย่างเดียว (สลับเป็น “ผู้ดูแลระบบ” เพื่อแก้ไข)
                </span>
              )}
            </div>

            <div className="space-y-3">
              {contacts.map((contact) => (
                <div
                  key={contact.id}
                  className="border border-[#EDF1F7] rounded-xl p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-slate-50/40"
                >
                  <div className="space-y-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-semibold text-sm text-slate-900">
                        {contact.name}
                      </span>
                      <span
                        className={`text-xs font-semibold inline-flex items-center gap-1 ${
                          contact.verifiedByAdmin
                            ? 'text-emerald-700'
                            : 'text-amber-700'
                        }`}
                      >
                        {contact.verifiedByAdmin ? (
                          <>
                            <CheckCircle2 className="w-3.5 h-3.5" aria-hidden="true" />
                            ยืนยันความถูกต้องแล้ว
                          </>
                        ) : (
                          <>
                            <AlertTriangle className="w-3.5 h-3.5" aria-hidden="true" />
                            ยังไม่ยืนยันความถูกต้อง
                          </>
                        )}
                      </span>
                    </div>
                    <p className="text-xs text-slate-600">{contact.organization}</p>
                    <p className="text-sm font-medium text-slate-900 font-mono-tabular">
                      ช่องทางติดต่อ: {contact.channel}
                    </p>
                    <p className="text-xs text-slate-500">
                      เวลาให้บริการ: {contact.hours}
                      {contact.notes ? ` · ${contact.notes}` : ''}
                    </p>
                  </div>

                  {isAdmin && (
                    <div className="flex items-center gap-2 shrink-0">
                      <button
                        type="button"
                        onClick={() => handleToggleVerified(contact.id)}
                        className="min-h-[38px] px-3 py-1.5 text-xs font-medium bg-white border border-slate-300 rounded-lg hover:bg-slate-50 text-slate-700"
                      >
                        {contact.verifiedByAdmin
                          ? 'ยกเลิกสถานะยืนยัน'
                          : 'ทำเครื่องหมายว่าตรวจสอบแล้ว'}
                      </button>
                      <button
                        type="button"
                        onClick={() => handleDeleteContact(contact.id)}
                        aria-label={`ลบ ${contact.name}`}
                        className="min-h-[38px] p-2 text-rose-700 bg-white border border-rose-200 rounded-lg hover:bg-rose-50"
                      >
                        <Trash2 className="w-4 h-4" aria-hidden="true" />
                      </button>
                    </div>
                  )}
                </div>
              ))}
            </div>
          </div>

          {isAdmin && (
            <form
              onSubmit={handleAddContact}
              className="bg-white border border-[#EDF1F7] rounded-2xl p-6 space-y-4"
            >
              <h3 className="text-base font-bold text-slate-900 flex items-center gap-2">
                <Plus className="w-4 h-4 text-[#0066FF]" aria-hidden="true" />
                <span>เพิ่มช่องทางช่วยเหลือที่ตรวจสอบแล้ว</span>
              </h3>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="space-y-1">
                  <label
                    htmlFor="contact-name"
                    className="block text-xs font-semibold text-slate-700"
                  >
                    ชื่อหน่วยช่วยเหลือ / บุคลากร *
                  </label>
                  <input
                    id="contact-name"
                    type="text"
                    required
                    value={newName}
                    onChange={(e) => setNewName(e.target.value)}
                    placeholder="เช่น ห้องแนะแนว อาคาร 2 หรือ โรงพยาบาลประจำอำเภอ"
                    className="w-full min-h-[42px] px-3 py-2 rounded-xl border border-slate-300 text-sm"
                  />
                </div>
                <div className="space-y-1">
                  <label
                    htmlFor="contact-org"
                    className="block text-xs font-semibold text-slate-700"
                  >
                    สังกัด / สถานที่
                  </label>
                  <input
                    id="contact-org"
                    type="text"
                    value={newOrg}
                    onChange={(e) => setNewOrg(e.target.value)}
                    placeholder="เช่น โรงเรียนหรือสำนักงานสาธารณสุขจังหวัด"
                    className="w-full min-h-[42px] px-3 py-2 rounded-xl border border-slate-300 text-sm"
                  />
                </div>
                <div className="space-y-1">
                  <label
                    htmlFor="contact-channel"
                    className="block text-xs font-semibold text-slate-700"
                  >
                    หมายเลขโทรศัพท์ / ช่องทางติดต่อ *
                  </label>
                  <input
                    id="contact-channel"
                    type="text"
                    required
                    value={newChannel}
                    onChange={(e) => setNewChannel(e.target.value)}
                    placeholder="ระบุเบอร์ภายในหรือหมายเลขที่ตรวจสอบแล้ว"
                    className="w-full min-h-[42px] px-3 py-2 rounded-xl border border-slate-300 text-sm"
                  />
                </div>
                <div className="space-y-1">
                  <label
                    htmlFor="contact-hours"
                    className="block text-xs font-semibold text-slate-700"
                  >
                    เวลาให้บริการ
                  </label>
                  <input
                    id="contact-hours"
                    type="text"
                    value={newHours}
                    onChange={(e) => setNewHours(e.target.value)}
                    placeholder="เช่น จันทร์–ศุกร์ 08:00–16:30 น. หรือ 24 ชั่วโมง"
                    className="w-full min-h-[42px] px-3 py-2 rounded-xl border border-slate-300 text-sm"
                  />
                </div>
                <div className="sm:col-span-2 space-y-1">
                  <label
                    htmlFor="contact-notes"
                    className="block text-xs font-semibold text-slate-700"
                  >
                    หมายเหตุเพิ่มเติม
                  </label>
                  <input
                    id="contact-notes"
                    type="text"
                    value={newNotes}
                    onChange={(e) => setNewNotes(e.target.value)}
                    placeholder="เช่น ติดต่อได้โดยตรงหรือผ่านครูที่ปรึกษา"
                    className="w-full min-h-[42px] px-3 py-2 rounded-xl border border-slate-300 text-sm"
                  />
                </div>
              </div>

              <label className="inline-flex items-center gap-2 text-sm text-slate-700 cursor-pointer">
                <input
                  type="checkbox"
                  checked={newVerified}
                  onChange={(e) => setNewVerified(e.target.checked)}
                  className="w-4 h-4 rounded border-slate-300 text-[#0066FF]"
                />
                <span>ยืนยันว่าได้ตรวจสอบความถูกต้องของหมายเลขและช่องทางติดต่อในพื้นที่แล้ว</span>
              </label>

              <div>
                <button
                  type="submit"
                  className="min-h-[44px] px-5 py-2.5 bg-[#0066FF] hover:bg-[#0052CC] text-white text-sm font-semibold rounded-xl"
                >
                  บันทึกช่องทางติดต่อ
                </button>
              </div>
            </form>
          )}
        </div>
      )}

      {/* TAB 2: BACKUP & DATA MANAGEMENT */}
      {tab === 'backup' && (
        <div className="space-y-6">
          <div className="bg-[#EFF6FF] border border-[#DBEAFE] rounded-2xl p-6 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h2 className="text-base font-bold text-slate-900">
                ฐานข้อมูลส่วนกลาง (Google Sheets) และสำรองข้อมูลในเครื่อง
              </h2>
              <a
                href={CENTRAL_SPREADSHEET_URL}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#0066FF] hover:underline font-mono-tabular"
              >
                <span>เปิด Google Sheet: {CENTRAL_SPREADSHEET_ID}</span>
                <ExternalLink className="w-3.5 h-3.5" aria-hidden="true" />
              </a>
            </div>
            <ul className="list-disc pl-5 text-sm text-slate-700 space-y-1 leading-relaxed">
              <li>
                ระบบเชื่อมข้อมูลทั้งหมดไปรวมไว้ที่ส่วนกลาง{' '}
                <strong className="font-mono-tabular">
                  Sheet ID: {CENTRAL_SPREADSHEET_ID}
                </strong>{' '}
                เมื่อเข้าสู่ระบบด้วยบัญชี Google ที่มีสิทธิ์เข้าถึงสเปรดชีตนี้
              </li>
              <li>
                ข้อมูลที่กรอกบนเครื่องจะถูกสำรองในเบราว์เซอร์ควบคู่ไปด้วยเพื่อป้องกันข้อมูลสูญหายหากอินเทอร์เน็ตขัดข้อง และสามารถกดส่งขึ้น Sheet ส่วนกลางย้อนหลังได้
              </li>
              <li>
                แนะนำให้กด <strong>“ดาวน์โหลดไฟล์สำรอง (.json)”</strong> หรือส่งออก CSV เก็บไว้เป็นระยะเพื่อความปลอดภัย
              </li>
            </ul>
          </div>

          <div className="bg-white border border-[#EDF1F7] rounded-2xl p-6 space-y-4">
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div className="space-y-1 max-w-3xl">
                <h3 className="text-base font-bold text-slate-900">
                  แนวทางรับข้อมูลจากมือถือของนักเรียนทุกเครื่องโดยไม่ต้องล็อกอิน Google (ทางเลือกเสริม)
                </h3>
                <p className="text-sm text-slate-600 leading-relaxed">
                  กรณีต้องการให้นักเรียนสแกน QR Code จากมือถือส่วนตัวแล้วส่งผลตรงเข้า Google Sheet ส่วนกลางทันทีโดยไม่ต้องใช้บัญชี Google สามารถสร้าง Web App ด้วย Google Apps Script ในสเปรดชีตปลายทางแล้วนำ URL มาตั้งค่าในตัวแปร <code className="font-mono-tabular text-xs bg-slate-100 px-1.5 py-0.5 rounded">VITE_CENTRAL_COLLECTOR_URL</code>
                </p>
              </div>
              <button
                type="button"
                onClick={async () => {
                  const code = `function doPost(e) {\n  var body = JSON.parse(e.postData.contents);\n  var ss = SpreadsheetApp.openById('${CENTRAL_SPREADSHEET_ID}');\n  var sheet = ss.getSheets()[0];\n  if (sheet.getLastRow() === 0 && body.headers) {\n    sheet.appendRow(body.headers);\n  }\n  if (body.row) {\n    sheet.appendRow(body.row);\n  }\n  return ContentService.createTextOutput('OK');\n}`;
                  try {
                    await navigator.clipboard.writeText(code);
                    setCopiedScript(true);
                    setTimeout(() => setCopiedScript(false), 2000);
                  } catch {
                    // ignore clipboard error
                  }
                }}
                className="min-h-[38px] px-3 py-1.5 text-xs font-semibold text-slate-700 bg-[#F8FAFC] border border-[#E2E8F0] hover:bg-slate-100 rounded-xl inline-flex items-center gap-1.5 shrink-0"
              >
                {copiedScript ? (
                  <>
                    <Check className="w-3.5 h-3.5 text-emerald-600" aria-hidden="true" />
                    <span>คัดลอกโค้ดแล้ว</span>
                  </>
                ) : (
                  <>
                    <Copy className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>คัดลอกโค้ด Apps Script</span>
                  </>
                )}
              </button>
            </div>
            <pre className="rounded-xl bg-slate-900 text-slate-100 p-4 text-xs font-mono-tabular overflow-x-auto">{`function doPost(e) {
  var body = JSON.parse(e.postData.contents);
  var ss = SpreadsheetApp.openById('${CENTRAL_SPREADSHEET_ID}');
  var sheet = ss.getSheets()[0];
  if (sheet.getLastRow() === 0 && body.headers) {
    sheet.appendRow(body.headers);
  }
  if (body.row) {
    sheet.appendRow(body.row);
  }
  return ContentService.createTextOutput('OK');
}`}</pre>
          </div>

          <div className="bg-white border border-[#EDF1F7] rounded-2xl p-6 space-y-5">
            <div className="space-y-1">
              <h2 className="text-lg font-bold text-slate-900">
                ระบบสำรองข้อมูลในเครื่องและกู้คืนไฟล์สำรอง (Snapshot Backup)
              </h2>
              <p className="text-sm text-slate-600 tabular-nums">
                ทุกครั้งที่มีการบันทึกหรือแก้ไขข้อมูล ระบบจะสร้างจุดสำรองในเบราว์เซอร์ให้อัตโนมัติ (อัปเดตล่าสุด:{' '}
                {lastBackupTime || 'ยังไม่มี'}) · จำนวนข้อมูลปัจจุบัน {records.length} รายการ
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-3">
              <button
                type="button"
                onClick={onDownloadBackup}
                className="min-h-[44px] px-4 py-2.5 bg-[#0066FF] hover:bg-[#0052CC] text-white text-sm font-semibold rounded-xl inline-flex items-center gap-2"
              >
                <Download className="w-4 h-4" aria-hidden="true" />
                <span>ดาวน์โหลดไฟล์สำรอง (.json)</span>
              </button>

              {isAdmin && (
                <>
                  <input
                    ref={fileInputRef}
                    type="file"
                    accept="application/json,.json"
                    onChange={handleImportFile}
                    className="hidden"
                  />
                  <button
                    type="button"
                    onClick={() => fileInputRef.current?.click()}
                    className="min-h-[44px] px-4 py-2.5 bg-white border border-slate-300 hover:bg-slate-50 text-slate-800 text-sm font-medium rounded-xl inline-flex items-center gap-2"
                  >
                    <Upload className="w-4 h-4" aria-hidden="true" />
                    <span>กู้คืนจากไฟล์สำรอง (.json)</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => setConfirmAction('reset-demo')}
                    className="min-h-[44px] px-4 py-2.5 bg-white border border-slate-300 hover:bg-slate-50 text-slate-700 text-sm font-medium rounded-xl inline-flex items-center gap-2"
                  >
                    <RotateCcw className="w-4 h-4" aria-hidden="true" />
                    <span>โหลดข้อมูลตัวอย่างทดสอบ (6 รายการ)</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => setConfirmAction('clear-all')}
                    className="min-h-[44px] px-4 py-2.5 bg-rose-50 border border-rose-200 hover:bg-rose-100 text-rose-800 text-sm font-medium rounded-xl inline-flex items-center gap-2"
                  >
                    <Trash2 className="w-4 h-4" aria-hidden="true" />
                    <span>ล้างรายการทั้งหมด</span>
                  </button>
                </>
              )}
            </div>
          </div>
        </div>
      )}

      {/* TAB 3: USER MANUAL */}
      {tab === 'manual' && (
        <div className="bg-white border border-[#EDF1F7] rounded-2xl p-6 sm:p-8 space-y-6">
          <div className="space-y-1 border-b border-slate-100 pb-4">
            <h2 className="text-xl font-bold text-slate-900 flex items-center gap-2">
              <BookOpen className="w-5 h-5 text-[#0066FF]" aria-hidden="true" />
              <span>คู่มือผู้ใช้งานระบบคัดกรองสุขภาพจิตวัยรุ่น (PHQ-A & ST-5)</span>
            </h2>
            <p className="text-sm text-slate-600">
              แนวทางการใช้งานสำหรับนักเรียน/ผู้รับการประเมิน ครูแนะแนว/ผู้ประเมิน และผู้ดูแลระบบ
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
            <div className="border border-[#EDF1F7] rounded-xl p-4 space-y-2">
              <h3 className="font-bold text-sm text-slate-900">
                1. สำหรับวัยรุ่น / ผู้รับการประเมิน
              </h3>
              <ul className="list-disc pl-4 text-xs sm:text-sm text-slate-600 space-y-1.5 leading-relaxed">
                <li>อ่านคำชี้แจงเรื่องความเป็นส่วนตัวและกด “รับทราบและเริ่มทำแบบคัดกรอง”</li>
                <li>สามารถกด “สุ่มรหัสแทนชื่อจริง” และข้ามช่องโรงเรียน/อายุได้</li>
                <li>ตอบคำถาม PHQ-A (9 ข้อ) และ ST-5 (5 ข้อ) ให้ครบทุกข้อ</li>
                <li>ตรวจทานคำตอบในขั้นตอนที่ 4 แล้วกดยืนยันเพื่อดูผลและพิมพ์ PDF</li>
              </ul>
            </div>

            <div className="border border-[#EDF1F7] rounded-xl p-4 space-y-2">
              <h3 className="font-bold text-sm text-slate-900">
                2. สำหรับครูแนะแนว / ผู้ประเมิน
              </h3>
              <ul className="list-disc pl-4 text-xs sm:text-sm text-slate-600 space-y-1.5 leading-relaxed">
                <li>ติดตามภาพรวมและสัดส่วนระดับคะแนนแบบเรียลไทม์ที่หน้า “แดชบอร์ด”</li>
                <li>สังเกตกล่องแจ้งเตือนข้อ 9 (&gt; 0) เป็นลำดับแรก แม้คะแนนรวมจะต่ำ</li>
                <li>ค้นหาและกรองรายการตามวันที่ ระดับ PHQ-A/ST-5 หรือรหัสผู้ตอบ</li>
                <li>ส่งออก CSV เพื่อวิเคราะห์ หรือพิมพ์สรุปผลรายบุคคลแบบ PDF</li>
              </ul>
            </div>

            <div className="border border-[#EDF1F7] rounded-xl p-4 space-y-2">
              <h3 className="font-bold text-sm text-slate-900">
                3. สำหรับผู้ดูแลระบบ (Admin)
              </h3>
              <ul className="list-disc pl-4 text-xs sm:text-sm text-slate-600 space-y-1.5 leading-relaxed">
                <li>ตั้งค่าและตรวจสอบหมายเลขติดต่อช่วยเหลือในพื้นที่ก่อนเปิดใช้งาน</li>
                <li>ดูแลการแก้ไข ลบข้อมูล (พร้อมกล่องยืนยันก่อนลบ) และกำหนดสิทธิ์เข้าถึง</li>
                <li>สำรองข้อมูลและกู้คืนไฟล์สำรอง (.json) อย่างสม่ำเสมอ</li>
              </ul>
            </div>
          </div>

          <div className="border border-[#EDF1F7] rounded-xl p-5 bg-slate-50/60 space-y-2 text-sm">
            <h3 className="font-bold text-slate-900">
              เกณฑ์การแปลผลและแนวทางความปลอดภัยที่ต้องปฏิบัติตามอย่างเคร่งครัด
            </h3>
            <p className="text-slate-700 leading-relaxed">
              • <strong>PHQ-A (9 ข้อ, คะแนนเต็ม 24):</strong> 0–4 ไม่มีภาวะซึมเศร้าตามเกณฑ์คัดกรองในแบบฟอร์ม · 5–9 ระดับเล็กน้อย · 10–14 ระดับปานกลาง · 15–19 ระดับมาก · 20–24 ระดับรุนแรง
            </p>
            <p className="text-slate-700 leading-relaxed">
              • <strong>ST-5 (5 ข้อ, คะแนนเต็ม 15):</strong> 0–4 เครียดน้อย · 5–7 เครียดปานกลาง · 8–9 เครียดมาก · 10–15 เครียดมากที่สุด
            </p>
            <p className="text-rose-900 font-medium leading-relaxed">
              • <strong>กฎความปลอดภัยข้อ 9:</strong> หากข้อ 9 ของ PHQ-A มากกว่า 0 ต้องแจ้งเตือนอย่างสงบและชัดเจนให้ผู้ใหญ่ที่ไว้ใจได้ ผู้ปกครอง หรือบุคลากรสุขภาพเข้าประเมินโดยเร็ว ห้ามใช้คะแนนรวมที่ต่ำมาตัดสินว่าบุคคลปลอดภัย
            </p>
          </div>
        </div>
      )}

      {/* TAB 4: DEVELOPER, PDPA, ARCHITECTURE & AUTO BACKUP */}
      {tab === 'architecture' && (
        <div className="space-y-6">
          <div className="bg-white border border-[#EDF1F7] rounded-2xl p-6 sm:p-8 space-y-5">
            <div className="space-y-1 border-b border-slate-100 pb-4">
              <h2 className="text-xl font-bold text-slate-900 flex items-center gap-2">
                <ShieldCheck className="w-5 h-5 text-[#0066FF]" aria-hidden="true" />
                <span>เอกสารสำหรับนักพัฒนา: การติดตั้ง ความปลอดภัย และมาตรฐาน PDPA</span>
              </h2>
              <p className="text-sm text-slate-600">
                สิ่งที่ต้องตั้งค่าเพิ่มเติมเมื่อยกระดับจากโหมดสาธิตไปสู่ระบบใช้งานจริงในสถานศึกษาหรือหน่วยงานสุขภาพ
              </p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
              <div className="border border-[#EDF1F7] rounded-xl p-5 space-y-2.5">
                <h3 className="font-bold text-sm text-slate-900 flex items-center gap-2">
                  <Lock className="w-4 h-4 text-[#0066FF]" aria-hidden="true" />
                  <span>1. มาตรการคุ้มครองข้อมูลส่วนบุคคล (PDPA Compliance)</span>
                </h3>
                <ul className="list-disc pl-4 text-xs sm:text-sm text-slate-700 space-y-1.5 leading-relaxed">
                  <li>
                    <strong>Data Minimization & Pseudonymization:</strong> เก็บเฉพาะรหัสแทนตัวบุคคลและวันที่ประเมิน หลีกเลี่ยงการเก็บเลขบัตรประชาชนหรือชื่อจริงโดยไม่จำเป็น
                  </li>
                  <li>
                    <strong>Sensitive Health Data (มาตรา 26):</strong> ข้อมูลสุขภาพจิตจัดเป็นข้อมูลอ่อนไหว ต้องขอความยินยอมโดยชัดแจ้ง (Explicit Consent) ก่อนบันทึก และระบุวัตถุประสงค์เพื่อการคัดกรองเบื้องต้นเท่านั้น
                  </li>
                  <li>
                    <strong>Encryption in Transit & at Rest:</strong> บังคับใช้ HTTPS/TLS 1.3 และเข้ารหัสฐานข้อมูล/คอลัมน์ข้อมูลส่วนบุคคลด้วย AES-256-GCM พร้อมจัดการคีย์ผ่าน KMS
                  </li>
                  <li>
                    <strong>Zero PII in URLs & Logs:</strong> ห้ามส่งรหัสผู้ตอบ คะแนน หรือผลคัดกรองผ่าน URL Query String และห้ามบันทึกข้อมูลคำตอบลง Application Logs
                  </li>
                  <li>
                    <strong>CSV Injection Defense:</strong> ไฟล์ CSV ที่ส่งออกต้องผ่านการ Escape อักขระนำหน้า (`=`, `+`, `-`, `@`) และใช้ UTF-8 BOM
                  </li>
                </ul>
              </div>

              <div className="border border-[#EDF1F7] rounded-xl p-5 space-y-2.5">
                <h3 className="font-bold text-sm text-slate-900 flex items-center gap-2">
                  <Server className="w-4 h-4 text-[#0066FF]" aria-hidden="true" />
                  <span>2. ส่วนที่ต้องตั้งค่าเพิ่มเติมก่อนขึ้นระบบจริง (Production Setup)</span>
                </h3>
                <ul className="list-disc pl-4 text-xs sm:text-sm text-slate-700 space-y-1.5 leading-relaxed">
                  <li>
                    <strong>ฐานข้อมูลกลาง (Managed PostgreSQL / Cloud SQL):</strong> แทนที่ LocalStorage ด้วย PostgreSQL ที่มี Parameterized Queries (Prisma/Drizzle) และ Row-Level Security แยกตามสถานศึกษา
                  </li>
                  <li>
                    <strong>ระบบยืนยันตัวตนและสิทธิ์ (OIDC / Firebase Auth + Server RBAC):</strong> ใช้ Session Cookies (`HttpOnly; Secure; SameSite=None`) หรือ Token ตรวจสิทธิ์ฝั่งเซิร์ฟเวอร์ทุกคำขอ API
                  </li>
                  <li>
                    <strong>Audit Trail:</strong> บันทึกเหตุการณ์การเข้าดู แก้ไข ลบ และส่งออกข้อมูล (ใคร ทำอะไร เมื่อใด) โดยไม่เก็บเนื้อหาคำตอบใน Audit Log
                  </li>
                  <li>
                    <strong>ช่องทางช่วยเหลือในพื้นที่:</strong> ผู้ดูแลระบบต้องอัปเดตและกดยืนยันเบอร์ติดต่อหน่วยงานสุขภาพจิตและงานแนะแนวให้เป็นปัจจุบันก่อนเปิดใช้งาน
                  </li>
                </ul>
              </div>
            </div>

            <div className="border border-[#EDF1F7] rounded-xl p-5 space-y-3 bg-slate-50/60">
              <h3 className="font-bold text-sm text-slate-900">
                3. สถาปัตยกรรมการขยายระบบ (Scalable Architecture) และระบบสำรองข้อมูลอัตโนมัติ
              </h3>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs sm:text-sm text-slate-700 leading-relaxed">
                <div className="space-y-1.5">
                  <p className="font-semibold text-slate-900">
                    การรองรับผู้ใช้งานจำนวนมาก (High Concurrency)
                  </p>
                  <p>
                    แยกส่วน Frontend (Static CDN / Vite Build) ออกจาก Stateless API Cluster ที่สามารถ Auto-scale ตามจำนวนโรงเรียนที่เข้าคัดกรองพร้อมกัน ใช้ Connection Pooler (PgBouncer) และ Read Replica สำหรับหน้าแดชบอร์ดและรายงานรวม
                  </p>
                </div>
                <div className="space-y-1.5">
                  <p className="font-semibold text-slate-900">
                    แผนสำรองข้อมูลอัตโนมัติ (Automated Backup & Continuity)
                  </p>
                  <p>
                    1) Full Daily Encrypted Snapshot + Continuous WAL Point-in-Time Recovery (RPO ≤ 5 นาที) เก็บแยกภูมิภาคแบบ Immutable Storage 2) ทดสอบการกู้คืน (Restore Drill) รายเดือน 3) ในระดับโหมดสาธิตปัจจุบัน แอปสร้าง Snapshot ในเครื่องอัตโนมัติทุกครั้งที่แก้ไขและรองรับการส่งออกไฟล์ `.json` เพื่อป้องกันข้อมูลสูญหาย
                  </p>
                </div>
              </div>
            </div>

            <div className="border border-[#EDF1F7] rounded-xl p-4 bg-slate-900 text-slate-100 text-xs font-mono-tabular overflow-x-auto">
              <pre>{`# ขั้นตอนติดตั้งและทดสอบสำหรับนักพัฒนา (Local / Production Build)
npm install
npm run lint     # ตรวจสอบ TypeScript
npm run build    # สร้างไฟล์ Production bundle ใน dist/

# ตัวแปรสภาพแวดล้อมที่แนะนำเมื่อเชื่อม Backend จริง (.env — ห้ามเก็บความลับในฝั่ง Client)
DATABASE_URL="postgresql://..."
SESSION_SECRET="..."
PII_ENCRYPTION_KEY_ID="projects/.../locations/.../keyRings/.../cryptoKeys/..."
BACKUP_BUCKET_URI="gs://..."`}</pre>
            </div>
          </div>
        </div>
      )}

      {/* Confirmation Dialog for Reset/Clear */}
      {confirmAction && (
        <div
          role="dialog"
          aria-modal="true"
          className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-xs flex items-center justify-center p-4"
        >
          <div className="bg-white border border-[#EDF1F7] rounded-2xl max-w-md w-full p-6 space-y-4">
            <h2 className="text-lg font-bold text-slate-900">
              {confirmAction === 'reset-demo'
                ? 'ยืนยันโหลดข้อมูลตัวอย่างทดสอบ'
                : 'ยืนยันล้างข้อมูลทั้งหมดในเบราว์เซอร์'}
            </h2>
            <p className="text-sm text-slate-600 leading-relaxed">
              {confirmAction === 'reset-demo'
                ? 'การดำเนินการนี้จะแทนที่รายการปัจจุบันด้วยข้อมูลตัวอย่างทดสอบ 6 รายการ แนะนำให้ดาวน์โหลดไฟล์สำรอง (.json) ก่อนหากต้องการเก็บข้อมูลจริงเดิมไว้'
                : 'รายการแบบคัดกรองทั้งหมดในเบราว์เซอร์เครื่องนี้จะถูกลบออกทั้งหมด การดำเนินการนี้ไม่สามารถย้อนกลับได้'}
            </p>
            <div className="flex items-center justify-end gap-2.5 pt-2">
              <button
                type="button"
                onClick={() => setConfirmAction(null)}
                className="min-h-[42px] px-4 py-2 text-sm font-medium text-slate-700 border border-slate-300 rounded-xl hover:bg-slate-50"
              >
                ยกเลิก
              </button>
              <button
                type="button"
                onClick={() => {
                  if (confirmAction === 'reset-demo') {
                    onResetDemoData();
                    setStatusMessage('โหลดข้อมูลตัวอย่างทดสอบเรียบร้อยแล้ว');
                  } else {
                    onClearAllRecords();
                    setStatusMessage('ล้างรายการข้อมูลในเบราว์เซอร์เรียบร้อยแล้ว');
                  }
                  setConfirmAction(null);
                }}
                className="min-h-[42px] px-4 py-2 text-sm font-semibold text-white bg-rose-700 hover:bg-rose-800 rounded-xl"
              >
                ยืนยันดำเนินการ
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
