import {
  ScreeningRecord,
  calculatePHQAResult,
  calculateST5Result,
  jsonResponse,
  mutateCentralDb,
  optionsResponse,
  sanitizeString,
  validateRecordInput,
} from '../_lib/central.js';

function extractRecordId(request: Request): string {
  const pathname = new URL(request.url).pathname;
  const lastSegment = pathname.split('/').filter(Boolean).pop() || '';
  return sanitizeString(decodeURIComponent(lastSegment), 80);
}

export function OPTIONS(): Response {
  return optionsResponse();
}

export async function PUT(request: Request): Promise<Response> {
  const targetId = extractRecordId(request);
  if (!targetId || !/^[a-zA-Z0-9_-]+$/.test(targetId)) {
    return jsonResponse({ error: 'รหัสรายการไม่ถูกต้อง' }, 400);
  }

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
    const updated = await mutateCentralDb((db) => {
      const idx = db.records.findIndex((r) => r.id === targetId);
      const existingCreatedAt = idx >= 0 ? db.records[idx].createdAt : nowIso;
      const record: ScreeningRecord = {
        id: targetId,
        createdAt: existingCreatedAt,
        updatedAt: nowIso,
        isDemoData: false,
        createdByRole: validated.createdByRole,
        generalInfo: validated.generalInfo,
        phqAAnswers: validated.phqAAnswers,
        st5Answers: validated.st5Answers,
        phqAResult: calculatePHQAResult(validated.phqAAnswers),
        st5Result: calculateST5Result(validated.st5Answers),
      };
      if (idx >= 0) {
        db.records[idx] = record;
      } else {
        db.records.unshift(record);
      }
      return record;
    });
    return jsonResponse({ record: updated });
  } catch {
    return jsonResponse(
      { error: 'ไม่สามารถอัปเดตข้อมูลในระบบส่วนกลางได้' },
      500
    );
  }
}

export async function DELETE(request: Request): Promise<Response> {
  const targetId = extractRecordId(request);
  if (!targetId || !/^[a-zA-Z0-9_-]+$/.test(targetId)) {
    return jsonResponse({ error: 'รหัสรายการไม่ถูกต้อง' }, 400);
  }

  try {
    await mutateCentralDb((db) => {
      db.records = db.records.filter((r) => r.id !== targetId);
    });
    return jsonResponse({ ok: true });
  } catch {
    return jsonResponse(
      { error: 'ไม่สามารถลบข้อมูลในระบบส่วนกลางได้' },
      500
    );
  }
}
