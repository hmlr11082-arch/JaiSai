import {
  EmergencyContact,
  jsonResponse,
  mutateCentralDb,
  optionsResponse,
  readCentralDb,
  sanitizeString,
} from './_lib/central.js';

export function OPTIONS(): Response {
  return optionsResponse();
}

export async function GET(): Promise<Response> {
  try {
    const db = await readCentralDb();
    return jsonResponse({ contacts: db.contacts });
  } catch {
    return jsonResponse(
      { error: 'ไม่สามารถอ่านช่องทางติดต่อฉุกเฉินได้' },
      500
    );
  }
}

export async function PUT(request: Request): Promise<Response> {
  let body: { contacts?: unknown } | undefined;
  try {
    body = (await request.json()) as { contacts?: unknown } | undefined;
  } catch {
    return jsonResponse({ error: 'รูปแบบข้อมูล JSON ไม่ถูกต้อง' }, 400);
  }

  if (!body || !Array.isArray(body.contacts)) {
    return jsonResponse({ error: 'ข้อมูลช่องทางติดต่อไม่ถูกต้อง' }, 400);
  }

  const contacts: EmergencyContact[] = [];
  for (const item of body.contacts) {
    if (!item || typeof item !== 'object') continue;
    const c = item as Record<string, unknown>;
    const name = sanitizeString(c.name, 140);
    const channel = sanitizeString(c.channel, 200);
    if (!name || !channel) continue;
    contacts.push({
      id: sanitizeString(c.id, 80) || `contact-${Date.now()}`,
      name,
      organization: sanitizeString(c.organization, 140) || 'หน่วยงานในพื้นที่',
      channel,
      hours: sanitizeString(c.hours, 120) || 'ตามเวลาทำการ',
      verifiedByAdmin: Boolean(c.verifiedByAdmin),
      notes: sanitizeString(c.notes, 240),
    });
  }

  try {
    await mutateCentralDb((db) => {
      db.contacts = contacts;
    });
    return jsonResponse({ contacts });
  } catch {
    return jsonResponse(
      { error: 'ไม่สามารถบันทึกช่องทางติดต่อฉุกเฉินได้' },
      500
    );
  }
}
