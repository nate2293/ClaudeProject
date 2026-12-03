import { cn } from '@/lib/utils';
import { Search, X } from 'lucide-react';
import { AnimatePresence, motion, MotionConfig } from 'motion/react';
import { type FormEvent, useEffect, useId, useRef, useState } from 'react';

export type ExpandableSearchBarProps = {
    /** Which way the field grows out of the round button. */
    expandDirection?: 'left' | 'right';
    placeholder?: string;
    onSearch?: (query: string) => void;
    className?: string;
    /** Start open, e.g. on a search results page. */
    defaultOpen?: boolean;
    defaultValue?: string;
    /** Open width in pixels. */
    width?: number;
    /** Accessible name for the field. */
    label?: string;
};

const COLLAPSED_SIZE = 40;
const SPRING = { type: 'spring', stiffness: 260, damping: 26 } as const;

/**
 * A round search button that springs open into a search field. Enter searches;
 * Escape, the ✕ or clicking elsewhere with the field empty closes it again.
 */
export default function ExpandableSearchBar({
    expandDirection = 'right',
    placeholder = 'Search…',
    onSearch,
    className,
    defaultOpen = false,
    defaultValue = '',
    width = 280,
    label = 'Search',
}: ExpandableSearchBarProps) {
    const [open, setOpen] = useState(defaultOpen);
    const [value, setValue] = useState(defaultValue);
    const container = useRef<HTMLDivElement>(null);
    const input = useRef<HTMLInputElement>(null);
    const toggle = useRef<HTMLButtonElement>(null);
    const inputId = useId();
    const left = expandDirection === 'left';

    const close = (returnFocus = false) => {
        setOpen(false);
        setValue('');
        if (returnFocus) toggle.current?.focus();
    };

    // Clicking elsewhere closes an empty field; Escape closes it from inside.
    useEffect(() => {
        if (!open) return;
        const onPointerDown = (event: PointerEvent) => {
            if (!container.current?.contains(event.target as Node) && input.current?.value === '') close();
        };
        const onKeyDown = (event: KeyboardEvent) => {
            if (event.key === 'Escape' && container.current?.contains(document.activeElement)) close(true);
        };
        document.addEventListener('pointerdown', onPointerDown);
        document.addEventListener('keydown', onKeyDown);
        return () => {
            document.removeEventListener('pointerdown', onPointerDown);
            document.removeEventListener('keydown', onKeyDown);
        };
    }, [open]);

    const submit = (event: FormEvent) => {
        event.preventDefault();
        if (value.trim()) onSearch?.(value.trim());
    };

    return (
        <MotionConfig reducedMotion="user">
            <div ref={container} className={cn('relative inline-block shrink-0', className)} style={{ width: COLLAPSED_SIZE, height: COLLAPSED_SIZE }}>
                {/* The round button: opens the field, and becomes its close button. */}
                <button
                    ref={toggle}
                    type="button"
                    aria-label={open ? 'Close search' : 'Open search'}
                    aria-expanded={open}
                    aria-controls={inputId}
                    onClick={() => (open ? close() : setOpen(true))}
                    className="border-border bg-secondary text-foreground/80 hover:text-foreground focus-visible:ring-ring absolute inset-0 z-20 grid place-items-center rounded-full border transition-colors outline-none focus-visible:ring-2"
                >
                    {open ? <X className="size-4" aria-hidden /> : <Search className="size-4" aria-hidden />}
                </button>

                {/* No entrance when it starts open, so a results page doesn't grab focus on load. */}
                <AnimatePresence initial={false}>
                    {open && (
                        <motion.form
                            key="form"
                            role="search"
                            onSubmit={submit}
                            className={cn(
                                'border-border bg-background text-foreground focus-within:ring-ring/40 absolute top-0 flex h-10 items-center overflow-hidden rounded-full border shadow-sm focus-within:ring-2',
                                left ? 'right-0' : 'left-0',
                            )}
                            initial={{ width: COLLAPSED_SIZE, opacity: 0.98 }}
                            animate={{ width, opacity: 1 }}
                            exit={{ width: COLLAPSED_SIZE, opacity: 0 }}
                            transition={SPRING}
                            onAnimationStart={() => input.current?.focus({ preventScroll: true })}
                        >
                            <Search className={cn('text-muted-foreground absolute size-4', left ? 'left-3.5' : 'left-[3.25rem]')} aria-hidden />
                            <label htmlFor={inputId} className="sr-only">
                                {label}
                            </label>
                            <input
                                ref={input}
                                id={inputId}
                                type="search"
                                value={value}
                                onChange={(event) => setValue(event.target.value)}
                                placeholder={placeholder}
                                enterKeyHint="search"
                                autoComplete="off"
                                className={cn(
                                    'placeholder:text-muted-foreground/80 h-full w-full min-w-0 bg-transparent text-sm outline-none [&::-webkit-search-cancel-button]:hidden',
                                    left ? 'pr-12 pl-9' : 'pr-4 pl-[4.75rem]',
                                )}
                            />
                        </motion.form>
                    )}
                </AnimatePresence>
            </div>
        </MotionConfig>
    );
}
