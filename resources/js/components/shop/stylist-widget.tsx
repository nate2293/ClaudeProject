import { AiChatFloatingWidget, type AiChatMessage } from '@/components/ui/ai-chat-floating-widget';
import { Button } from '@/components/ui/button';
import { useStylistChat } from '@/hooks/use-stylist-chat';
import { prepareImage } from '@/lib/image';
import { cn } from '@/lib/utils';
import { type SharedData } from '@/types';
import type { Product, StylistOutfit, StylistTurn } from '@/types/shop';
import { Link, router, usePage } from '@inertiajs/react';
import { Check, Heart, LoaderCircle, Sparkles } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { Price } from './price';
import { addToBag } from './product-card';
import { ProductImage } from './product-image';

const OPEN_KEY = 'loom-lane-stylist-open';

/** Other parts of the page (e.g. the header's ✦ button) open the stylist with this event. */
export const OPEN_STYLIST_EVENT = 'stylist:open';

/** Open the stylist, optionally asking it something straight away (e.g. "Complete the look"). */
export function openStylist(message?: string) {
    window.dispatchEvent(new CustomEvent<string | undefined>(OPEN_STYLIST_EVENT, { detail: message }));
}

const suggestions = ['Winter walk outfit', 'Wedding guest look', 'Smart-casual under £200', 'What size am I?', 'How do returns work?'];

/**
 * Each size of a product in one colour, and whether it can be bought. Uses the
 * per-variant stock when the product carries it, otherwise the overall flag.
 */
export function sizeOptions(product: Product, colour: string): { size: string; available: boolean }[] {
    const unitsOf = (size: string) => product.stock?.find((variant) => variant.colour === colour && variant.size === size)?.available ?? 0;

    return product.sizes.map((size) => ({
        size,
        available: product.stock ? unitsOf(size) > 0 : product.inStock !== false,
    }));
}

/** One piece of an outfit: picture, name, colour, price, why, and sizes to add straight to the cart. */
function OutfitPiece({ product, colour, reason }: { product: Product; colour: string | null; reason: string }) {
    const shown = colour ?? product.colours[0]?.name ?? '';
    const swatch = product.colours.find((c) => c.name === shown)?.hex ?? product.swatch;
    const sizes = sizeOptions(product, shown);
    const [state, setState] = useState<{ size: string; status: 'adding' | 'added' } | null>(null);
    const [error, setError] = useState<string>();

    const add = (size: string) => {
        setError(undefined);
        setState({ size, status: 'adding' });
        addToBag(product, shown, size)
            .then(() => setState({ size, status: 'added' }))
            .catch((reason: Error) => {
                setState(null);
                setError(reason.message);
            });
    };

    return (
        <li className="flex gap-3">
            <Link
                href={product.href}
                className="rounded-tile focus-visible:ring-ring block size-16 shrink-0 overflow-hidden focus-visible:ring-2 focus-visible:outline-none"
                tabIndex={-1}
                aria-hidden
            >
                <ProductImage src={product.image} alt="" swatch={swatch} />
            </Link>
            <div className="min-w-0 flex-1">
                <div className="flex items-baseline justify-between gap-2">
                    <Link
                        href={product.href}
                        className="hover:text-primary focus-visible:ring-ring truncate rounded-sm text-sm font-medium focus-visible:ring-2 focus-visible:outline-none"
                    >
                        {product.name}
                    </Link>
                    <Price amount={product.price} compareAt={product.compareAtPrice} className="shrink-0 text-sm" />
                </div>
                <p className="text-muted-foreground text-xs">{shown}</p>
                {reason && <p className="text-muted-foreground text-xs italic">{reason}</p>}

                {sizes.length > 0 && (
                    <div className="mt-1.5 flex flex-wrap items-center gap-1" role="group" aria-label={`Add ${product.name} to cart`}>
                        {sizes.map(({ size, available }) => {
                            const busy = state?.size === size && state.status === 'adding';
                            const added = state?.size === size && state.status === 'added';

                            return (
                                <Button
                                    key={size}
                                    variant="outline"
                                    size="sm"
                                    className={cn('h-7 min-w-9 px-2 text-xs', added && 'border-primary text-primary')}
                                    disabled={!available || state?.status === 'adding'}
                                    onClick={() => add(size)}
                                    aria-label={`${available ? 'Add' : 'Sold out:'} ${product.name} in ${shown}, size ${size}${available ? ', to cart' : ''}`}
                                >
                                    {busy ? (
                                        <LoaderCircle aria-hidden className="size-3 animate-spin" />
                                    ) : added ? (
                                        <Check aria-hidden className="size-3" />
                                    ) : null}
                                    {size}
                                </Button>
                            );
                        })}
                    </div>
                )}
                <p aria-live="polite" className={cn('text-xs', error ? 'text-destructive mt-1' : 'sr-only')}>
                    {error ?? (state?.status === 'added' ? `${product.name} in ${shown}, size ${state.size}, added to your cart.` : '')}
                </p>
            </div>
        </li>
    );
}

/** Save every piece of an outfit to Saved items, under the outfit's name. */
function SaveOutfitButton({ outfit }: { outfit: StylistOutfit }) {
    const { saved } = usePage<SharedData>().props;
    const ids = outfit.items.map((item) => item.product.id);
    const allSaved = ids.every((id) => saved.includes(id));
    const [busy, setBusy] = useState(false);

    const save = () => {
        setBusy(true);
        router.post(
            route('saved.outfit'),
            { title: outfit.title, product_ids: ids },
            { preserveScroll: true, preserveState: true, onFinish: () => setBusy(false) },
        );
    };

    return (
        <Button
            variant="outline"
            size="sm"
            className="h-8 shrink-0 text-xs"
            onClick={save}
            disabled={busy || allSaved}
            loading={busy}
            loadingLabel="Saving outfit"
        >
            <Heart aria-hidden className={cn('size-3.5', allSaved && 'fill-brand text-brand')} />
            {allSaved ? 'Saved' : 'Save outfit'}
        </Button>
    );
}

function Outfit({ outfit }: { outfit: StylistOutfit }) {
    return (
        <section aria-label={outfit.title} className="bg-background rounded-tile border p-3">
            <div className="flex items-start justify-between gap-2">
                <div>
                    <h3 className="text-sm font-medium">{outfit.title}</h3>
                    {outfit.note && <p className="text-muted-foreground mt-0.5 text-xs">{outfit.note}</p>}
                </div>
                <SaveOutfitButton outfit={outfit} />
            </div>
            <ul className="mt-3 space-y-3">
                {outfit.items.map((item) => (
                    <OutfitPiece key={item.product.id} product={item.product} colour={item.colour} reason={item.reason} />
                ))}
            </ul>
        </section>
    );
}

/** Whether a turn has anything to show under its bubble: a retry for the latest failed reply, or outfits. */
const hasExtra = (turn: StylistTurn, isLast: boolean) => Boolean((turn.failed && isLast) || turn.outfits?.length);

/** What follows a reply: a retry button if it's the latest and failed, otherwise its outfits (if any). */
function TurnExtra({ turn, isLast, onRetry }: { turn: StylistTurn; isLast: boolean; onRetry: () => void }) {
    if (turn.failed && isLast) {
        return (
            <Button variant="outline" size="sm" onClick={onRetry}>
                Try again
            </Button>
        );
    }

    if (!turn.outfits?.length) return null;

    return (
        <div className="space-y-3">
            {turn.outfits.map((outfit) => (
                <Outfit key={outfit.title} outfit={outfit} />
            ))}
        </div>
    );
}

/**
 * The AI stylist as a floating chat on every shop page. Outfits arrive as
 * compact product rows with sizes to add straight to the cart. The chat and
 * whether it's open survive moving between pages.
 */
export function StylistWidget() {
    const { stylistEnabled } = usePage<SharedData>().props.shop;
    const { turns, pending, send, retry, reset, notice } = useStylistChat();
    const [open, setOpen] = useState(() => {
        try {
            return sessionStorage.getItem(OPEN_KEY) === '1';
        } catch {
            return false;
        }
    });

    useEffect(() => {
        try {
            sessionStorage.setItem(OPEN_KEY, open ? '1' : '0');
        } catch {
            // Not remembered across pages; nothing else breaks.
        }
    }, [open]);

    // The latest send, for the open-event listener (registered once).
    const sendRef = useRef(send);
    sendRef.current = send;

    useEffect(() => {
        const handler = (event: Event) => {
            setOpen(true);
            const message = (event as CustomEvent<string | undefined>).detail;
            if (typeof message === 'string' && message.trim()) sendRef.current(message);
        };
        window.addEventListener(OPEN_STYLIST_EVENT, handler);
        return () => window.removeEventListener(OPEN_STYLIST_EVENT, handler);
    }, []);

    if (!stylistEnabled) return null;

    const messages: AiChatMessage[] = turns.map((turn, index) => ({
        id: `${index}-${turn.at ?? 0}`,
        role: turn.role,
        content: turn.content,
        at: turn.at,
        error: turn.failed || turn.notice,
        image: turn.image,
        extra: hasExtra(turn, index === turns.length - 1) ? <TurnExtra turn={turn} isLast={index === turns.length - 1} onRetry={retry} /> : undefined,
    }));

    return (
        <AiChatFloatingWidget
            title="Loom & Lane stylist"
            status={{ label: 'Online', online: true }}
            icon={<Sparkles />}
            greeting="Hi! Tell me the occasion, the weather or your budget, and I’ll put an outfit together from what’s in stock. I can also help with sizing, delivery and returns."
            messages={messages}
            suggestions={suggestions}
            suggestionsOnlyAtStart
            allowImages
            imageOnlyText="Find me something like this."
            onSend={(text, file) => {
                if (!file) return send(text);
                prepareImage(file)
                    .then((image) => send(text, undefined, image))
                    .catch((error: Error) => notice(`That photo couldn’t be used: ${error.message}`));
            }}
            onReset={reset}
            pending={pending}
            pendingLabel="Putting an outfit together…"
            placeholder={turns.length ? 'Ask for changes, e.g. “something warmer”' : 'What do you need an outfit for?'}
            footerNote="Suggestions by Claude, an AI. They may not always be right, so check sizes before you buy."
            launcherLabel="Ask the AI stylist"
            // Phones and tablets open it from the bottom menu, so the round button doesn't cover the page.
            // Phones and tablets: bottom right, just above the floating nav, a little smaller, and out of the way while the nav menu is open.
            launcherClassName="size-12 sm:size-14 [&_svg]:size-5 sm:[&_svg]:size-6 [:root[data-nav-menu-open]_&]:hidden [:root[data-sticky-cart]_&]:hidden"
            open={open}
            onOpenChange={setOpen}
        />
    );
}
