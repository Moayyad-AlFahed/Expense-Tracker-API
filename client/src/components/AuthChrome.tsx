import type { ReactNode } from 'react';
import { LiquidField } from '../visuals/LiquidField';
import { AmbientBackground } from './AmbientBackground';
import { LocaleControls } from './LocaleControls';
import { SystemHealth } from './SystemHealth';
import { PageTransition } from './PageTransition';

export function AuthChrome({ children }: { children: ReactNode }) {
  return (
    <section className="auth-screen stitch-auth">
      <AmbientBackground />
      <LiquidField />
      <div className="auth-lang">
        <SystemHealth compact />
        <LocaleControls compact />
      </div>
      <div className="auth-screen__inner">
        <PageTransition>
          <div className="auth-panel">{children}</div>
        </PageTransition>
      </div>
    </section>
  );
}