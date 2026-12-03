// Lightswind's ExpandableSearchBar (npx lightswind@latest add expandable-search-bar), on the
// project's `motion` package, with a ⌘K / Ctrl+K shortcut (no on-screen hint), Escape to close and a focus ring.
import { cn } from '@/lib/utils';
import { Search, X } from 'lucide-react';
import { AnimatePresence, motion, MotionConfig } from 'motion/react';
import { type FormEvent, type InputHTMLAttributes, useEffect, useId, useRef, useState } from 'react';

interface ExpandableSearchBarProps {
    placeholder?: string;
    onChange?: (value: string) => void;
    onSubmit?: (value: string) => void;
    className?: string;
    /** The open width (CSS length or pixels). */
    expandedWidth?: string | number;
    /** Start open with this text, e.g. on a search results page. */
    defaultValue?: string;
    /** Accessible name for the field. */
    label?: string;
    /** Extra attributes for the field, e.g. combobox roles and key handling for a suggestions list. */
    inputProps?: InputHTMLAttributes<HTMLInputElement>;
}

/**
 * A round search button that grows leftwards into a field. ⌘K / Ctrl+K opens
 * it from anywhere; Escape, or clicking away while it's empty, closes it. The
 * ✕ clears what's been typed.
 */
export function ExpandableSearchBar({
    placeholder = 'Search…',
    onChange,
    onSubmit,
    className,
    expandedWidth = '18rem',
    defaultValue = '',
    label = 'Search',
    inputProps,
}: ExpandableSearchBarProps) {
    const [isExpanded, setIsExpanded] = useState(defaultValue !== '');
    const [value, setValue] = useState(defaultValue);
    const inputRef = useRef<HTMLInputElement>(null);
    const containerRef = useRef<HTMLDivElement>(null);
    const opened = useRef(false);
    const inputId = useId();

    const open = () => {
        opened.current = true;
        setIsExpanded(true);
    };

    // Focus the field when the shopper opens it (not when a results page loads with it open).
    useEffect(() => {
        if (isExpanded && opened.current) inputRef.current?.focus();
    }, [isExpanded]);

    // Collapse on a click elsewhere while empty.
    useEffect(() => {
        const handleClickOutside = (e: PointerEvent) => {
            if (containerRef.current && !containerRef.current.contains(e.target as Node) && inputRef.current?.value === '') {
                setIsExpanded(false);
            }
        };
        document.addEventListener('pointerdown', handleClickOutside);
        return () => document.removeEventListener('pointerdown', handleClickOutside);
    }, []);

    // ⌘K / Ctrl+K opens and focuses it; Escape inside closes it.
    useEffect(() => {
        const handleKey = (e: KeyboardEvent) => {
            if (e.key.toLowerCase() === 'k' && (e.metaKey || e.ctrlKey)) {
                e.preventDefault();
                open();
                inputRef.current?.focus();
            } else if (e.key === 'Escape' && containerRef.current?.contains(document.activeElement)) {
                setValue('');
                onChange?.('');
                setIsExpanded(false);
                inputRef.current?.blur();
            }
        };
        document.addEventListener('keydown', handleKey);
        return () => document.removeEventListener('keydown', handleKey);
    }, [onChange]);

    const handleSubmit = (e: FormEvent) => {
        e.preventDefault();
        if (value.trim()) onSubmit?.(value.trim());
    };

    const handleClear = () => {
        setValue('');
        onChange?.('');
        inputRef.current?.focus();
    };

    return (
        <MotionConfig reducedMotion="user">
            <div
                ref={containerRef}
                className={cn('relative flex items-center justify-end', className)}
                style={{ width: isExpanded ? expandedWidth : '2.5rem' }}
            >
                <motion.form
                    role="search"
                    initial={false}
                    animate={{
                        width: isExpanded ? expandedWidth : '2.5rem',
                        backgroundColor: isExpanded ? 'var(--background)' : 'var(--muted)',
                    }}
                    transition={{ type: 'spring', stiffness: 400, damping: 30 }}
                    onSubmit={handleSubmit}
                    className={cn(
                        'focus-within:ring-ring/50 relative flex h-10 items-center overflow-hidden rounded-full border shadow-sm transition-colors focus-within:ring-2',
                        isExpanded ? 'border-border/50 bg-background' : 'bg-muted hover:bg-muted/80 cursor-pointer border-transparent',
                    )}
                    onClick={() => !isExpanded && open()}
                >
                    <button
                        type="button"
                        className="text-muted-foreground hover:text-foreground absolute left-0 z-10 flex h-full w-10 items-center justify-center transition-colors outline-none"
                        onClick={(e) => {
                            e.stopPropagation();
                            if (isExpanded && value === '') setIsExpanded(false);
                            else if (!isExpanded) open();
                        }}
                        aria-label={isExpanded ? 'Close search' : 'Open search'}
                        aria-expanded={isExpanded}
                        aria-controls={inputId}
                        disabled={isExpanded && value !== ''}
                    >
                        <Search className="h-4 w-4" aria-hidden />
                    </button>

                    <label htmlFor={inputId} className="sr-only">
                        {label}
                    </label>
                    <input
                        {...inputProps}
                        ref={inputRef}
                        id={inputId}
                        type="search"
                        enterKeyHint="search"
                        autoComplete="off"
                        value={value}
                        onChange={(e) => {
                            setValue(e.target.value);
                            onChange?.(e.target.value);
                        }}
                        placeholder={placeholder}
                        className="placeholder:text-muted-foreground/60 h-full w-full border-none bg-transparent pr-10 pl-10 text-sm outline-none [&::-webkit-search-cancel-button]:hidden"
                        style={{ pointerEvents: isExpanded ? 'auto' : 'none', opacity: isExpanded ? 1 : 0 }}
                        tabIndex={isExpanded ? 0 : -1}
                    />

                    <AnimatePresence>
                        {isExpanded && value !== '' && (
                            <motion.button
                                key="clear"
                                type="button"
                                initial={{ opacity: 0, scale: 0.8 }}
                                animate={{ opacity: 1, scale: 1 }}
                                exit={{ opacity: 0, scale: 0.8 }}
                                transition={{ duration: 0.15 }}
                                onClick={handleClear}
                                className="text-muted-foreground hover:text-foreground focus-visible:text-foreground absolute right-0 flex h-full w-10 items-center justify-center outline-none"
                                aria-label="Clear search"
                            >
                                <X className="h-4 w-4" aria-hidden />
                            </motion.button>
                        )}
                    </AnimatePresence>
                </motion.form>
            </div>
        </MotionConfig>
    );
}

export default ExpandableSearchBar;
