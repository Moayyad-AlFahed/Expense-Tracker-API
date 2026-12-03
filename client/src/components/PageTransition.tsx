import { useGSAP } from '@gsap/react';
import gsap from 'gsap';
import { useRef, type ReactNode } from 'react';
import { useLocation } from 'react-router-dom';

gsap.registerPlugin(useGSAP);

type PageTransitionProps = {
  children: ReactNode;
  className?: string;
};

export function PageTransition({ children, className }: PageTransitionProps) {
  const ref = useRef<HTMLDivElement>(null);
  const location = useLocation();

  useGSAP(
    () => {
      const el = ref.current;
      if (!el) return;
      const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
      if (reduced) {
        gsap.set(el, { opacity: 1, y: 0 });
        return;
      }
      gsap.fromTo(
        el,
        { opacity: 0, y: 14 },
        { opacity: 1, y: 0, duration: 0.45, ease: 'power2.out' },
      );
      const stats = el.querySelectorAll('.stat strong');
      if (stats.length) {
        gsap.from(stats, {
          opacity: 0,
          y: 8,
          duration: 0.4,
          stagger: 0.08,
          ease: 'power2.out',
          delay: 0.1,
        });
      }
      const meters = el.querySelectorAll('.meter-fill');
      if (meters.length) {
        gsap.from(meters, {
          scaleX: 0,
          duration: 0.65,
          ease: 'power2.out',
          stagger: 0.06,
          delay: 0.12,
          transformOrigin: document.documentElement.dir === 'rtl' ? 'right' : 'left',
        });
      }
      const rows = el.querySelectorAll('.data-list > li');
      if (rows.length) {
        gsap.from(rows, {
          opacity: 0,
          y: 6,
          duration: 0.35,
          stagger: 0.04,
          ease: 'power2.out',
          delay: 0.08,
        });
      }
    },
    { dependencies: [location.pathname], scope: ref },
  );

  return (
    <div ref={ref} className={className}>
      {children}
    </div>
  );
}