import {
  AnswerSlot,
  CompletenessCheck,
  PHQALevelKey,
  PHQAResult,
  ScoreValue,
  ST5LevelKey,
  ST5Result,
} from '../types/screening';

export const PHQA_INSTRUCTION =
  'ในช่วง 2 สัปดาห์ที่ผ่านมา รวมวันนี้ คุณมีอาการต่อไปนี้บ่อยเพียงใด';

export const PHQA_OPTIONS: ReadonlyArray<{
  value: ScoreValue;
  label: string;
}> = [
  { value: 0, label: 'ไม่มีเลย' },
  { value: 1, label: 'บางวัน' },
  { value: 2, label: 'มากกว่า 7 วัน' },
  { value: 3, label: 'เกือบทุกวัน' },
];

export const PHQA_QUESTIONS: ReadonlyArray<{
  number: number;
  text: string;
  isSafetySensitive?: boolean;
}> = [
  { number: 1, text: 'รู้สึกซึมเศร้า หงุดหงิด หรือสิ้นหวัง' },
  { number: 2, text: 'เบื่อ ไม่สนใจหรือไม่เพลิดเพลินในการทำสิ่งต่าง ๆ' },
  { number: 3, text: 'นอนหลับยาก หลับไม่สนิท หรือนอนมากเกินไป' },
  { number: 4, text: 'เบื่ออาหาร หรือกินมากเกินไป' },
  { number: 5, text: 'รู้สึกเหนื่อยล้า หรือไม่มีพลัง' },
  { number: 6, text: 'รู้สึกไม่ดีกับตัวเอง คิดว่าตนเองล้มเหลว' },
  { number: 7, text: 'มีปัญหาเรื่องสมาธิ เช่น อ่านหนังสือหรือทำการบ้านได้ยาก' },
  { number: 8, text: 'พูดหรือทำอะไรช้าลง หรือกระสับกระส่ายมากกว่าปกติ' },
  {
    number: 9,
    text: 'คิดว่าถ้าตายไปเสียจะดีกว่า หรือคิดทำร้ายตนเอง',
    isSafetySensitive: true,
  },
];

export const ST5_INSTRUCTION =
  'ในช่วง 2–4 สัปดาห์ที่ผ่านมา คุณมีอาการหรือความรู้สึกต่อไปนี้มากน้อยเพียงใด';

export const ST5_OPTIONS: ReadonlyArray<{
  value: ScoreValue;
  scoreText: string;
  label: string;
}> = [
  { value: 0, scoreText: '0', label: 'ไม่มีเลย / แทบไม่มี' },
  { value: 1, scoreText: '1', label: 'เป็นบางครั้ง' },
  { value: 2, scoreText: '2', label: 'บ่อยครั้ง' },
  { value: 3, scoreText: '3', label: 'เป็นประจำ' },
];

export const ST5_QUESTIONS: ReadonlyArray<{
  number: number;
  text: string;
}> = [
  { number: 1, text: 'มีปัญหาการนอน นอนไม่หลับหรือนอนมาก' },
  { number: 2, text: 'มีสมาธิน้อยลง' },
  { number: 3, text: 'หงุดหงิด กระวนกระวาย หรือว้าวุ่นใจ' },
  { number: 4, text: 'รู้สึกเบื่อ เซ็ง' },
  { number: 5, text: 'ไม่อยากพบปะผู้คน' },
];

export const PHQA_RUBRIC: ReadonlyArray<{
  levelKey: PHQALevelKey;
  rangeLabel: string;
  levelLabel: string;
}> = [
  {
    levelKey: 'none',
    rangeLabel: '0–4',
    levelLabel: 'ไม่มีภาวะซึมเศร้าตามเกณฑ์คัดกรองในแบบฟอร์ม',
  },
  { levelKey: 'mild', rangeLabel: '5–9', levelLabel: 'ระดับเล็กน้อย' },
  { levelKey: 'moderate', rangeLabel: '10–14', levelLabel: 'ระดับปานกลาง' },
  { levelKey: 'moderately_severe', rangeLabel: '15–19', levelLabel: 'ระดับมาก' },
  { levelKey: 'severe', rangeLabel: '20–24', levelLabel: 'ระดับรุนแรง' },
];

export const ST5_RUBRIC: ReadonlyArray<{
  levelKey: ST5LevelKey;
  rangeLabel: string;
  levelLabel: string;
}> = [
  { levelKey: 'low', rangeLabel: '0–4', levelLabel: 'เครียดน้อย' },
  { levelKey: 'moderate', rangeLabel: '5–7', levelLabel: 'เครียดปานกลาง' },
  { levelKey: 'high', rangeLabel: '8–9', levelLabel: 'เครียดมาก' },
  { levelKey: 'highest', rangeLabel: '10–15', levelLabel: 'เครียดมากที่สุด' },
];

export function validateCompleteness(
  phqAAnswers: AnswerSlot[],
  st5Answers: AnswerSlot[]
): CompletenessCheck {
  const missingPhqA: number[] = [];
  const missingSt5: number[] = [];

  for (let i = 0; i < PHQA_QUESTIONS.length; i++) {
    if (phqAAnswers[i] === null || phqAAnswers[i] === undefined) {
      missingPhqA.push(i + 1);
    }
  }

  for (let i = 0; i < ST5_QUESTIONS.length; i++) {
    if (st5Answers[i] === null || st5Answers[i] === undefined) {
      missingSt5.push(i + 1);
    }
  }

  return {
    isComplete: missingPhqA.length === 0 && missingSt5.length === 0,
    missingPhqA,
    missingSt5,
  };
}

export function calculatePHQAResult(answers: ScoreValue[]): PHQAResult {
  if (answers.length !== 9) {
    throw new Error('แบบประเมิน PHQ-A ต้องมีคำตอบครบทั้ง 9 ข้อ');
  }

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
  if (answers.length !== 5) {
    throw new Error('แบบประเมิน ST-5 ต้องมีคำตอบครบทั้ง 5 ข้อ');
  }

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
      nextStep:
        'รักษาสมดุลการเรียน การนอน และกิจกรรมที่ชื่นชอบอย่างสม่ำเสมอ',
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

export function generateAnonymousCode(): string {
  const randomDigits = Math.floor(1000 + Math.random() * 9000);
  return `STD-${randomDigits}`;
}

export function formatThaiDate(isoDate: string): string {
  if (!isoDate) return '-';
  const parts = isoDate.split('-');
  if (parts.length !== 3) return isoDate;
  const year = Number(parts[0]);
  const month = Number(parts[1]);
  const day = Number(parts[2]);
  if (!year || !month || !day) return isoDate;

  const thaiMonths = [
    'ม.ค.',
    'ก.พ.',
    'มี.ค.',
    'เม.ย.',
    'พ.ค.',
    'มิ.ย.',
    'ก.ค.',
    'ส.ค.',
    'ก.ย.',
    'ต.ค.',
    'พ.ย.',
    'ธ.ค.',
  ];
  const beYear = year > 2400 ? year : year + 543;
  return `${day} ${thaiMonths[month - 1]} ${beYear}`;
}
