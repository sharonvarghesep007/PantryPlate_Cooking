import React, { useEffect, useId, useRef, useState } from 'react';
import { NavLink, Link, useLocation } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import {
  Sun,
  Moon,
  UtensilsCrossed,
  ChevronDown,
  Globe,
  Heart,
  ShoppingBasket,
  ArrowLeftRight,
  PlusCircle,
  User,
} from 'lucide-react';
import { useTheme } from '../context/ThemeContext';

export function Layout({ children }: { children: React.ReactNode }) {
  const { theme, toggleTheme } = useTheme();
  const { t, i18n } = useTranslation();
  const location = useLocation();

  const [menuOpen, setMenuOpen] = useState(false);
  const menuRef = useRef<HTMLDivElement>(null);
  const menuBtnRef = useRef<HTMLButtonElement>(null);
  const menuPanelId = useId();

  const currentLang = i18n.language.startsWith('es') ? 'es' : 'en';

  const navItems = [
    { to: '/', label: t('nav.home') },
    { to: '/recipes', label: t('nav.recipes') },
    { to: '/plan', label: t('nav.plan') },
    { to: '/community', label: t('nav.community') },
  ];

  const menuLinks = [
    { to: '/favorites', label: t('nav.favorites'), icon: Heart },
    { to: '/shopping-list', label: t('nav.shoppingList'), icon: ShoppingBasket },
    { to: '/substitutions', label: t('nav.substitutions'), icon: ArrowLeftRight },
    { to: '/recipes/new', label: t('nav.shareRecipe'), icon: PlusCircle },
    { to: '/account', label: t('nav.account'), icon: User },
  ];

  useEffect(() => {
    setMenuOpen(false);
  }, [location.pathname]);

  useEffect(() => {
    if (!menuOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setMenuOpen(false);
        menuBtnRef.current?.focus();
      }
    };
    const onPointerDown = (e: MouseEvent) => {
      if (menuRef.current && !menuRef.current.contains(e.target as Node)) {
        setMenuOpen(false);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('mousedown', onPointerDown);
    return () => {
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('mousedown', onPointerDown);
    };
  }, [menuOpen]);

  const toggleLanguage = () => {
    void i18n.changeLanguage(currentLang === 'en' ? 'es' : 'en');
  };

  return (
    <div className="flex min-h-screen flex-col bg-[var(--bg-canvas)] text-[var(--text-primary)]">
      <a href="#main-content" className="skip-link">
        {t('skipToMain')}
      </a>

      <header className="border-b border-[var(--border-subtle)] bg-[var(--bg-surface)]">
        <div className="mx-auto flex max-w-5xl flex-wrap items-center justify-between gap-2.5 px-4 py-3 sm:px-6">
          <Link
            to="/"
            className="inline-flex min-h-[44px] items-center gap-2.5 rounded-xl px-1 text-xl font-bold text-[var(--text-primary)] no-underline"
          >
            <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-[var(--accent-primary)] text-[var(--accent-primary-text)]">
              <UtensilsCrossed className="h-5 w-5" aria-hidden="true" />
            </span>
            <span className="font-display tracking-tight">{t('brand')}</span>
          </Link>

          <div className="flex items-center gap-2 md:order-3">
            {/* Secondary Kitchen Menu (Favorites, Shopping list, Substitutions, Share, Account) */}
            <div ref={menuRef} className="relative">
              <button
                ref={menuBtnRef}
                type="button"
                aria-expanded={menuOpen}
                aria-controls={menuPanelId}
                onClick={() => setMenuOpen((o) => !o)}
                className="inline-flex min-h-[44px] items-center justify-center gap-1.5 rounded-xl border border-[var(--border-strong)] bg-[var(--bg-elevated)] px-3 text-sm font-semibold text-[var(--text-primary)] transition-colors hover:bg-[var(--bg-subtle)]"
              >
                <span>{t('nav.kitchenMenu')}</span>
                <ChevronDown
                  className={`h-4 w-4 transition-transform ${menuOpen ? 'rotate-180' : ''}`}
                  aria-hidden="true"
                />
              </button>

              {menuOpen && (
                <div
                  id={menuPanelId}
                  className="absolute right-0 z-30 mt-2 w-56 rounded-2xl border border-[var(--border-strong)] bg-[var(--bg-surface)] p-2 shadow-lg"
                >
                  <ul className="m-0 flex list-none flex-col gap-1 p-0">
                    {menuLinks.map((item) => {
                      const Icon = item.icon;
                      return (
                        <li key={item.to}>
                          <NavLink
                            to={item.to}
                            className={({ isActive }) =>
                              [
                                'flex min-h-[44px] items-center gap-2.5 rounded-xl px-3 py-2 text-sm font-semibold no-underline transition-colors',
                                isActive
                                  ? 'bg-[var(--accent-soft)] text-[var(--accent-soft-text)]'
                                  : 'text-[var(--text-primary)] hover:bg-[var(--bg-subtle)]',
                              ].join(' ')
                            }
                          >
                            <Icon className="h-4 w-4 shrink-0" aria-hidden="true" />
                            <span>{item.label}</span>
                          </NavLink>
                        </li>
                      );
                    })}
                  </ul>
                </div>
              )}
            </div>

            <button
              type="button"
              onClick={toggleLanguage}
              aria-label={`${t('language.currentShort')} — ${t('language.switchLabel')}`}
              className="inline-flex min-h-[44px] min-w-[44px] items-center justify-center gap-1.5 rounded-xl border border-[var(--border-strong)] bg-[var(--bg-elevated)] px-2.5 text-sm font-bold text-[var(--text-primary)] transition-colors hover:bg-[var(--bg-subtle)]"
            >
              <Globe className="h-4 w-4" aria-hidden="true" />
              <span>{t('language.currentShort')}</span>
            </button>

            <button
              type="button"
              onClick={toggleTheme}
              aria-label={
                theme === 'light' ? t('theme.switchToDark') : t('theme.switchToLight')
              }
              aria-pressed={theme === 'dark'}
              className="inline-flex min-h-[44px] min-w-[44px] items-center justify-center gap-2 rounded-xl border border-[var(--border-strong)] bg-[var(--bg-elevated)] px-3 text-sm font-semibold text-[var(--text-primary)] transition-colors hover:bg-[var(--bg-subtle)]"
            >
              {theme === 'light' ? (
                <>
                  <Moon className="h-4 w-4" aria-hidden="true" />
                  <span className="hidden sm:inline">{t('theme.dark')}</span>
                </>
              ) : (
                <>
                  <Sun className="h-4 w-4" aria-hidden="true" />
                  <span className="hidden sm:inline">{t('theme.light')}</span>
                </>
              )}
            </button>
          </div>

          <nav aria-label="Main navigation" className="w-full md:order-2 md:w-auto">
            <ul className="m-0 grid list-none grid-cols-4 gap-1.5 p-0 md:flex md:items-center md:gap-1.5">
              {navItems.map((item) => (
                <li key={item.to}>
                  <NavLink
                    to={item.to}
                    end={item.to === '/'}
                    className={({ isActive }) =>
                      [
                        'flex min-h-[44px] items-center justify-center rounded-xl px-2 py-2 text-center text-sm font-semibold no-underline transition-colors sm:px-3.5 sm:text-base',
                        isActive
                          ? 'bg-[var(--accent-primary)] text-[var(--accent-primary-text)]'
                          : 'text-[var(--text-secondary)] hover:bg-[var(--bg-subtle)] hover:text-[var(--text-primary)]',
                      ].join(' ')
                    }
                  >
                    {item.label}
                  </NavLink>
                </li>
              ))}
            </ul>
          </nav>
        </div>
      </header>

      <main
        id="main-content"
        tabIndex={-1}
        className="mx-auto w-full max-w-5xl flex-1 px-4 py-8 sm:px-6 sm:py-10"
      >
        {children}
      </main>

      <footer className="border-t border-[var(--border-subtle)] bg-[var(--bg-surface)]">
        <div className="mx-auto flex max-w-5xl flex-col gap-2 px-4 py-6 text-sm text-[var(--text-secondary)] sm:flex-row sm:items-center sm:justify-between sm:px-6">
          <p className="m-0 font-medium text-[var(--text-primary)]">
            {t('footer.tagline')}
          </p>
          <p className="m-0">{t('footer.note')}</p>
        </div>
      </footer>
    </div>
  );
}
