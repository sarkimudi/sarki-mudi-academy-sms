/** Browser helpers for permanent school data API */

export async function loadResource(resource: 'students' | 'classes' | 'fees' | 'settings') {
  const res = await fetch(`/api/school-data?resource=${resource}`);
  if (!res.ok) throw new Error('Failed to load');
  return res.json();
}

export async function saveList(resource: 'students' | 'classes', items: unknown[]) {
  const res = await fetch('/api/school-data', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ resource, items }),
  });
  const data = await res.json();
  if (!res.ok) throw new Error(data.error || 'Save failed');
  return data as { ok: true; backend: string; count: number };
}

export async function saveSingleton(resource: 'fees' | 'settings', data: Record<string, unknown>) {
  const res = await fetch('/api/school-data', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ resource, data }),
  });
  const json = await res.json();
  if (!res.ok) throw new Error(json.error || 'Save failed');
  return json as { ok: true; backend: string };
}
