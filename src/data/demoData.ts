import { EmergencyContact, ScoreValue, ScreeningRecord } from '../types/screening';
import { calculatePHQAResult, calculateST5Result } from '../utils/scoring';

function makeDemoRecord(params: {
  id: string;
  participantCode: string;
  age: string;
  gradeLevel: string;
  school: string;
  assessmentDate: string;
  phqAAnswers: ScoreValue[];
  st5Answers: ScoreValue[];
  createdAt: string;
}): ScreeningRecord {
  return {
    id: params.id,
    createdAt: params.createdAt,
    updatedAt: params.createdAt,
    isDemoData: true,
    createdByRole: 'assessor',
    generalInfo: {
      participantCode: params.participantCode,
      isAnonymousCode: true,
      age: params.age,
      gradeLevel: params.gradeLevel,
      school: params.school,
      assessmentDate: params.assessmentDate,
    },
    phqAAnswers: params.phqAAnswers,
    st5Answers: params.st5Answers,
    phqAResult: calculatePHQAResult(params.phqAAnswers),
    st5Result: calculateST5Result(params.st5Answers),
  };
}

/**
 * ข้อมูลสมมติสำหรับโหมดสาธิตเท่านั้น (Demo Sample Data Only)
 * ใช้รหัสแทนตัวบุคคลเพื่อสาธิตการทำงานของแดชบอร์ด การค้นหา และระบบแจ้งเตือนข้อ 9
 */
export const DEMO_RECORDS: ScreeningRecord[] = [
  makeDemoRecord({
    id: 'demo-rec-001',
    participantCode: 'DEMO-101',
    age: '15',
    gradeLevel: 'ม.3',
    school: 'โรงเรียนสาธิตตัวอย่าง',
    assessmentDate: '2026-11-30',
    phqAAnswers: [0, 1, 1, 0, 1, 0, 0, 0, 0], // sum 3 -> 0-4
    st5Answers: [1, 1, 1, 0, 0], // sum 3 -> 0-4
    createdAt: '2026-11-30T09:15:00.000Z',
  }),
  makeDemoRecord({
    id: 'demo-rec-002',
    participantCode: 'DEMO-102',
    age: '16',
    gradeLevel: 'ม.4',
    school: 'โรงเรียนสาธิตตัวอย่าง',
    assessmentDate: '2026-11-30',
    phqAAnswers: [1, 1, 2, 1, 1, 1, 1, 0, 0], // sum 8 -> 5-9
    st5Answers: [2, 1, 2, 1, 0], // sum 6 -> 5-7
    createdAt: '2026-11-30T10:30:00.000Z',
  }),
  makeDemoRecord({
    id: 'demo-rec-003',
    participantCode: 'DEMO-103',
    age: '17',
    gradeLevel: 'ม.5',
    school: 'โรงเรียนมัธยมตัวอย่าง',
    assessmentDate: '2026-11-29',
    phqAAnswers: [2, 1, 2, 1, 2, 1, 2, 1, 0], // sum 12 -> 10-14
    st5Answers: [2, 2, 2, 1, 1], // sum 8 -> 8-9
    createdAt: '2026-11-29T14:20:00.000Z',
  }),
  makeDemoRecord({
    id: 'demo-rec-004',
    participantCode: 'DEMO-104',
    age: '14',
    gradeLevel: 'ม.2',
    school: 'โรงเรียนสาธิตตัวอย่าง',
    assessmentDate: '2026-11-28',
    phqAAnswers: [1, 0, 1, 0, 1, 0, 0, 0, 1], // sum 4 (low total BUT item9=1!)
    st5Answers: [1, 1, 1, 1, 0], // sum 4 -> 0-4
    createdAt: '2026-11-28T11:05:00.000Z',
  }),
  makeDemoRecord({
    id: 'demo-rec-005',
    participantCode: 'DEMO-105',
    age: '18',
    gradeLevel: 'ม.6',
    school: 'โรงเรียนมัธยมตัวอย่าง',
    assessmentDate: '2026-11-27',
    phqAAnswers: [2, 2, 2, 2, 2, 2, 2, 1, 1], // sum 16 -> 15-19, item9=1
    st5Answers: [2, 2, 3, 2, 2], // sum 11 -> 10-15
    createdAt: '2026-11-27T15:45:00.000Z',
  }),
  makeDemoRecord({
    id: 'demo-rec-006',
    participantCode: 'DEMO-106',
    age: '15',
    gradeLevel: 'ม.3',
    school: 'โรงเรียนสาธิตตัวอย่าง',
    assessmentDate: '2026-11-26',
    phqAAnswers: [1, 1, 1, 0, 1, 0, 1, 0, 0], // sum 5 -> 5-9
    st5Answers: [1, 1, 1, 1, 1], // sum 5 -> 5-7
    createdAt: '2026-11-26T08:50:00.000Z',
  }),
];

/**
 * ช่องทางติดต่อช่วยเหลือเริ่มต้น (ยังไม่ได้ระบุหมายเลขจริง — ผู้ดูแลระบบต้องตั้งค่าและตรวจสอบตามพื้นที่)
 * ห้ามสร้างหมายเลขโทรศัพท์จริงหรือช่องทางที่ไม่ได้ผ่านการยืนยันขึ้นเอง
 */
export const DEFAULT_EMERGENCY_CONTACTS: EmergencyContact[] = [
  {
    id: 'contact-school-counselor',
    name: 'งานแนะแนว / ครูที่ปรึกษาประจำสถานศึกษา',
    organization: 'ระบุชื่อห้องแนะแนวหรือผู้รับผิดชอบในสถานศึกษา',
    channel: 'ยังไม่ได้ตั้งค่าช่องทางติดต่อ (ผู้ดูแลระบบโปรดระบุเบอร์ภายในหรือห้องแนะแนวที่ตรวจสอบแล้ว)',
    hours: 'ระบุเวลาทำการในวันเรียน',
    verifiedByAdmin: false,
    notes: 'ผู้ดูแลระบบควรแก้ไขและยืนยันข้อมูลให้ตรงกับพื้นที่ก่อนนำไปใช้งานจริง',
  },
  {
    id: 'contact-local-health',
    name: 'โรงพยาบาล / หน่วยบริการสุขภาพจิตในพื้นที่',
    organization: 'ระบุชื่อโรงพยาบาลหรือศูนย์สุขภาพใกล้เคียง',
    channel: 'ยังไม่ได้ตั้งค่าช่องทางติดต่อ (ผู้ดูแลระบบโปรดระบุหมายเลขที่ตรวจสอบความถูกต้องแล้ว)',
    hours: 'ระบุเวลาให้บริการหรือแผนกฉุกเฉินของพื้นที่',
    verifiedByAdmin: false,
    notes: 'กรุณาตรวจสอบหมายเลขกับหน่วยงานปลายทางโดยตรงก่อนเปิดใช้งาน',
  },
];
