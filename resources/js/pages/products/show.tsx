import { FreeDeliveryProgress } from '@/components/shop/cart/free-delivery-progress';
import { Container } from '@/components/shop/container';
import { Breadcrumbs, type Crumb } from '@/components/shop/page-header';
import { Price } from '@/components/shop/price';
import { SwingTag } from '@/components/shop/product-card';
import { RatingSummary, type Review, ReviewList } from '@/components/shop/product-rating';
import { AddToCartForm } from '@/components/shop/product/add-to-cart-form';
import { ProductGallery } from '@/components/shop/product/product-gallery';
import { StickyAddToCart } from '@/components/shop/product/sticky-add-to-cart';
import { SaveButton } from '@/components/shop/save-button';
import { FeaturedProducts } from '@/components/shop/sections/featured-products';
import { ProductScrollSection } from '@/components/shop/sections/new-in-gallery';
import { openStylist } from '@/components/shop/stylist-widget';
import { Button } from '@/components/ui/button';
import { Separator } from '@/components/ui/separator';
import ShopLayout from '@/layouts/shop-layout';
import { formatPrice } from '@/lib/format';
import { type SharedData } from '@/types';
import type { Product } from '@/types/shop';
import { Link, usePage } from '@inertiajs/react';
import { RotateCcw, Sparkles, Truck } from 'lucide-react';
import { useRef, useState } from 'react';

interface ProductShowProps {
    product: Product;
    related: Product[];
    rating: { average: number; count: number } | null;
    /** The latest written reviews. */
    reviews: Review[];
    /** Pieces viewed before this one, newest first. */
    recentlyViewed: Product[];
}

export default function ProductShow({ product, related, rating, reviews, recentlyViewed }: ProductShowProps) {
    const formArea = useRef<HTMLDivElement>(null);
    const { shop, cart } = usePage<SharedData>().props;
    const { freeShippingThreshold } = shop;
    const [colourName, setColourName] = useState(product.colours[0]?.name);
    const selectedColour = product.colours.find((colour) => colour.name === colourName);

    const breadcrumbs: Crumb[] = [
        { label: 'Home', href: route('home') },
        ...(product.category ? [{ label: product.category.name, href: product.category.href }] : []),
        { label: product.name },
    ];

    return (
        <ShopLayout title={product.name}>
            <Container className="py-8 sm:py-12">
                <Breadcrumbs items={breadcrumbs} />

                <div className="mt-6 grid gap-10 lg:grid-cols-2 lg:gap-16">
                    <ProductGallery
                        images={product.images?.length ? product.images : product.image ? [product.image] : []}
                        alt={`${product.name} in ${selectedColour?.name ?? 'its default colour'}`}
                        swatch={selectedColour?.hex ?? product.swatch}
                    >
                        {product.badge && <SwingTag badge={product.badge} className="top-5 left-5 text-sm" />}
                    </ProductGallery>

                    <div className="lg:sticky lg:top-24 lg:self-start">
                        <div className="flex items-start justify-between gap-4">
                            <h1 className="font-display text-3xl leading-tight sm:text-[2.625rem]">{product.name}</h1>
                            <SaveButton productId={product.id} productName={product.name} variant="inline" className="mt-1 shrink-0" />
                        </div>
                        <Price amount={product.price} compareAt={product.compareAtPrice} className="mt-4 text-lg" />
                        <RatingSummary rating={rating} />

                        <p className="text-muted-foreground mt-6 max-w-prose leading-relaxed">{product.description}</p>

                        <Separator className="my-8" />

                        <div ref={formArea}>
                            <AddToCartForm key={product.id} product={product} onColourChange={setColourName} />
                        </div>
                        <StickyAddToCart product={product} formArea={formArea} />

                        {cart.subtotal > 0 && <FreeDeliveryProgress subtotal={cart.subtotal} threshold={freeShippingThreshold} className="mt-6" />}

                        {shop.stylistEnabled && (
                            <Button
                                variant="outline"
                                className="mt-6 w-full"
                                onClick={() =>
                                    openStylist(`Complete the look with the ${product.name} in ${selectedColour?.name ?? product.colours[0]?.name}.`)
                                }
                            >
                                <Sparkles aria-hidden />
                                Complete the look
                            </Button>
                        )}

                        <ul className="mt-8 space-y-3 text-sm">
                            <li className="flex items-center gap-3">
                                <Truck className="text-muted-foreground size-4" />
                                <span>
                                    Free UK delivery over {formatPrice(freeShippingThreshold)}.{' '}
                                    <Link href={route('pages.delivery')} className="underline underline-offset-4">
                                        Delivery info
                                    </Link>
                                </span>
                            </li>
                            <li className="flex items-center gap-3">
                                <RotateCcw className="text-muted-foreground size-4" />
                                <span>
                                    Free returns within 30 days.{' '}
                                    <Link href={route('pages.returns')} className="underline underline-offset-4">
                                        Returns policy
                                    </Link>
                                </span>
                            </li>
                        </ul>

                        {product.materials && (
                            <div className="mt-8 border-t pt-6">
                                <h2 className="text-sm font-semibold">Materials &amp; care</h2>
                                <p className="text-muted-foreground mt-2 text-sm">{product.materials}</p>
                                <p className="text-muted-foreground mt-1 text-sm">Cool wash or dry clean. Dry flat in shade.</p>
                            </div>
                        )}
                    </div>
                </div>
            </Container>

            {reviews.length > 0 && rating && (
                <section aria-labelledby="reviews-heading" className="border-t">
                    <Container className="max-w-3xl py-12 sm:py-16">
                        <h2 id="reviews-heading" className="font-display text-2xl sm:text-3xl">
                            Reviews
                        </h2>
                        <RatingSummary rating={rating} />
                        <div className="mt-8">
                            <ReviewList reviews={reviews} />
                        </div>
                    </Container>
                </section>
            )}

            {related.length > 0 && (
                <div className="border-t">
                    <FeaturedProducts
                        title="You may also like"
                        products={related}
                        action={product.category ? { label: `More ${product.category.name.toLowerCase()}`, href: product.category.href } : undefined}
                    />
                </div>
            )}

            {recentlyViewed.length >= 2 && (
                <div className="border-t">
                    <ProductScrollSection
                        title="Recently viewed"
                        description="Pieces you’ve looked at lately."
                        products={recentlyViewed}
                        minimum={2}
                    />
                </div>
            )}
        </ShopLayout>
    );
}
