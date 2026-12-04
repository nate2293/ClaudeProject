import { Price } from '@/components/shop/price';
import { ProductImage } from '@/components/shop/product-image';
import { RatingSummary } from '@/components/shop/product-rating';
import { AddToCartForm } from '@/components/shop/product/add-to-cart-form';
import { SpringModal } from '@/components/ui/spring-modal';
import { cn } from '@/lib/utils';
import type { Product } from '@/types/shop';
import { Link } from '@inertiajs/react';
import { ArrowRight, Eye } from 'lucide-react';
import { useState } from 'react';

/**
 * "Quick view" on a product card: the piece's photos, price, colours, sizes
 * and Add to cart in the shop's spring modal, without leaving the listing.
 * Once something is added the modal closes, so the tile can fly into the
 * cart and the mini cart can show it.
 */
export function QuickView({ product, className }: { product: Product; className?: string }) {
    const [open, setOpen] = useState(false);
    const [shown, setShown] = useState(0);
    const [colourName, setColourName] = useState<string>();
    const photos = product.images?.length ? product.images : product.image ? [product.image] : [];
    const swatch = product.colours.find((c) => c.name === colourName)?.hex ?? product.swatch;

    return (
        <SpringModal
            open={open}
            onOpenChange={setOpen}
            tone="plain"
            freeform
            icon={Eye}
            title={product.name}
            description={`Quick view of ${product.name}`}
            className="max-w-4xl p-0 sm:p-0"
            trigger={
                <button
                    type="button"
                    aria-label={`Quick view: ${product.name}`}
                    className={cn(
                        'bg-background/95 text-foreground hover:bg-background focus-visible:ring-ring rounded-pill inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium shadow-md backdrop-blur transition-[opacity,translate] duration-200 focus-visible:ring-2 focus-visible:outline-none',
                        // Shown on hover or focus where there's a mouse; always there on touch screens.
                        'translate-y-1 opacity-0 group-hover:translate-y-0 group-hover:opacity-100 focus-visible:translate-y-0 focus-visible:opacity-100 [@media(hover:none)]:translate-y-0 [@media(hover:none)]:opacity-100',
                        className,
                    )}
                >
                    <Eye aria-hidden className="size-3.5" />
                    Quick view
                </button>
            }
        >
            <div className="grid max-h-[calc(100svh-3rem)] overflow-y-auto md:grid-cols-2">
                <div className="bg-secondary p-4 sm:p-6">
                    <div className="rounded-tile aspect-[4/5] overflow-hidden">
                        <ProductImage src={photos[shown] ?? null} alt={product.name} swatch={swatch} />
                    </div>
                    {photos.length > 1 && (
                        <div className="mt-3 flex gap-2" role="group" aria-label="Photos">
                            {photos.slice(0, 5).map((photo, i) => (
                                <button
                                    key={photo}
                                    type="button"
                                    onClick={() => setShown(i)}
                                    aria-label={`Photo ${i + 1} of ${photos.length}`}
                                    aria-pressed={i === shown}
                                    className={cn(
                                        'rounded-tile focus-visible:ring-ring h-16 w-12 overflow-hidden border-2 transition-colors focus-visible:ring-2 focus-visible:outline-none',
                                        i === shown ? 'border-primary' : 'border-transparent opacity-70 hover:opacity-100',
                                    )}
                                >
                                    <ProductImage src={photo} alt="" swatch={swatch} />
                                </button>
                            ))}
                        </div>
                    )}
                </div>

                <div className="p-6 sm:p-8">
                    <p className="text-muted-foreground text-sm">{product.type}</p>
                    <h2 className="font-display mt-1 pr-8 text-3xl leading-tight">{product.name}</h2>
                    {product.rating !== undefined && <RatingSummary rating={product.rating} />}
                    <Price amount={product.price} compareAt={product.compareAtPrice} className="mt-3 text-lg" />
                    {product.description && <p className="text-muted-foreground mt-4 line-clamp-4 text-sm leading-relaxed">{product.description}</p>}

                    <div className="mt-6">
                        <AddToCartForm
                            product={product}
                            onColourChange={setColourName}
                            // A beat for the tile to start its flight before the modal shrinks away.
                            onAdded={() => window.setTimeout(() => setOpen(false), 300)}
                        />
                    </div>

                    <Link href={product.href} className="mt-6 inline-flex items-center gap-1.5 text-sm font-medium underline underline-offset-4">
                        View full details
                        <ArrowRight aria-hidden className="size-4" />
                    </Link>
                </div>
            </div>
        </SpringModal>
    );
}
