import {
  ScreeningRecord,
  calculatePHQAResult,
  calculateST5Result,
  jsonResponse,
  mutateCentralDb,
  optionsResponse,
  validateRecordInput,
} from '../_lib/central.js';

export function OPTIONS(): Response {
  return optionsResponse();
}

export async function POST(request: Request): Promise<Response> {
  let body: { records?: unknown } | undefined;
  try {
    body = (await request.json()) as { records?: unknown } | undefined;
  } catch {
    return jsonResponse({ error: 'รูปแบบข้อมูล JSON ไม่ถูกต้อง' }, 400);
  }

  if (!body || !Array.isArray(body.records)) {
    return jsonResponse({ error: 'รูปแบบข้อมูลไม่ถูกต้อง' }, 400);
  }

  const sanitizedRecords: ScreeningRecord[] = [];
  for (const item of body.records) {
    const validated = validateRecordInput(item);
    if (!validated) continue;
    const raw = item as Record<string, unknown>;
    if (raw.isDemoData) continue;
    const createdAt =
      typeof raw.createdAt === 'string' && raw.createdAt
        ? raw.createdAt
        : new Date().toISOString();
    const updatedAt =
      typeof raw.updatedAt === 'string' && raw.updatedAt
        ? raw.updatedAt
        : createdAt;
    sanitizedRecords.push({
      id:
        validated.id ||
        `rec-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      createdAt,
      updatedAt,
      isDemoData: false,
      createdByRole: validated.createdByRole,
      generalInfo: validated.generalInfo,
      phqAAnswers: validated.phqAAnswers,
      st5Answers: validated.st5Answers,
      phqAResult: calculatePHQAResult(validated.phqAAnswers),
      st5Result: calculateST5Result(validated.st5Answers),
    });
  }

  try {
    await mutateCentralDb((db) => {
      db.records = sanitizedRecords;
    });
    return jsonResponse({ records: sanitizedRecords });
  } catch {
    return jsonResponse(
      { error: 'ไม่สามารถอัปเดตชุดข้อมูลส่วนกลางได้' },
      500
    );
  }
}
