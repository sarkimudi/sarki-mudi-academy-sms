/** Client-side fee package persistence (browser). Syncs School Fees page + Settings. */

import { DEFAULT_FEE_STRUCTURES, ISLAMIYYA_FLAT_FEE } from '@/types';
import type { Section, StudentCategory } from '@/types';

export type FeePkg = {
  id: string;
  section: Section;
  classRange: string;
  category: StudentCategory;
  components: { name: string; amount: number }[];
  totalAmount: number;
};

const KEY = 'sma_fee_packages_v1';
const KEY_ISL = 'sma_islamiyya_fee_v1';

export function seedPackages(): FeePkg[] {
  return DEFAULT_FEE_STRUCTURES.map((f, i) => ({
    id: `fp${i}`,
    section: f.section,
    classRange: f.classRange,
    category: f.category,
    components: f.components.map((c) => ({ ...c })),
    totalAmount: f.totalAmount,
  }));
}

export function loadPackages(): FeePkg[] {
  if (typeof window === 'undefined') return seedPackages();
  try {
    const raw = localStorage.getItem(KEY);
    if (!raw) return seedPackages();
    const parsed = JSON.parse(raw) as FeePkg[];
    if (!Array.isArray(parsed) || !parsed.length) return seedPackages();
    return parsed;
  } catch {
    return seedPackages();
  }
}

export function savePackages(packages: FeePkg[]) {
  if (typeof window === 'undefined') return;
  localStorage.setItem(KEY, JSON.stringify(packages));
}

export function loadIslamiyyaFee(): number {
  if (typeof window === 'undefined') return ISLAMIYYA_FLAT_FEE;
  try {
    const raw = localStorage.getItem(KEY_ISL);
    if (raw == null) return ISLAMIYYA_FLAT_FEE;
    const n = Number(raw);
    return Number.isFinite(n) && n >= 0 ? n : ISLAMIYYA_FLAT_FEE;
  } catch {
    return ISLAMIYYA_FLAT_FEE;
  }
}

export function saveIslamiyyaFee(amount: number) {
  if (typeof window === 'undefined') return;
  localStorage.setItem(KEY_ISL, String(amount));
}
