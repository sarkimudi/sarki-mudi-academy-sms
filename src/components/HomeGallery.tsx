'use client';

import { useEffect, useMemo, useState } from 'react';
import { BookOpen, Users, Moon, Heart, Trophy, Sparkles } from 'lucide-react';

type PhotoItem = { id: string; title: string; caption?: string; url: string };

type IconSlide = {
  kind: 'icon';
  id: string;
  title: string;
  caption: string;
  icon: string;
  tone: string;
};

type PhotoSlide = {
  kind: 'photo';
  id: string;
  title: string;
  caption?: string;
  url: string;
};

type Slide = IconSlide | PhotoSlide;

const VISIBLE = 6;
const HOLD_MS = 5200;
const TRANSITION_MS = 900;

const FALLBACK = [
  { title: 'Classroom', sub: 'Focused learning', icon: 'BookOpen', tone: 'from-school-green-800 to-school-green-600' },
  { title: 'Assembly', sub: 'Unity & discipline', icon: 'Users', tone: 'from-school-green-900 to-school-green-700' },
  { title: 'Islamiyya', sub: "Qur'an & values", icon: 'Moon', tone: 'from-emerald-900 to-school-green-700' },
  { title: 'Nursery', sub: 'Early years care', icon: 'Heart', tone: 'from-school-green-700 to-emerald-600' },
  { title: 'Sports', sub: 'Healthy bodies', icon: 'Trophy', tone: 'from-amber-800 to-school-green-700' },
  { title: 'Character', sub: 'Knowledge · Freedom', icon: 'Sparkles', tone: 'from-school-green-900 to-slate-800' },
] as const;

const ICON_SLIDES: IconSlide[] = FALLBACK.map((f, i) => ({
  kind: 'icon' as const,
  id: `icon-${i}-${f.title}`,
  title: f.title,
  caption: f.sub,
  icon: f.icon,
  tone: f.tone,
}));

function Icon({ name }: { name: string }) {
  if (name === 'BookOpen') return <BookOpen size={22} />;
  if (name === 'Users') return <Users size={22} />;
  if (name === 'Moon') return <Moon size={22} />;
  if (name === 'Heart') return <Heart size={22} />;
  if (name === 'Trophy') return <Trophy size={22} />;
  return <Sparkles size={22} />;
}

/** Mix uploaded photos with default icons so both appear in the cycle */
function buildPool(photos: PhotoItem[]): Slide[] {
  if (!photos.length) return ICON_SLIDES;

  const photoSlides: PhotoSlide[] = photos.map((p) => ({
    kind: 'photo',
    id: p.id,
    title: p.title,
    caption: p.caption,
    url: p.url,
  }));

  const pool: Slide[] = [];
  const max = Math.max(photoSlides.length, ICON_SLIDES.length);
  for (let i = 0; i < max; i++) {
    if (i < photoSlides.length) pool.push(photoSlides[i]);
    if (i < ICON_SLIDES.length) pool.push(ICON_SLIDES[i]);
  }
  return pool;
}

function slideAt(pool: Slide[], index: number): Slide {
  return pool[((index % pool.length) + pool.length) % pool.length];
}

function SlideFace({ slide }: { slide: Slide }) {
  if (slide.kind === 'photo') {
    return (
      <>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={slide.url} alt={slide.title} className="absolute inset-0 h-full w-full object-cover" />
        <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-black/70 via-black/15 to-transparent" />
        <div className="absolute inset-x-0 bottom-0 p-3 text-white">
          <p className="text-sm font-bold tracking-tight drop-shadow-sm">{slide.title}</p>
          {slide.caption ? (
            <p className="mt-0.5 line-clamp-1 text-[11px] text-white/80">{slide.caption}</p>
          ) : null}
        </div>
      </>
    );
  }

  return (
    <>
      <div className={`absolute inset-0 bg-gradient-to-br ${slide.tone}`} />
      <div
        className="absolute inset-0 opacity-30"
        aria-hidden
        style={{
          backgroundImage:
            'radial-gradient(circle at 20% 20%, rgba(255,255,255,0.25), transparent 45%), radial-gradient(circle at 80% 80%, rgba(255,255,255,0.12), transparent 40%)',
        }}
      />
      <div className="absolute inset-0 flex flex-col items-center justify-center p-4 text-center text-white">
        <div className="mb-2 flex h-11 w-11 items-center justify-center rounded-full bg-white/15 ring-1 ring-white/25 backdrop-blur-sm">
          <Icon name={slide.icon} />
        </div>
        <p className="text-sm font-bold tracking-tight sm:text-base">{slide.title}</p>
        <p className="mt-0.5 text-[11px] text-white/70 sm:text-xs">{slide.caption}</p>
      </div>
    </>
  );
}

function GalleryTile({
  current,
  incoming,
  showIncoming,
  staggerMs,
}: {
  current: Slide;
  incoming: Slide;
  showIncoming: boolean;
  staggerMs: number;
}) {
  const transition = `opacity ${TRANSITION_MS}ms cubic-bezier(0.4, 0, 0.2, 1) ${staggerMs}ms, transform ${TRANSITION_MS + 400}ms cubic-bezier(0.25, 0.1, 0.25, 1) ${staggerMs}ms`;

  return (
    <div className="group relative aspect-[4/3] overflow-hidden rounded-2xl bg-slate-200 shadow-sm ring-1 ring-black/5 transition duration-300 hover:-translate-y-1 hover:shadow-lg">
      <div
        className="absolute inset-0 will-change-transform will-change-opacity"
        style={{
          opacity: showIncoming ? 0 : 1,
          transform: showIncoming ? 'scale(1.08)' : 'scale(1.02)',
          transition,
        }}
      >
        <SlideFace slide={current} />
      </div>
      <div
        className="absolute inset-0 will-change-transform will-change-opacity"
        style={{
          opacity: showIncoming ? 1 : 0,
          transform: showIncoming ? 'scale(1.02)' : 'scale(1.08)',
          transition,
        }}
      >
        <SlideFace slide={incoming} />
      </div>
    </div>
  );
}

export function HomeGallery() {
  const [photos, setPhotos] = useState<PhotoItem[] | null>(null);
  const [offset, setOffset] = useState(0);
  const [showIncoming, setShowIncoming] = useState(false);

  useEffect(() => {
    fetch('/api/gallery')
      .then((r) => r.json())
      .then((d) => setPhotos(Array.isArray(d.items) ? d.items : []))
      .catch(() => setPhotos([]));
  }, []);

  const pool = useMemo(() => (photos === null ? null : buildPool(photos)), [photos]);
  const rotates = !!(pool && pool.length > VISIBLE);

  useEffect(() => {
    if (!rotates || !pool) return;

    let cancelled = false;
    let holdTimer: number;
    let swapTimer: number;

    const tick = () => {
      setShowIncoming(true);
      swapTimer = window.setTimeout(() => {
        if (cancelled) return;
        setOffset((o) => (o + 1) % pool.length);
        setShowIncoming(false);
        holdTimer = window.setTimeout(tick, HOLD_MS);
      }, TRANSITION_MS + 450);
    };

    holdTimer = window.setTimeout(tick, HOLD_MS);
    return () => {
      cancelled = true;
      window.clearTimeout(holdTimer);
      window.clearTimeout(swapTimer);
    };
  }, [rotates, pool]);

  useEffect(() => {
    if (!photos) return;
    photos.forEach((it) => {
      const img = new Image();
      img.src = it.url;
    });
  }, [photos]);

  return (
    <section className="border-t border-slate-100 bg-white py-14 md:py-16">
      <div className="mx-auto max-w-6xl px-4 sm:px-6">
        <div className="mb-9 text-center">
          <p className="text-[11px] font-semibold uppercase tracking-[0.22em] text-school-green">Gallery</p>
          <h2 className="mt-2 text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl">Life at the Academy</h2>
          <p className="mx-auto mt-2 max-w-lg text-sm text-slate-500">
            Learning, values, and community under one roof.
          </p>
        </div>

        {pool === null ? (
          <div className="grid grid-cols-2 gap-3 sm:gap-4 md:grid-cols-3">
            {ICON_SLIDES.map((slide) => (
              <div
                key={slide.id}
                className="relative aspect-[4/3] overflow-hidden rounded-2xl bg-slate-100 shadow-sm ring-1 ring-black/5"
              >
                <SlideFace slide={slide} />
              </div>
            ))}
          </div>
        ) : (
          <div className="grid grid-cols-2 gap-3 sm:gap-4 md:grid-cols-3">
            {Array.from({ length: Math.min(VISIBLE, pool.length) }).map((_, slot) => {
              const current = slideAt(pool, offset + slot);
              const incoming = slideAt(pool, offset + slot + 1);
              const staggerMs = (slot % 3) * 90 + Math.floor(slot / 3) * 70;
              return (
                <GalleryTile
                  key={slot}
                  current={current}
                  incoming={rotates ? incoming : current}
                  showIncoming={rotates ? showIncoming : false}
                  staggerMs={staggerMs}
                />
              );
            })}
          </div>
        )}
      </div>
    </section>
  );
}
