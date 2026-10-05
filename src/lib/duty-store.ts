/**
 * Duty roster
 * Conventional (Mon–Fri): 1 teacher + topic + 1 prefect per day
 * Islamiyya (Sat–Wed): 1 teacher for the whole week, no prefect
 */

import type { DutyAssignment, DutySettings, DutyStatus, Section, DutyKind } from '@/types';
import { DEFAULT_DUTY_SETTINGS } from '@/types';
import {
  listDocuments,
  addDocument,
  updateDocument,
  deleteDocument,
  getSingleton,
  saveSingleton,
} from '@/lib/school-data';

const WORKING: Record<Section, number[]> = {
  conventional: [1, 2, 3, 4, 5], // Mon–Fri
  islamiyya: [6, 0, 1, 2, 3], // Sat–Wed
};

/** Default assembly / duty topics (rotate by weekday index) — from school sample */
export const DEFAULT_DUTY_TOPICS = [
  'Tauheed',
  "Qur'anic Recitation",
  'Sports',
  'Islamic Quiz',
  'Current Affairs',
  'Jolly Phonics',
  'Spelling Bee',
  'Quiz',
  'Debate',
];

export function isWorkingDay(section: Section, dateStr: string): boolean {
  const d = new Date(dateStr + 'T12:00:00');
  return WORKING[section].includes(d.getDay());
}

export function eachDate(from: string, to: string): string[] {
  const out: string[] = [];
  const a = new Date(from + 'T12:00:00');
  const b = new Date(to + 'T12:00:00');
  if (a > b) return out;
  for (let d = new Date(a); d <= b; d.setDate(d.getDate() + 1)) {
    out.push(d.toISOString().slice(0, 10));
  }
  return out;
}

/** Islamiyya week starts Saturday */
function weekKeyIslamiyya(dateStr: string): string {
  const d = new Date(dateStr + 'T12:00:00');
  const day = d.getDay(); // 0 Sun … 6 Sat
  // Go back to Saturday of this week
  const back = day === 6 ? 0 : day + 1;
  const sat = new Date(d);
  sat.setDate(d.getDate() - back);
  return sat.toISOString().slice(0, 10);
}

function asAssignment(r: Record<string, unknown>): DutyAssignment {
  return {
    id: String(r.id),
    date: String(r.date),
    section: r.section as Section,
    kind: r.kind as DutyKind,
    participantId: String(r.participantId),
    participantName: String(r.participantName),
    roleLabel: r.roleLabel ? String(r.roleLabel) : undefined,
    status: (r.status as DutyStatus) || 'scheduled',
    notes: r.notes ? String(r.notes) : undefined,
    replacedById: r.replacedById ? String(r.replacedById) : undefined,
    replacedByName: r.replacedByName ? String(r.replacedByName) : undefined,
    createdBy: String(r.createdBy || ''),
    createdAt: String(r.createdAt || ''),
    updatedAt: r.updatedAt ? String(r.updatedAt) : undefined,
  };
}

async function loadAll(): Promise<DutyAssignment[]> {
  const rows = await listDocuments('duty');
  return rows.map(asAssignment);
}

type Meta = {
  settings: DutySettings;
  assemblyTopics: Record<string, string>;
};

async function loadMeta(): Promise<Meta> {
  const data = await getSingleton('duty_settings');
  const settings = {
    ...DEFAULT_DUTY_SETTINGS,
    ...((data?.settings as Partial<DutySettings>) || {}),
  };
  const assemblyTopics = (data?.assemblyTopics as Record<string, string>) || {};
  return { settings, assemblyTopics };
}

async function saveMeta(meta: Meta) {
  await saveSingleton('duty_settings', {
    settings: meta.settings,
    assemblyTopics: meta.assemblyTopics,
  });
}

function topicKey(date: string, section: Section) {
  return `${date}|${section}`;
}

function countRecent(list: DutyAssignment[], participantId: string, beforeDate: string): number {
  return list.filter(
    (a) => a.participantId === participantId && a.date < beforeDate && a.status !== 'cancelled'
  ).length;
}

export const dutyStore = {
  async getSettings(): Promise<DutySettings> {
    const m = await loadMeta();
    return m.settings;
  },

  async updateSettings(patch: Partial<DutySettings>) {
    const m = await loadMeta();
    m.settings = { ...m.settings, ...patch };
    await saveMeta(m);
    return m.settings;
  },

  async getAssemblyTopic(date: string, section: Section): Promise<string> {
    const m = await loadMeta();
    return m.assemblyTopics[topicKey(date, section)] || '';
  },

  async setAssemblyTopic(date: string, section: Section, topic: string) {
    const m = await loadMeta();
    const key = topicKey(date, section);
    if (topic.trim()) m.assemblyTopics[key] = topic.trim();
    else delete m.assemblyTopics[key];
    await saveMeta(m);
    return m.assemblyTopics[key] || '';
  },

  async list(filter?: {
    date?: string;
    section?: Section;
    kind?: DutyKind;
    from?: string;
    to?: string;
  }) {
    let list = await loadAll();
    if (filter?.date) list = list.filter((a) => a.date === filter.date);
    if (filter?.section) list = list.filter((a) => a.section === filter.section);
    if (filter?.kind) list = list.filter((a) => a.kind === filter.kind);
    if (filter?.from) list = list.filter((a) => a.date >= filter.from!);
    if (filter?.to) list = list.filter((a) => a.date <= filter.to!);
    return list.sort((a, b) => a.date.localeCompare(b.date) || a.kind.localeCompare(b.kind));
  },

  async getById(id: string) {
    const list = await loadAll();
    return list.find((a) => a.id === id) || null;
  },

  async add(input: Omit<DutyAssignment, 'id' | 'createdAt'> & { id?: string }) {
    const id = input.id || `d${Date.now()}${Math.random().toString(36).slice(2, 6)}`;
    const row: DutyAssignment = {
      ...input,
      id,
      createdAt: new Date().toISOString(),
    };
    await addDocument('duty', row as unknown as Record<string, unknown>);
    return row;
  },

  async update(id: string, patch: Partial<DutyAssignment>) {
    try {
      const result = await updateDocument('duty', id, patch as unknown as Record<string, unknown>);
      return { assignment: asAssignment(result.item) };
    } catch {
      return { error: 'Not found' as const };
    }
  },

  async setStatus(id: string, status: DutyStatus, note?: string) {
    const cur = await this.getById(id);
    return this.update(id, { status, notes: note ?? cur?.notes });
  },

  async replace(id: string, newParticipantId: string, newParticipantName: string, by: string) {
    const cur = await this.getById(id);
    if (!cur) return { error: 'Not found' as const };
    return this.update(id, {
      status: 'replaced',
      replacedById: newParticipantId,
      replacedByName: newParticipantName,
      notes: `Replaced by ${newParticipantName} (${by})`,
    });
  },

  async clearAll() {
    const list = await loadAll();
    for (const a of list) {
      await deleteDocument('duty', a.id);
    }
    return { cleared: true };
  },

  /** Manual set: 1 teacher + topic (+ optional prefect for Conventional). */
  async setTeam(
    date: string,
    section: Section,
    createdBy: string,
    teachers: { id: string; name: string }[],
    topic: string,
    prefect?: { id: string; name: string } | null
  ) {
    const all = await loadAll();
    const toRemove = all.filter(
      (a) => a.date === date && a.section === section && a.status === 'scheduled'
    );
    for (const a of toRemove) await deleteDocument('duty', a.id);

    const created: DutyAssignment[] = [];
    const teacher = teachers[0];
    if (teacher) {
      created.push(
        await this.add({
          date,
          section,
          kind: 'staff',
          participantId: teacher.id,
          participantName: teacher.name || teacher.id,
          roleLabel: 'Duty teacher',
          status: 'scheduled',
          notes: topic ? topic : undefined,
          createdBy,
        })
      );
    }
    if (topic) await this.setAssemblyTopic(date, section, topic);

    if (section === 'conventional' && prefect?.id) {
      created.push(
        await this.add({
          date,
          section,
          kind: 'student',
          participantId: prefect.id,
          participantName: prefect.name || prefect.id,
          roleLabel: 'Prefect',
          status: 'scheduled',
          createdBy,
        })
      );
    }

    return { created, count: created.length };
  },

  async generateDay(
    date: string,
    section: Section,
    createdBy: string,
    staffPool: { id: string; name: string }[],
    studentPool: { id: string; name: string }[],
    opts?: { topic?: string; teacherIndex?: number }
  ) {
    if (!isWorkingDay(section, date)) {
      return { created: [] as DutyAssignment[], count: 0, skipped: true };
    }

    const s = (await loadMeta()).settings;
    const all = await loadAll();
    const staff = staffPool.filter((st) => !s.excludedStaffIds.includes(st.id));
    const students = studentPool.filter((st) => !s.excludedStudentIds.includes(st.id));

    const toRemove = all.filter(
      (a) => a.date === date && a.section === section && a.status === 'scheduled'
    );
    for (const a of toRemove) {
      await deleteDocument('duty', a.id);
    }

    const remaining = all.filter((a) => !toRemove.find((r) => r.id === a.id));

    const pickLeast = <T extends { id: string }>(pool: T[], n: number) => {
      const ranked = [...pool].sort(
        (a, b) =>
          countRecent(remaining, a.id, date) - countRecent(remaining, b.id, date) ||
          a.id.localeCompare(b.id)
      );
      return ranked.slice(0, Math.max(0, n));
    };

    const created: DutyAssignment[] = [];

    if (section === 'islamiyya') {
      const wk = weekKeyIslamiyya(date);
      const weekStaff = remaining.filter(
        (a) =>
          a.section === 'islamiyya' &&
          a.kind === 'staff' &&
          a.status !== 'cancelled' &&
          weekKeyIslamiyya(a.date) === wk
      );
      let chosen = weekStaff[0]
        ? { id: weekStaff[0].participantId, name: weekStaff[0].participantName }
        : pickLeast(staff, 1)[0];

      if (chosen) {
        created.push(
          await this.add({
            date,
            section,
            kind: 'staff',
            participantId: chosen.id,
            participantName: chosen.name || chosen.id,
            roleLabel: 'Duty teacher',
            status: 'scheduled',
            createdBy,
          })
        );
      }
      return { created, count: created.length, skipped: false };
    }

    // Conventional: 1 teacher + 1 prefect
    let teacher: { id: string; name: string } | undefined;
    if (opts?.teacherIndex != null && staff.length > 0) {
      teacher = staff[opts.teacherIndex % staff.length];
    } else {
      teacher = pickLeast(staff, 1)[0];
    }

    const dayIdx = new Date(date + 'T12:00:00').getDay();
    const topic =
      opts?.topic ||
      (await this.getAssemblyTopic(date, section)) ||
      DEFAULT_DUTY_TOPICS[(dayIdx + Math.floor(new Date(date + 'T12:00:00').getTime() / 86400000)) % DEFAULT_DUTY_TOPICS.length];

    if (teacher) {
      created.push(
        await this.add({
          date,
          section,
          kind: 'staff',
          participantId: teacher.id,
          participantName: teacher.name || teacher.id,
          roleLabel: 'Duty teacher',
          status: 'scheduled',
          notes: topic || undefined,
          createdBy,
        })
      );
      if (topic) await this.setAssemblyTopic(date, section, topic);
    }

    const stuPick = pickLeast(students, 1);
    for (const p of stuPick) {
      created.push(
        await this.add({
          date,
          section,
          kind: 'student',
          participantId: p.id,
          participantName: p.name || p.id,
          roleLabel: 'Prefect',
          status: 'scheduled',
          createdBy,
        })
      );
    }

    return { created, count: created.length, skipped: false };
  },

  async generateRange(
    from: string,
    to: string,
    section: Section,
    createdBy: string,
    staffPool: { id: string; name: string }[],
    studentPool: { id: string; name: string }[]
  ) {
    const dates = eachDate(from, to);
    let total = 0;
    let days = 0;
    let skipped = 0;

    if (section === 'islamiyya') {
      const weeks = new Map<string, string[]>();
      for (const date of dates) {
        if (!isWorkingDay(section, date)) {
          skipped++;
          continue;
        }
        const wk = weekKeyIslamiyya(date);
        if (!weeks.has(wk)) weeks.set(wk, []);
        weeks.get(wk)!.push(date);
      }
      const s = (await loadMeta()).settings;
      const staff = staffPool.filter((st) => !s.excludedStaffIds.includes(st.id));
      let ti = 0;
      for (const [, weekDates] of Array.from(weeks.entries()).sort((a, b) => a[0].localeCompare(b[0]))) {
        if (staff.length === 0) break;
        const teacher = staff[ti % staff.length];
        ti++;
        for (const date of weekDates) {
          const all = await loadAll();
          const toRemove = all.filter(
            (a) => a.date === date && a.section === section && a.status === 'scheduled'
          );
          for (const a of toRemove) await deleteDocument('duty', a.id);
          await this.add({
            date,
            section,
            kind: 'staff',
            participantId: teacher.id,
            participantName: teacher.name || teacher.id,
            roleLabel: 'Duty teacher',
            status: 'scheduled',
            createdBy,
          });
          total += 1;
          days++;
        }
      }
      return { count: total, days, skipped };
    }

    // Conventional: rotate one teacher per working day + topic + prefect
    let ti = 0;
    let topicI = 0;
    for (const date of dates) {
      if (!isWorkingDay(section, date)) {
        skipped++;
        continue;
      }
      const topic = DEFAULT_DUTY_TOPICS[topicI % DEFAULT_DUTY_TOPICS.length];
      topicI++;
      const r = await this.generateDay(date, section, createdBy, staffPool, studentPool, {
        topic,
        teacherIndex: ti,
      });
      ti++;
      if (r.skipped) skipped++;
      else {
        days++;
        total += r.count;
      }
    }
    return { count: total, days, skipped };
  },

  async forParticipant(participantId: string, from: string, to: string) {
    const list = await this.list({ from, to });
    return list.filter(
      (a) => a.participantId === participantId || a.replacedById === participantId
    );
  },
};
