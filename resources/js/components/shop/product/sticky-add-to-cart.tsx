import { Price } from '@/components/shop/price';
import { ProductImage } from '@/components/shop/product-image';
import type { Product } from '@/types/shop';
import { ShoppingBag } from 'lucide-react';
import { AnimatePresence, motion, MotionConfig } from 'motion/react';
import { type RefObject, useEffect, useState } from 'react';

/**
 * Phones and tablets: once the product page's own Add to cart button has
 * scrolled out of sight, a slim bar sits just above the floating nav with the
 * piece, its price and the button. With a size chosen it adds to the cart;
 * without one it scrolls back up to the sizes. The stylist button steps aside
 * while it's showing.
 */
export function StickyAddToCart({ product, formArea }: { product: Product; formArea: RefObject<HTMLDivElement | null> }) {
    const [show, setShow] = useState(false);

    useEffect(() => {
        const area = formArea.current;
        const button = area?.querySelector<HTMLButtonElement>('button[type=submit]');
        if (!area || !button) return;
        const small = window.matchMedia('(max-width: 1023px)');
        // Shown only once the button is above the screen (scrolled past), not before reaching it.
        const observer = new IntersectionObserver(([entry]) =>
            setShow(small.matches && !button.disabled && !entry.isIntersecting && entry.boundingClientRect.top < 0),
        );
        observer.observe(button);
        return () => observer.disconnect();
    }, [formArea]);

    useEffect(() => {
        const root = document.documentElement;
        if (show) root.dataset.stickyCart = '';
        else delete root.dataset.stickyCart;
        return () => {
            delete root.dataset.stickyCart;
        };
    }, [show]);

    const form = () => formArea.current?.querySelector('form');
    const sizeChosen = () => {
        const f = form();
        if (!f) return false;
        return product.sizes.length === 1 || !!f.querySelector('input[name=size]:checked');
    };

    const act = () => {
        const f = form();
        if (!f) return;
        if (sizeChosen()) {
            f.requestSubmit();
            return;
        }
        // No size yet: take them to the sizes, and put the keyboard on the first one.
        const sizes = f.querySelector<HTMLElement>('input[name=size]')?.closest('fieldset');
        sizes?.scrollIntoView({ behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth', block: 'center' });
        f.querySelector<HTMLInputElement>('input[name=size]:not(:disabled)')?.focus({ preventScroll: true });
    };

    return (
        <MotionConfig reducedMotion="user">
            <AnimatePresence>
                {show && (
                    <motion.div
                        initial={{ y: 24, opacity: 0 }}
                        animate={{ y: 0, opacity: 1 }}
                        exit={{ y: 24, opacity: 0 }}
                        transition={{ type: 'spring', stiffness: 420, damping: 34 }}
                        className="fixed inset-x-3 bottom-[calc(env(safe-area-inset-bottom)+5.75rem)] z-40 lg:hidden"
                    >
                        <div className="bg-background/95 rounded-tile shadow-float mx-auto flex max-w-lg items-center gap-3 border p-2 pr-2.5 backdrop-blur-xl">
                            <span className="rounded-tile bg-secondary block size-11 shrink-0 overflow-hidden">
                                <ProductImage src={product.image} alt="" swatch={product.swatch} />
                            </span>
                            <span className="min-w-0 flex-1">
                                <span className="block truncate text-sm font-medium">{product.name}</span>
                                <Price amount={product.price} compareAt={product.compareAtPrice} className="text-sm" />
                            </span>
                            <button
                                type="button"
                                onClick={act}
                                className="bg-primary text-primary-foreground focus-visible:ring-ring inline-flex h-10 shrink-0 items-center gap-1.5 rounded-md px-3.5 text-sm font-medium focus-visible:ring-2 focus-visible:ring-offset-2 focus-visible:outline-none"
                            >
                                <ShoppingBag aria-hidden className="size-4" />
                                Add to cart
                            </button>
                        </div>
                    </motion.div>
                )}
            </AnimatePresence>
        </MotionConfig>
    );
}
