import { useAppearance } from '@/hooks/use-appearance';
import { cn } from '@/lib/utils';
import { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';

/** 25 bands, widest delay in the middle, so the wipe closes in from top and bottom. */
const BANDS = Array.from({ length: 25 }, (_, i) => 12 - Math.abs(12 - i));
const STEP_MS = 300 + 12 * 10;

/** Whether the page is dark right now, kept in step with every other theme switch (the bottom menu, the system setting). */
function useIsDark() {
    const [dark, setDark] = useState(false);

    useEffect(() => {
        const root = document.documentElement;
        const read = () => setDark(root.classList.contains('dark'));
        read();
        const observer = new MutationObserver(read);
        observer.observe(root, { attributes: true, attributeFilter: ['class'] });
        return () => observer.disconnect();
    }, []);

    return dark;
}

/**
 * Light / dark switch: the sun and moon swap with a turn, a ring grows on hover
 * with the mode it switches to underneath, and the page is wiped over in
 * bands of the new background before the colours change. Reduced motion
 * switches straight away.
 */
export function ThemeToggle({ className, floating = false }: { className?: string; floating?: boolean }) {
    const { updateAppearance } = useAppearance();
    const dark = useIsDark();
    const [wipe, setWipe] = useState<{ to: 'light' | 'dark'; phase: 'cover' | 'reveal' } | null>(null);
    const timers = useRef<number[]>([]);

    useEffect(() => () => timers.current.forEach(window.clearTimeout), []);

    const toggle = () => {
        if (wipe) return;
        const to = dark ? 'light' : 'dark';
        if (matchMedia('(prefers-reduced-motion: reduce)').matches) {
            updateAppearance(to);
            return;
        }
        setWipe({ to, phase: 'cover' });
        timers.current = [
            window.setTimeout(() => {
                updateAppearance(to);
                setWipe({ to, phase: 'reveal' });
            }, STEP_MS + 40),
            window.setTimeout(() => setWipe(null), STEP_MS * 2 + 80),
        ];
    };

    const next = dark ? 'light' : 'dark';

    return (
        <>
            <button
                type="button"
                role="switch"
                aria-checked={dark}
                aria-label="Dark mode"
                onClick={toggle}
                className={cn(
                    'group/theme focus-visible:ring-ring text-foreground relative grid size-9 shrink-0 cursor-pointer place-items-center rounded-full p-2',
                    'outline-foreground/25 outline outline-1 transition-[outline-width] duration-150 ease-in-out hover:outline-[5px] focus-visible:ring-2 focus-visible:outline-[5px]',
                    floating && 'bg-background/90 shadow-float size-11 p-2.5 backdrop-blur',
                    className,
                )}
            >
                {/* Sun shows in dark mode (tap for light); moon in light mode. */}
                <svg
                    viewBox="0 0 24 24"
                    strokeWidth={2}
                    stroke="currentColor"
                    fill="none"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    aria-hidden
                    className="size-full transition-[scale,rotate] duration-[300ms,500ms] ease-in-out [grid-area:1/1]"
                    style={{ scale: dark ? 1 : 0, rotate: dark ? '1turn' : '0turn' }}
                >
                    <path d="M12 12m-4 0a4 4 0 1 0 8 0a4 4 0 1 0 -8 0" />
                    <path d="M3 12h1m8 -9v1m8 8h1m-9 8v1m-6.4 -15.4l.7 .7m12.1 -.7l-.7 .7m0 11.4l.7 .7m-12.1 -.7l-.7 .7" />
                </svg>
                <svg
                    viewBox="0 0 24 24"
                    strokeWidth={2}
                    stroke="currentColor"
                    fill="none"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    aria-hidden
                    className="size-full transition-[scale,rotate] duration-[300ms,500ms] ease-in-out [grid-area:1/1]"
                    style={{ scale: dark ? 0 : 1, rotate: dark ? '1turn' : '0turn' }}
                >
                    <path d="M12 3c.132 0 .263 0 .393 0a7.5 7.5 0 0 0 7.92 12.446a9 9 0 1 1 -8.313 -12.454z" />
                </svg>
                <span
                    aria-hidden
                    className={cn(
                        'pointer-events-none absolute left-1/2 -translate-x-1/2 text-[0.65rem] font-medium tracking-wider uppercase opacity-0 transition-[opacity,translate] duration-150 ease-in-out group-hover/theme:opacity-100 group-focus-visible/theme:opacity-100',
                        floating
                            ? 'top-1/2 right-full left-auto mr-3 translate-x-1 -translate-y-1/2 group-hover/theme:translate-x-0'
                            : 'top-full -translate-y-1 group-hover/theme:translate-y-2 group-focus-visible/theme:translate-y-2',
                    )}
                >
                    {next}
                </span>
            </button>

            {wipe &&
                createPortal(
                    <div aria-hidden className="pointer-events-none fixed inset-0 z-[100] grid grid-rows-[repeat(25,1fr)]">
                        {BANDS.map((i, index) => (
                            <WipeBand
                                key={index}
                                delay={i * 10}
                                colour={wipe.to === 'dark' ? '#121212' : '#f2f2f2'}
                                covering={wipe.phase === 'cover'}
                            />
                        ))}
                    </div>,
                    document.body,
                )}
        </>
    );
}

/** One band of the wipe: grows to cover, then shrinks away once the new colours are on. */
function WipeBand({ delay, colour, covering }: { delay: number; colour: string; covering: boolean }) {
    const [shown, setShown] = useState(false);

    // Start at scale 0 and grow on the next frame, so the transition runs.
    useEffect(() => {
        const frame = requestAnimationFrame(() => setShown(true));
        return () => cancelAnimationFrame(frame);
    }, []);

    return (
        <div
            style={{
                backgroundColor: colour,
                scale: shown && covering ? 1.25 : 0,
                transition: 'scale 300ms ease-in-out',
                transitionDelay: `${delay}ms`,
            }}
        />
    );
}
