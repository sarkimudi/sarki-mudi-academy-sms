/** Topic-based exam question generator (works offline, no external API key). */

export type QType = 'objective' | 'true_false' | 'essay';

export type GeneratedQ =
  | {
      type: 'objective';
      text: string;
      options: { A: string; B: string; C: string; D: string };
      answer?: string;
    }
  | { type: 'true_false'; text: string; answer?: boolean }
  | { type: 'essay'; text: string; marks: number };

export type TopicDef = {
  id: string;
  label: string;
  subject: string;
  level: 'nursery' | 'primary_lower' | 'primary_upper' | 'islamiyya' | 'general';
};

export const TOPICS: TopicDef[] = [
  { id: 'math_add', label: 'Addition & Subtraction', subject: 'Mathematics', level: 'primary_lower' },
  { id: 'math_mul', label: 'Multiplication & Division', subject: 'Mathematics', level: 'primary_upper' },
  { id: 'math_shapes', label: 'Shapes & Measurement', subject: 'Mathematics', level: 'primary_lower' },
  { id: 'eng_grammar', label: 'Grammar & Sentences', subject: 'English', level: 'primary_lower' },
  { id: 'eng_vocab', label: 'Vocabulary & Spelling', subject: 'English', level: 'primary_lower' },
  { id: 'eng_comp', label: 'Comprehension', subject: 'English', level: 'primary_upper' },
  { id: 'sci_body', label: 'Human Body', subject: 'Basic Science', level: 'primary_lower' },
  { id: 'sci_plants', label: 'Plants & Animals', subject: 'Basic Science', level: 'primary_lower' },
  { id: 'sci_water', label: 'Water, Air & Weather', subject: 'Basic Science', level: 'primary_upper' },
  { id: 'ss_family', label: 'Family & Community', subject: 'Social Studies', level: 'primary_lower' },
  { id: 'ss_nigeria', label: 'Nigeria', subject: 'Social Studies', level: 'primary_upper' },
  { id: 'civic_values', label: 'Good Values & Citizenship', subject: 'Civic Education', level: 'primary_lower' },
  { id: 'hausa_basic', label: 'Hausa Basics', subject: 'Hausa', level: 'primary_lower' },
  { id: 'isl_faith', label: 'Iman & Tawhid', subject: 'Islamic Studies', level: 'islamiyya' },
  { id: 'isl_salah', label: 'Salah', subject: 'Islamic Studies', level: 'islamiyya' },
  { id: 'isl_prophet', label: 'Seerah (Prophet ﷺ)', subject: 'Islamic Studies', level: 'islamiyya' },
  { id: 'isl_quran', label: 'Qur’an & Tajweed', subject: 'Islamic Studies', level: 'islamiyya' },
  { id: 'isl_akhlaq', label: 'Akhlaq (Good Character)', subject: 'Islamic Studies', level: 'islamiyya' },
  { id: 'gen_health', label: 'Health & Hygiene', subject: 'Health Education', level: 'general' },
  { id: 'gen_safety', label: 'Safety at Home & School', subject: 'Health Education', level: 'general' },
];

function pick<T>(arr: T[], n: number, seed: number): T[] {
  if (arr.length === 0) return [];
  const out: T[] = [];
  const used = new Set<number>();
  let s = seed;
  for (let i = 0; i < n && used.size < arr.length; i++) {
    s = (s * 1103515245 + 12345) >>> 0;
    let idx = s % arr.length;
    let guard = 0;
    while (used.has(idx) && guard < arr.length + 5) {
      s = (s * 1103515245 + 12345) >>> 0;
      idx = s % arr.length;
      guard++;
    }
    used.add(idx);
    out.push(arr[idx]);
  }
  return out;
}

function shuffleOpts(
  correct: string,
  wrong: string[],
  seed: number
): { options: { A: string; B: string; C: string; D: string }; answer: string } {
  const all = [correct, ...wrong.slice(0, 3)];
  while (all.length < 4) all.push('—');
  // Fisher-yates with seed
  let s = seed;
  for (let i = all.length - 1; i > 0; i--) {
    s = (s * 1103515245 + 12345) >>> 0;
    const j = s % (i + 1);
    [all[i], all[j]] = [all[j], all[i]];
  }
  const letters = ['A', 'B', 'C', 'D'] as const;
  const options = { A: all[0], B: all[1], C: all[2], D: all[3] };
  const answer = letters[all.indexOf(correct)] || 'A';
  return { options, answer };
}

type BankItem =
  | { kind: 'obj'; text: string; correct: string; wrong: string[] }
  | { kind: 'tf'; text: string; answer: boolean }
  | { kind: 'essay'; text: string; marks: number };

const BANK: Record<string, BankItem[]> = {
  math_add: [
    { kind: 'obj', text: 'What is 7 + 5?', correct: '12', wrong: ['11', '13', '10'] },
    { kind: 'obj', text: 'What is 15 − 8?', correct: '7', wrong: ['6', '8', '9'] },
    { kind: 'obj', text: 'What is 9 + 6?', correct: '15', wrong: ['14', '16', '13'] },
    { kind: 'obj', text: 'What is 20 − 9?', correct: '11', wrong: ['10', '12', '19'] },
    { kind: 'obj', text: 'What is 4 + 8 + 3?', correct: '15', wrong: ['14', '16', '13'] },
    { kind: 'tf', text: '10 + 5 is equal to 15.', answer: true },
    { kind: 'tf', text: '12 − 4 is equal to 9.', answer: false },
    { kind: 'essay', text: 'Write any three addition sums that give the answer 10.', marks: 6 },
    { kind: 'essay', text: 'Explain how you subtract 8 from 20. Show your working.', marks: 5 },
  ],
  math_mul: [
    { kind: 'obj', text: 'What is 6 × 4?', correct: '24', wrong: ['20', '22', '28'] },
    { kind: 'obj', text: 'What is 36 ÷ 6?', correct: '6', wrong: ['5', '7', '8'] },
    { kind: 'obj', text: 'What is 9 × 3?', correct: '27', wrong: ['24', '30', '21'] },
    { kind: 'obj', text: 'What is 45 ÷ 5?', correct: '9', wrong: ['8', '10', '7'] },
    { kind: 'tf', text: '5 × 5 = 25.', answer: true },
    { kind: 'tf', text: '8 × 2 = 18.', answer: false },
    { kind: 'essay', text: 'List the first five multiples of 4.', marks: 5 },
    { kind: 'essay', text: 'A teacher has 24 books to share equally among 6 pupils. How many does each get? Show working.', marks: 6 },
  ],
  math_shapes: [
    { kind: 'obj', text: 'A shape with 3 sides is called a:', correct: 'Triangle', wrong: ['Square', 'Circle', 'Rectangle'] },
    { kind: 'obj', text: 'A shape with 4 equal sides is a:', correct: 'Square', wrong: ['Triangle', 'Circle', 'Oval'] },
    { kind: 'obj', text: 'How many sides does a rectangle have?', correct: '4', wrong: ['3', '5', '6'] },
    { kind: 'tf', text: 'A circle has no corners.', answer: true },
    { kind: 'tf', text: 'A triangle has four sides.', answer: false },
    { kind: 'essay', text: 'Name four shapes you can see in the classroom and where you see them.', marks: 8 },
  ],
  eng_grammar: [
    { kind: 'obj', text: 'Choose the correct verb: She ____ to school every day.', correct: 'goes', wrong: ['go', 'going', 'gone'] },
    { kind: 'obj', text: 'Which word is a noun?', correct: 'Teacher', wrong: ['Run', 'Quickly', 'Happy'] },
    { kind: 'obj', text: 'The plural of “child” is:', correct: 'Children', wrong: ['Childs', 'Childes', 'Childrens'] },
    { kind: 'tf', text: '“Is” is used with singular subjects.', answer: true },
    { kind: 'tf', text: '“They is happy” is correct English.', answer: false },
    { kind: 'essay', text: 'Write five sentences about your school using correct capital letters and full stops.', marks: 10 },
  ],
  eng_vocab: [
    { kind: 'obj', text: 'The opposite of “hot” is:', correct: 'Cold', wrong: ['Warm', 'Big', 'Fast'] },
    { kind: 'obj', text: 'A person who teaches is a:', correct: 'Teacher', wrong: ['Driver', 'Farmer', 'Cook'] },
    { kind: 'obj', text: 'Which word means “very big”?', correct: 'Huge', wrong: ['Tiny', 'Quiet', 'Slow'] },
    { kind: 'tf', text: '“Beautiful” means nice to look at.', answer: true },
    { kind: 'essay', text: 'Write the meanings of: honest, polite, brave.', marks: 6 },
  ],
  eng_comp: [
    { kind: 'obj', text: 'A story usually has a beginning, middle and:', correct: 'End', wrong: ['Title only', 'Author', 'Picture'] },
    { kind: 'tf', text: 'The main character is the most important person in a story.', answer: true },
    { kind: 'essay', text: 'Read a short passage your teacher gives you and answer: Who is the story about? What happened?', marks: 10 },
    { kind: 'essay', text: 'Write a short story (6–8 sentences) about helping a friend.', marks: 10 },
  ],
  sci_body: [
    { kind: 'obj', text: 'We see with our:', correct: 'Eyes', wrong: ['Ears', 'Nose', 'Mouth'] },
    { kind: 'obj', text: 'The heart pumps:', correct: 'Blood', wrong: ['Air', 'Water', 'Food'] },
    { kind: 'obj', text: 'We smell with our:', correct: 'Nose', wrong: ['Eyes', 'Ears', 'Hands'] },
    { kind: 'tf', text: 'Bones support the body.', answer: true },
    { kind: 'tf', text: 'We have only one lung.', answer: false },
    { kind: 'essay', text: 'Name five parts of the body and say what each does.', marks: 10 },
  ],
  sci_plants: [
    { kind: 'obj', text: 'Plants need ____ to grow.', correct: 'Water and sunlight', wrong: ['Only stones', 'Only plastic', 'Darkness only'] },
    { kind: 'obj', text: 'The green part of a plant that makes food is the:', correct: 'Leaf', wrong: ['Root', 'Flower', 'Seed'] },
    { kind: 'tf', text: 'Roots take water from the soil.', answer: true },
    { kind: 'tf', text: 'Animals are plants.', answer: false },
    { kind: 'essay', text: 'Describe the life cycle of a plant from seed to adult plant.', marks: 8 },
  ],
  sci_water: [
    { kind: 'obj', text: 'Rain comes from:', correct: 'Clouds', wrong: ['The ground only', 'The moon', 'Fire'] },
    { kind: 'obj', text: 'We should drink ____ water.', correct: 'Clean', wrong: ['Dirty', 'Salty only', 'Oil'] },
    { kind: 'tf', text: 'Air is all around us.', answer: true },
    { kind: 'essay', text: 'Explain why we boil or treat water before drinking it.', marks: 6 },
  ],
  ss_family: [
    { kind: 'obj', text: 'Your mother’s mother is your:', correct: 'Grandmother', wrong: ['Aunt', 'Sister', 'Cousin'] },
    { kind: 'obj', text: 'People who live near you are your:', correct: 'Neighbours', wrong: ['Teachers only', 'Animals', 'Books'] },
    { kind: 'tf', text: 'A family helps and cares for one another.', answer: true },
    { kind: 'essay', text: 'Write about three ways you help at home.', marks: 6 },
  ],
  ss_nigeria: [
    { kind: 'obj', text: 'The capital of Nigeria is:', correct: 'Abuja', wrong: ['Lagos', 'Kano', 'Port Harcourt'] },
    { kind: 'obj', text: 'Nigeria’s colours are green and:', correct: 'White', wrong: ['Red', 'Blue', 'Yellow'] },
    { kind: 'tf', text: 'Nigeria is in Africa.', answer: true },
    { kind: 'tf', text: 'Kebbi State is outside Nigeria.', answer: false },
    { kind: 'essay', text: 'Name your state and write two things you like about your community.', marks: 8 },
  ],
  civic_values: [
    { kind: 'obj', text: 'Saying “please” and “thank you” shows you are:', correct: 'Polite', wrong: ['Rude', 'Lazy', 'Angry'] },
    { kind: 'obj', text: 'Taking what is not yours is:', correct: 'Wrong', wrong: ['Good', 'Funny', 'Smart'] },
    { kind: 'tf', text: 'We should respect our teachers and elders.', answer: true },
    { kind: 'essay', text: 'Explain three good habits every pupil should have in school.', marks: 9 },
  ],
  hausa_basic: [
    { kind: 'obj', text: '“Sannu” is used to say:', correct: 'Hello / greeting', wrong: ['Goodbye only', 'Thank you only', 'Sorry only'] },
    { kind: 'obj', text: '“Na gode” means:', correct: 'Thank you', wrong: ['Come here', 'Sit down', 'Stand up'] },
    { kind: 'tf', text: 'Hausa is spoken in many parts of Northern Nigeria.', answer: true },
    { kind: 'essay', text: 'Write five Hausa words you know and their meaning in English.', marks: 10 },
  ],
  isl_faith: [
    { kind: 'obj', text: 'Tawhid means belief in:', correct: 'One God (Allah)', wrong: ['Many gods', 'No God', 'Angels only'] },
    { kind: 'obj', text: 'The first pillar of Islam is:', correct: 'Shahadah', wrong: ['Zakah', 'Hajj', 'Sawm'] },
    { kind: 'tf', text: 'Muslims believe Allah is One.', answer: true },
    { kind: 'essay', text: 'Write the meaning of the Shahadah in simple words.', marks: 6 },
  ],
  isl_salah: [
    { kind: 'obj', text: 'Muslims pray ____ times a day.', correct: 'Five', wrong: ['Three', 'Four', 'Seven'] },
    { kind: 'obj', text: 'The prayer at dawn is called:', correct: 'Fajr', wrong: ['Maghrib', 'Isha', 'Asr'] },
    { kind: 'tf', text: 'We face the Qiblah when praying.', answer: true },
    { kind: 'tf', text: 'Wudu is not needed before Salah.', answer: false },
    { kind: 'essay', text: 'List the five daily prayers in order.', marks: 5 },
  ],
  isl_prophet: [
    { kind: 'obj', text: 'The last Prophet of Allah is:', correct: 'Muhammad ﷺ', wrong: ['Isa (AS) only', 'Musa (AS) only', 'Ibrahim (AS) only'] },
    { kind: 'obj', text: 'The Prophet ﷺ was born in:', correct: 'Makkah', wrong: ['Madinah', 'Jerusalem', 'Egypt'] },
    { kind: 'tf', text: 'The Prophet ﷺ taught kindness and honesty.', answer: true },
    { kind: 'essay', text: 'Write three lessons we learn from the life of the Prophet ﷺ.', marks: 9 },
  ],
  isl_quran: [
    { kind: 'obj', text: 'The holy book of Muslims is the:', correct: 'Qur’an', wrong: ['Injil only', 'Tawrah only', 'Newspaper'] },
    { kind: 'obj', text: 'The first Surah of the Qur’an is:', correct: 'Al-Fatihah', wrong: ['An-Nas', 'Al-Ikhlas', 'Al-Kawthar'] },
    { kind: 'tf', text: 'We should handle the Qur’an with respect.', answer: true },
    { kind: 'essay', text: 'Why is learning the Qur’an important for a Muslim child?', marks: 8 },
  ],
  isl_akhlaq: [
    { kind: 'obj', text: 'Being honest means:', correct: 'Telling the truth', wrong: ['Lying', 'Stealing', 'Cheating'] },
    { kind: 'tf', text: 'Islam teaches us to be kind to parents.', answer: true },
    { kind: 'tf', text: 'Mocking others is good character.', answer: false },
    { kind: 'essay', text: 'Describe three examples of good akhlaq at school.', marks: 9 },
  ],
  gen_health: [
    { kind: 'obj', text: 'We should wash our hands:', correct: 'Before eating', wrong: ['Never', 'Only once a year', 'Only at night'] },
    { kind: 'tf', text: 'Brushing teeth helps prevent tooth decay.', answer: true },
    { kind: 'essay', text: 'List five ways to keep your body clean and healthy.', marks: 10 },
  ],
  gen_safety: [
    { kind: 'obj', text: 'If you see a stranger offering sweets, you should:', correct: 'Tell a teacher or parent', wrong: ['Go with them', 'Take the sweets quietly', 'Hide'] },
    { kind: 'tf', text: 'Playing near a busy road is safe.', answer: false },
    { kind: 'essay', text: 'Write four safety rules for pupils at school.', marks: 8 },
  ],
};

export function generateQuestions(opts: {
  topicId: string;
  types: QType[];
  count: number;
  customTopic?: string;
}): GeneratedQ[] {
  const { topicId, types, count, customTopic } = opts;
  const seed = Date.now() % 100000;
  let bank = BANK[topicId] || [];

  // Custom topic: synthesise simple questions from the phrase
  if (customTopic && customTopic.trim()) {
    const t = customTopic.trim();
    bank = [
      {
        kind: 'obj',
        text: `Which of the following best relates to “${t}”?`,
        correct: `A correct fact about ${t}`,
        wrong: [`Something unrelated to ${t}`, `A wrong idea about ${t}`, `None of these`],
      },
      {
        kind: 'obj',
        text: `Complete: One important point about ${t} is ____.`,
        correct: 'It is useful to learn',
        wrong: ['It has no meaning', 'It should be ignored', 'It is only for adults'],
      },
      { kind: 'tf', text: `${t} is a topic pupils can study in class.`, answer: true },
      { kind: 'tf', text: `There is nothing useful to learn about ${t}.`, answer: false },
      {
        kind: 'essay',
        text: `Explain what you know about “${t}” in your own words. Give at least three points.`,
        marks: 10,
      },
      {
        kind: 'essay',
        text: `Why is learning about “${t}” important for pupils?`,
        marks: 8,
      },
      ...bank,
    ];
  }

  if (bank.length === 0) {
    bank = [
      {
        kind: 'obj',
        text: 'Choose the correct answer for this topic.',
        correct: 'Correct option',
        wrong: ['Wrong 1', 'Wrong 2', 'Wrong 3'],
      },
      { kind: 'tf', text: 'This statement about the topic is true.', answer: true },
      { kind: 'essay', text: 'Write what you know about this topic.', marks: 8 },
    ];
  }

  const filtered = bank.filter((b) => {
    if (b.kind === 'obj') return types.includes('objective');
    if (b.kind === 'tf') return types.includes('true_false');
    if (b.kind === 'essay') return types.includes('essay');
    return false;
  });

  const pool = filtered.length ? filtered : bank;
  const selected = pick(pool, Math.min(Math.max(1, count), 20), seed);

  return selected.map((item, i) => {
    if (item.kind === 'obj') {
      const { options, answer } = shuffleOpts(item.correct, item.wrong, seed + i * 17);
      return { type: 'objective' as const, text: item.text, options, answer };
    }
    if (item.kind === 'tf') {
      return { type: 'true_false' as const, text: item.text, answer: item.answer };
    }
    return { type: 'essay' as const, text: item.text, marks: item.marks };
  });
}
