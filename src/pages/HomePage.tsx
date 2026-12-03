import { useTranslation } from 'react-i18next';
import { Leaf, Search, Sparkles, ChefHat } from 'lucide-react';
import { IngredientWorkbench } from '../components/IngredientWorkbench';

const DAILY_WASTE_TIPS = [
  'Wilting herbs? Chop them up and freeze them in an ice cube tray with a little cooking oil.',
  'Stale bread makes crisp homemade croutons or quick breadcrumbs in a warm pan.',
  'Overripe bananas peel and freeze well for 5-minute pancakes or oatmeal.',
  'Save vegetable ends and onion skins in a freezer bag to simmer into free broth later.',
];

export function HomePage() {
  const { t } = useTranslation();
  const dayIndex = new Date().getDate() % DAILY_WASTE_TIPS.length;
  const tipOfTheDay = DAILY_WASTE_TIPS[dayIndex];

  return (
    <div className="mx-auto flex max-w-3xl flex-col gap-10">
      <section aria-labelledby="home-heading" className="text-center">
        <p className="mx-auto mb-3 inline-flex items-center gap-2 rounded-full bg-[var(--accent-soft)] px-4 py-1.5 text-sm font-semibold text-[var(--accent-soft-text)]">
          <Leaf className="h-4 w-4" aria-hidden="true" />
          {t('home.badge')}
        </p>

        <h1
          id="home-heading"
          className="m-0 text-3xl font-bold text-[var(--text-primary)] sm:text-5xl"
        >
          {t('home.heading')}
        </h1>

        <p className="mx-auto mt-4 max-w-xl text-base text-[var(--text-secondary)] sm:text-lg">
          {t('home.subheading')}
        </p>
      </section>

      <IngredientWorkbench showCta />

      <section aria-labelledby="how-it-works-heading">
        <h2
          id="how-it-works-heading"
          className="mb-4 text-center text-2xl font-bold text-[var(--text-primary)]"
        >
          {t('home.howItWorks')}
        </h2>
        <ol className="m-0 grid list-none gap-4 p-0 sm:grid-cols-3">
          <li className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-5">
            <div className="mb-3 inline-flex h-10 w-10 items-center justify-center rounded-xl bg-[var(--accent-soft)] text-[var(--accent-soft-text)]">
              <Search className="h-5 w-5" aria-hidden="true" />
            </div>
            <h3 className="m-0 text-lg font-bold text-[var(--text-primary)]">
              {t('home.step1Title')}
            </h3>
            <p className="mt-2 mb-0 text-sm text-[var(--text-secondary)]">
              {t('home.step1Body')}
            </p>
          </li>

          <li className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-5">
            <div className="mb-3 inline-flex h-10 w-10 items-center justify-center rounded-xl bg-[var(--accent-soft)] text-[var(--accent-soft-text)]">
              <Sparkles className="h-5 w-5" aria-hidden="true" />
            </div>
            <h3 className="m-0 text-lg font-bold text-[var(--text-primary)]">
              {t('home.step2Title')}
            </h3>
            <p className="mt-2 mb-0 text-sm text-[var(--text-secondary)]">
              {t('home.step2Body')}
            </p>
          </li>

          <li className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-5">
            <div className="mb-3 inline-flex h-10 w-10 items-center justify-center rounded-xl bg-[var(--accent-soft)] text-[var(--accent-soft-text)]">
              <ChefHat className="h-5 w-5" aria-hidden="true" />
            </div>
            <h3 className="m-0 text-lg font-bold text-[var(--text-primary)]">
              {t('home.step3Title')}
            </h3>
            <p className="mt-2 mb-0 text-sm text-[var(--text-secondary)]">
              {t('home.step3Body')}
            </p>
          </li>
        </ol>
      </section>

      <aside
        aria-label="Food waste saving tip"
        className="flex items-start gap-4 rounded-2xl border border-[var(--border-subtle)] bg-[var(--accent-warm-soft)] p-5 text-[var(--accent-warm-text)]"
      >
        <Leaf className="mt-0.5 h-6 w-6 shrink-0" aria-hidden="true" />
        <div>
          <p className="m-0 text-sm font-bold uppercase tracking-wide">
            {t('home.wasteTipLabel')}
          </p>
          <p className="mt-1 mb-0 text-base text-[var(--text-primary)]">
            {tipOfTheDay}
          </p>
        </div>
      </aside>
    </div>
  );
}
