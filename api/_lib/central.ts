interface RuntimeProcess {
  env?: Record<string, string | undefined>;
  cwd?: () => string;
}

interface FsPromisesLike {
  readFile(filePath: string, encoding: 'utf8'): Promise<string>;
  writeFile(filePath: string, data: string, encoding: 'utf8'): Promise<void>;
  mkdir(dirPath: string, options: { recursive: boolean }): Promise<unknown>;
  rename(oldPath: string, newPath: string): Promise<void>;
}

function getRuntimeProcess(): RuntimeProcess {
  const g = globalThis as { process?: RuntimeProcess };
  return g.process ?? {};
}

async function getFsPromises(): Promise<FsPromisesLike> {
  const specifier = 'node:fs/promises';
  return (await import(specifier)) as FsPromisesLike;
}

function getParentDir(filePath: string): string {
  const slashIdx = filePath.lastIndexOf('/');
  const backslashIdx = filePath.lastIndexOf('\\');
  const cut = Math.max(slashIdx, backslashIdx);
  return cut > 0 ? filePath.slice(0, cut) : '.';
}

export type ScoreValue = 0 | 1 | 2 | 3;
export type UserRole = 'admin' | 'assessor' | 'viewer';
export type SemanticTone = 'calm' | 'mild' | 'moderate' | 'urgent';

export interface GeneralInfo {
  participantCode: string;
  studentId?: string;
  isAnonymousCode: boolean;
  age: string;
  gradeLevel: string;
  school: string;
  assessmentDate: string;
}

export interface PHQAResult {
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

export interface ST5Result {
  score: number;
  maxScore: 15;
  levelKey: 'low' | 'moderate' | 'high' | 'highest';
  levelLabel: string;
  rangeLabel: string;
  tone: SemanticTone;
  explanation: string;
  nextStep: string;
}

export interface ScreeningRecord {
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

export interface EmergencyContact {
  id: string;
  name: string;
  organization: string;
  channel: string;
  hours: string;
  verifiedByAdmin: boolean;
  notes: string;
}

export interface CentralDb {
  records: ScreeningRecord[];
  contacts: EmergencyContact[];
}

export interface StorageInfo {
  persistent: boolean;
  storage: 'redis' | 'file' | 'tmp';
}

const REDIS_DB_KEY = 'jaisai:central-db:v1';

export const DEFAULT_EMERGENCY_CONTACTS: EmergencyContact[] = [
  {
    id: 'contact-school-counselor',
    name: 'งานแนะแนว / ครูที่ปรึกษาประจำสถานศึกษา',
    organization: 'ระบุชื่อห้องแนะแนวหรือผู้รับผิดชอบในสถานศึกษา',
    channel:
      'ยังไม่ได้ตั้งค่าช่องทางติดต่อ (ผู้ดูแลระบบโปรดระบุเบอร์ภายในหรือห้องแนะแนวที่ตรวจสอบแล้ว)',
    hours: 'ระบุเวลาทำการในวันเรียน',
    verifiedByAdmin: false,
    notes: 'ผู้ดูแลระบบควรแก้ไขและยืนยันข้อมูลให้ตรงกับพื้นที่ก่อนนำไปใช้งานจริง',
  },
  {
    id: 'contact-local-health',
    name: 'โรงพยาบาล / หน่วยบริการสุขภาพจิตในพื้นที่',
    organization: 'ระบุชื่อโรงพยาบาลหรือศูนย์สุขภาพใกล้เคียง',
    channel:
      'ยังไม่ได้ตั้งค่าช่องทางติดต่อ (ผู้ดูแลระบบโปรดระบุหมายเลขที่ตรวจสอบความถูกต้องแล้ว)',
    hours: 'ระบุเวลาให้บริการหรือแผนกฉุกเฉินของพื้นที่',
    verifiedByAdmin: false,
    notes: 'กรุณาตรวจสอบหมายเลขกับหน่วยงานปลายทางโดยตรงก่อนเปิดใช้งาน',
  },
];

function getRedisCredentials(): { url: string; token: string } | null {
  const env = getRuntimeProcess().env ?? {};
  const url = env.UPSTASH_REDIS_REST_URL || env.KV_REST_API_URL || '';
  const token = env.UPSTASH_REDIS_REST_TOKEN || env.KV_REST_API_TOKEN || '';
  if (url.trim() && token.trim()) {
    return { url: url.trim().replace(/\/+$/, ''), token: token.trim() };
  }
  return null;
}

export function getStorageInfo(): StorageInfo {
  if (getRedisCredentials()) {
    return { persistent: true, storage: 'redis' };
  }
  if (getRuntimeProcess().env?.VERCEL) {
    return { persistent: false, storage: 'tmp' };
  }
  return { persistent: true, storage: 'file' };
}

function getLocalDbPath(): string {
  const proc = getRuntimeProcess();
  if (proc.env?.VERCEL) {
    return '/tmp/jaisai-central-db.json';
  }
  const baseDir = (proc.cwd ? proc.cwd() : '.').replace(/[\\/]+$/, '');
  return `${baseDir}/data/central-db.json`;
}

function normalizeDb(raw: Partial<CentralDb> | null | undefined): CentralDb {
  const records = Array.isArray(raw?.records)
    ? raw.records.filter((r) => r && !r.isDemoData)
    : [];
  const contacts =
    Array.isArray(raw?.contacts) && raw.contacts.length > 0
      ? raw.contacts
      : DEFAULT_EMERGENCY_CONTACTS;
  return { records, contacts };
}

export async function readCentralDb(): Promise<CentralDb> {
  const redis = getRedisCredentials();
  if (redis) {
    const res = await fetch(redis.url, {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${redis.token}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(['GET', REDIS_DB_KEY]),
      cache: 'no-store',
    });
    if (!res.ok) {
      throw new Error(`Redis read failed (${res.status})`);
    }
    const payload = (await res.json()) as { result?: string | null };
    if (!payload.result) {
      const initial = normalizeDb(null);
      await writeCentralDb(initial);
      return initial;
    }
    return normalizeDb(JSON.parse(payload.result) as Partial<CentralDb>);
  }

  const dbPath = getLocalDbPath();
  const fs = await getFsPromises();
  try {
    const raw = await fs.readFile(dbPath, 'utf8');
    return normalizeDb(JSON.parse(raw) as Partial<CentralDb>);
  } catch {
    const initial = normalizeDb(null);
    await writeCentralDb(initial);
    return initial;
  }
}

export async function writeCentralDb(db: CentralDb): Promise<void> {
  const normalized = normalizeDb(db);
  const redis = getRedisCredentials();
  if (redis) {
    const res = await fetch(redis.url, {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${redis.token}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(['SET', REDIS_DB_KEY, JSON.stringify(normalized)]),
      cache: 'no-store',
    });
    if (!res.ok) {
      throw new Error(`Redis write failed (${res.status})`);
    }
    return;
  }

  const dbPath = getLocalDbPath();
  const fs = await getFsPromises();
  await fs.mkdir(getParentDir(dbPath), { recursive: true });
  const tmpFile = `${dbPath}.tmp`;
  await fs.writeFile(tmpFile, JSON.stringify(normalized, null, 2), 'utf8');
  await fs.rename(tmpFile, dbPath);
}

export async function mutateCentralDb<T>(
  fn: (db: CentralDb) => Promise<T> | T
): Promise<T> {
  const db = await readCentralDb();
  const result = await fn(db);
  await writeCentralDb(db);
  return result;
}

export function isScoreValue(v: unknown): v is ScoreValue {
  return v === 0 || v === 1 || v === 2 || v === 3;
}

export function sanitizeString(v: unknown, maxLen: number): string {
  return String(v ?? '').trim().slice(0, maxLen);
}

export function calculatePHQAResult(answers: ScoreValue[]): PHQAResult {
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

export function calculateST5Result(answers: ScoreValue[]): ST5Result {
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

export function validateRecordInput(body: unknown): {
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

export function apiHeaders(): Record<string, string> {
  return {
    'Content-Type': 'application/json; charset=utf-8',
    'Cache-Control': 'no-store, no-cache, must-revalidate',
    'Access-Control-Allow-Origin': '*',
    'Access-Control-Allow-Methods': 'GET, POST, PUT, DELETE, OPTIONS',
    'Access-Control-Allow-Headers': 'Content-Type, Accept',
  };
}

export function jsonResponse(data: unknown, status = 200): Response {
  return new Response(JSON.stringify(data), {
    status,
    headers: apiHeaders(),
  });
}

export function optionsResponse(): Response {
  return new Response(null, {
    status: 204,
    headers: apiHeaders(),
  });
}
