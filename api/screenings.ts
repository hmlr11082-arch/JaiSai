import {
  ScreeningRecord,
  calculatePHQAResult,
  calculateST5Result,
  jsonResponse,
  mutateCentralDb,
  optionsResponse,
  readCentralDb,
  validateRecordInput,
} from './_lib/central.js';

export function OPTIONS(): Response {
  return optionsResponse();
}

export async function GET(): Promise<Response> {
  try {
    const db = await readCentralDb();
    const sorted = [...db.records].sort((a, b) =>
      b.createdAt.localeCompare(a.createdAt)
    );
    return jsonResponse({ records: sorted });
  } catch {
    return jsonResponse(
      { error: 'ไม่สามารถอ่านข้อมูลจากฐานข้อมูลส่วนกลางได้' },
      500
    );
  }
}

export async function POST(request: Request): Promise<Response> {
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return jsonResponse({ error: 'รูปแบบข้อมูล JSON ไม่ถูกต้อง' }, 400);
  }

  const validated = validateRecordInput(body);
  if (!validated) {
    return jsonResponse(
      { error: 'ข้อมูลแบบคัดกรองไม่ถูกต้องหรือไม่ครบถ้วน' },
      400
    );
  }

  try {
    const nowIso = new Date().toISOString();
    const record: ScreeningRecord = {
      id:
        validated.id ||
        `rec-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      createdAt: nowIso,
      updatedAt: nowIso,
      isDemoData: false,
      createdByRole: validated.createdByRole,
      generalInfo: validated.generalInfo,
      phqAAnswers: validated.phqAAnswers,
      st5Answers: validated.st5Answers,
      phqAResult: calculatePHQAResult(validated.phqAAnswers),
      st5Result: calculateST5Result(validated.st5Answers),
    };

    await mutateCentralDb((db) => {
      const existsIdx = db.records.findIndex((r) => r.id === record.id);
      if (existsIdx >= 0) {
        db.records[existsIdx] = record;
      } else {
        db.records.unshift(record);
      }
    });

    return jsonResponse({ record }, 201);
  } catch {
    return jsonResponse(
      { error: 'ไม่สามารถบันทึกข้อมูลเข้าสู่ระบบส่วนกลางได้' },
      500
    );
  }
}
