/** Helpers for saving exam papers to the school archive */

export async function saveExamDraft(item: {
  id?: string;
  kind: 'primary' | 'nursery' | 'islamiyya';
  subject: string;
  className: string;
  session?: string;
  term?: string;
  duration?: string;
  instructions?: string;
  totalMarks?: number;
  sectionLabel?: string;
  stream?: 'conventional' | 'islamiyya';
  payload: Record<string, unknown>;
}): Promise<{ ok: boolean; id?: string; error?: string }> {
  const res = await fetch('/api/exam-papers', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ action: 'save', item }),
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) return { ok: false, error: data.error || 'Save failed' };
  return { ok: true, id: data.item?.id };
}

export async function submitExamForReview(id: string): Promise<{ ok: boolean; error?: string }> {
  const res = await fetch('/api/exam-papers', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ action: 'submit', id }),
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) return { ok: false, error: data.error || 'Submit failed' };
  return { ok: true };
}
