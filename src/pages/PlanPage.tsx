import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { useKitchen } from '../context/KitchenContext';

const DAYS = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'];
const SLOTS = ['breakfast', 'lunch', 'dinner'] as const;

type Entry = { dayIndex: number; slot: string; recipeSlug: string };

export function PlanPage() {
    const { recipes } = useKitchen();
    const [plan, setPlan] = useState<Entry[]>([]);
    const [loggedIn, setLoggedIn] = useState(true);
    const [error, setError] = useState('');

    const load = useCallback(async () => {
        try {
            const res = await fetch('/api/plan');
            if (res.status === 401) {
                setLoggedIn(false);
                return;
            }
            if (!res.ok) throw new Error('Could not load your plan.');
            const data = (await res.json()) as { plan: Entry[] };
            setPlan(data.plan);
            setLoggedIn(true);
            setError('');
        } catch (e) {
            setError(e instanceof Error ? e.message : 'Something went wrong.');
        }
    }, []);

    useEffect(() => {
        void load();
    }, [load]);

    async function change(dayIndex: number, slot: string, recipeSlug: string) {
        const res = recipeSlug
            ? await fetch('/api/plan', {
                method: 'PUT',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ dayIndex, slot, recipeSlug }),
            })
            : await fetch(`/api/plan/${dayIndex}/${slot}`, { method: 'DELETE' });
        if (!res.ok) setError('Could not save that change.');
        await load();
    }

    const current = (d: number, s: string) =>
        plan.find((p) => p.dayIndex === d && p.slot === s)?.recipeSlug ?? '';

    if (!loggedIn) {
        return (
            <section className="mx-auto max-w-xl rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-8 text-center">
                <h1 className="m-0 text-2xl font-bold text-[var(--text-primary)]">Weekly meal plan</h1>
                <p className="mt-2 text-base text-[var(--text-secondary)]">
                    Log in to plan your week.
                </p>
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
        <section className="flex flex-col gap-6">
            <h1 className="m-0 text-3xl font-bold text-[var(--text-primary)]">Weekly meal plan</h1>
            {error && (
                <p role="alert" className="m-0 text-sm font-semibold text-[var(--accent-warm-text)]">
                    {error}
                </p>
            )}

            <div className="grid gap-4 md:grid-cols-2">
                {DAYS.map((day, d) => (
                    <div
                        key={day}
                        className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-4"
                    >
                        <h2 className="m-0 mb-3 text-lg font-bold text-[var(--text-primary)]">{day}</h2>
                        <div className="flex flex-col gap-3">
                            {SLOTS.map((slot) => (
                                <label key={slot} className="flex flex-col gap-1 text-sm font-semibold capitalize text-[var(--text-secondary)]">
                                    {slot}
                                    <select
                                        value={current(d, slot)}
                                        onChange={(e) => void change(d, slot, e.target.value)}
                                        className="min-h-[44px] rounded-xl border border-[var(--border-strong)] bg-[var(--bg-elevated)] px-3 text-base font-normal normal-case text-[var(--text-primary)]"
                                    >
                                        <option value="">Nothing planned</option>
                                        {recipes.map((r) => (
                                            <option key={r.slug} value={r.slug}>
                                                {r.title}
                                            </option>
                                        ))}
                                    </select>
                                </label>
                            ))}
                        </div>
                    </div>
                ))}
            </div>
        </section>
    );
}