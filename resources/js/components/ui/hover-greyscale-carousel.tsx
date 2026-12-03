import { cn } from '@/lib/utils';
import { Link } from '@inertiajs/react';
import { motion, useAnimationFrame, useMotionValue, useReducedMotion } from 'motion/react';
import { type ReactNode, useEffect, useRef, useState } from 'react';

export interface CarouselItem {
    id: string;
    label: string;
    /** Shown before the label in `colour`, e.g. an icon or a swatch dot. */
    mark: ReactNode;
    /** The item's own colour, used for its mark. */
    colour: string;
    href?: string;
}

interface HoverGreyscaleCarouselProps {
    items: CarouselItem[];
    /** Accessible name for the row. */
    label: string;
    /** Pixels per second. */
    speed?: number;
    direction?: 'left' | 'right';
    className?: string;
}

/**
 * An endless row that drifts sideways. Point at (or tab to) an item and the
 * row stops, that item lifts, and the rest fade to grey, so it stands out.
 * Adapted from a Motion "hover greyscale logo carousel": items are links, the
 * width is measured with ResizeObserver, and reduced-motion users get a still
 * row they can scroll themselves.
 */
export function HoverGreyscaleCarousel({ items, label, speed = 56, direction = 'left', className }: HoverGreyscaleCarouselProps) {
    const [hovered, setHovered] = useState<string | null>(null);
    const [width, setWidth] = useState(0);
    const firstCopy = useRef<HTMLDivElement>(null);
    const viewport = useRef<HTMLDivElement>(null);
    const x = useMotionValue(0);
    const still = useReducedMotion() ?? false;

    useEffect(() => {
        const el = firstCopy.current;
        if (!el) return;
        const observer = new ResizeObserver(() => setWidth(el.offsetWidth));
        observer.observe(el);
        return () => observer.disconnect();
    }, []);

    useAnimationFrame((_, delta) => {
        if (still || hovered || !width) return;
        const step = (delta / 1000) * speed;
        if (direction === 'left') {
            const next = x.get() - step;
            x.set(next <= -width ? next + width : next);
        } else {
            const next = x.get() + step;
            x.set(next >= 0 ? next - width : next);
        }
    });

    // Start a right-moving row one copy to the left, so it never shows a gap.
    useEffect(() => {
        if (direction === 'right' && width) x.set(-width);
    }, [direction, width, x]);

    // Keyboard focus can land on an item that has drifted out of sight: slide the row so it shows.
    const reveal = (el: HTMLElement) => {
        const frame = viewport.current;
        if (still || !frame) return;
        const left = el.offsetLeft;
        const shown = -x.get();
        if (left < shown || left + el.offsetWidth > shown + frame.clientWidth) {
            x.set(-Math.min(Math.max(0, left - 16), 2 * width - frame.clientWidth));
        }
    };

    const row = (copy: boolean) => (
        <div ref={copy ? undefined : firstCopy} className="flex" aria-hidden={copy || undefined}>
            {items.map((item) => (
                <Cell key={item.id} item={item} hovered={hovered} setHovered={setHovered} hidden={copy} reveal={reveal} />
            ))}
        </div>
    );

    return (
        <div ref={viewport} role="region" aria-label={label} className={cn(still ? 'overflow-x-auto' : 'overflow-hidden', className)}>
            <motion.div style={still ? undefined : { x }} className="flex w-max">
                {row(false)}
                {!still && row(true)}
            </motion.div>
        </div>
    );
}

function Cell({
    item,
    hovered,
    setHovered,
    hidden,
    reveal,
}: {
    reveal: (el: HTMLElement) => void;
    item: CarouselItem;
    hovered: string | null;
    setHovered: (fn: (current: string | null) => string | null) => void;
    hidden: boolean;
}) {
    const dimmed = hovered !== null && hovered !== item.id;
    const enter = () => setHovered(() => item.id);
    const leave = () => setHovered((current) => (current === item.id ? null : current));

    const content = (
        <span className="flex items-center gap-3 whitespace-nowrap">
            <span aria-hidden className="flex size-5 items-center justify-center [&_svg]:size-5" style={{ color: item.colour }}>
                {item.mark}
            </span>
            <span className="text-foreground text-base font-semibold tracking-[-0.02em] md:text-lg">{item.label}</span>
        </span>
    );

    const className =
        'focus-visible:ring-ring flex h-[72px] min-w-[148px] items-center justify-center rounded-md px-5 outline-none focus-visible:ring-2 focus-visible:ring-inset md:h-[82px] md:min-w-[176px] md:px-7';

    return (
        <motion.div
            onPointerEnter={enter}
            onPointerLeave={leave}
            onFocus={(event) => {
                enter();
                reveal(event.currentTarget);
            }}
            onBlur={leave}
            animate={{ filter: dimmed ? 'grayscale(1)' : 'grayscale(0)', opacity: dimmed ? 0.45 : 1 }}
            whileHover={{ y: -3 }}
            transition={{ duration: 0.25, ease: 'easeOut' }}
        >
            {item.href ? (
                <Link href={item.href} className={className} tabIndex={hidden ? -1 : undefined}>
                    {content}
                </Link>
            ) : (
                <span className={className}>{content}</span>
            )}
        </motion.div>
    );
}
