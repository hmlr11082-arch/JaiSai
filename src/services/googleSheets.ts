import { ScoreValue, ScreeningRecord, UserRole } from '../types/screening';
import { calculatePHQAResult, calculateST5Result } from '../utils/scoring';

export const CENTRAL_SPREADSHEET_ID =
  '1Cep4QDU7K3HxmV-Y2LIL9zp9LbEyFYqg4fDiejuNqrk';

export const CENTRAL_SPREADSHEET_URL = `https://docs.google.com/spreadsheets/d/${CENTRAL_SPREADSHEET_ID}/edit`;

const SHEETS_API_BASE = 'https://sheets.googleapis.com/v4/spreadsheets';

export const SHEET_HEADERS = [
  'รหัสอ้างอิง (Record ID)',
  'วันที่บันทึก (Created At)',
  'อัปเดตล่าสุด (Updated At)',
  'ชื่อ-นามสกุล / รหัสผู้ตอบ',
  'รหัสนักเรียน',
  'ใช้รหัสแทนชื่อ',
  'อายุ',
  'ชั้นเรียน',
  'โรงเรียน / สถานศึกษา',
  'วันที่ประเมิน (YYYY-MM-DD)',
  'PHQ-A รวม (เต็ม 24)',
  'ระดับผล PHQ-A',
  'PHQ-A ข้อ 9',
  'แจ้งเตือนข้อ 9',
  'ST-5 รวม (เต็ม 15)',
  'ระดับผล ST-5',
  'PHQ-A_1',
  'PHQ-A_2',
  'PHQ-A_3',
  'PHQ-A_4',
  'PHQ-A_5',
  'PHQ-A_6',
  'PHQ-A_7',
  'PHQ-A_8',
  'PHQ-A_9',
  'ST-5_1',
  'ST-5_2',
  'ST-5_3',
  'ST-5_4',
  'ST-5_5',
  'บทบาทผู้บันทึก',
] as const;

export interface SheetMetadata {
  spreadsheetTitle: string;
  sheetTitle: string;
  sheetId: number;
}

export class SheetsApiError extends Error {
  status: number;
  constructor(message: string, status: number) {
    super(message);
    this.status = status;
  }
}

function sanitizeSheetString(raw: string | undefined | null): string {
  const str = String(raw ?? '');
  const trimmed = str.trimStart();
  if (
    trimmed.startsWith('=') ||
    trimmed.startsWith('+') ||
    trimmed.startsWith('-') ||
    trimmed.startsWith('@') ||
    trimmed.startsWith('\t') ||
    trimmed.startsWith('\r')
  ) {
    return `'${str}`;
  }
  return str;
}

function unsanitizeLeadingQuote(raw: unknown): string {
  const str = String(raw ?? '').trim();
  if (str.startsWith("'")) {
    return str.slice(1);
  }
  return str;
}

function formatA1SheetPrefix(sheetTitle: string): string {
  return `'${sheetTitle.replace(/'/g, "''")}'`;
}

function parseScoreValue(raw: unknown): ScoreValue | null {
  const num = Number(raw);
  if (num === 0 || num === 1 || num === 2 || num === 3) {
    return num;
  }
  return null;
}

function parseRole(raw: unknown): UserRole {
  if (raw === 'admin' || raw === 'assessor' || raw === 'viewer') {
    return raw;
  }
  return 'assessor';
}

async function handleSheetsResponse<T>(res: Response): Promise<T> {
  if (!res.ok) {
    let detail = '';
    try {
      const errJson = await res.json();
      detail = errJson?.error?.message || '';
    } catch {
      detail = res.statusText;
    }

    if (res.status === 401) {
      throw new SheetsApiError(
        'สิทธิ์การเชื่อมต่อ Google หมดอายุ กรุณาเข้าสู่ระบบด้วย Google ใหม่อีกครั้ง',
        401
      );
    }
    if (res.status === 403) {
      throw new SheetsApiError(
        'บัญชี Google นี้ไม่มีสิทธิ์เข้าถึงหรือแก้ไขสเปรดชีต กรุณาตรวจสอบสิทธิ์การแชร์ของ Sheet ID นี้',
        403
      );
    }
    if (res.status === 404) {
      throw new SheetsApiError(
        'ไม่พบสเปรดชีตตาม Sheet ID ที่กำหนด กรุณาตรวจสอบว่าไฟล์ยังอยู่และเปิดสิทธิ์ไว้',
        404
      );
    }
    throw new SheetsApiError(
      detail || `เกิดข้อผิดพลาดจาก Google Sheets (${res.status})`,
      res.status
    );
  }
  return (await res.json()) as T;
}

export async function getCentralSheetMetadata(
  accessToken: string,
  spreadsheetId: string = CENTRAL_SPREADSHEET_ID
): Promise<SheetMetadata> {
  const url = `${SHEETS_API_BASE}/${encodeURIComponent(
    spreadsheetId
  )}?fields=properties.title,sheets.properties(sheetId,title,index)`;

  const res = await fetch(url, {
    headers: {
      Authorization: `Bearer ${accessToken}`,
    },
  });

  const data = await handleSheetsResponse<{
    properties?: { title?: string };
    sheets?: Array<{
      properties?: { sheetId?: number; title?: string; index?: number };
    }>;
  }>(res);

  const firstSheet = data.sheets?.[0]?.properties;
  if (!firstSheet?.title || firstSheet.sheetId === undefined) {
    throw new SheetsApiError('ไม่พบแท็บชีตภายในสเปรดชีตปลายทาง', 404);
  }

  return {
    spreadsheetTitle: data.properties?.title || 'Google Sheet ส่วนกลาง',
    sheetTitle: firstSheet.title,
    sheetId: firstSheet.sheetId,
  };
}

export async function ensureSheetHeaders(
  accessToken: string,
  sheetTitle: string,
  spreadsheetId: string = CENTRAL_SPREADSHEET_ID
): Promise<void> {
  const prefix = formatA1SheetPrefix(sheetTitle);
  const checkRange = encodeURIComponent(`${prefix}!A1:AE1`);
  const checkUrl = `${SHEETS_API_BASE}/${encodeURIComponent(
    spreadsheetId
  )}/values/${checkRange}`;

  const checkRes = await fetch(checkUrl, {
    headers: { Authorization: `Bearer ${accessToken}` },
  });
  const existing = await handleSheetsResponse<{ values?: string[][] }>(checkRes);
  const firstRow = existing.values?.[0];

  if (firstRow && firstRow.length > 0 && firstRow[0]?.trim()) {
    return;
  }

  const writeUrl = `${SHEETS_API_BASE}/${encodeURIComponent(
    spreadsheetId
  )}/values/${checkRange}?valueInputOption=RAW`;

  const writeRes = await fetch(writeUrl, {
    method: 'PUT',
    headers: {
      Authorization: `Bearer ${accessToken}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      range: `${prefix}!A1:AE1`,
      majorDimension: 'ROWS',
      values: [[...SHEET_HEADERS]],
    }),
  });

  await handleSheetsResponse(writeRes);
}

export function recordToSheetRow(record: ScreeningRecord): Array<string | number> {
  return [
    sanitizeSheetString(record.id),
    sanitizeSheetString(record.createdAt),
    sanitizeSheetString(record.updatedAt),
    sanitizeSheetString(record.generalInfo.participantCode),
    sanitizeSheetString(record.generalInfo.studentId || ''),
    record.generalInfo.isAnonymousCode ? 'ใช่' : 'ไม่ใช่',
    sanitizeSheetString(record.generalInfo.age || ''),
    sanitizeSheetString(record.generalInfo.gradeLevel || ''),
    sanitizeSheetString(record.generalInfo.school || ''),
    sanitizeSheetString(record.generalInfo.assessmentDate),
    record.phqAResult.score,
    sanitizeSheetString(record.phqAResult.levelLabel),
    record.phqAResult.item9Score,
    record.phqAResult.hasItem9Alert ? 'แจ้งเตือน (>0)' : 'ปกติ',
    record.st5Result.score,
    sanitizeSheetString(record.st5Result.levelLabel),
    ...record.phqAAnswers,
    ...record.st5Answers,
    record.createdByRole,
  ];
}

export function sheetRowToRecord(row: unknown[]): ScreeningRecord | null {
  if (!row || row.length < 30) return null;
  const id = unsanitizeLeadingQuote(row[0]);
  if (!id || id === SHEET_HEADERS[0]) return null;

  const phqAAnswers: ScoreValue[] = [];
  for (let i = 16; i <= 24; i++) {
    const val = parseScoreValue(row[i]);
    if (val === null) return null;
    phqAAnswers.push(val);
  }

  const st5Answers: ScoreValue[] = [];
  for (let i = 25; i <= 29; i++) {
    const val = parseScoreValue(row[i]);
    if (val === null) return null;
    st5Answers.push(val);
  }

  const createdAt = unsanitizeLeadingQuote(row[1]) || new Date().toISOString();
  const updatedAt = unsanitizeLeadingQuote(row[2]) || createdAt;
  const participantCode = unsanitizeLeadingQuote(row[3]) || 'ไม่ระบุชื่อ';
  const studentId = unsanitizeLeadingQuote(row[4]);
  const isAnonRaw = unsanitizeLeadingQuote(row[5]).toLowerCase();
  const isAnonymousCode = isAnonRaw === 'ใช่' || isAnonRaw === 'true';
  const age = unsanitizeLeadingQuote(row[6]);
  const gradeLevel = unsanitizeLeadingQuote(row[7]);
  const school = unsanitizeLeadingQuote(row[8]);
  const assessmentDate =
    unsanitizeLeadingQuote(row[9]) || createdAt.slice(0, 10);
  const createdByRole = parseRole(unsanitizeLeadingQuote(row[30]));

  return {
    id,
    createdAt,
    updatedAt,
    isDemoData: false,
    createdByRole,
    generalInfo: {
      participantCode,
      studentId: studentId || undefined,
      isAnonymousCode,
      age,
      gradeLevel,
      school,
      assessmentDate,
    },
    phqAAnswers,
    st5Answers,
    phqAResult: calculatePHQAResult(phqAAnswers),
    st5Result: calculateST5Result(st5Answers),
  };
}

export async function fetchCentralRecords(
  accessToken: string,
  spreadsheetId: string = CENTRAL_SPREADSHEET_ID
): Promise<{
  metadata: SheetMetadata;
  records: ScreeningRecord[];
}> {
  const metadata = await getCentralSheetMetadata(accessToken, spreadsheetId);
  await ensureSheetHeaders(accessToken, metadata.sheetTitle, spreadsheetId);

  const prefix = formatA1SheetPrefix(metadata.sheetTitle);
  const range = encodeURIComponent(`${prefix}!A1:AE`);
  const url = `${SHEETS_API_BASE}/${encodeURIComponent(
    spreadsheetId
  )}/values/${range}`;

  const res = await fetch(url, {
    headers: { Authorization: `Bearer ${accessToken}` },
  });
  const data = await handleSheetsResponse<{ values?: unknown[][] }>(res);

  const rows = data.values || [];
  const parsed: ScreeningRecord[] = [];
  for (let i = 1; i < rows.length; i++) {
    const rec = sheetRowToRecord(rows[i]);
    if (rec) parsed.push(rec);
  }

  parsed.sort((a, b) => b.createdAt.localeCompare(a.createdAt));

  return {
    metadata,
    records: parsed,
  };
}

async function findRowIndexById(
  accessToken: string,
  sheetTitle: string,
  recordId: string,
  spreadsheetId: string = CENTRAL_SPREADSHEET_ID
): Promise<number | null> {
  const prefix = formatA1SheetPrefix(sheetTitle);
  const range = encodeURIComponent(`${prefix}!A1:A`);
  const url = `${SHEETS_API_BASE}/${encodeURIComponent(
    spreadsheetId
  )}/values/${range}`;

  const res = await fetch(url, {
    headers: { Authorization: `Bearer ${accessToken}` },
  });
  const data = await handleSheetsResponse<{ values?: unknown[][] }>(res);
  const rows = data.values || [];

  for (let i = 1; i < rows.length; i++) {
    const cellId = unsanitizeLeadingQuote(rows[i]?.[0]);
    if (cellId === recordId) {
      return i + 1; // 1-indexed sheet row
    }
  }
  return null;
}

export async function appendRecordsToCentralSheet(
  accessToken: string,
  recordsToAppend: ScreeningRecord[],
  spreadsheetId: string = CENTRAL_SPREADSHEET_ID
): Promise<{ addedCount: number; metadata: SheetMetadata }> {
  const metadata = await getCentralSheetMetadata(accessToken, spreadsheetId);
  await ensureSheetHeaders(accessToken, metadata.sheetTitle, spreadsheetId);

  const prefix = formatA1SheetPrefix(metadata.sheetTitle);
  const idsRange = encodeURIComponent(`${prefix}!A1:A`);
  const idsUrl = `${SHEETS_API_BASE}/${encodeURIComponent(
    spreadsheetId
  )}/values/${idsRange}`;
  const idsRes = await fetch(idsUrl, {
    headers: { Authorization: `Bearer ${accessToken}` },
  });
  const idsData = await handleSheetsResponse<{ values?: unknown[][] }>(idsRes);
  const existingIds = new Set(
    (idsData.values || [])
      .slice(1)
      .map((r) => unsanitizeLeadingQuote(r?.[0]))
      .filter(Boolean)
  );

  const uniqueNew = recordsToAppend.filter((r) => !existingIds.has(r.id));
  if (uniqueNew.length === 0) {
    return { addedCount: 0, metadata };
  }

  const appendRange = encodeURIComponent(`${prefix}!A:AE`);
  const appendUrl = `${SHEETS_API_BASE}/${encodeURIComponent(
    spreadsheetId
  )}/values/${appendRange}:append?valueInputOption=RAW&insertDataOption=INSERT_ROWS`;

  const appendRes = await fetch(appendUrl, {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${accessToken}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      majorDimension: 'ROWS',
      values: uniqueNew.map(recordToSheetRow),
    }),
  });

  await handleSheetsResponse(appendRes);
  return { addedCount: uniqueNew.length, metadata };
}

export async function updateRecordInCentralSheet(
  accessToken: string,
  record: ScreeningRecord,
  spreadsheetId: string = CENTRAL_SPREADSHEET_ID
): Promise<SheetMetadata> {
  const metadata = await getCentralSheetMetadata(accessToken, spreadsheetId);
  await ensureSheetHeaders(accessToken, metadata.sheetTitle, spreadsheetId);

  const rowNumber = await findRowIndexById(
    accessToken,
    metadata.sheetTitle,
    record.id,
    spreadsheetId
  );

  if (rowNumber === null) {
    await appendRecordsToCentralSheet(accessToken, [record], spreadsheetId);
    return metadata;
  }

  const prefix = formatA1SheetPrefix(metadata.sheetTitle);
  const rowRange = `${prefix}!A${rowNumber}:AE${rowNumber}`;
  const url = `${SHEETS_API_BASE}/${encodeURIComponent(
    spreadsheetId
  )}/values/${encodeURIComponent(rowRange)}?valueInputOption=RAW`;

  const res = await fetch(url, {
    method: 'PUT',
    headers: {
      Authorization: `Bearer ${accessToken}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      range: rowRange,
      majorDimension: 'ROWS',
      values: [recordToSheetRow(record)],
    }),
  });

  await handleSheetsResponse(res);
  return metadata;
}

export async function deleteRecordFromCentralSheet(
  accessToken: string,
  recordId: string,
  spreadsheetId: string = CENTRAL_SPREADSHEET_ID
): Promise<boolean> {
  const metadata = await getCentralSheetMetadata(accessToken, spreadsheetId);
  const rowNumber = await findRowIndexById(
    accessToken,
    metadata.sheetTitle,
    recordId,
    spreadsheetId
  );

  if (rowNumber === null) {
    return false;
  }

  const url = `${SHEETS_API_BASE}/${encodeURIComponent(
    spreadsheetId
  )}:batchUpdate`;

  const res = await fetch(url, {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${accessToken}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      requests: [
        {
          deleteDimension: {
            range: {
              sheetId: metadata.sheetId,
              dimension: 'ROWS',
              startIndex: rowNumber - 1,
              endIndex: rowNumber,
            },
          },
        },
      ],
    }),
  });

  await handleSheetsResponse(res);
  return true;
}

export function isValidCollectorUrl(rawUrl: string | undefined | null): boolean {
  if (!rawUrl) return false;
  try {
    const parsed = new URL(rawUrl.trim());
    return (
      parsed.protocol === 'https:' &&
      parsed.hostname === 'script.google.com' &&
      parsed.pathname.startsWith('/macros/s/')
    );
  } catch {
    return false;
  }
}

export function getConfiguredCollectorUrl(): string | null {
  const envUrl = import.meta.env?.VITE_CENTRAL_COLLECTOR_URL as
    | string
    | undefined;
  if (isValidCollectorUrl(envUrl)) {
    return envUrl!.trim();
  }
  return null;
}

export async function postRecordToCollectorWebhook(
  collectorUrl: string,
  record: ScreeningRecord
): Promise<void> {
  if (!isValidCollectorUrl(collectorUrl)) {
    throw new Error('URL ตัวรับข้อมูลไม่ถูกต้อง');
  }
  await fetch(collectorUrl, {
    method: 'POST',
    mode: 'no-cors',
    headers: {
      'Content-Type': 'text/plain;charset=utf-8',
    },
    body: JSON.stringify({
      spreadsheetId: CENTRAL_SPREADSHEET_ID,
      row: recordToSheetRow(record),
      headers: [...SHEET_HEADERS],
    }),
  });
}

