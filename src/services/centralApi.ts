import { EmergencyContact, ScreeningRecord } from '../types/screening';

function isValidCollectorUrl(rawUrl: string | undefined | null): boolean {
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

function getEnvCollectorUrl(): string | null {
  const envUrl = import.meta.env?.VITE_CENTRAL_COLLECTOR_URL as
    | string
    | undefined;
  return isValidCollectorUrl(envUrl) ? envUrl!.trim() : null;
}

export async function fetchCentralScreenings(): Promise<ScreeningRecord[] | null> {
  try {
    const res = await fetch('/api/screenings', {
      headers: { Accept: 'application/json' },
    });
    if (!res.ok) return null;
    const contentType = res.headers.get('content-type') || '';
    if (!contentType.includes('application/json')) return null;
    const data = (await res.json()) as { records?: ScreeningRecord[] };
    return Array.isArray(data.records) ? data.records : null;
  } catch {
    return null;
  }
}

export async function saveCentralScreening(
  record: ScreeningRecord,
  isEdit: boolean
): Promise<{ ok: boolean; record?: ScreeningRecord }> {
  try {
    const url = isEdit
      ? `/api/screenings/${encodeURIComponent(record.id)}`
      : '/api/screenings';
    const res = await fetch(url, {
      method: isEdit ? 'PUT' : 'POST',
      headers: {
        'Content-Type': 'application/json',
        Accept: 'application/json',
      },
      body: JSON.stringify(record),
    });
    if (res.ok) {
      const contentType = res.headers.get('content-type') || '';
      if (contentType.includes('application/json')) {
        const data = (await res.json()) as { record?: ScreeningRecord };
        return { ok: true, record: data.record };
      }
    }
  } catch {
    // Fallback below if backend is unreachable
  }

  const envCollector = getEnvCollectorUrl();
  if (!isEdit && envCollector) {
    try {
      await fetch(envCollector, {
        method: 'POST',
        mode: 'no-cors',
        headers: { 'Content-Type': 'text/plain;charset=utf-8' },
        body: JSON.stringify({ record }),
      });
      return { ok: true, record };
    } catch {
      return { ok: false };
    }
  }

  return { ok: false };
}

export async function deleteCentralScreening(id: string): Promise<boolean> {
  try {
    const res = await fetch(`/api/screenings/${encodeURIComponent(id)}`, {
      method: 'DELETE',
    });
    return res.ok;
  } catch {
    return false;
  }
}

export async function replaceCentralScreenings(
  records: ScreeningRecord[]
): Promise<boolean> {
  try {
    const res = await fetch('/api/screenings/replace', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ records }),
    });
    return res.ok;
  } catch {
    return false;
  }
}

export async function fetchCentralContacts(): Promise<EmergencyContact[] | null> {
  try {
    const res = await fetch('/api/contacts', {
      headers: { Accept: 'application/json' },
    });
    if (!res.ok) return null;
    const contentType = res.headers.get('content-type') || '';
    if (!contentType.includes('application/json')) return null;
    const data = (await res.json()) as { contacts?: EmergencyContact[] };
    return Array.isArray(data.contacts) ? data.contacts : null;
  } catch {
    return null;
  }
}

export async function saveCentralContacts(
  contacts: EmergencyContact[]
): Promise<boolean> {
  try {
    const res = await fetch('/api/contacts', {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ contacts }),
    });
    return res.ok;
  } catch {
    return false;
  }
}
