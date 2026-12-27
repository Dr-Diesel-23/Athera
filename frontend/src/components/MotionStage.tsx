import { useEffect, useRef, type ReactNode } from 'react';
import { motion, useReducedMotion } from 'framer-motion';

export function MotionStage({ children }: { children: ReactNode }) {
  const ref = useRef<HTMLDivElement>(null);
  const reduced = useReducedMotion();
  useEffect(() => {
    const root = ref.current;
    if (!root || reduced || !('IntersectionObserver' in window)) return;
    const elements = Array.from(root.querySelectorAll<HTMLElement>('section, [data-motion-reveal]'));
    const observer = new IntersectionObserver(entries => {
      entries.forEach(entry => {
        if (entry.isIntersecting) {
          (entry.target as HTMLElement).dataset.reveal = 'shown';
          observer.unobserve(entry.target);
        }
      });
    }, { threshold: 0.06 });
    elements.forEach(el => {
      // Leave the first viewport visible immediately, including keyboard targets.
      if (el.getBoundingClientRect().top > window.innerHeight + 40) {
        el.dataset.reveal = 'pending';
        observer.observe(el);
      }
    });
    const onFocus = (event: FocusEvent) => {
      const target = event.target as HTMLElement;
      const pending = target.closest<HTMLElement>('[data-reveal="pending"]');
      if (pending) { pending.dataset.reveal = 'shown'; observer.unobserve(pending); }
    };
    root.addEventListener('focusin', onFocus);
    return () => {
      observer.disconnect();
      root.removeEventListener('focusin', onFocus);
      elements.forEach(el => delete el.dataset.reveal);
    };
  }, [reduced]);
  return (
    <motion.div ref={ref}
      initial={reduced ? false : { opacity: 0, clipPath: 'inset(0 0 5% 0)' }}
      animate={{ opacity: 1, clipPath: 'inset(0 0 0% 0)' }}
      exit={{ opacity: 0 }}
      transition={{ duration: 0.42, ease: [0.22, 1, 0.36, 1] }}
    >{children}</motion.div>
  );
}
