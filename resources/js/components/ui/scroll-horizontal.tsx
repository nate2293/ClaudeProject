import { cn } from '@/lib/utils';
import { type ReactNode, useEffect, useRef } from 'react';

interface ScrollHorizontalProps {
    /** The cards, laid out in a row. */
    children: ReactNode;
    /** Shown above the row while it's pinned, e.g. a heading. */
    header?: ReactNode;
    /** Accessible name for the row. */
    label: string;
    className?: string;
    /** Classes for the row itself: gaps and side padding. */
    trackClassName?: string;
}

/**
 * Pins a row of cards to the screen and slides it sideways as the page
 * scrolls down, one pixel across for each pixel down, then lets the page carry
 * on once the last card is in view. The section is exactly as tall as the
 * sideways distance, so the timing always fits however many cards there are.
 *
 * Reduced-motion users get an ordinary row they can swipe or scroll instead.
 */
export function ScrollHorizontal({ children, header, label, className, trackClassName }: ScrollHorizontalProps) {
    const section = useRef<HTMLElement>(null);
    const viewport = useRef<HTMLDivElement>(null);
    const track = useRef<HTMLDivElement>(null);

    useEffect(() => {
        const outer = section.current;
        const frame = viewport.current;
        const row = track.current;
        if (!outer || !frame || !row || matchMedia('(prefers-reduced-motion: reduce)').matches) return;

        let distance = 0;
        let pending = 0;

        const place = () => {
            pending = 0;
            const travel = outer.offsetHeight - frame.offsetHeight;
            const progress = travel > 0 ? Math.min(1, Math.max(0, -outer.getBoundingClientRect().top / travel)) : 0;
            row.style.translate = `${-progress * distance}px 0`;
        };
        const schedule = () => {
            pending ||= requestAnimationFrame(place);
        };
        const measure = () => {
            distance = Math.max(0, row.scrollWidth - frame.clientWidth);
            outer.style.height = `calc(100svh + ${distance}px)`;
            place();
        };

        outer.dataset.pinned = '';
        const resize = new ResizeObserver(measure);
        resize.observe(frame);
        resize.observe(row);
        addEventListener('scroll', schedule, { passive: true });

        return () => {
            resize.disconnect();
            removeEventListener('scroll', schedule);
            cancelAnimationFrame(pending);
            delete outer.dataset.pinned;
            outer.style.height = '';
            row.style.translate = '';
        };
    }, []);

    return (
        <section ref={section} aria-label={label} className={cn('group/scroll relative', className)}>
            <div
                ref={viewport}
                // Pinned: sticky and a screen tall. Not pinned: a plain row that scrolls sideways itself.
                className="flex flex-col justify-center overflow-x-auto py-10 group-data-[pinned]/scroll:sticky group-data-[pinned]/scroll:top-0 group-data-[pinned]/scroll:h-svh group-data-[pinned]/scroll:overflow-clip group-data-[pinned]/scroll:pt-24"
            >
                {header}
                <div ref={track} className={cn('flex w-max will-change-transform', trackClassName)}>
                    {children}
                </div>
            </div>
        </section>
    );
}
