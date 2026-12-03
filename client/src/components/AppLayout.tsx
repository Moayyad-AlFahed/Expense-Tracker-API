import { useCallback, useState } from 'react';
import { NavLink, Outlet } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { useAuth } from '../auth/AuthContext';
import { searchShortcutLabel } from '../lib/platform';
import { AmbientBackground } from './AmbientBackground';
import {
  ExpenseSearchPalette,
  useExpenseSearchShortcut,
} from './ExpenseSearchPalette';
import { LocaleControls } from './LocaleControls';
import { MaterialIcon } from './MaterialIcon';
import { PageTransition } from './PageTransition';
import { SystemHealth } from './SystemHealth';

const links = [
  { to: '/', labelKey: 'nav.dashboard', icon: 'dashboard', end: true },
  { to: '/expenses', labelKey: 'nav.expenses', icon: 'receipt_long' },
  { to: '/reports', labelKey: 'nav.reports', icon: 'bar_chart' },
  { to: '/budgets', labelKey: 'nav.budgets', icon: 'monitoring' },
  { to: '/categories', labelKey: 'nav.categories', icon: 'category' },
  { to: '/profile', labelKey: 'nav.profile', icon: 'tune' },
] as const;

export function AppLayout() {
  const { user, signOut } = useAuth();
  const { t } = useTranslation();
  const [searchOpen, setSearchOpen] = useState(false);
  const toggleSearch = useCallback(() => setSearchOpen((v) => !v), []);
  const openSearch = useCallback(() => setSearchOpen(true), []);
  const closeSearch = useCallback(() => setSearchOpen(false), []);

  useExpenseSearchShortcut(toggleSearch);

  return (
    <div className="stitch-app">
      <AmbientBackground />
      <aside className="stitch-sidebar">
        <div className="stitch-sidebar__top">
          <div className="stitch-brand">
            <div className="stitch-brand__icon">
              <MaterialIcon name="query_stats" />
            </div>
            <div className="stitch-brand__text">
              <span className="stitch-brand__title">{t('appName')}</span>
              <span className="stitch-brand__tag">{t('appTagline')}</span>
            </div>
          </div>
          <p className="stitch-sidebar__section">{t('nav.section')}</p>
          <nav className="stitch-nav" aria-label={t('appName')}>
            {links.map((l) => (
              <NavLink
                key={l.to}
                to={l.to}
                end={'end' in l ? l.end : false}
                className={({ isActive }) =>
                  `stitch-nav__link${isActive ? ' stitch-nav__link--active' : ''}`
                }
              >
                <MaterialIcon name={l.icon} className="stitch-nav__icon" />
                <span className="stitch-nav__label">{t(l.labelKey)}</span>
              </NavLink>
            ))}
          </nav>
        </div>
        <div className="stitch-sidebar__foot">
          <SystemHealth />
        </div>
      </aside>

      <div className="stitch-main">
        <header className="stitch-header">
          <div className="stitch-header__actions">
            <div className="stitch-header__cluster stitch-header__cluster--account">
              <div className="stitch-user">
                <span className="stitch-user__avatar" aria-hidden>
                  {user?.username?.slice(0, 1).toUpperCase()}
                </span>
                <span className="stitch-user__name">{user?.username}</span>
              </div>
              <span className="stitch-header__divider" aria-hidden />
              <button
                type="button"
                className="icon-btn icon-btn--header"
                onClick={() => void signOut()}
                aria-label={t('actions.signOut')}
                title={t('actions.signOut')}
              >
                <MaterialIcon name="logout" />
              </button>
            </div>
            <div
              className="stitch-header__cluster stitch-header__cluster--tools"
              role="group"
              aria-label={t('shell.toolbar')}
            >
              <button
                type="button"
                className="icon-btn icon-btn--header"
                onClick={openSearch}
                aria-label={t('searchPalette.openShortcut')}
                title={`${t('searchPalette.openShortcut')} (${searchShortcutLabel()})`}
              >
                <MaterialIcon name="search" />
              </button>
              <LocaleControls header />
            </div>
            <SystemHealth compact />
          </div>
        </header>
        <main className="stitch-content">
          <PageTransition className="page-outlet">
            <Outlet />
          </PageTransition>
        </main>
      </div>
      <ExpenseSearchPalette open={searchOpen} onClose={closeSearch} />
    </div>
  );
}