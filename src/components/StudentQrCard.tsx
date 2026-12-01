import React, { useEffect, useState } from 'react';
import QRCode from 'qrcode';
import {
  QrCode,
  Copy,
  Check,
  Download,
  ChevronDown,
  ChevronUp,
  Info,
} from 'lucide-react';

interface StudentQrCardProps {
  defaultOpen?: boolean;
}

export const StudentQrCard: React.FC<StudentQrCardProps> = ({
  defaultOpen = true,
}) => {
  const getInitialStudentUrl = (): string => {
    if (typeof window === 'undefined') return '?mode=student';
    const hostname = window.location.hostname;
    const shareOrigin = hostname.startsWith('ais-dev-')
      ? `${window.location.protocol}//${hostname.replace(/^ais-dev-/, 'ais-pre-')}${
          window.location.port ? `:${window.location.port}` : ''
        }`
      : window.location.origin;
    return `${shareOrigin}${window.location.pathname}?mode=student`;
  };

  const [isOpen, setIsOpen] = useState<boolean>(defaultOpen);
  const [targetUrl, setTargetUrl] = useState<string>(getInitialStudentUrl);
  const [qrDataUrl, setQrDataUrl] = useState<string>('');
  const [qrError, setQrError] = useState<string | null>(null);
  const [copied, setCopied] = useState<boolean>(false);

  useEffect(() => {
    let cancelled = false;
    const trimmed = targetUrl.trim();
    if (!trimmed) {
      setQrDataUrl('');
      setQrError('กรุณาระบุลิงก์ปลายทางสำหรับสร้าง QR Code');
      return;
    }

    QRCode.toDataURL(trimmed, {
      width: 480,
      margin: 2,
      color: {
        dark: '#0F172A',
        light: '#FFFFFF',
      },
      errorCorrectionLevel: 'M',
    })
      .then((url) => {
        if (!cancelled) {
          setQrDataUrl(url);
          setQrError(null);
        }
      })
      .catch(() => {
        if (!cancelled) {
          setQrDataUrl('');
          setQrError('ไม่สามารถสร้าง QR Code จากลิงก์นี้ได้');
        }
      });

    return () => {
      cancelled = true;
    };
  }, [targetUrl]);

  const handleCopyLink = async () => {
    try {
      await navigator.clipboard.writeText(targetUrl.trim());
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      // Fallback ignored gracefully
    }
  };

  const handleDownloadQrPng = () => {
    if (!qrDataUrl) return;
    const link = document.createElement('a');
    link.href = qrDataUrl;
    link.download = 'jaisai-student-screening-qr.png';
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  return (
    <section
      aria-label="QR Code สำหรับนักเรียนกรอกแบบคัดกรองเอง"
      className="bg-white border border-[#EDF1F7] rounded-2xl shadow-[0_2px_10px_-3px_rgba(15,23,42,0.04)] overflow-hidden"
    >
      {/* Header Bar */}
      <div className="px-5 sm:px-6 py-4 flex flex-wrap items-center justify-between gap-3 border-b border-[#F1F5F9]">
        <div className="flex items-center gap-3 min-w-0">
          <span className="w-9 h-9 rounded-xl bg-[#EFF6FF] text-[#0066FF] border border-[#DBEAFE] flex items-center justify-center shrink-0">
            <QrCode className="w-4 h-4" aria-hidden="true" />
          </span>
          <div className="min-w-0">
            <h2 className="text-sm sm:text-base font-bold text-slate-900 truncate">
              QR Code สำหรับให้นักเรียนสแกนเข้ากรอกแบบคัดกรองเอง
            </h2>
            <p className="text-xs text-slate-500">
              สแกนแล้วเข้ากรอกแบบคัดกรองได้ทันที ไม่ต้องล็อกอินหรือกดยืนยันก่อนเริ่ม (ปิดกั้นการดูข้อมูลของผู้อื่นอัตโนมัติ)
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={() => setIsOpen((v) => !v)}
          className="min-h-[38px] px-3 py-1.5 text-xs font-semibold text-slate-700 bg-[#F8FAFC] border border-[#EDF1F7] hover:bg-slate-100 rounded-xl inline-flex items-center gap-1.5 whitespace-nowrap shrink-0"
        >
          <span>{isOpen ? 'ซ่อน QR Code' : 'แสดง QR Code'}</span>
          {isOpen ? (
            <ChevronUp className="w-4 h-4" aria-hidden="true" />
          ) : (
            <ChevronDown className="w-4 h-4" aria-hidden="true" />
          )}
        </button>
      </div>

      {/* Expandable QR Content */}
      {isOpen && (
        <div className="p-5 sm:p-6 flex flex-col md:flex-row items-center md:items-start gap-6">
          {/* QR Canvas Preview */}
          <div className="w-48 h-48 sm:w-52 sm:h-52 rounded-2xl border border-[#EDF1F7] bg-white p-3 flex items-center justify-center shrink-0">
            {qrError ? (
              <p className="text-xs text-rose-700 text-center px-2">{qrError}</p>
            ) : qrDataUrl ? (
              <img
                src={qrDataUrl}
                alt="QR Code สำหรับเข้าหน้าแบบคัดกรองสุขภาพจิตวัยรุ่น"
                className="w-full h-full object-contain"
              />
            ) : (
              <span className="text-xs text-slate-400">กำลังสร้าง QR Code...</span>
            )}
          </div>

          {/* Controls & Guidance */}
          <div className="flex-1 w-full space-y-4">
            <div className="space-y-1.5">
              <label
                htmlFor="student-qr-url"
                className="block text-xs font-semibold text-slate-700"
              >
                ลิงก์ปลายทางสำหรับนักเรียน (ไม่มีข้อมูลส่วนบุคคลใน URL)
              </label>
              <div className="flex flex-col sm:flex-row gap-2">
                <input
                  id="student-qr-url"
                  type="url"
                  value={targetUrl}
                  onChange={(e) => setTargetUrl(e.target.value)}
                  className="flex-1 min-h-[42px] px-3.5 py-2 rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] text-xs sm:text-sm text-slate-800 font-mono-tabular focus:outline-none focus:ring-2 focus:ring-[#0066FF]"
                />
                <button
                  type="button"
                  onClick={handleCopyLink}
                  className="min-h-[42px] px-4 py-2 text-xs sm:text-sm font-semibold text-slate-700 bg-white border border-[#E2E8F0] hover:bg-[#F8FAFC] rounded-xl inline-flex items-center justify-center gap-1.5 whitespace-nowrap shrink-0"
                >
                  {copied ? (
                    <>
                      <Check className="w-4 h-4 text-emerald-600" aria-hidden="true" />
                      <span>คัดลอกแล้ว</span>
                    </>
                  ) : (
                    <>
                      <Copy className="w-4 h-4" aria-hidden="true" />
                      <span>คัดลอกลิงก์</span>
                    </>
                  )}
                </button>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2.5">
              <button
                type="button"
                disabled={!qrDataUrl}
                onClick={handleDownloadQrPng}
                className="min-h-[42px] px-4 py-2 text-xs sm:text-sm font-semibold text-white bg-[#0066FF] hover:bg-[#0052CC] disabled:opacity-50 rounded-xl inline-flex items-center gap-2"
              >
                <Download className="w-4 h-4" aria-hidden="true" />
                <span>ดาวน์โหลดภาพ QR Code (.png)</span>
              </button>

              <button
                type="button"
                onClick={() => setTargetUrl(getInitialStudentUrl())}
                className="min-h-[42px] px-3.5 py-2 text-xs font-medium text-slate-600 hover:text-slate-900 bg-[#F8FAFC] border border-[#EDF1F7] rounded-xl"
              >
                รีเซ็ตลิงก์ปัจจุบัน
              </button>
            </div>

            <div className="rounded-xl border border-[#DBEAFE] bg-[#EFF6FF] p-3.5 flex items-start gap-2.5 text-xs text-slate-700 leading-relaxed">
              <Info className="w-4 h-4 text-[#0066FF] shrink-0 mt-0.5" aria-hidden="true" />
              <p>
                <strong>ข้อควรทราบสำหรับการสแกนผ่านมือถือ:</strong>{' '}
                ลิงก์ <code className="font-mono-tabular bg-white/80 px-1 rounded">?mode=student</code>{' '}
                จะเปิดหน้ากรอกข้อมูลให้ทันทีโดยไม่มีหน้าลงชื่อเข้าใช้ภายในแอป ทั้งนี้หากเปิดจากลิงก์ทดสอบ (<code className="font-mono-tabular">ais-dev / ais-pre</code>) บนเครื่องอื่นที่ยังไม่ได้ลงชื่อเข้าใช้ Google อาจติดหน้ายืนยันสิทธิ์ของแพลตฟอร์ม แนะนำให้กด{' '}
                <strong>Deploy / เผยแพร่แอปแบบสาธารณะ</strong> แล้วนำ URL ที่เผยแพร่มาวางด้านบนเพื่อสร้าง QR Code ให้นักเรียนเข้าทำแบบประเมินได้ทันที
              </p>
            </div>
          </div>
        </div>
      )}
    </section>
  );
};
