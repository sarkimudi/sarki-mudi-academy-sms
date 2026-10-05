'use client';

import { useEffect } from 'react';

/**
 * Observes elements with class "reveal" and adds "is-visible" when they
 * enter the viewport. Works on scroll and on dynamically mounted content
 * (portal pages). Respects prefers-reduced-motion.
 */
export function ScrollReveal() {
  useEffect(() => {
    if (typeof window === 'undefined') return;

    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (reduced) {
      document.querySelectorAll('.reveal').forEach((el) => el.classList.add('is-visible'));
      return;
    }

    const io = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            entry.target.classList.add('is-visible');
            io.unobserve(entry.target);
          }
        });
      },
      /* Fire when ~20% visible, with bottom inset so motion starts mid-scroll */
      { threshold: 0.18, rootMargin: '0px 0px -12% 0px' }
    );

    const watch = () => {
      document.querySelectorAll('.reveal:not(.is-visible)').forEach((el) => io.observe(el));
    };

    watch();

    const mo = new MutationObserver(() => watch());
    mo.observe(document.body, { childList: true, subtree: true });

    return () => {
      io.disconnect();
      mo.disconnect();
    };
  }, []);

  return null;
}
