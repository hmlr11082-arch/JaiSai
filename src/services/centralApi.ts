import { EmergencyContact, ScreeningRecord } from '../types/screening';

export interface CentralHealthInfo {
  ok: boolean;
  persistent: boolean;
  storage: 'redis' | 'file' | 'tmp';
}

function getApiBase(): string {
  const rawBase = import.meta.env?.VITE_CENTRAL_API_BASE as string | undefined;
  if (!rawBase) return '';
  return rawBase.trim().replace(/\/+$/, '');
}

function apiUrl(path: string): string {
  return `${getApiBase()}${path}`;
}

function wsUrl(scope: 'staff' | 'student'): string | null {
  if (typeof window === 'undefined') return null;
  const base = getApiBase();
  if (base) {
    try {
      const parsed = new URL(base);
      const proto = parsed.protocol === 'https:' ? 'wss:' : 'ws:';
      return `${proto}//${parsed.host}/ws?scope=${scope}`;
    } catch {
      return null;
    }
  }
  const proto = window.location.protocol === 'https:' ? 'wss:' : 'ws:';
  return `${proto}//${window.location.host}/ws?scope=${scope}`;
}

function extractErrorMessage(errBody: unknown, status: number): string {
  if (errBody && typeof errBody === 'object') {
    const obj = errBody as Record<string, unknown>;
    if (typeof obj.error === 'string' && obj.error.trim()) {
      return obj.error.trim();
    }
    if (obj.error && typeof obj.error === 'object') {
      const nested = obj.error as Record<string, unknown>;
      if (typeof nested.message === 'string' && nested.message.trim()) {
        return nested.message.trim();
      }
      if (typeof nested.code === 'string' && nested.code.trim()) {
        return nested.code.trim();
      }
    }
    if (typeof obj.message === 'string' && obj.message.trim()) {
      return obj.message.trim();
    }
  }
  return `เซิร์ฟเวอร์ตอบกลับสถานะ ${status}`;
}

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

export async function fetchCentralHealth(): Promise<CentralHealthInfo | null> {
  try {
    const res = await fetch(apiUrl('/api/health'), {
      cache: 'no-store',
      headers: { Accept: 'application/json' },
    });
    if (!res.ok) return null;
    const contentType = res.headers.get('content-type') || '';
    if (!contentType.includes('application/json')) return null;
    const data = (await res.json()) as Partial<CentralHealthInfo>;
    if (!data.ok) return null;
    return {
      ok: true,
      persistent: data.persistent !== false,
      storage:
        data.storage === 'redis' || data.storage === 'tmp'
          ? data.storage
          : 'file',
    };
  } catch {
    return null;
  }
}

export async function fetchCentralScreenings(): Promise<ScreeningRecord[] | null> {
  try {
    const res = await fetch(apiUrl('/api/screenings'), {
      cache: 'no-store',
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
): Promise<{ ok: boolean; record?: ScreeningRecord; error?: string }> {
  let lastError: string | undefined;

  try {
    const path = isEdit
      ? `/api/screenings/${encodeURIComponent(record.id)}`
      : '/api/screenings';
    const res = await fetch(apiUrl(path), {
      method: isEdit ? 'PUT' : 'POST',
      headers: {
        'Content-Type': 'application/json',
        Accept: 'application/json',
      },
      body: JSON.stringify(record),
    });

    const contentType = res.headers.get('content-type') || '';
    if (res.ok && contentType.includes('application/json')) {
      const data = (await res.json()) as { record?: ScreeningRecord };
      return { ok: true, record: data.record };
    }

    if (contentType.includes('application/json')) {
      const errBody = await res.json();
      lastError = extractErrorMessage(errBody, res.status);
    } else {
      lastError = `ไม่สามารถเชื่อมต่อ API ส่วนกลางได้ (สถานะ ${res.status})`;
    }
  } catch {
    lastError = 'ไม่สามารถเชื่อมต่อเซิร์ฟเวอร์ส่วนกลางได้';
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
      return { ok: false, error: lastError };
    }
  }

  return { ok: false, error: lastError };
}

export async function deleteCentralScreening(id: string): Promise<boolean> {
  try {
    const res = await fetch(apiUrl(`/api/screenings/${encodeURIComponent(id)}`), {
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
    const res = await fetch(apiUrl('/api/screenings/replace'), {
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
    const res = await fetch(apiUrl('/api/contacts'), {
      cache: 'no-store',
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
    const res = await fetch(apiUrl('/api/contacts'), {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ contacts }),
    });
    return res.ok;
  } catch {
    return false;
  }
}

export type RealtimeMessage =
  | { type: 'init'; records?: ScreeningRecord[]; contacts?: EmergencyContact[] }
  | { type: 'screening:created'; record: ScreeningRecord }
  | { type: 'screening:updated'; record: ScreeningRecord }
  | { type: 'screening:deleted'; id: string }
  | { type: 'screenings:replaced'; records: ScreeningRecord[] }
  | { type: 'contacts:updated'; contacts: EmergencyContact[] };

export interface RealtimeSubscriptionHandlers {
  scope: 'staff' | 'student';
  onInit: (payload: {
    records?: ScreeningRecord[];
    contacts?: EmergencyContact[];
  }) => void;
  onCreated: (record: ScreeningRecord) => void;
  onUpdated: (record: ScreeningRecord) => void;
  onDeleted: (id: string) => void;
  onReplaced: (records: ScreeningRecord[]) => void;
  onContacts: (contacts: EmergencyContact[]) => void;
  onConnectionChange: (connected: boolean) => void;
  onHealthInfo?: (health: CentralHealthInfo) => void;
}

export function subscribeCentralRealtime(
  handlers: RealtimeSubscriptionHandlers
): () => void {
  let closedByCaller = false;
  let socket: WebSocket | null = null;
  let wsConnected = false;
  let reconnectTimer: ReturnType<typeof setTimeout> | null = null;
  let httpPollTimer: ReturnType<typeof setInterval> | null = null;
  let attempt = 0;

  const syncOverHttp = async () => {
    const [health, contacts, records] = await Promise.all([
      fetchCentralHealth(),
      fetchCentralContacts(),
      handlers.scope === 'staff' ? fetchCentralScreenings() : Promise.resolve(null),
    ]);
    if (closedByCaller) return;
    if (health && handlers.onHealthInfo) {
      handlers.onHealthInfo(health);
    }
    if (health || contacts || records) {
      handlers.onConnectionChange(true);
      handlers.onInit({
        records: records ?? undefined,
        contacts: contacts ?? undefined,
      });
    } else if (!wsConnected) {
      handlers.onConnectionChange(false);
    }
  };

  const scheduleReconnect = () => {
    if (closedByCaller) return;
    if (attempt >= 5) return; // Platform does not support WS (e.g., Vercel); HTTP sync continues
    if (reconnectTimer) clearTimeout(reconnectTimer);
    const delayMs = Math.min(8000, 1200 * Math.pow(1.6, attempt));
    attempt += 1;
    reconnectTimer = setTimeout(() => {
      connect();
    }, delayMs);
  };

  const connect = () => {
    if (closedByCaller) return;
    const url = wsUrl(handlers.scope);
    if (!url || typeof WebSocket === 'undefined') {
      void syncOverHttp();
      return;
    }

    try {
      socket = new WebSocket(url);
    } catch {
      scheduleReconnect();
      return;
    }

    socket.onopen = () => {
      if (closedByCaller) {
        socket?.close();
        return;
      }
      wsConnected = true;
      attempt = 0;
      handlers.onConnectionChange(true);
    };

    socket.onmessage = (event) => {
      if (closedByCaller) return;
      try {
        const msg = JSON.parse(String(event.data)) as RealtimeMessage;
        switch (msg.type) {
          case 'init':
            handlers.onInit({
              records: msg.records,
              contacts: msg.contacts,
            });
            break;
          case 'screening:created':
            if (msg.record) handlers.onCreated(msg.record);
            break;
          case 'screening:updated':
            if (msg.record) handlers.onUpdated(msg.record);
            break;
          case 'screening:deleted':
            if (msg.id) handlers.onDeleted(msg.id);
            break;
          case 'screenings:replaced':
            if (Array.isArray(msg.records)) handlers.onReplaced(msg.records);
            break;
          case 'contacts:updated':
            if (Array.isArray(msg.contacts)) handlers.onContacts(msg.contacts);
            break;
        }
      } catch {
        // Ignore malformed frame
      }
    };

    socket.onerror = () => {
      // onclose handles reconnect / HTTP fallback
    };

    socket.onclose = () => {
      wsConnected = false;
      if (closedByCaller) return;
      scheduleReconnect();
    };
  };

  const handleResume = () => {
    if (closedByCaller) return;
    if (typeof document !== 'undefined' && document.visibilityState === 'hidden') {
      return;
    }
    void syncOverHttp();
    if (!socket || socket.readyState === WebSocket.CLOSED) {
      attempt = 0;
      connect();
    }
  };

  void syncOverHttp();
  connect();

  // Fallback real-time sync every 3s for serverless hosts (e.g., Vercel) where WebSockets are unavailable
  httpPollTimer = setInterval(() => {
    if (closedByCaller || wsConnected) return;
    if (typeof document !== 'undefined' && document.visibilityState === 'hidden') {
      return;
    }
    void syncOverHttp();
  }, 3000);

  if (typeof window !== 'undefined') {
    window.addEventListener('online', handleResume);
    window.addEventListener('focus', handleResume);
  }
  if (typeof document !== 'undefined') {
    document.addEventListener('visibilitychange', handleResume);
  }

  return () => {
    closedByCaller = true;
    wsConnected = false;
    if (reconnectTimer) clearTimeout(reconnectTimer);
    if (httpPollTimer) clearInterval(httpPollTimer);
    if (socket) {
      socket.onclose = null;
      socket.close();
      socket = null;
    }
    if (typeof window !== 'undefined') {
      window.removeEventListener('online', handleResume);
      window.removeEventListener('focus', handleResume);
    }
    if (typeof document !== 'undefined') {
      document.removeEventListener('visibilitychange', handleResume);
    }
  };
}
