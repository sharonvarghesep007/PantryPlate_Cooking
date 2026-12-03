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
const PlanPage = lazy(() =>
  import('./pages/PlanPage').then((m) => ({ default: m.PlanPage }))
);
const ShareRecipePage = lazy(() =>
  import('./pages/ShareRecipePage').then((m) => ({ default: m.ShareRecipePage }))
);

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
                    <Route path="/recipes/new" element={<ShareRecipePage />} />
                    <Route path="/plan" element={<PlanPage />} />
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