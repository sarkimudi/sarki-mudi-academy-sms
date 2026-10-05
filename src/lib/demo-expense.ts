/** Known seed/demo expense rows — never treat as real school data */

const DEMO_DESCRIPTIONS = new Set([
  'classroom chalk and markers',
  'generator fuel',
]);

const DEMO_IDS = new Set(['e1', 'e2']);

export function isDemoExpense(e: {
  id?: string;
  description?: string;
  amount?: number;
  vendor?: string;
  recordedBy?: string;
  date?: string;
}): boolean {
  const id = String(e.id || '').trim().toLowerCase();
  if (DEMO_IDS.has(id)) return true;

  const desc = String(e.description || '').trim().toLowerCase();
  if (DEMO_DESCRIPTIONS.has(desc)) return true;

  // Exact old seed pairs
  if (desc.includes('classroom chalk') && Number(e.amount) === 15000) return true;
  if (desc.includes('generator fuel') && Number(e.amount) === 45000) return true;
  if (String(e.vendor || '').toLowerCase() === 'local stationers' && desc.includes('chalk')) return true;

  return false;
}
