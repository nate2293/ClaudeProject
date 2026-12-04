import ExpandableSearchBar from '@/components/lightswind/expandable-search-bar';
import { BarLoader } from '@/components/ui/bar-loader';
import { formatPrice, plural } from '@/lib/format';
import { cn } from '@/lib/utils';
import { Link, router } from '@inertiajs/react';
import { ArrowRight } from 'lucide-react';
import { type KeyboardEvent, useEffect, useId, useRef, useState } from 'react';
import { ProductImage } from './product-image';

interface Suggestion {
    id: number;
    name: string;
    type: string;
    price: number;
    compareAtPrice: number | null;
    image: string | null;
    swatch: string;
    href: string;
}

/** Matches the server's SearchSuggestionController::MIN_LENGTH. */
const MIN_LENGTH = 2;
/** Wait for a pause in typing before asking, so fast typists send one request. */
const DEBOUNCE_MS = 150;

/**
 * The header search with live suggestions: as the shopper types, the best few
 * products (photo, name, price) drop down under the field, with a link to all
 * results. ↑/↓ move through them, Enter opens the highlighted one (or searches
 * when none is), Escape closes the list and then the field.
 */
export function HeaderSearch({ initial }: { initial: string }) {
    const [term, setTerm] = useState(initial);
    const [results, setResults] = useState<{ term: string; products: Suggestion[]; total: number } | null>(null);
    const [open, setOpen] = useState(false);
    const [active, setActive] = useState(-1);
    const wrapper = useRef<HTMLDivElement>(null);
    const listId = useId();
    const optionId = (index: number) => `${listId}-option-${index}`;

    const trimmed = term.trim();
    const products = results?.products ?? [];
    const [loading, setLoading] = useState(false);

    // Fetch suggestions for what's typed, dropping replies to anything typed before.
    useEffect(() => {
        if (trimmed.length < MIN_LENGTH) {
            setResults(null);
            setLoading(false);
            return;
        }
        setLoading(true);
        const controller = new AbortController();
        const timer = setTimeout(async () => {
            try {
                const response = await fetch(route('search.suggestions', { q: trimmed }), {
                    headers: { Accept: 'application/json' },
                    signal: controller.signal,
                });
                if (!response.ok) return;
                const data = await response.json();
                setResults({ term: trimmed, ...data });
                setActive(-1);
                setLoading(false);
            } catch (error) {
                // Aborted (a newer search is on its way) or offline: keep the last suggestions; Enter still searches.
                if (!(error instanceof DOMException && error.name === 'AbortError')) setLoading(false);
            }
        }, DEBOUNCE_MS);

        return () => {
            clearTimeout(timer);
            controller.abort();
        };
    }, [trimmed]);

    // Close on a tap outside and on navigation.
    useEffect(() => {
        const onPointerDown = (event: PointerEvent) => {
            if (!wrapper.current?.contains(event.target as Node)) setOpen(false);
        };
        document.addEventListener('pointerdown', onPointerDown);
        const stopListening = router.on('navigate', () => setOpen(false));
        return () => {
            document.removeEventListener('pointerdown', onPointerDown);
            stopListening();
        };
    }, []);

    const showList = open && trimmed.length >= MIN_LENGTH && results !== null;
    // The very first search for a term has nothing to show yet, so the list opens on the loader alone.
    const showLoader = open && trimmed.length >= MIN_LENGTH && loading;

    const onKeyDown = (event: KeyboardEvent<HTMLInputElement>) => {
        if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
            if (!showList || products.length === 0) return setOpen(true);
            event.preventDefault();
            const step = event.key === 'ArrowDown' ? 1 : -1;
            // Cycles through the suggestions and back to the field (-1), in either direction.
            setActive((index) => {
                const next = index + step;
                return next >= products.length ? -1 : next < -1 ? products.length - 1 : next;
            });
        } else if (event.key === 'Enter' && showList && active >= 0 && products[active]) {
            event.preventDefault();
            router.visit(products[active].href);
        } else if (event.key === 'Escape' && showList) {
            // First Escape closes the list; the next one closes the field.
            event.stopPropagation();
            setOpen(false);
            setActive(-1);
        }
    };

    return (
        <div ref={wrapper} className="relative mr-2">
            <ExpandableSearchBar
                expandedWidth="16rem"
                label="Search the shop"
                placeholder="Jumpers, linen, navy…"
                defaultValue={initial}
                onChange={(value) => {
                    setTerm(value);
                    setOpen(true);
                }}
                onSubmit={(q) => router.get(route('shop.index'), { q })}
                inputProps={{
                    role: 'combobox',
                    'aria-autocomplete': 'list',
                    'aria-expanded': showList,
                    'aria-controls': listId,
                    'aria-activedescendant': showList && active >= 0 ? optionId(active) : undefined,
                    onKeyDown,
                    onFocus: () => setOpen(true),
                }}
            />

            {(showList || showLoader) && (
                <div className="border-border bg-background shadow-float rounded-tile absolute top-full right-0 z-50 mt-2 w-[22rem] overflow-hidden border">
                    {showLoader && (
                        <div className="text-primary flex items-center gap-3 border-b px-4 py-3">
                            <BarLoader size="sm" label="Searching" />
                            <span className="text-muted-foreground text-sm">Searching for “{trimmed}”…</span>
                        </div>
                    )}
                    {!results ? null : products.length > 0 ? (
                        <ul id={listId} role="listbox" aria-label={`Suggestions for ${results.term}`} className="p-1.5">
                            {products.map((product, index) => (
                                <li
                                    key={product.id}
                                    id={optionId(index)}
                                    role="option"
                                    aria-selected={index === active}
                                    onPointerEnter={() => setActive(index)}
                                >
                                    <Link
                                        href={product.href}
                                        tabIndex={-1}
                                        className={cn('flex items-center gap-3 rounded-md p-2 transition-colors', index === active && 'bg-secondary')}
                                    >
                                        <span className="bg-secondary relative size-12 shrink-0 overflow-hidden rounded-md">
                                            <ProductImage src={product.image} alt="" swatch={product.swatch} />
                                        </span>
                                        <span className="min-w-0 flex-1">
                                            <span className="block truncate text-sm font-medium">
                                                <Highlight text={product.name} term={results.term} />
                                            </span>
                                            <span className="text-muted-foreground block text-xs">{product.type}</span>
                                        </span>
                                        <span className="shrink-0 text-right text-sm tabular-nums">
                                            {formatPrice(product.price)}
                                            {product.compareAtPrice && (
                                                <span className="text-muted-foreground block text-xs line-through">
                                                    {formatPrice(product.compareAtPrice)}
                                                </span>
                                            )}
                                        </span>
                                    </Link>
                                </li>
                            ))}
                        </ul>
                    ) : (
                        <p id={listId} className="text-muted-foreground p-4 text-sm">
                            No pieces match “{results.term}”. Try a colour, cloth or garment.
                        </p>
                    )}

                    {results && products.length > 0 && (
                        <Link
                            href={route('shop.index', { q: results.term })}
                            tabIndex={-1}
                            className="border-border hover:bg-secondary/60 flex items-center justify-between border-t px-4 py-3 text-sm font-medium transition-colors"
                        >
                            See all {plural(results.total, 'result')}
                            <ArrowRight aria-hidden className="size-4" />
                        </Link>
                    )}
                </div>
            )}

            {/* Tells screen-reader users how many suggestions there are as they type. */}
            <p className="sr-only" role="status">
                {showList && (products.length > 0 ? `${plural(products.length, 'suggestion')}. Use the arrow keys to choose.` : 'No suggestions.')}
            </p>
        </div>
    );
}

/** The product name with the typed text in bold. */
function Highlight({ text, term }: { text: string; term: string }) {
    const at = text.toLowerCase().indexOf(term.toLowerCase());
    if (at === -1) return <>{text}</>;
    return (
        <>
            {text.slice(0, at)}
            <mark className="text-foreground bg-transparent font-semibold">{text.slice(at, at + term.length)}</mark>
            {text.slice(at + term.length)}
        </>
    );
}
