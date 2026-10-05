import type { Section } from '@/types';

/**
 * Class naming
 * Conventional: Pre-Nursery, Nursery 1–3, Basic 1–5 (streams e.g. Basic 3A allowed as free text)
 * Islamiyya mirrors levels (not Junior/Senior):
 *   Hanan     = Pre-Nursery
 *   Rauda     = Nursery
 *   Ibtidaiyya = Basic (Primary level)
 * Arabic names and A/B streams are allowed when adding classes.
 */

export const CONVENTIONAL_CLASSES = [
  'Pre-Nursery',
  'Nursery 1',
  'Nursery 2',
  'Nursery 3',
  'Basic 1',
  'Basic 2',
  'Basic 3',
  'Basic 4',
  'Basic 5',
] as const;

/** Suggested Islamiyya class names (levels parallel to conventional) */
export const ISLAMIYYA_CLASSES = [
  'Hanan',
  'Hanan A',
  'Hanan B',
  'Rauda 1',
  'Rauda 2',
  'Rauda 3',
  'Rauda A',
  'Rauda B',
  'Ibtidaiyya 1',
  'Ibtidaiyya 2',
  'Ibtidaiyya 3',
  'Ibtidaiyya 4',
  'Ibtidaiyya 5',
  'Ibtidaiyya A',
  'Ibtidaiyya B',
] as const;

/** Fee / pricing band labels for Islamiyya (by level family) */
export const ISLAMIYYA_FEE_BANDS = ['Hanan', 'Rauda', 'Ibtidaiyya'] as const;

export function classesForSection(section: Section | 'all'): string[] {
  if (section === 'conventional') return [...CONVENTIONAL_CLASSES];
  if (section === 'islamiyya') return [...ISLAMIYYA_CLASSES];
  return [...CONVENTIONAL_CLASSES, ...ISLAMIYYA_CLASSES];
}

/** Map free-text / Arabic-friendly class name to level family */
export function islamiyyaLevelFamily(name: string): 'hanan' | 'rauda' | 'ibtidaiyya' | 'other' {
  const n = name.trim().toLowerCase();
  if (n.includes('hanan') || n.includes('pre-nursery') || n.includes('pre nursery')) return 'hanan';
  if (n.includes('rauda') || n.includes('nursery')) return 'rauda';
  if (n.includes('ibtidai') || n.includes('basic') || n.includes('primary')) return 'ibtidaiyya';
  return 'other';
}

export function conventionalLevelFamily(name: string): 'pre_nursery' | 'nursery' | 'basic' | 'other' {
  const n = name.trim().toLowerCase();
  if (n.includes('pre-nursery') || n.includes('pre nursery') || n === 'pre-nursery') return 'pre_nursery';
  if (n.includes('nursery')) return 'nursery';
  if (n.includes('basic') || n.includes('primary')) return 'basic';
  return 'other';
}
