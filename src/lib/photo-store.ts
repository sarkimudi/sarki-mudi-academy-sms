/** In-memory profile photo URLs. Production: store on student/staff/parent docs in Firestore. */

const photos: Record<string, string> = {};

export const photoStore = {
  get(personKey: string): string | null {
    return photos[personKey] || null;
  },
  set(personKey: string, url: string) {
    photos[personKey] = url;
    return url;
  },
  remove(personKey: string) {
    delete photos[personKey];
  },
  all() {
    return { ...photos };
  },
};

/** Initials from full name */
export function initialsFromName(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (!parts.length) return '?';
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
}
