'use client';
import { cn } from '@/lib/utils';
import { SCHOOL } from '@/lib/school';

interface LogoProps {
  className?: string;
  showText?: boolean;
  size?: 'sm' | 'md' | 'lg' | 'xl';
  variant?: 'dark' | 'light';
  iconOnly?: boolean;
}

const SIZES = {
  sm: { icon: 36, text: 'text-sm' },
  md: { icon: 48, text: 'text-base' },
  lg: { icon: 64, text: 'text-base sm:text-lg' },
  xl: { icon: 96, text: 'text-lg sm:text-xl' },
};

export function Logo({
  className,
  showText = true,
  size = 'md',
  variant = 'dark',
  iconOnly = false,
}: LogoProps) {
  const s = SIZES[size];
  const textColor = variant === 'light' ? 'text-white' : 'text-school-navy-900';
  /* Crest sits on a light disc so it stays visible on dark headers */
  const disc =
    variant === 'light'
      ? 'bg-white shadow-md ring-1 ring-white/80'
      : 'bg-white shadow-sm ring-1 ring-school-navy-100';

  return (
    <div className={cn('flex items-center gap-2.5 sm:gap-3 min-w-0', className)}>
      <span
        className={cn(
          'inline-flex shrink-0 items-center justify-center rounded-full p-1',
          disc
        )}
        style={{ width: s.icon + 8, height: s.icon + 8 }}
      >
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src={SCHOOL.logoSmall}
          alt={SCHOOL.name}
          width={s.icon}
          height={s.icon}
          className="object-contain"
        />
      </span>
      {showText && !iconOnly && (
        <span
          className={cn(
            'font-bold tracking-tight uppercase whitespace-nowrap',
            textColor,
            s.text
          )}
        >
          {SCHOOL.name}
        </span>
      )}
    </div>
  );
}
