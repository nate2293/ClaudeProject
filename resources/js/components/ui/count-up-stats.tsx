import { cn } from '@/lib/utils';
import { animate, useInView, useReducedMotion } from 'motion/react';
import { Fragment, type ReactNode, useEffect, useRef } from 'react';

export interface StatItem {
    num: number;
    prefix?: string;
    suffix?: string;
    decimals?: number;
    subheading: string;
}

/**
 * Big figures that count up from zero when scrolled into view, divided by
 * thin rules (adapted from a Motion count-up stats block, in the shop's
 * colours). Screen readers get each final figure straight away; reduced-motion
 * users see the figures without counting.
 */
export function CountUpStats({ heading, stats, className }: { heading?: ReactNode; stats: StatItem[]; className?: string }) {
    return (
        <div className={cn('mx-auto max-w-5xl px-4', className)}>
            {heading && <h2 className="text-foreground mb-8 text-center text-base tracking-wide uppercase sm:text-lg md:mb-12">{heading}</h2>}
            <div className="flex flex-col items-center justify-center sm:flex-row sm:flex-wrap">
                {stats.map((stat, i) => (
                    <Fragment key={stat.subheading}>
                        {i > 0 && <div aria-hidden className="bg-border h-px w-12 sm:h-12 sm:w-px" />}
                        <Stat {...stat} />
                    </Fragment>
                ))}
            </div>
        </div>
    );
}

function Stat({ num, prefix = '', suffix = '', decimals = 0, subheading }: StatItem) {
    const ref = useRef<HTMLSpanElement>(null);
    const inView = useInView(ref, { once: true });
    const still = useReducedMotion();
    const final = num.toFixed(decimals);

    useEffect(() => {
        if (!inView || still) return;
        const controls = animate(0, num, {
            duration: 2.5,
            onUpdate(value) {
                if (ref.current) ref.current.textContent = value.toFixed(decimals);
            },
        });
        return () => controls.stop();
    }, [num, decimals, inView, still]);

    return (
        <div className="flex w-56 flex-col items-center py-6 sm:py-0">
            <p className="font-display text-foreground mb-2 text-center text-6xl font-semibold tabular-nums sm:text-5xl lg:text-6xl">
                <span className="sr-only">
                    {prefix}
                    {final}
                    {suffix}
                </span>
                <span aria-hidden>
                    {prefix}
                    <span ref={ref}>{still ? final : '0'}</span>
                    {suffix}
                </span>
            </p>
            <p className="text-muted-foreground max-w-48 text-center text-sm">{subheading}</p>
        </div>
    );
}
