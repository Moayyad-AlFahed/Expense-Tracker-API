import { useGSAP } from '@gsap/react';
import gsap from 'gsap';
import { useEffect, useRef, useState, type ReactNode } from 'react';
import { useTranslation } from 'react-i18next';

gsap.registerPlugin(useGSAP);

const SESSION_KEY = 'expense-tracker-launched';

function shouldPlayLaunch(): boolean {
  try {
    return sessionStorage.getItem(SESSION_KEY) !== '1';
  } catch {
    return true;
  }
}

function markLaunched() {
  try {
    sessionStorage.setItem(SESSION_KEY, '1');
  } catch {
    /* ignore */
  }
}

type LaunchOverlayProps = {
  children: ReactNode;
};

export function LaunchOverlay({ children }: LaunchOverlayProps) {
  const { t } = useTranslation();
  const overlayRef = useRef<HTMLDivElement>(null);
  const iconRef = useRef<HTMLDivElement>(null);
  const sweepRef = useRef<HTMLDivElement>(null);

  const reducedMotion =
    typeof window !== 'undefined' && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  const skip = reducedMotion || !shouldPlayLaunch();
  const [showOverlay, setShowOverlay] = useState(!skip);
  const [isTablet, setIsTablet] = useState(false);

  const finish = () => {
    markLaunched();
    setShowOverlay(false);
  };

  useEffect(() => {
    const mq = window.matchMedia('(min-width: 768px)');
    const update = () => setIsTablet(mq.matches);
    update();
    mq.addEventListener('change', update);
    return () => mq.removeEventListener('change', update);
  }, []);

  useEffect(() => {
    if (!showOverlay || skip) return;
    const failSafe = window.setTimeout(finish, 2800);
    return () => window.clearTimeout(failSafe);
  }, [showOverlay, skip]);

  useGSAP(
    () => {
      if (!showOverlay || skip || !overlayRef.current || !iconRef.current || !sweepRef.current) return;

      const tl = gsap.timeline({ onComplete: finish });

      tl.fromTo(
        iconRef.current,
        { scale: 1, borderRadius: 22 },
        { scale: 1.08, duration: 0.35, ease: 'power2.out' },
      )
        .to(iconRef.current, {
          scale: 0.2,
          opacity: 0,
          duration: 0.45,
          ease: 'power3.in',
        })
        .fromTo(
          sweepRef.current,
          { scale: 0, borderRadius: isTablet ? 16 : 36, opacity: 0 },
          {
            scale: 1,
            opacity: 1,
            duration: 0.65,
            ease: 'power3.out',
          },
          '-=0.15',
        )
        .to(overlayRef.current, { opacity: 0, duration: 0.45, ease: 'power2.inOut' }, '-=0.1');
    },
    { dependencies: [showOverlay, isTablet, skip], scope: overlayRef },
  );

  return (
    <>
      {showOverlay ? (
        <div ref={overlayRef} className="launch-overlay" role="dialog" aria-label={t('appName')}>
          <div className={`launch-device ${isTablet ? 'launch-device--tablet' : ''}`}>
            <div className="launch-screen">
              <div ref={sweepRef} className="launch-sweep" />
              <div ref={iconRef} className="launch-icon" aria-hidden>
                ◆
              </div>
            </div>
          </div>
        </div>
      ) : null}
      <div className="shell">{children}</div>
    </>
  );
}