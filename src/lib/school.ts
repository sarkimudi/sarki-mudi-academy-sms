/** Official school identity from letterhead / logo / fee flyer samples */
export const SCHOOL = {
  name: 'SARKI MUDI ACADEMY',
  nameIslamic: 'SARKI MUDI ACADEMY',
  shortName: 'SMA',
  motto: 'Education For a Brighter Tomorrow',
  tagline: 'Education For a Brighter Tomorrow',
  address: 'Old UK Hostel, Kamba, Dandi Local Government, Kebbi State',
  addressShort: 'Kamba, Kebbi State',
  email: 'sarkimudiacademykamba@gmail.com',
  phones: ['08082436915', '08147491955'],
  phonePrimary: '08082436915',
  bank: {
    accountName: 'YAHAYA ABUBAKAR AND YAHAYA ABDULLAHI',
    bankName: 'Fidelity Bank',
    accountNumber: '6900099570',
  },
  logoPath: '/brand/logo.png',
  logoSmall: '/brand/logo-128.png',
} as const;

/** Report card grade key from official sample */
export const REPORT_GRADE_KEY = [
  { grade: 'A1', range: '75-100', remark: 'Excellent' },
  { grade: 'B2', range: '70-74', remark: 'Very Good' },
  { grade: 'B3', range: '65-69', remark: 'Good' },
  { grade: 'C4', range: '60-64', remark: 'Credit' },
  { grade: 'C5', range: '55-59', remark: 'Credit' },
  { grade: 'C6', range: '50-54', remark: 'Credit' },
  { grade: 'D7', range: '45-49', remark: 'Pass' },
  { grade: 'E8', range: '40-44', remark: 'Fair' },
  { grade: 'F9', range: '0-39', remark: 'Fair' },
] as const;

export function scoreToReportGrade(total: number): { grade: string; remark: string } {
  if (total >= 75) return { grade: 'A1', remark: 'Excellent' };
  if (total >= 70) return { grade: 'B2', remark: 'Very Good' };
  if (total >= 65) return { grade: 'B3', remark: 'Good' };
  if (total >= 60) return { grade: 'C4', remark: 'Credit' };
  if (total >= 55) return { grade: 'C5', remark: 'Credit' };
  if (total >= 50) return { grade: 'C6', remark: 'Credit' };
  if (total >= 45) return { grade: 'D7', remark: 'Pass' };
  if (total >= 40) return { grade: 'E8', remark: 'Fair' };
  return { grade: 'F9', remark: 'Fair' };
}

/** Official report card subject list (sample) */
export const REPORT_SUBJECTS = [
  'English Language',
  'Mathematics',
  'Cultural and Creative Art',
  'Basic Science and Technology',
  'National Values',
  'Islamic Studies',
  'Pre-Vocational Studies',
  'Hausa Language',
] as const;
