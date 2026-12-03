import { useEffect, useState } from 'react';

export type WakeLockStatus = 'active' | 'blocked' | 'unsupported';

/** Keeps the screen awake while `enabled` is true. Releases on cleanup. */
export function useWakeLock(enabled: boolean): WakeLockStatus {
    const supported = typeof navigator !== 'undefined' && 'wakeLock' in navigator;
    const [status, setStatus] = useState<WakeLockStatus>(supported ? 'blocked' : 'unsupported');

    useEffect(() => {
        if (!enabled || !supported) return;

        let cancelled = false;
        const held: { current: WakeLockSentinel | null } = { current: null };

        const request = async () => {
            if (held.current && !held.current.released) return;
            try {
                const sentinel = await navigator.wakeLock.request('screen');
                if (cancelled) {
                    void sentinel.release();
                    return;
                }
                held.current = sentinel;
                setStatus('active');
                sentinel.addEventListener('release', () => {
                    if (!cancelled) setStatus('blocked');
                });
            } catch {
                if (!cancelled) setStatus('blocked');
            }
        };

        // The browser drops the lock when the tab is hidden, so ask again when it returns.
        const onVisible = () => {
            if (document.visibilityState === 'visible') void request();
        };

        void request();
        document.addEventListener('visibilitychange', onVisible);

        return () => {
            cancelled = true;
            document.removeEventListener('visibilitychange', onVisible);
            void held.current?.release();
        };
    }, [enabled, supported]);

    return status;
}