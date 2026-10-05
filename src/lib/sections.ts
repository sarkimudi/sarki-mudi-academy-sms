import type { Section, SectionSchedule, EnrollmentMode } from '@/types';

/** Default schedules — admins can override (weather / seasonal) */
export const DEFAULT_SCHEDULES: Record<Section, SectionSchedule> = {
  conventional: {
    section: 'conventional',
    label: 'Conventional Section',
    workingDays: [1, 2, 3, 4, 5],
    dayStart: '07:00',
    dayEnd: '14:00',
    assemblyTime: '07:45',
    preClassActivity: { name: "Qur'an Muraja'a", start: '08:00', end: '08:20' },
    classStart: '08:20',
    classEnd: '14:00',
    notes: "Assembly 7:45 · Muraja'a 8:00–8:20 · Lessons from 8:20 · Day ends 2:00pm",
  },
  islamiyya: {
    section: 'islamiyya',
    label: 'Islamiyya Section',
    workingDays: [1, 2, 3, 4, 5],
    dayStart: '14:30',
    dayEnd: '18:00',
    classStart: '15:00',
    classEnd: '18:00',
    weekendOverride: {
      workingDays: [6, 0],
      dayStart: '12:00',
      dayEnd: '18:00',
      classStart: '12:00',
      classEnd: '18:00',
    },
    notes:
      'Weekdays: open 2:30pm, classes from 3:00pm to 6:00pm · Weekends: 12:00pm–6:00pm. Closing time may be adjusted (e.g. 5:40pm) for weather.',
  },
};

export const DAY_NAMES = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];

export function formatWorkingDays(days: number[]): string {
  return days.map((d) => DAY_NAMES[d].slice(0, 3)).join(', ');
}

export function enrollmentMode(sections: Section[]): EnrollmentMode {
  const hasC = sections.includes('conventional');
  const hasI = sections.includes('islamiyya');
  if (hasC && hasI) return 'both';
  if (hasI) return 'islamiyya_only';
  return 'conventional_only';
}

export function sectionLabel(s: Section): string {
  return s === 'conventional' ? 'Conventional' : 'Islamiyya';
}

/**
 * Infer section from staff / management ID patterns.
 * HMC / HM/C → conventional · HMI / HM/I → islamiyya
 * Also /C/ or /I/ path segments.
 */
export function parseIdSection(userId: string): Section | undefined {
  const u = userId.toUpperCase().replace(/\s+/g, '');
  if (!u) return undefined;

  // Explicit management prefixes
  if (/\/HMC(\/|$)/.test(u) || u.includes('/HM/C') || u.endsWith('/HM/C') || u === 'SMA/HM/C') {
    return 'conventional';
  }
  if (/\/HMI(\/|$)/.test(u) || u.includes('/HM/I') || u.endsWith('/HM/I') || u === 'SMA/HM/I') {
    return 'islamiyya';
  }

  // Generic path segment
  if (u.includes('/C/') || /\/C$/.test(u)) return 'conventional';
  if (u.includes('/I/') || /\/I$/.test(u)) return 'islamiyya';

  return undefined;
}
