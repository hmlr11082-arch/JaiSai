import express from 'express';
import http from 'node:http';
import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createServer as createViteServer } from 'vite';
import { WebSocketServer, WebSocket } from 'ws';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT) || 3000;
const DATA_DIR = path.resolve(__dirname, 'data');
const DB_FILE = path.join(DATA_DIR, 'central-db.json');

type ScoreValue = 0 | 1 | 2 | 3;
type UserRole = 'admin' | 'assessor' | 'viewer';
type SemanticTone = 'calm' | 'mild' | 'moderate' | 'urgent';

interface GeneralInfo {
  participantCode: string;
  studentId?: string;
  isAnonymousCode: boolean;
  age: string;
  gradeLevel: string;
  school: string;
  assessmentDate: string;
}

interface PHQAResult {
  score: number;
  maxScore: 24;
  levelKey: 'none' | 'mild' | 'moderate' | 'moderately_severe' | 'severe';
  levelLabel: string;
  rangeLabel: string;
  tone: SemanticTone;
  explanation: string;
  nextStep: string;
  item9Score: ScoreValue;
  hasItem9Alert: boolean;
}

interface ST5Result {
  score: number;
  maxScore: 15;
  levelKey: 'low' | 'moderate' | 'high' | 'highest';
  levelLabel: string;
  rangeLabel: string;
  tone: SemanticTone;
  explanation: string;
  nextStep: string;
}

interface ScreeningRecord {
  id: string;
  createdAt: string;
  updatedAt: string;
  isDemoData: boolean;
  createdByRole: UserRole;
  generalInfo: GeneralInfo;
  phqAAnswers: ScoreValue[];
  st5Answers: ScoreValue[];
  phqAResult: PHQAResult;
  st5Result: ST5Result;
}

interface EmergencyContact {
  id: string;
  name: string;
  organization: string;
  channel: string;
  hours: string;
  verifiedByAdmin: boolean;
  notes: string;
}

interface CentralDb {
  records: ScreeningRecord[];
  contacts: EmergencyContact[];
}

const DEFAULT_EMERGENCY_CONTACTS: EmergencyContact[] = [
  {
    id: 'contact-school-counselor',
    name: 'ครูแนะแนว / งานดูแลช่วยเหลือนักเรียนประจำสถานศึกษา',
    organization: 'สถานศึกษาของผู้รับการประเมิน',
    channel: 'โปรดติดต่อครูแนะแนวหรือครูที่ปรึกษาที่นักเรียนไว้ใจ (ผู้ดูแลระบบควรระบุเบอร์ภายใน)',
    hours: 'ตามเวลาทำการของสถานศึกษา',
    verifiedByAdmin: false,
    notes: 'ผู้ดูแลระบบสามารถแก้ไขหรือเพิ่มเติมข้อมูลติดต่อในพื้นที่ได้ที่เมนูตั้งค่า',
  },
  {
    id: 'contact-local-health',
    name: 'หน่วยบริการสุขภาพจิตและจิตเวชในพื้นที่ / รพ.ใกล้บ้าน',
    organization: 'สถานพยาบาลเครือข่ายในพื้นที่',
    channel: 'โปรดติดต่อโรงพยาบาลใกล้บ้านหรือผู้ปกครอง เพื่อรับการประเมินจากบุคลากรสุขภาพ',
    hours: 'โปรดตรวจสอบเวลาให้บริการของสถานพยาบาลในพื้นที่',
    verifiedByAdmin: false,
    notes: 'หากมีความเสี่ยงเร่งด่วน ควรมีผู้ใหญ่หรือผู้ปกครองพาไปพบแพทย์ทันที',
  },
];

function calculatePHQAResult(answers: ScoreValue[]): PHQAResult {
  const score = answers.reduce<number>((sum, val) => sum + val, 0);
  const item9Score = answers[8];
  const hasItem9Alert = item9Score > 0;

  if (score <= 4) {
    return {
      score,
      maxScore: 24,
      levelKey: 'none',
      levelLabel: 'ไม่มีภาวะซึมเศร้าตามเกณฑ์คัดกรองในแบบฟอร์ม',
      rangeLabel: '0–4',
      tone: 'calm',
      explanation:
        'คะแนนรวมอยู่ในเกณฑ์ต่ำตามแบบคัดกรองเบื้องต้นในช่วง 2 สัปดาห์ที่ผ่านมา',
      nextStep: hasItem9Alert
        ? 'แม้คะแนนรวมอยู่ในระดับต่ำ แต่มีคำตอบในข้อที่ 9 มากกว่า 0 จึงควรให้ผู้ใหญ่ที่ไว้ใจได้ ผู้ปกครอง หรือบุคลากรสุขภาพเข้ามาพูดคุยและประเมินร่วมกันโดยเร็ว'
        : 'ดูแลสุขภาวะพื้นฐานอย่างต่อเนื่อง เช่น การพักผ่อน การพูดคุยกับคนที่ไว้ใจ และทำกิจกรรมที่ช่วยให้ผ่อนคลาย หากรู้สึกไม่สบายใจสามารถขอคำปรึกษาได้เสมอ',
      item9Score,
      hasItem9Alert,
    };
  }
  if (score <= 9) {
    return {
      score,
      maxScore: 24,
      levelKey: 'mild',
      levelLabel: 'ระดับเล็กน้อย',
      rangeLabel: '5–9',
      tone: 'mild',
      explanation:
        'พบความไม่สบายใจหรืออาการบางส่วนในระดับเล็กน้อยตามเกณฑ์คัดกรองเบื้องต้น',
      nextStep:
        'แนะนำให้สังเกตอาการต่อเนื่อง พูดคุยแลกเปลี่ยนกับครูแนะแนว ผู้ปกครอง หรือผู้ใหญ่ที่ไว้ใจได้ และหากอาการรบกวนการใช้ชีวิตควรปรึกษาผู้เชี่ยวชาญ',
      item9Score,
      hasItem9Alert,
    };
  }
  if (score <= 14) {
    return {
      score,
      maxScore: 24,
      levelKey: 'moderate',
      levelLabel: 'ระดับปานกลาง',
      rangeLabel: '10–14',
      tone: 'moderate',
      explanation:
        'คะแนนรวมบ่งชี้ถึงอาการที่อาจเริ่มส่งผลต่อการเรียน การพักผ่อน หรือความรู้สึกในชีวิตประจำวัน',
      nextStep:
        'ควรพูดคุยเพื่อขอรับการดูแลและประเมินเพิ่มเติมจากครูแนะแนว นักจิตวิทยา หรือบุคลากรสุขภาพจิตในพื้นที่',
      item9Score,
      hasItem9Alert,
    };
  }
  if (score <= 19) {
    return {
      score,
      maxScore: 24,
      levelKey: 'moderately_severe',
      levelLabel: 'ระดับมาก',
      rangeLabel: '15–19',
      tone: 'urgent',
      explanation:
        'คะแนนรวมอยู่ในระดับมากตามแบบคัดกรองเบื้องต้น ควรได้รับการรับฟังและการประเมินอย่างเหมาะสม',
      nextStep:
        'แนะนำให้ติดต่อพูดคุยกับผู้ปกครอง ผู้ใหญ่ที่ไว้ใจได้ ครูแนะแนว หรือเข้าพบแพทย์/นักจิตวิทยาเพื่อประเมินและวางแผนดูแลร่วมกันโดยเร็ว',
      item9Score,
      hasItem9Alert,
    };
  }
  return {
    score,
    maxScore: 24,
    levelKey: 'severe',
    levelLabel: 'ระดับรุนแรง',
    rangeLabel: '20–24',
    tone: 'urgent',
    explanation:
      'คะแนนรวมอยู่ในระดับสูงตามแบบคัดกรองเบื้องต้น ควรได้รับการประเมินและการดูแลอย่างใกล้ชิดจากผู้เชี่ยวชาญ',
    nextStep:
      'ควรแจ้งผู้ใหญ่ที่ไว้ใจได้ ผู้ปกครอง หรือบุคลากรทางการแพทย์/สาธารณสุขเพื่อรับการประเมินและการช่วยเหลือโดยเร็ว',
    item9Score,
    hasItem9Alert,
  };
}

function calculateST5Result(answers: ScoreValue[]): ST5Result {
  const score = answers.reduce<number>((sum, val) => sum + val, 0);

  if (score <= 4) {
    return {
      score,
      maxScore: 15,
      levelKey: 'low',
      levelLabel: 'เครียดน้อย',
      rangeLabel: '0–4',
      tone: 'calm',
      explanation:
        'ระดับความเครียดจากการคัดกรองเบื้องต้นอยู่ในเกณฑ์น้อย และยังอยู่ในระดับที่จัดการได้ในชีวิตประจำวัน',
      nextStep: 'รักษาสมดุลการเรียน การนอน และกิจกรรมที่ชื่นชอบอย่างสม่ำเสมอ',
    };
  }
  if (score <= 7) {
    return {
      score,
      maxScore: 15,
      levelKey: 'moderate',
      levelLabel: 'เครียดปานกลาง',
      rangeLabel: '5–7',
      tone: 'mild',
      explanation:
        'เริ่มมีสัญญาณความเครียดในระดับปานกลาง อาจรู้สึกเหนื่อยล้า หงุดหงิด หรือสมาธิลดลงเป็นบางช่วง',
      nextStep:
        'ลองพักผ่อนให้เพียงพอ จัดลำดับภาระงาน และพูดคุยระบายความรู้สึกกับเพื่อนสนิท ครอบครัว หรือครูแนะแนว',
    };
  }
  if (score <= 9) {
    return {
      score,
      maxScore: 15,
      levelKey: 'high',
      levelLabel: 'เครียดมาก',
      rangeLabel: '8–9',
      tone: 'moderate',
      explanation:
        'มีความเครียดสะสมในระดับมาก ซึ่งอาจรบกวนการนอน สมาธิ หรือความสัมพันธ์กับคนรอบข้าง',
      nextStep:
        'ควรปรึกษาครูแนะแนว ผู้ปกครอง หรือผู้เชี่ยวชาญด้านสุขภาพจิตเพื่อช่วยประเมินและหาแนวทางลดความเครียดที่เหมาะสม',
    };
  }
  return {
    score,
    maxScore: 15,
    levelKey: 'highest',
    levelLabel: 'เครียดมากที่สุด',
    rangeLabel: '10–15',
    tone: 'urgent',
    explanation:
      'คะแนนความเครียดอยู่ในระดับสูงมากตามเกณฑ์คัดกรองเบื้องต้น ควรได้รับการช่วยเหลือและรับฟังอย่างเหมาะสม',
    nextStep:
      'แนะนำให้พูดคุยกับผู้ใหญ่ที่ไว้ใจได้ ผู้ปกครอง หรือติดต่อบุคลากรสุขภาพจิตเพื่อรับการประเมินและดูแลอย่างใกล้ชิด',
  };
}

function isScoreValue(v: unknown): v is ScoreValue {
  return v === 0 || v === 1 || v === 2 || v === 3;
}

function sanitizeString(v: unknown, maxLen: number): string {
  return String(v ?? '').trim().slice(0, maxLen);
}

function validateRecordInput(body: unknown): {
  generalInfo: GeneralInfo;
  phqAAnswers: ScoreValue[];
  st5Answers: ScoreValue[];
  createdByRole: UserRole;
  id?: string;
} | null {
  if (!body || typeof body !== 'object') return null;
  const obj = body as Record<string, unknown>;
  const gi = obj.generalInfo as Record<string, unknown> | undefined;
  if (!gi || typeof gi !== 'object') return null;

  const participantCode = sanitizeString(gi.participantCode, 100);
  if (!participantCode) return null;

  const phqAAnswersRaw = obj.phqAAnswers;
  const st5AnswersRaw = obj.st5Answers;
  if (
    !Array.isArray(phqAAnswersRaw) ||
    phqAAnswersRaw.length !== 9 ||
    !phqAAnswersRaw.every(isScoreValue)
  ) {
    return null;
  }
  if (
    !Array.isArray(st5AnswersRaw) ||
    st5AnswersRaw.length !== 5 ||
    !st5AnswersRaw.every(isScoreValue)
  ) {
    return null;
  }

  const rawRole = obj.createdByRole;
  const createdByRole: UserRole =
    rawRole === 'admin' || rawRole === 'assessor' || rawRole === 'viewer'
      ? rawRole
      : 'viewer';

  const rawDate = sanitizeString(gi.assessmentDate, 20);
  const assessmentDate = /^\d{4}-\d{2}-\d{2}$/.test(rawDate)
    ? rawDate
    : new Date().toISOString().slice(0, 10);

  const studentId = sanitizeString(gi.studentId, 50);
  const idRaw = sanitizeString(obj.id, 80);

  return {
    id: idRaw && /^[a-zA-Z0-9_-]+$/.test(idRaw) ? idRaw : undefined,
    createdByRole,
    generalInfo: {
      participantCode,
      studentId: studentId || undefined,
      isAnonymousCode: Boolean(gi.isAnonymousCode),
      age: sanitizeString(gi.age, 10),
      gradeLevel: sanitizeString(gi.gradeLevel, 60),
      school: sanitizeString(gi.school, 120),
      assessmentDate,
    },
    phqAAnswers: [...phqAAnswersRaw],
    st5Answers: [...st5AnswersRaw],
  };
}

let writeQueue: Promise<void> = Promise.resolve();

async function ensureDbFile(): Promise<CentralDb> {
  await fs.mkdir(DATA_DIR, { recursive: true });
  try {
    const raw = await fs.readFile(DB_FILE, 'utf8');
    const parsed = JSON.parse(raw) as Partial<CentralDb>;
    return {
      records: Array.isArray(parsed.records)
        ? parsed.records.filter((r) => r && !r.isDemoData)
        : [],
      contacts:
        Array.isArray(parsed.contacts) && parsed.contacts.length > 0
          ? parsed.contacts
          : DEFAULT_EMERGENCY_CONTACTS,
    };
  } catch {
    const initial: CentralDb = {
      records: [],
      contacts: DEFAULT_EMERGENCY_CONTACTS,
    };
    await writeDbFile(initial);
    return initial;
  }
}

async function writeDbFile(db: CentralDb): Promise<void> {
  await fs.mkdir(DATA_DIR, { recursive: true });
  const tmpFile = `${DB_FILE}.tmp`;
  await fs.writeFile(tmpFile, JSON.stringify(db, null, 2), 'utf8');
  await fs.rename(tmpFile, DB_FILE);
}

function enqueueDbMutation<T>(fn: (db: CentralDb) => Promise<T> | T): Promise<T> {
  const next = writeQueue.then(async () => {
    const db = await ensureDbFile();
    const result = await fn(db);
    await writeDbFile(db);
    return result;
  });
  writeQueue = next.then(
    () => undefined,
    () => undefined
  );
  return next;
}

async function startServer() {
  await ensureDbFile();

  const app = express();
  const server = http.createServer(app);
  const wss = new WebSocketServer({ server, path: '/ws' });

  type ClientScope = 'staff' | 'student';
  interface TrackedSocket extends WebSocket {
    isAlive?: boolean;
    scope?: ClientScope;
  }

  function sendJson(ws: WebSocket, payload: unknown) {
    if (ws.readyState === WebSocket.OPEN) {
      ws.send(JSON.stringify(payload));
    }
  }

  function broadcastEvent(
    payload: unknown,
    targetScope: ClientScope | 'all' = 'staff'
  ) {
    const serialized = JSON.stringify(payload);
    for (const client of wss.clients) {
      const tracked = client as TrackedSocket;
      if (tracked.readyState !== WebSocket.OPEN) continue;
      if (targetScope !== 'all' && tracked.scope !== targetScope) continue;
      tracked.send(serialized);
    }
  }

  wss.on('connection', async (ws, req) => {
    const tracked = ws as TrackedSocket;
    tracked.isAlive = true;

    let scope: ClientScope = 'staff';
    try {
      const reqUrl = new URL(req.url || '/ws', 'http://localhost');
      scope = reqUrl.searchParams.get('scope') === 'student' ? 'student' : 'staff';
    } catch {
      scope = 'staff';
    }
    tracked.scope = scope;

    tracked.on('pong', () => {
      tracked.isAlive = true;
    });

    try {
      const db = await ensureDbFile();
      if (scope === 'staff') {
        const sorted = [...db.records].sort((a, b) =>
          b.createdAt.localeCompare(a.createdAt)
        );
        sendJson(tracked, {
          type: 'init',
          records: sorted,
          contacts: db.contacts,
        });
      } else {
        sendJson(tracked, {
          type: 'init',
          contacts: db.contacts,
        });
      }
    } catch {
      // Initial sync errors handled by client fetch fallback
    }
  });

  const heartbeatInterval = setInterval(() => {
    for (const client of wss.clients) {
      const tracked = client as TrackedSocket;
      if (tracked.isAlive === false) {
        tracked.terminate();
        continue;
      }
      tracked.isAlive = false;
      tracked.ping();
    }
  }, 25000);

  wss.on('close', () => {
    clearInterval(heartbeatInterval);
  });

  app.use('/api', (req, res, next) => {
    res.setHeader('Access-Control-Allow-Origin', '*');
    res.setHeader('Access-Control-Allow-Methods', 'GET, POST, PUT, DELETE, OPTIONS');
    res.setHeader('Access-Control-Allow-Headers', 'Content-Type, Accept');
    if (req.method === 'OPTIONS') {
      res.status(204).end();
      return;
    }
    next();
  });

  app.use(express.json({ limit: '1mb' }));

  app.get('/api/health', (_req, res) => {
    res.json({
      ok: true,
      service: 'jaisai-central-api',
      persistent: true,
      storage: 'file',
    });
  });

  app.get('/api/screenings', async (_req, res) => {
    try {
      const db = await ensureDbFile();
      const sorted = [...db.records].sort((a, b) =>
        b.createdAt.localeCompare(a.createdAt)
      );
      res.json({ records: sorted });
    } catch {
      res.status(500).json({ error: 'ไม่สามารถอ่านข้อมูลจากฐานข้อมูลส่วนกลางได้' });
    }
  });

  app.post('/api/screenings', async (req, res) => {
    const validated = validateRecordInput(req.body);
    if (!validated) {
      res.status(400).json({ error: 'ข้อมูลแบบคัดกรองไม่ถูกต้องหรือไม่ครบถ้วน' });
      return;
    }

    try {
      const nowIso = new Date().toISOString();
      const record: ScreeningRecord = {
        id: validated.id || `rec-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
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

      await enqueueDbMutation((db) => {
        const existsIdx = db.records.findIndex((r) => r.id === record.id);
        if (existsIdx >= 0) {
          db.records[existsIdx] = record;
        } else {
          db.records.unshift(record);
        }
      });

      broadcastEvent({ type: 'screening:created', record }, 'staff');
      res.status(201).json({ record });
    } catch {
      res.status(500).json({ error: 'ไม่สามารถบันทึกข้อมูลเข้าสู่ระบบส่วนกลางได้' });
    }
  });

  app.put('/api/screenings/:id', async (req, res) => {
    const targetId = sanitizeString(req.params.id, 80);
    if (!targetId || !/^[a-zA-Z0-9_-]+$/.test(targetId)) {
      res.status(400).json({ error: 'รหัสรายการไม่ถูกต้อง' });
      return;
    }
    const validated = validateRecordInput(req.body);
    if (!validated) {
      res.status(400).json({ error: 'ข้อมูลแบบคัดกรองไม่ถูกต้องหรือไม่ครบถ้วน' });
      return;
    }

    try {
      const nowIso = new Date().toISOString();
      const updated = await enqueueDbMutation((db) => {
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
      broadcastEvent({ type: 'screening:updated', record: updated }, 'staff');
      res.json({ record: updated });
    } catch {
      res.status(500).json({ error: 'ไม่สามารถอัปเดตข้อมูลในระบบส่วนกลางได้' });
    }
  });

  app.delete('/api/screenings/:id', async (req, res) => {
    const targetId = sanitizeString(req.params.id, 80);
    if (!targetId || !/^[a-zA-Z0-9_-]+$/.test(targetId)) {
      res.status(400).json({ error: 'รหัสรายการไม่ถูกต้อง' });
      return;
    }
    try {
      await enqueueDbMutation((db) => {
        db.records = db.records.filter((r) => r.id !== targetId);
      });
      broadcastEvent({ type: 'screening:deleted', id: targetId }, 'staff');
      res.json({ ok: true });
    } catch {
      res.status(500).json({ error: 'ไม่สามารถลบข้อมูลในระบบส่วนกลางได้' });
    }
  });

  app.post('/api/screenings/replace', async (req, res) => {
    const body = req.body as { records?: unknown } | undefined;
    if (!body || !Array.isArray(body.records)) {
      res.status(400).json({ error: 'รูปแบบข้อมูลไม่ถูกต้อง' });
      return;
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
      await enqueueDbMutation((db) => {
        db.records = sanitizedRecords;
      });
      broadcastEvent({ type: 'screenings:replaced', records: sanitizedRecords }, 'staff');
      res.json({ records: sanitizedRecords });
    } catch {
      res.status(500).json({ error: 'ไม่สามารถอัปเดตชุดข้อมูลส่วนกลางได้' });
    }
  });

  app.get('/api/contacts', async (_req, res) => {
    try {
      const db = await ensureDbFile();
      res.json({ contacts: db.contacts });
    } catch {
      res.status(500).json({ error: 'ไม่สามารถอ่านช่องทางติดต่อฉุกเฉินได้' });
    }
  });

  app.put('/api/contacts', async (req, res) => {
    const body = req.body as { contacts?: unknown } | undefined;
    if (!body || !Array.isArray(body.contacts)) {
      res.status(400).json({ error: 'ข้อมูลช่องทางติดต่อไม่ถูกต้อง' });
      return;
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
      await enqueueDbMutation((db) => {
        db.contacts = contacts;
      });
      broadcastEvent({ type: 'contacts:updated', contacts }, 'all');
      res.json({ contacts });
    } catch {
      res.status(500).json({ error: 'ไม่สามารถบันทึกช่องทางติดต่อฉุกเฉินได้' });
    }
  });

  if (process.env.NODE_ENV !== 'production') {
    const vite = await createViteServer({
      server: {
        middlewareMode: true,
        hmr: process.env.DISABLE_HMR !== 'true',
      },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(__dirname, 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  }

  server.listen(PORT, '0.0.0.0', () => {
    console.log(`Server listening on http://0.0.0.0:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
