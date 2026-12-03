import React, { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Bookmark, CheckCircle2, LogOut, Shield, User } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useKitchen } from '../context/KitchenContext';
import type { CommunityPost, DietaryTag, PostReportItem } from '../types';

const DIETARY_OPTIONS: Array<{ id: DietaryTag; label: string }> = [
  { id: 'vegan', label: 'Vegan' },
  { id: 'vegetarian', label: 'Vegetarian' },
  { id: 'gluten-free', label: 'Gluten-free' },
  { id: 'dairy-free', label: 'Dairy-free' },
  { id: 'nut-free', label: 'Nut-free' },
  { id: 'halal', label: 'Halal' },
  { id: 'kosher', label: 'Kosher' },
];

export function AccountPage() {
  const { user, loading, login, register, logout, saveDietaryTags } = useAuth();
  const { dietaryFilters } = useKitchen();

  const [mode, setMode] = useState<'login' | 'register'>('login');
  const [email, setEmail] = useState('');
  const [displayName, setDisplayName] = useState('');
  const [password, setPassword] = useState('');
  const [authError, setAuthError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const [selectedPrefs, setSelectedPrefs] = useState<DietaryTag[]>(dietaryFilters);
  const [prefsSavedMsg, setPrefsSavedMsg] = useState<string | null>(null);
  const [savedPosts, setSavedPosts] = useState<CommunityPost[]>([]);
  const [reports, setReports] = useState<PostReportItem[]>([]);

  useEffect(() => {
    if (user) {
      setSelectedPrefs(
        user.savedDietaryTags.length > 0 ? user.savedDietaryTags : dietaryFilters
      );
    }
  }, [user, dietaryFilters]);

  const loadAccountData = useCallback(async () => {
    if (!user) return;
    const savedRes = await fetch('/api/account/saved-posts');
    if (savedRes.ok) {
      const data = (await savedRes.json()) as { posts: CommunityPost[] };
      setSavedPosts(data.posts);
    }
    if (user.role === 'moderator') {
      const repRes = await fetch('/api/community/moderation/reports');
      if (repRes.ok) {
        const repData = (await repRes.json()) as { reports: PostReportItem[] };
        setReports(repData.reports);
      }
    }
  }, [user]);

  useEffect(() => {
    loadAccountData();
  }, [loadAccountData]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setAuthError(null);
    setSubmitting(true);
    try {
      const result =
        mode === 'login'
          ? await login(email, password)
          : await register(email, displayName, password);
      if (!result.ok) {
        setAuthError(result.error || 'Could not complete request.');
      }
    } finally {
      setSubmitting(false);
    }
  };

  const handleDemoLogin = async (demoEmail: string, demoPassword: string) => {
    setAuthError(null);
    setSubmitting(true);
    try {
      const res = await login(demoEmail, demoPassword);
      if (!res.ok) setAuthError(res.error || 'Demo sign in failed.');
    } finally {
      setSubmitting(false);
    }
  };

  const togglePref = (tag: DietaryTag) => {
    setSelectedPrefs((prev) =>
      prev.includes(tag) ? prev.filter((t) => t !== tag) : [...prev, tag]
    );
  };

  const handleSavePrefs = async () => {
    const ok = await saveDietaryTags(selectedPrefs);
    setPrefsSavedMsg(ok ? 'Your dietary preferences are saved.' : 'Could not save right now.');
    setTimeout(() => setPrefsSavedMsg(null), 4000);
  };

  const handleModDecision = async (reportId: string, action: 'dismiss' | 'hide') => {
    const res = await fetch(`/api/community/moderation/reports/${reportId}`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ action }),
    });
    if (res.ok) {
      await loadAccountData();
    }
  };

  if (loading) {
    return (
      <p className="py-12 text-center text-base text-[var(--text-secondary)]">
        Loading account...
      </p>
    );
  }

  if (!user) {
    return (
      <div className="mx-auto flex max-w-md flex-col gap-6">
        <div className="text-center">
          <h1 className="m-0 text-3xl font-bold text-[var(--text-primary)]">
            Your PantryPlate Account
          </h1>
          <p className="mt-2 mb-0 text-base text-[var(--text-secondary)]">
            Browsing recipes is always free and open. Sign in to save dietary
            preferences, bookmark posts, or join the community.
          </p>
        </div>

        <div className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-6 shadow-sm">
          <div
            role="tablist"
            aria-label="Account mode"
            className="mb-5 grid grid-cols-2 gap-2"
          >
            <button
              type="button"
              role="tab"
              aria-selected={mode === 'login'}
              onClick={() => {
                setMode('login');
                setAuthError(null);
              }}
              className={`min-h-[44px] rounded-xl text-sm font-bold ${
                mode === 'login'
                  ? 'bg-[var(--accent-primary)] text-[var(--accent-primary-text)]'
                  : 'bg-[var(--bg-elevated)] text-[var(--text-primary)]'
              }`}
            >
              Sign In
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={mode === 'register'}
              onClick={() => {
                setMode('register');
                setAuthError(null);
              }}
              className={`min-h-[44px] rounded-xl text-sm font-bold ${
                mode === 'register'
                  ? 'bg-[var(--accent-primary)] text-[var(--accent-primary-text)]'
                  : 'bg-[var(--bg-elevated)] text-[var(--text-primary)]'
              }`}
            >
              Create Account
            </button>
          </div>

          <form onSubmit={handleSubmit} className="flex flex-col gap-4">
            {mode === 'register' && (
              <div>
                <label
                  htmlFor="auth-name"
                  className="mb-1.5 block text-sm font-bold text-[var(--text-primary)]"
                >
                  Display name
                </label>
                <input
                  id="auth-name"
                  type="text"
                  required
                  minLength={2}
                  value={displayName}
                  onChange={(e) => setDisplayName(e.target.value)}
                  placeholder="e.g. Alex M."
                  className="min-h-[44px] w-full rounded-xl border border-[var(--border-strong)] bg-[var(--bg-elevated)] px-3.5 text-base text-[var(--text-primary)]"
                />
              </div>
            )}

            <div>
              <label
                htmlFor="auth-email"
                className="mb-1.5 block text-sm font-bold text-[var(--text-primary)]"
              >
                Email
              </label>
              <input
                id="auth-email"
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="you@example.com"
                className="min-h-[44px] w-full rounded-xl border border-[var(--border-strong)] bg-[var(--bg-elevated)] px-3.5 text-base text-[var(--text-primary)]"
              />
            </div>

            <div>
              <label
                htmlFor="auth-password"
                className="mb-1.5 block text-sm font-bold text-[var(--text-primary)]"
              >
                Password
              </label>
              <input
                id="auth-password"
                type="password"
                required
                minLength={6}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="At least 6 characters"
                className="min-h-[44px] w-full rounded-xl border border-[var(--border-strong)] bg-[var(--bg-elevated)] px-3.5 text-base text-[var(--text-primary)]"
              />
            </div>

            {authError && (
              <p role="alert" className="m-0 text-sm font-bold text-[var(--danger-text)]">
                {authError}
              </p>
            )}

            <button
              type="submit"
              disabled={submitting}
              className="min-h-[48px] w-full rounded-xl bg-[var(--accent-primary)] text-base font-bold text-[var(--accent-primary-text)] hover:bg-[var(--accent-primary-hover)] disabled:opacity-50"
            >
              {submitting
                ? 'Please wait...'
                : mode === 'login'
                ? 'Sign In'
                : 'Create Free Account'}
            </button>
          </form>

          <div className="mt-6 border-t border-[var(--border-subtle)] pt-4">
            <p className="mt-0 mb-2.5 text-xs font-bold uppercase tracking-wide text-[var(--text-secondary)]">
              Quick demo accounts
            </p>
            <div className="flex flex-col gap-2">
              <button
                type="button"
                onClick={() => handleDemoLogin('maya@pantryplate.local', 'pantrydemo123')}
                className="min-h-[44px] w-full rounded-xl border border-[var(--border-strong)] bg-[var(--bg-elevated)] px-3 text-sm font-semibold text-[var(--text-primary)] hover:bg-[var(--bg-subtle)]"
              >
                Try as Maya K. (Home Cook)
              </button>
              <button
                type="button"
                onClick={() => handleDemoLogin('mod@pantryplate.local', 'modpantry123')}
                className="min-h-[44px] w-full rounded-xl border border-[var(--border-strong)] bg-[var(--bg-elevated)] px-3 text-sm font-semibold text-[var(--text-primary)] hover:bg-[var(--bg-subtle)]"
              >
                Try as Chef Jordan (Moderator)
              </button>
            </div>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="mx-auto flex max-w-3xl flex-col gap-8">
      {/* Signed-in Header */}
      <section className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-6">
        <div className="flex items-center gap-3.5">
          <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-[var(--accent-soft)] text-[var(--accent-soft-text)]">
            <User className="h-6 w-6" aria-hidden="true" />
          </div>
          <div>
            <h1 className="m-0 text-2xl font-bold text-[var(--text-primary)]">
              Hello, {user.displayName}
            </h1>
            <p className="m-0 text-sm text-[var(--text-secondary)]">
              {user.email} &bull;{' '}
              {user.role === 'moderator' ? 'Community Moderator' : 'Home Cook'}
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={logout}
          className="inline-flex min-h-[44px] items-center gap-2 rounded-xl border border-[var(--border-strong)] bg-[var(--bg-elevated)] px-4 text-sm font-bold text-[var(--text-primary)] hover:bg-[var(--bg-subtle)]"
        >
          <LogOut className="h-4 w-4" aria-hidden="true" />
          <span>Sign out</span>
        </button>
      </section>

      {/* Saved Dietary Preferences */}
      <section
        aria-labelledby="prefs-heading"
        className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-6"
      >
        <h2 id="prefs-heading" className="m-0 text-xl font-bold text-[var(--text-primary)]">
          Saved Dietary Preferences
        </h2>
        <p className="mt-1 mb-4 text-sm text-[var(--text-secondary)]">
          These automatically filter your recipe suggestions whenever you visit.
        </p>

        <div className="flex flex-wrap gap-2">
          {DIETARY_OPTIONS.map((opt) => {
            const active = selectedPrefs.includes(opt.id);
            return (
              <button
                key={opt.id}
                type="button"
                aria-pressed={active}
                onClick={() => togglePref(opt.id)}
                className={`min-h-[44px] rounded-full border px-4 py-2 text-sm font-semibold ${
                  active
                    ? 'border-[var(--accent-primary)] bg-[var(--accent-primary)] text-[var(--accent-primary-text)]'
                    : 'border-[var(--border-subtle)] bg-[var(--bg-elevated)] text-[var(--text-primary)]'
                }`}
              >
                {opt.label}
              </button>
            );
          })}
        </div>

        <div className="mt-4 flex flex-wrap items-center gap-3">
          <button
            type="button"
            onClick={handleSavePrefs}
            className="inline-flex min-h-[44px] items-center gap-2 rounded-xl bg-[var(--accent-primary)] px-5 text-sm font-bold text-[var(--accent-primary-text)] hover:bg-[var(--accent-primary-hover)]"
          >
            <CheckCircle2 className="h-4 w-4" aria-hidden="true" />
            <span>Save preferences</span>
          </button>
          {prefsSavedMsg && (
            <span role="status" className="text-sm font-semibold text-[var(--accent-soft-text)]">
              {prefsSavedMsg}
            </span>
          )}
        </div>
      </section>

      {/* Saved Community Posts */}
      <section
        aria-labelledby="saved-posts-heading"
        className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-6"
      >
        <div className="mb-3 flex items-center gap-2">
          <Bookmark className="h-5 w-5 text-[var(--accent-primary)]" aria-hidden="true" />
          <h2 id="saved-posts-heading" className="m-0 text-xl font-bold text-[var(--text-primary)]">
            Saved Community Posts
          </h2>
        </div>

        {savedPosts.length === 0 ? (
          <p className="m-0 text-sm text-[var(--text-secondary)]">
            You haven&apos;t saved any posts yet. Visit{' '}
            <Link to="/community" className="font-bold text-[var(--accent-primary)]">
              Community
            </Link>{' '}
            to bookmark tips you want to keep.
          </p>
        ) : (
          <ul className="m-0 flex list-none flex-col gap-3 p-0">
            {savedPosts.map((p) => (
              <li
                key={p.id}
                className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] p-4"
              >
                <p className="m-0 text-base font-bold text-[var(--text-primary)]">
                  {p.title}
                </p>
                <p className="mt-1 mb-0 text-sm text-[var(--text-secondary)]">
                  {p.body}
                </p>
              </li>
            ))}
          </ul>
        )}
      </section>

      {/* Light Moderator Queue */}
      {user.role === 'moderator' && (
        <section
          aria-labelledby="mod-heading"
          className="rounded-2xl border border-[var(--border-strong)] bg-[var(--bg-surface)] p-6"
        >
          <div className="mb-3 flex items-center gap-2">
            <Shield className="h-5 w-5 text-[var(--accent-warm)]" aria-hidden="true" />
            <h2 id="mod-heading" className="m-0 text-xl font-bold text-[var(--text-primary)]">
              Moderation Queue ({reports.length} open)
            </h2>
          </div>

          {reports.length === 0 ? (
            <p className="m-0 text-sm text-[var(--text-secondary)]">
              All clear! There are no open community reports right now.
            </p>
          ) : (
            <ul className="m-0 flex list-none flex-col gap-3 p-0">
              {reports.map((rep) => (
                <li
                  key={rep.id}
                  className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] p-4"
                >
                  <p className="m-0 text-xs font-bold uppercase text-[var(--accent-warm-text)]">
                    Reason: {rep.reason}
                  </p>
                  <p className="mt-1 mb-0 text-base font-bold text-[var(--text-primary)]">
                    {rep.postTitle} (by {rep.postAuthorName})
                  </p>
                  <p className="mt-1 mb-3 text-sm text-[var(--text-secondary)]">
                    {rep.postBody}
                  </p>
                  <div className="flex flex-wrap gap-2">
                    <button
                      type="button"
                      onClick={() => handleModDecision(rep.id, 'dismiss')}
                      className="min-h-[44px] rounded-xl border border-[var(--border-strong)] bg-[var(--bg-surface)] px-4 text-sm font-bold text-[var(--text-primary)]"
                    >
                      Keep post (dismiss report)
                    </button>
                    <button
                      type="button"
                      onClick={() => handleModDecision(rep.id, 'hide')}
                      className="min-h-[44px] rounded-xl bg-[var(--danger-bg)] px-4 text-sm font-bold text-[var(--danger-text)]"
                    >
                      Hide post
                    </button>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </section>
      )}
    </div>
  );
}
