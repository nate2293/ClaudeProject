import { FreeDeliveryProgress } from '@/components/shop/cart/free-delivery-progress';
import { ProductImage } from '@/components/shop/product-image';
import { BarLoader } from '@/components/ui/bar-loader';
import { Button } from '@/components/ui/button';
import { formatPrice, plural } from '@/lib/format';
import { type SharedData } from '@/types';
import type { Cart } from '@/types/shop';
import { Link, router, usePage } from '@inertiajs/react';
import { LoaderCircle, Lock } from 'lucide-react';
import { AnimatePresence, motion, MotionConfig } from 'motion/react';
import { type ReactNode, useCallback, useEffect, useId, useRef, useState } from 'react';

/** Lines shown before "and 2 more". */
const SHOWN = 3;
/** How long the cart stays open after something is added. */
const PEEK_MS = 3500;

/** Ask the mini cart to pop open for a moment, e.g. after adding to cart. */
export const peekCart = () => window.dispatchEvent(new CustomEvent('cart:peek'));

/**
 * The header's cart icon with a flyout mini cart: hover, focus or tap the
 * icon's arrow and the cart drops down (items, subtotal, free-delivery
 * progress, checkout) with an underline sweeping under the icon. Adapted from
 * a Motion "flyout link" in the shop's colours. It also pops open for a few
 * seconds when something is added, and Escape closes it.
 */
export function MiniCart({ children }: { children: ReactNode }) {
    const { cart: summary, shop } = usePage<SharedData>().props;
    const [open, setOpen] = useState(false);
    const [cart, setCart] = useState<Cart | null>(null);
    const [checkingOut, setCheckingOut] = useState(false);
    const wrapper = useRef<HTMLDivElement>(null);
    const closeTimer = useRef<number>(undefined);
    const hovered = useRef(false);
    const panelId = useId();

    const load = useCallback(async () => {
        try {
            const response = await fetch(route('cart.summary'), { headers: { Accept: 'application/json' } });
            if (response.ok) setCart(await response.json());
        } catch {
            // Offline: the panel still links to the cart page.
        }
    }, []);

    // Fetch when it opens, and again whenever the cart changes while it's open.
    useEffect(() => {
        if (open) load();
    }, [open, summary.count, summary.subtotal, load]);

    const show = () => {
        window.clearTimeout(closeTimer.current);
        setOpen(true);
    };
    // A short delay, so moving the pointer from the icon into the panel doesn't close it.
    const hideSoon = (delay = 150) => {
        window.clearTimeout(closeTimer.current);
        closeTimer.current = window.setTimeout(() => setOpen(false), delay);
    };

    useEffect(() => {
        const peek = () => {
            show();
            if (!hovered.current) hideSoon(PEEK_MS);
        };
        const onKey = (event: KeyboardEvent) => {
            if (event.key === 'Escape') setOpen(false);
        };
        window.addEventListener('cart:peek', peek);
        document.addEventListener('keydown', onKey);
        const stop = router.on('navigate', () => setOpen(false));
        return () => {
            window.removeEventListener('cart:peek', peek);
            document.removeEventListener('keydown', onKey);
            stop();
            window.clearTimeout(closeTimer.current);
        };
    }, []);

    const checkout = () => router.post(route('checkout.store'), {}, { onStart: () => setCheckingOut(true), onFinish: () => setCheckingOut(false) });

    const lines = cart?.lines ?? [];
    const more = lines.length - SHOWN;

    return (
        <MotionConfig reducedMotion="user">
            <div
                ref={wrapper}
                className="relative"
                onMouseEnter={() => {
                    hovered.current = true;
                    show();
                }}
                onMouseLeave={() => {
                    hovered.current = false;
                    hideSoon();
                }}
                onFocus={show}
                onBlur={(event) => {
                    if (!wrapper.current?.contains(event.relatedTarget as Node)) hideSoon();
                }}
            >
                <div aria-describedby={open ? panelId : undefined} className="relative">
                    {children}
                    {/* The underline that sweeps in under the icon while the cart is open. */}
                    <span
                        aria-hidden
                        className="bg-primary absolute right-1 -bottom-1.5 left-1 h-1 origin-left rounded-full transition-transform duration-300 ease-out"
                        style={{ transform: open ? 'scaleX(1)' : 'scaleX(0)' }}
                    />
                </div>

                <AnimatePresence>
                    {open && (
                        <motion.div
                            id={panelId}
                            role="region"
                            aria-label="Your cart"
                            initial={{ opacity: 0, y: 15 }}
                            animate={{ opacity: 1, y: 0 }}
                            exit={{ opacity: 0, y: 15 }}
                            transition={{ duration: 0.3, ease: 'easeOut' }}
                            className="bg-background text-foreground absolute top-14 right-0 z-50"
                        >
                            {/* Keeps the panel open while the pointer crosses the gap from the icon. */}
                            <div aria-hidden className="absolute -top-6 right-0 left-0 h-6" />
                            {/* The little pointer up to the icon. */}
                            <div aria-hidden className="bg-background absolute top-0 right-3.5 size-4 -translate-y-1/2 rotate-45 border-t border-l" />

                            <div className="rounded-tile w-80 border p-5 shadow-xl">
                                {!cart ? (
                                    <p className="text-muted-foreground flex items-center gap-3 text-sm">
                                        <BarLoader size="sm" label="Loading your cart" className="text-primary" /> Loading your cart…
                                    </p>
                                ) : lines.length === 0 ? (
                                    <div className="text-center">
                                        <p className="font-semibold">Your cart is empty</p>
                                        <p className="text-muted-foreground mt-1 text-sm">Find something you’ll wear for years.</p>
                                        <Button asChild variant="outline" className="mt-4 w-full">
                                            <Link href={route('shop.index')}>Browse the collection</Link>
                                        </Button>
                                    </div>
                                ) : (
                                    <>
                                        <h3 className="font-semibold">
                                            Your cart <span className="text-muted-foreground font-normal">({plural(cart.count, 'item')})</span>
                                        </h3>
                                        <ul className="mt-3 space-y-3">
                                            {lines.slice(0, SHOWN).map((line) => (
                                                <li key={line.key}>
                                                    <Link href={line.product.href} className="group flex gap-3">
                                                        <span className="rounded-tile bg-secondary block h-16 w-12 shrink-0 overflow-hidden">
                                                            <ProductImage
                                                                src={line.product.image}
                                                                alt=""
                                                                swatch={line.colourHex ?? line.product.swatch}
                                                            />
                                                        </span>
                                                        <span className="min-w-0 flex-1">
                                                            <span className="block truncate text-sm font-medium group-hover:underline">
                                                                {line.product.name}
                                                            </span>
                                                            <span className="text-muted-foreground block text-xs">
                                                                {line.colour}, size {line.size}
                                                            </span>
                                                            <span className="text-muted-foreground block text-xs">
                                                                {line.quantity} × {formatPrice(line.unitPrice)}
                                                            </span>
                                                        </span>
                                                        <span className="shrink-0 text-sm tabular-nums">{formatPrice(line.total)}</span>
                                                    </Link>
                                                </li>
                                            ))}
                                        </ul>
                                        {more > 0 && <p className="text-muted-foreground mt-2 text-xs">and {plural(more, 'more piece')}</p>}

                                        <div className="mt-4 flex justify-between border-t pt-3 text-sm">
                                            <span>Subtotal</span>
                                            <span className="font-semibold tabular-nums">{formatPrice(cart.subtotal)}</span>
                                        </div>
                                        <FreeDeliveryProgress subtotal={cart.subtotal} threshold={shop.freeShippingThreshold} className="mt-3" />

                                        <div className="mt-4 grid gap-2">
                                            <Button onClick={checkout} disabled={checkingOut || cart.hasStockIssues} className="w-full">
                                                {checkingOut ? <LoaderCircle className="animate-spin" /> : <Lock />}
                                                Checkout securely
                                            </Button>
                                            <Button asChild variant="outline" className="w-full">
                                                <Link href={route('cart.index')}>View cart</Link>
                                            </Button>
                                        </div>
                                        {cart.hasStockIssues && (
                                            <p className="text-brand mt-2 text-xs">
                                                Some pieces have less stock than you’ve asked for. Update them in your cart.
                                            </p>
                                        )}
                                    </>
                                )}
                            </div>
                        </motion.div>
                    )}
                </AnimatePresence>
            </div>
        </MotionConfig>
    );
}
