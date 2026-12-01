import { BackupSnapshot, EmergencyContact, ScreeningRecord } from '../types/screening';

/**
 * ป้องกัน CSV Formula Injection (Spreadsheet injection) เมื่อนำไฟล์ไปเปิดใน Excel/Google Sheets
 */
function sanitizeCsvCell(raw: string | number | boolean): string {
  const str = String(raw ?? '');
  const trimmed = str.trimStart();
  const safe =
    trimmed.startsWith('=') ||
    trimmed.startsWith('+') ||
    trimmed.startsWith('-') ||
    trimmed.startsWith('@') ||
    trimmed.startsWith('\t') ||
    trimmed.startsWith('\r')
      ? `'${str}`
      : str;

  const escaped = safe.replace(/"/g, '""');
  return `"${escaped}"`;
}

export function exportRecordsToCsv(records: ScreeningRecord[]): void {
  const headers = [
    'รหัสอ้างอิงรายการ',
    'ชื่อ-นามสกุล หรือรหัสผู้รับการประเมิน',
    'รหัสนักเรียน / รหัสอ้างอิง',
    'ใช้รหัสแทนชื่อ',
    'อายุ',
    'ชั้นเรียน',
    'โรงเรียน',
    'วันที่ประเมิน',
    'คะแนนรวม PHQ-A',
    'คะแนนเต็ม PHQ-A',
    'ระดับผล PHQ-A',
    'คะแนน PHQ-A ข้อ 9',
    'แจ้งเตือนข้อ 9 (>0)',
    'คะแนนรวม ST-5',
    'คะแนนเต็ม ST-5',
    'ระดับผล ST-5',
    'ประเภทข้อมูล',
  ];

  const rows = records.map((rec) => [
    rec.id,
    rec.generalInfo.participantCode || 'ไม่ระบุ',
    rec.generalInfo.studentId || '-',
    rec.generalInfo.isAnonymousCode ? 'ใช่' : 'ไม่ใช่',
    rec.generalInfo.age || '-',
    rec.generalInfo.gradeLevel || '-',
    rec.generalInfo.school || '-',
    rec.generalInfo.assessmentDate,
    rec.phqAResult.score,
    rec.phqAResult.maxScore,
    rec.phqAResult.levelLabel,
    rec.phqAResult.item9Score,
    rec.phqAResult.hasItem9Alert ? 'ต้องให้ผู้ใหญ่/ผู้เชี่ยวชาญประเมินโดยเร็ว' : 'ปกติ (0)',
    rec.st5Result.score,
    rec.st5Result.maxScore,
    rec.st5Result.levelLabel,
    rec.isDemoData ? 'ข้อมูลตัวอย่างสำหรับทดสอบ' : 'ข้อมูลจริง (บันทึกในเครื่อง)',
  ]);

  const csvLines = [
    headers.map(sanitizeCsvCell).join(','),
    ...rows.map((row) => row.map(sanitizeCsvCell).join(',')),
  ];

  // ใส่ UTF-8 BOM เพื่อให้ Excel แสดงภาษาไทยได้ถูกต้องทันที
  const bom = '\uFEFF';
  const blob = new Blob([bom + csvLines.join('\r\n')], {
    type: 'text/csv;charset=utf-8;',
  });

  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  const today = new Date().toISOString().slice(0, 10);
  link.href = url;
  link.download = `screening-export-${today}.csv`;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}

export function exportBackupSnapshot(
  records: ScreeningRecord[],
  emergencyContacts: EmergencyContact[]
): void {
  const snapshot: BackupSnapshot = {
    version: '1.0.0',
    exportedAt: new Date().toISOString(),
    mode: 'demo-local',
    records,
    emergencyContacts,
  };

  const blob = new Blob([JSON.stringify(snapshot, null, 2)], {
    type: 'application/json;charset=utf-8;',
  });

  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  const stamp = new Date().toISOString().slice(0, 19).replace(/[:T]/g, '-');
  link.href = url;
  link.download = `jaisai-demo-backup-${stamp}.json`;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}
