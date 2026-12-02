import { cn } from '@/lib/utils';
import { router } from '@inertiajs/react';
import { type ReactNode, useEffect, useRef, useState } from 'react';

type Phase = 'open' | 'closing' | 'closed' | 'opening';

export interface PageCurtainsProps {
    /** Shown in the middle while the curtains are closed, e.g. the wordmark. */
    children?: ReactNode;
    /** How long the curtains take to meet, in ms. */
    closeMs?: number;
    /** How long they take to part again, in ms. */
    openMs?: number;
    /** Panel colour classes. */
    className?: string;
}

interface VisitLike {
    method: string;
    url: URL;
    preserveState: unknown;
    only: string[];
    prefetch?: boolean;
}

/**
 * Whether a visit is a move to another page worth a transition: a GET to a
 * different path. Filters and pagination (same path), partial reloads,
 * prefetches and form posts (hearts, add to bag) stay instant.
 */
function isPageChange(visit: VisitLike): boolean {
    return (
        visit.method === 'get' &&
        !visit.prefetch &&
        visit.preserveState !== true &&
        visit.only.length === 0 &&
        visit.url.pathname !== window.location.pathname
    );
}

/**
 * Two panels that meet across the screen when the shopper goes to another
 * page, hold while it loads, then part to reveal it. They always reopen, even
 * if the visit fails or is cancelled, and are skipped entirely for
 * reduced-motion users. Mount once, outside the pages, so they persist.
 */
export function PageCurtains({ children, closeMs = 300, openMs = 420, className }: PageCurtainsProps) {
    const [phase, setPhase] = useState<Phase>('open');
    const closedAt = useRef(0);
    const timers = useRef<number[]>([]);

    useEffect(() => {
        if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;

        let active = false;
        const later = (ms: number, run: () => void) => timers.current.push(window.setTimeout(run, ms));
        const clearTimers = () => {
            timers.current.forEach(window.clearTimeout);
            timers.current = [];
        };

        const offStart = router.on('start', (event) => {
            if (!isPageChange(event.detail.visit as unknown as VisitLike)) return;
            active = true;
            clearTimers();
            setPhase('closing');
            closedAt.current = performance.now() + closeMs;
            later(closeMs, () => setPhase('closed'));
        });

        // `finish` fires after success, error, cancellation or an interrupted visit alike.
        const offFinish = router.on('finish', () => {
            if (!active) return;
            active = false;
            // Let the curtains meet before they part, however fast the page arrived.
            const wait = Math.max(0, closedAt.current - performance.now()) + 60;
            later(wait, () => {
                setPhase('opening');
                later(openMs, () => setPhase('open'));
            });
        });

        return () => {
            offStart();
            offFinish();
            clearTimers();
        };
    }, [closeMs, openMs]);

    const shut = phase === 'closing' || phase === 'closed';
    const panel = cn('absolute inset-y-0 w-1/2 bg-primary will-change-transform', className);
    const style = { transitionDuration: `${shut ? closeMs : openMs}ms`, transitionTimingFunction: shut ? 'cubic-bezier(0.7, 0, 0.84, 0)' : 'cubic-bezier(0.16, 1, 0.3, 1)' };

    return (
        <div aria-hidden className={cn('fixed inset-0 z-[100] overflow-hidden', phase === 'open' ? 'pointer-events-none invisible' : 'pointer-events-auto')}>
            <div className={cn(panel, 'left-0 transition-transform', shut ? 'translate-x-0' : '-translate-x-full')} style={style} />
            <div className={cn(panel, 'right-0 transition-transform', shut ? 'translate-x-0' : 'translate-x-full')} style={style} />
            {children && (
                <div
                    className={cn(
                        'text-primary-foreground absolute inset-0 grid place-items-center transition-opacity',
                        // Fades in once the curtains have met; gone at once when they part, so it never sits over the new page.
                        phase === 'closed' ? 'opacity-100 duration-200' : 'opacity-0 duration-0',
                    )}
                >
                    {children}
                </div>
            )}
        </div>
    );
}

export default PageCurtains;
