'use client';

import { initialsFromName } from '@/lib/photo-store';

interface Props {
  name: string;
  photoUrl?: string | null;
  size?: number;
  className?: string;
}

export function ProfileAvatar({ name, photoUrl, size = 40, className = '' }: Props) {
  const initials = initialsFromName(name);
  if (photoUrl) {
    return (
      // eslint-disable-next-line @next/next/no-img-element
      <img
        src={photoUrl}
        alt={name}
        width={size}
        height={size}
        className={`rounded-full object-cover shrink-0 ${className}`}
        style={{ width: size, height: size }}
      />
    );
  }
  return (
    <div
      className={`rounded-full bg-school-navy text-amber-300 flex items-center justify-center font-bold shrink-0 ${className}`}
      style={{ width: size, height: size, fontSize: Math.max(11, size * 0.32) }}
      aria-label={name}
    >
      {initials}
    </div>
  );
}
