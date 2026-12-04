import { AnimatedEcommerceProduct } from '@/components/ui/animated-e-commerce-product';
import { featureColour } from '@/lib/colour';
import { flyToBag } from '@/lib/fly-to-bag';
import { cn } from '@/lib/utils';
import type { Product, ProductBadge } from '@/types/shop';
import { router } from '@inertiajs/react';
import { peekCart } from './mini-cart';
import { Price } from './price';
import { CardRating } from './product-rating';
import { QuickView } from './quick-view';
import { SaveButton } from './save-button';

export const badgeLabels: Record<ProductBadge, { label: string; className?: string }> = {
    new: { label: 'New' },
    sale: { label: 'Reduced', className: 'text-brand' },
    bestseller: { label: 'Bestseller' },
};

/** A small rectangular swing tag pinned to the corner of a product image. */
export function SwingTag({ badge, className }: { badge: ProductBadge; className?: string }) {
    const { label, className: tone } = badgeLabels[badge];

    return (
        <span className={cn('bg-background rounded-pill absolute top-3 left-3 z-10 px-2.5 py-1 text-xs font-semibold shadow-sm', tone, className)}>
            {label}
        </span>
    );
}

/** Adds one unit to the cart, resolving or rejecting with the server's message. */
export function addToBag(product: Product, colour: string, size: string, flyFrom?: HTMLElement | null): Promise<void> {
    return new Promise((resolve, reject) => {
        router.post(
            route('cart.lines.store'),
            { product_id: product.id, colour, size, quantity: 1 },
            {
                preserveScroll: true,
                preserveState: true,
                onSuccess: () => {
                    resolve();
                    // The piece flies from its photo into the cart icon, then the mini cart shows it landed.
                    if (flyFrom?.isConnected) {
                        const swatch = product.colours.find((c) => c.name === colour)?.hex ?? product.swatch;
                        void flyToBag({ from: flyFrom, image: product.image, swatch }).then(peekCart);
                    } else {
                        peekCart();
                    }
                },
                onError: (errors) => reject(new Error(errors.size ?? errors.quantity ?? errors.colour ?? 'Couldn’t add this to your cart.')),
            },
        );
    });
}

/**
 * A product in a listing: browse its colourways in place, and add it to the
 * bag without leaving the page (choosing a size in the card).
 */
export function ProductCard({
    product,
    initialColour,
}: {
    product: Product;
    /** Open on this colourway instead of the default. */ initialColour?: string | null;
}) {
    const soldOut = product.inStock === false;
    const stock = product.stock;

    return (
        <AnimatedEcommerceProduct
            title={product.name}
            description={
                product.rating ? (
                    <span className="flex flex-wrap items-center gap-x-2">
                        {product.type}
                        <CardRating rating={product.rating} />
                    </span>
                ) : (
                    product.type
                )
            }
            href={product.href}
            colourways={product.colours}
            image={product.image}
            initialColour={initialColour ?? featureColour(product)?.name}
            price={<Price amount={product.price} compareAt={product.compareAtPrice} />}
            badge={
                <>
                    {soldOut ? (
                        <span className="bg-background text-muted-foreground rounded-pill absolute top-3 left-3 z-10 px-2.5 py-1 text-xs font-semibold shadow-sm">
                            Sold out
                        </span>
                    ) : (
                        product.badge && <SwingTag badge={product.badge} />
                    )}
                    <SaveButton productId={product.id} productName={product.name} className="absolute top-3 right-3 z-10" />
                    {!soldOut && (
                        <div className="absolute inset-x-0 bottom-3 z-10 flex justify-center">
                            <QuickView product={product} />
                        </div>
                    )}
                </>
            }
            sizes={product.sizes}
            soldOut={soldOut}
            isAvailable={(colour, size) => !stock || (stock.find((level) => level.colour === colour && level.size === size)?.available ?? 0) > 0}
            onAddToCart={({ colour, size }) => {
                // The card's photo, found from the button that was pressed, is where the fly starts.
                const card = document.activeElement instanceof HTMLElement ? document.activeElement.closest('article') : null;
                return addToBag(product, colour, size, card?.querySelector<HTMLElement>('.aspect-\\[3\\/4\\]') ?? card);
            }}
        />
    );
}
