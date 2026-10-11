/** Nursery exam question model — print-first, matches sample paper layouts */

export type NurseryQType =
  | 'short_answer'
  | 'list'
  | 'multipart'
  | 'letter_grid'
  | 'number_grid'
  | 'fill_missing'
  | 'match'
  | 'count_objects'
  | 'drawing'
  | 'copy_sentence'
  | 'fill_blank'
  | 'true_false'
  | 'tracing'
  | 'oral'
  | 'writing_lines';

export type NurseryShape = 'triangle' | 'circle' | 'square' | 'rectangle' | 'ball';

export type NurseryQuestion = {
  id: string;
  type: NurseryQType;
  prompt: string;
  count?: number;
  parts?: { label: string; text: string; count?: number }[];
  gridLabel?: string;
  gridRows?: number;
  gridCols?: number;
  numberFrom?: number;
  numberTo?: number;
  sequence?: string[];
  leftItems?: string[];
  rightItems?: string[];
  objectRows?: { shape: NurseryShape; count: number }[];
  modelText?: string;
  traceText?: string;
  answerLines?: number;
  drawSpace?: 'sm' | 'md' | 'lg';
};

export type NurseryExamPaperData = {
  subject: string;
  className: string;
  sectionLabel: string;
  session: string;
  term: string;
  date: string;
  duration: string;
  instructions: string;
  questions: NurseryQuestion[];
};

export const NURSERY_Q_TYPE_META: {
  type: NurseryQType;
  label: string;
  hint: string;
}[] = [
  { type: 'short_answer', label: 'Short answer', hint: 'Define / explain with blank lines' },
  { type: 'list', label: 'List items', hint: 'Mention N things → 1. 2. 3.' },
  { type: 'multipart', label: 'Parts (a)(b)', hint: 'One question with sub-parts' },
  { type: 'letter_grid', label: 'Letter grid', hint: 'Write A–Z in boxes' },
  { type: 'number_grid', label: 'Number grid', hint: 'Write 1–50 in boxes' },
  { type: 'fill_missing', label: 'Fill missing numbers', hint: '10 … 13 … 16 …' },
  { type: 'match', label: 'Match columns', hint: 'Numbers ↔ words' },
  { type: 'count_objects', label: 'Count objects', hint: 'Shapes + write the number' },
  { type: 'drawing', label: 'Drawing', hint: 'Draw a ball and color it' },
  { type: 'copy_sentence', label: 'Copy sentence', hint: 'Model text + rewrite lines' },
  { type: 'fill_blank', label: 'Fill in blanks', hint: 'My name is ……' },
  { type: 'true_false', label: 'True / False', hint: 'Statement + True/False boxes' },
  { type: 'tracing', label: 'Tracing letters', hint: 'Dashed Aa Bb Cc' },
  { type: 'oral', label: 'Oral / Rhyme', hint: 'Sing / say (no written answer)' },
  { type: 'writing_lines', label: 'Writing lines', hint: 'Ruled lines for free writing' },
];

export function newNurseryQuestion(type: NurseryQType): NurseryQuestion {
  const id = `nq_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;
  const base: NurseryQuestion = { id, type, prompt: '' };
  switch (type) {
    case 'short_answer':
      return { ...base, prompt: '', answerLines: 4 };
    case 'list':
      return { ...base, prompt: 'Mention 3 …', count: 3 };
    case 'multipart':
      return {
        ...base,
        prompt: '',
        parts: [
          { label: 'a', text: '', count: 0 },
          { label: 'b', text: '', count: 3 },
        ],
      };
    case 'letter_grid':
      return { ...base, prompt: 'Write capital and small letters A–Z', gridRows: 5, gridCols: 5 };
    case 'number_grid':
      return {
        ...base,
        prompt: 'Write figures 1 – 50',
        numberFrom: 1,
        numberTo: 50,
        gridRows: 5,
        gridCols: 10,
      };
    case 'fill_missing':
      return { ...base, prompt: 'Fill in the missing numbers', sequence: ['10', '', '13', '', '16', '', '19', ''] };
    case 'match':
      return {
        ...base,
        prompt: 'Match the numbers to their names',
        leftItems: ['10', '8', '9', '7', '5', '6'],
        rightItems: ['six', 'five', 'seven', 'eight', 'nine', 'ten'],
      };
    case 'count_objects':
      return {
        ...base,
        prompt: 'Count the objects and write the number',
        objectRows: [
          { shape: 'triangle', count: 3 },
          { shape: 'circle', count: 5 },
          { shape: 'square', count: 2 },
        ],
      };
    case 'drawing':
      return { ...base, prompt: 'Draw a ball and color it.', drawSpace: 'md' };
    case 'copy_sentence':
      return {
        ...base,
        prompt: 'Re-write the following sentence',
        modelText: 'I have a bag and pen',
        answerLines: 4,
      };
    case 'fill_blank':
      return { ...base, prompt: 'My name is ______' };
    case 'true_false':
      return { ...base, prompt: 'Family consists of father, mother and their children.' };
    case 'tracing':
      return { ...base, prompt: 'Trace capital and small letters', traceText: 'Aa  Bb  Cc  Dd' };
    case 'oral':
      return { ...base, prompt: 'Seven days in a week', answerLines: 1 };
    case 'writing_lines':
      return { ...base, prompt: 'Practice writing', answerLines: 6 };
    default:
      return base;
  }
}

export const EMPTY_NURSERY_PAPER: NurseryExamPaperData = {
  subject: 'General knowledge',
  className: 'Nursery 1',
  sectionLabel: 'Nursery',
  session: '2025/2026 Session',
  term: 'Second',
  date: '',
  duration: '1 Hour 30 Minutes',
  instructions: 'Answer All Questions',
  questions: [],
};
