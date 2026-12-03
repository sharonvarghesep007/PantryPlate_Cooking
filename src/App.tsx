import { Suspense, lazy } from 'react';
import { BrowserRouter, Routes, Route } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { ThemeProvider } from './context/ThemeContext';
import { KitchenProvider } from './context/KitchenContext';
import { AuthProvider } from './context/AuthContext';
import { FavoritesProvider } from './context/FavoritesContext';
import { Layout } from './components/Layout';
import { HomePage } from './pages/HomePage';
import { RecipesPage } from './pages/RecipesPage';
import { RecipeDetailPage } from './pages/RecipeDetailPage';

const CommunityPage = lazy(() =>
  import('./pages/CommunityPage').then((m) => ({ default: m.CommunityPage }))
);
const AccountPage = lazy(() =>
  import('./pages/AccountPage').then((m) => ({ default: m.AccountPage }))
);
const FavoritesPage = lazy(() =>
  import('./pages/FavoritesPage').then((m) => ({ default: m.FavoritesPage }))
);
const SubstitutionsPage = lazy(() =>
  import('./pages/SubstitutionsPage').then((m) => ({ default: m.SubstitutionsPage }))
);
const ShoppingListPage = lazy(() =>
  import('./pages/ShoppingListPage').then((m) => ({ default: m.ShoppingListPage }))
);

function RouteShell({ titleKey, bodyKey }: { titleKey: string; bodyKey: string }) {
  const { t } = useTranslation();
  return (
    <section className="mx-auto max-w-2xl rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-8 text-center">
      <h1 className="m-0 text-3xl font-bold text-[var(--text-primary)]">{t(titleKey)}</h1>
      <p className="mt-3 mb-0 text-base text-[var(--text-secondary)]">{t(bodyKey)}</p>
    </section>
  );
}

function PageFallback() {
  const { t } = useTranslation();
  return (
    <p className="py-12 text-center text-base text-[var(--text-secondary)]">
      {t('comingSoon.loading')}
    </p>
  );
}

export function App() {
  return (
    <ThemeProvider>
      <KitchenProvider>
        <AuthProvider>
          <FavoritesProvider>
            <BrowserRouter>
              <Layout>
                <Suspense fallback={<PageFallback />}>
                  <Routes>
                    <Route path="/" element={<HomePage />} />
                    <Route path="/recipes" element={<RecipesPage />} />
                    <Route path="/recipes/:slug" element={<RecipeDetailPage />} />
                    <Route
                      path="/recipes/new"
                      element={
                        <RouteShell
                          titleKey="comingSoon.shareRecipeTitle"
                          bodyKey="comingSoon.shareRecipeBody"
                        />
                      }
                    />
                    <Route
                      path="/plan"
                      element={
                        <RouteShell
                          titleKey="comingSoon.planTitle"
                          bodyKey="comingSoon.planBody"
                        />
                      }
                    />
                    <Route path="/favorites" element={<FavoritesPage />} />
                    <Route path="/shopping-list" element={<ShoppingListPage />} />
                    <Route path="/substitutions" element={<SubstitutionsPage />} />
                    <Route path="/community" element={<CommunityPage />} />
                    <Route path="/account" element={<AccountPage />} />
                  </Routes>
                </Suspense>
              </Layout>
            </BrowserRouter>
          </FavoritesProvider>
        </AuthProvider>
      </KitchenProvider>
    </ThemeProvider>
  );
}

export default App;