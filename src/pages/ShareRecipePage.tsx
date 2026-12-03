import { useState } from 'react';
import { Link } from 'react-router-dom';
import { Plus, Trash2 } from 'lucide-react';

type Row = { name: string; quantity: string; unit: string };

const field =
    'min-h-[44px] w-full rounded-xl border border-[var(--border-strong)] bg-[var(--bg-elevated)] px-3 text-base text-[var(--text-primary)]';

export function ShareRecipePage() {
    const [title, setTitle] = useState('');
    const [summary, setSummary] = useState('');
    const [prep, setPrep] = useState('10');
    const [cook, setCook] = useState('20');
    const [servings, setServings] = useState('2');
    const [storageTip, setStorageTip] = useState('');
    const [steps, setSteps] = useState('');
    const [rows, setRows] = useState<Row[]>([{ name: '', quantity: '1', unit: '' }]);
    const [error, setError] = useState('');
    const [needsLogin, setNeedsLogin] = useState(false);
    const [busy, setBusy] = useState(false);

    const updateRow = (i: number, patch: Partial<Row>) =>
        setRows((rs) => rs.map((r, idx) => (idx === i ? { ...r, ...patch } : r)));

    async function submit(e: React.FormEvent) {
        e.preventDefault();
        setError('');
        setBusy(true);
        try {
            const res = await fetch('/api/recipes/community', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    title,
                    summary,
                    prepMinutes: Number(prep),
                    cookMinutes: Number(cook),
                    servings: Number(servings),
                    storageTip,
                    steps: steps.split('\n').map((s) => s.trim()).filter(Boolean),
                    ingredients: rows
                        .filter((r) => r.name.trim())
                        .map((r) => ({ name: r.name, quantity: Number(r.quantity) || 0, unit: r.unit })),
                }),
            });
            if (res.status === 401) {
                setNeedsLogin(true);
                return;
            }
            const data = (await res.json()) as { slug?: string; error?: string };
            if (!res.ok || !data.slug) throw new Error(data.error || 'Could not share recipe.');
            // Full reload so the recipe list is fetched again
            window.location.assign(`/recipes/${data.slug}`);
        } catch (err) {
            setError(err instanceof Error ? err.message : 'Something went wrong.');
        } finally {
            setBusy(false);
        }
    }

    if (needsLogin) {
        return (
            <section className="mx-auto max-w-xl rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-8 text-center">
                <h1 className="m-0 text-2xl font-bold text-[var(--text-primary)]">Share a recipe</h1>
                <p className="mt-2 text-base text-[var(--text-secondary)]">Log in to share your recipe.</p>
                <Link
                    to="/account"
                    className="mt-4 inline-flex min-h-[44px] items-center justify-center rounded-xl bg-[var(--accent-primary)] px-5 py-2 text-sm font-bold text-[var(--accent-primary-text)] no-underline"
                >
                    Go to Account
                </Link>
            </section>
        );
    }

    return (
        <form onSubmit={submit} className="mx-auto flex max-w-2xl flex-col gap-5">
            <h1 className="m-0 text-3xl font-bold text-[var(--text-primary)]">Share a recipe</h1>

            <label className="flex flex-col gap-1 text-sm font-semibold text-[var(--text-secondary)]">
                Title
                <input className={field} value={title} onChange={(e) => setTitle(e.target.value)} required minLength={3} />
            </label>

            <label className="flex flex-col gap-1 text-sm font-semibold text-[var(--text-secondary)]">
                Short description
                <input className={field} value={summary} onChange={(e) => setSummary(e.target.value)} required minLength={5} />
            </label>

            <div className="grid grid-cols-3 gap-3">
                <label className="flex flex-col gap-1 text-sm font-semibold text-[var(--text-secondary)]">
                    Prep (min)
                    <input className={field} type="number" min={0} value={prep} onChange={(e) => setPrep(e.target.value)} />
                </label>
                <label className="flex flex-col gap-1 text-sm font-semibold text-[var(--text-secondary)]">
                    Cook (min)
                    <input className={field} type="number" min={0} value={cook} onChange={(e) => setCook(e.target.value)} />
                </label>
                <label className="flex flex-col gap-1 text-sm font-semibold text-[var(--text-secondary)]">
                    Servings
                    <input className={field} type="number" min={1} max={12} value={servings} onChange={(e) => setServings(e.target.value)} />
                </label>
            </div>

            <fieldset className="m-0 flex flex-col gap-2 border-0 p-0">
                <legend className="mb-1 text-sm font-semibold text-[var(--text-secondary)]">Ingredients</legend>
                {rows.map((r, i) => (
                    <div key={i} className="flex gap-2">
                        <input aria-label="Quantity" className={`${field} max-w-[90px]`} type="number" min={0} step="any" value={r.quantity} onChange={(e) => updateRow(i, { quantity: e.target.value })} />
                        <input aria-label="Unit" placeholder="unit" className={`${field} max-w-[110px]`} value={r.unit} onChange={(e) => updateRow(i, { unit: e.target.value })} />
                        <input aria-label="Ingredient" placeholder="ingredient" className={field} value={r.name} onChange={(e) => updateRow(i, { name: e.target.value })} />
                        <button
                            type="button"
                            aria-label="Remove ingredient"
                            disabled={rows.length === 1}
                            onClick={() => setRows((rs) => rs.filter((_, idx) => idx !== i))}
                            className="inline-flex min-h-[44px] min-w-[44px] items-center justify-center rounded-xl border border-[var(--border-strong)] text-[var(--text-primary)] disabled:opacity-40"
                        >
                            <Trash2 className="h-4 w-4" aria-hidden="true" />
                        </button>
                    </div>
                ))}
                <button
                    type="button"
                    onClick={() => setRows((rs) => [...rs, { name: '', quantity: '1', unit: '' }])}
                    className="inline-flex min-h-[44px] w-fit items-center gap-2 rounded-xl border border-[var(--border-strong)] bg-[var(--bg-elevated)] px-4 text-sm font-semibold text-[var(--text-primary)]"
                >
                    <Plus className="h-4 w-4" aria-hidden="true" /> Add ingredient
                </button>
            </fieldset>

            <label className="flex flex-col gap-1 text-sm font-semibold text-[var(--text-secondary)]">
                Steps (one per line)
                <textarea className={`${field} py-2`} rows={6} value={steps} onChange={(e) => setSteps(e.target.value)} required />
            </label>

            <label className="flex flex-col gap-1 text-sm font-semibold text-[var(--text-secondary)]">
                Leftover storage tip (optional)
                <input className={field} value={storageTip} onChange={(e) => setStorageTip(e.target.value)} />
            </label>

            {error && (
                <p role="alert" className="m-0 text-sm font-semibold text-[var(--accent-warm-text)]">
                    {error}
                </p>
            )}

            <button
                type="submit"
                disabled={busy}
                className="inline-flex min-h-[52px] items-center justify-center rounded-xl bg-[var(--accent-primary)] px-6 py-3 text-base font-bold text-[var(--accent-primary-text)] disabled:opacity-60"
            >
                {busy ? 'Sharing...' : 'Share recipe'}
            </button>
        </form>
    );
}